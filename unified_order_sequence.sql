-- 1. Counter table for atomic sequence per shop per day
CREATE TABLE IF NOT EXISTS public.shop_daily_order_counters (
    shop_id BIGINT NOT NULL,
    date_code TEXT NOT NULL,
    last_seq INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (shop_id, date_code)
);

ALTER TABLE public.shop_daily_order_counters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all on shop_daily_order_counters" ON public.shop_daily_order_counters;
CREATE POLICY "Allow all on shop_daily_order_counters" ON public.shop_daily_order_counters
    FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);
GRANT ALL ON public.shop_daily_order_counters TO anon, authenticated, service_role;

-- 2. Function to get next unified order number
CREATE OR REPLACE FUNCTION public.get_next_unified_order_number(
    p_shop_id BIGINT,
    p_source TEXT DEFAULT 'pos',
    p_existing_num TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_shop_code TEXT := 'main';
    v_shop_slug TEXT;
    v_pkt_time TIMESTAMPTZ;
    v_date_code TEXT;
    v_terminal_tag TEXT := 'T1';
    v_max_existing INT := 0;
    v_next_seq INT := 1;
    v_final_num TEXT;
BEGIN
    -- 1. Determine shop code
    IF p_shop_id IS NOT NULL THEN
        SELECT slug INTO v_shop_slug FROM public.shops WHERE id = p_shop_id;
        IF v_shop_slug IS NOT NULL THEN
            IF v_shop_slug ILIKE 'pizza-mafia%' OR v_shop_slug ILIKE 'pizza_mafia%' OR v_shop_slug = 'pizzamafia' THEN
                v_shop_code := 'pm';
            ELSIF v_shop_slug = 'demo' THEN
                v_shop_code := 'demo';
            ELSE
                v_shop_code := SUBSTRING(LOWER(REGEXP_REPLACE(v_shop_slug, '[^a-zA-Z0-9]', '', 'g')) FROM 1 FOR 4);
                IF v_shop_code IS NULL OR v_shop_code = '' THEN
                    v_shop_code := 's' || p_shop_id::TEXT;
                END IF;
            END IF;
        ELSE
            IF p_shop_id = 7 THEN
                v_shop_code := 'pm';
            ELSIF p_shop_id = 11 OR p_shop_id = 8 THEN
                v_shop_code := 'demo';
            ELSE
                v_shop_code := 's' || p_shop_id::TEXT;
            END IF;
        END IF;
    ELSE
        p_shop_id := 0;
        v_shop_code := 'main';
    END IF;

    -- 2. Determine date code in Pakistan Standard Time (PKT / UTC+5)
    -- Shift rule: If order is placed between midnight and 5:00 AM PKT, count it as part of yesterday's shift!
    v_pkt_time := NOW() AT TIME ZONE 'Asia/Karachi';
    IF EXTRACT(HOUR FROM v_pkt_time) < 5 THEN
        v_date_code := TO_CHAR(v_pkt_time - INTERVAL '1 day', 'DDMM');
    ELSE
        v_date_code := TO_CHAR(v_pkt_time, 'DDMM');
    END IF;

    -- 3. Determine terminal tag:
    -- Check if existing_num contains explicit tag (e.g. -T2-, -M1-, -W-)
    IF p_existing_num IS NOT NULL AND p_existing_num ~* '-T[0-9]+-' THEN
        v_terminal_tag := UPPER(SUBSTRING(p_existing_num FROM '-([tT][0-9]+)-'));
    ELSIF p_existing_num IS NOT NULL AND p_existing_num ~* '-M[0-9]+-' THEN
        v_terminal_tag := UPPER(SUBSTRING(p_existing_num FROM '-([mM][0-9]+)-'));
    ELSIF (p_existing_num IS NOT NULL AND p_existing_num ~* '-W-') OR p_source = 'web' THEN
        v_terminal_tag := 'W';
    ELSIF p_source ILIKE '%mobile%' THEN
        v_terminal_tag := 'M1';
    ELSIF p_source ILIKE '%pos%' THEN
        v_terminal_tag := 'T1';
    ELSE
        v_terminal_tag := 'T1';
    END IF;

    -- 4. Get atomic next sequence number from shop_daily_order_counters
    -- Find max existing sequence for today in public.orders to prevent collision
    SELECT COALESCE(MAX(
        CASE 
            WHEN order_number ~ '([0-9]{1,4})$' 
            THEN SUBSTRING(order_number FROM '([0-9]{1,4})$')::INT 
            ELSE 0 
        END
    ), 0)
    INTO v_max_existing
    FROM public.orders
    WHERE COALESCE(shop_id, 0) = p_shop_id
      AND order_number LIKE 'ORD-' || v_shop_code || v_date_code || '%';

    -- Atomic upsert:
    INSERT INTO public.shop_daily_order_counters (shop_id, date_code, last_seq, updated_at)
    VALUES (p_shop_id, v_date_code, GREATEST(v_max_existing, 0) + 1, NOW())
    ON CONFLICT (shop_id, date_code)
    DO UPDATE SET 
        last_seq = GREATEST(shop_daily_order_counters.last_seq, v_max_existing) + 1,
        updated_at = NOW()
    RETURNING last_seq INTO v_next_seq;

    -- 5. Build final order number
    -- Format: ORD-pm3011-T1-0001 or ORD-pm3011-M1-0002
    v_final_num := 'ORD-' || v_shop_code || v_date_code || '-' || v_terminal_tag || '-' || LPAD(v_next_seq::TEXT, 4, '0');

    RETURN v_final_num;
END;
$$;

-- 3. Trigger Function on BEFORE INSERT ON public.orders
CREATE OR REPLACE FUNCTION public.trg_fn_assign_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Assign unified order number across all devices (Desktop T1, Mobile M1, Web W)
    -- Generates unified serial: ORD-{shopCode}{dateCode}-{deviceTag}-{0001, 0002, 0003...}
    NEW.order_number := public.get_next_unified_order_number(
        NEW.shop_id,
        COALESCE(NEW.source, 'pos'),
        NEW.order_number
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_order_number ON public.orders;
CREATE TRIGGER trg_assign_order_number
BEFORE INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.trg_fn_assign_order_number();
