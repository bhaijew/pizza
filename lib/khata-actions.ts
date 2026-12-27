"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, isServiceRoleConfigured } from "@/utils/supabase/admin";
import { getActiveShopContext } from "@/lib/admin-actions";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { cookies } from "next/headers";
import { sendShopWhatsAppText } from "@/lib/whatsapp";

export interface KhataAccount {
  id: number;
  shop_id: number | null;
  customer_name: string;
  customer_phone: string;
  customer_type: "regular" | "corporate" | "office" | "vip";
  notes: string | null;
  credit_limit: number;
  current_balance: number; // +ve = customer owes shop (Udhaar), -ve = prepaid advance credit
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface KhataTransaction {
  id: number;
  shop_id: number | null;
  account_id: number;
  entry_type: "udhaar" | "payment" | "advance";
  amount: number;
  balance_after: number;
  payment_method: "cash" | "online" | "bank" | "jazzcash" | "easypaisa" | "credit";
  order_reference: string | null;
  note: string | null;
  created_by: string;
  created_at: string;
}

async function assertAdminRole() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const session = token ? await verifyAdminSession(token) : null;
  if (!session) {
    throw new Error("Unauthorized: Admin session required.");
  }
  const activeShop = await getActiveShopContext();
  if (activeShop.role !== "admin") {
    throw new Error("Unauthorized: Shop Admin access required.");
  }
  return activeShop;
}

function applyShopScope<T extends { eq: (col: string, val: any) => T; is: (col: string, val: null) => T }>(
  query: T,
  shopId: number | null
): T {
  return shopId !== null ? query.eq("shop_id", shopId) : query.is("shop_id", null);
}

async function recalculateAccountLedger(
  db: ReturnType<typeof createAdminClient>,
  accountId: number,
  shopId: number | null
): Promise<number> {
  let txQuery = db
    .from("khata_transactions")
    .select("id, entry_type, amount")
    .eq("account_id", accountId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  txQuery = applyShopScope(txQuery, shopId);

  const { data: txList } = await txQuery;
  let running = 0;

  for (const tx of txList || []) {
    const amt = Number(tx.amount) || 0;
    if (tx.entry_type === "udhaar") {
      running = Number((running + amt).toFixed(2));
    } else {
      running = Number((running - amt).toFixed(2));
    }
    await db
      .from("khata_transactions")
      .update({ balance_after: running })
      .eq("id", tx.id);
  }

  let accUpdate = db
    .from("khata_accounts")
    .update({
      current_balance: running,
      updated_at: new Date().toISOString(),
    })
    .eq("id", accountId);
  accUpdate = applyShopScope(accUpdate, shopId);
  await accUpdate;

  return running;
}

export async function getKhataDashboardData(): Promise<{
  accounts: KhataAccount[];
  monthCollections: number;
  monthUdhaar: number;
  error: string | null;
}> {
  if (!isServiceRoleConfigured()) {
    return { accounts: [], monthCollections: 0, monthUdhaar: 0, error: "Database not configured." };
  }

  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let accQuery = db
      .from("khata_accounts")
      .select("*")
      .order("current_balance", { ascending: false })
      .order("updated_at", { ascending: false });
    accQuery = applyShopScope(accQuery, activeShop.shopId);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    let txQuery = db
      .from("khata_transactions")
      .select("entry_type, amount")
      .gte("created_at", monthStart.toISOString());
    txQuery = applyShopScope(txQuery, activeShop.shopId);

    const [{ data: accountsData, error: accErr }, { data: txData }] = await Promise.all([
      accQuery,
      txQuery,
    ]);

    if (accErr) {
      return { accounts: [], monthCollections: 0, monthUdhaar: 0, error: accErr.message };
    }

    let monthCollections = 0;
    let monthUdhaar = 0;
    for (const row of txData || []) {
      const amt = Number(row.amount) || 0;
      if (row.entry_type === "udhaar") monthUdhaar += amt;
      else monthCollections += amt;
    }

    const accounts: KhataAccount[] = (accountsData || []).map((a: any) => ({
      ...a,
      credit_limit: Number(a.credit_limit) || 0,
      current_balance: Number(a.current_balance) || 0,
    }));

    return {
      accounts,
      monthCollections: Number(monthCollections.toFixed(2)),
      monthUdhaar: Number(monthUdhaar.toFixed(2)),
      error: null,
    };
  } catch (err: any) {
    return { accounts: [], monthCollections: 0, monthUdhaar: 0, error: err?.message || "Failed to load khata." };
  }
}

export async function getKhataAccountLedger(accountId: number): Promise<{
  transactions: KhataTransaction[];
  error: string | null;
}> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db
      .from("khata_transactions")
      .select("*")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(200);
    query = applyShopScope(query, activeShop.shopId);

    const { data, error } = await query;
    if (error) return { transactions: [], error: error.message };

    return {
      transactions: (data || []).map((t: any) => ({
        ...t,
        amount: Number(t.amount) || 0,
        balance_after: Number(t.balance_after) || 0,
      })),
      error: null,
    };
  } catch (err: any) {
    return { transactions: [], error: err?.message || "Failed to load ledger." };
  }
}

export async function createKhataAccount(input: {
  customer_name: string;
  customer_phone: string;
  customer_type?: "regular" | "corporate" | "office" | "vip";
  credit_limit?: number;
  opening_balance?: number; // +ve = opening udhaar, -ve = opening advance
  notes?: string;
}): Promise<{ account: KhataAccount | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    const name = input.customer_name?.trim();
    const phone = input.customer_phone?.trim();
    if (!name || !phone) {
      return { account: null, error: "Customer name and phone number are required." };
    }

    const creditLimit = Math.max(0, Number(input.credit_limit) || 0);
    const opening = Number(input.opening_balance) || 0;

    const { data: created, error } = await db
      .from("khata_accounts")
      .insert({
        shop_id: activeShop.shopId,
        customer_name: name,
        customer_phone: phone,
        customer_type: input.customer_type || "regular",
        credit_limit: creditLimit,
        current_balance: Number(opening.toFixed(2)),
        notes: input.notes?.trim() || null,
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !created) {
      return { account: null, error: error?.message || "Could not create khata account." };
    }

    if (opening !== 0) {
      const entryType = opening > 0 ? "udhaar" : "advance";
      await db.from("khata_transactions").insert({
        shop_id: activeShop.shopId,
        account_id: created.id,
        entry_type: entryType,
        amount: Math.abs(Number(opening.toFixed(2))),
        balance_after: Number(opening.toFixed(2)),
        payment_method: opening > 0 ? "credit" : "cash",
        note: "Opening Balance",
        created_by: activeShop.staffName || "Shop Admin",
      });
    }

    revalidatePath("/admin/khata");
    return {
      account: {
        ...created,
        credit_limit: Number(created.credit_limit) || 0,
        current_balance: Number(created.current_balance) || 0,
      },
      error: null,
    };
  } catch (err: any) {
    return { account: null, error: err?.message || "Failed to create khata account." };
  }
}

export async function updateKhataAccount(input: {
  id: number;
  customer_name: string;
  customer_phone: string;
  customer_type: "regular" | "corporate" | "office" | "vip";
  credit_limit: number;
  notes?: string;
  is_active?: boolean;
}): Promise<{ account: KhataAccount | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db
      .from("khata_accounts")
      .update({
        customer_name: input.customer_name.trim(),
        customer_phone: input.customer_phone.trim(),
        customer_type: input.customer_type,
        credit_limit: Math.max(0, Number(input.credit_limit) || 0),
        notes: input.notes?.trim() || null,
        ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);
    query = applyShopScope(query, activeShop.shopId);

    const { data, error } = await query.select("*").single();
    if (error || !data) {
      return { account: null, error: error?.message || "Update failed." };
    }

    revalidatePath("/admin/khata");
    return {
      account: {
        ...data,
        credit_limit: Number(data.credit_limit) || 0,
        current_balance: Number(data.current_balance) || 0,
      },
      error: null,
    };
  } catch (err: any) {
    return { account: null, error: err?.message || "Update failed." };
  }
}

export async function deleteKhataAccount(accountId: number): Promise<{ success: boolean; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db.from("khata_accounts").delete().eq("id", accountId);
    query = applyShopScope(query, activeShop.shopId);

    const { error } = await query;
    if (error) return { success: false, error: error.message };

    revalidatePath("/admin/khata");
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || "Delete failed." };
  }
}

export async function addKhataTransaction(input: {
  account_id: number;
  entry_type: "udhaar" | "payment" | "advance";
  amount: number;
  payment_method?: "cash" | "online" | "bank" | "jazzcash" | "easypaisa" | "credit";
  order_reference?: string;
  note?: string;
}): Promise<{
  transaction: KhataTransaction | null;
  newBalance: number | null;
  error: string | null;
}> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    const amt = Number(Number(input.amount).toFixed(2));
    if (!amt || amt <= 0) {
      return { transaction: null, newBalance: null, error: "Amount must be greater than 0." };
    }

    let accQuery = db
      .from("khata_accounts")
      .select("id, current_balance, credit_limit")
      .eq("id", input.account_id);
    accQuery = applyShopScope(accQuery, activeShop.shopId);

    const { data: account, error: accErr } = await accQuery.maybeSingle();
    if (accErr || !account) {
      return { transaction: null, newBalance: null, error: "Khata account not found." };
    }

    const prevBalance = Number(account.current_balance) || 0;
    const nextBalance =
      input.entry_type === "udhaar"
        ? Number((prevBalance + amt).toFixed(2))
        : Number((prevBalance - amt).toFixed(2));

    const { data: tx, error: txErr } = await db
      .from("khata_transactions")
      .insert({
        shop_id: activeShop.shopId,
        account_id: input.account_id,
        entry_type: input.entry_type,
        amount: amt,
        balance_after: nextBalance,
        payment_method:
          input.payment_method || (input.entry_type === "udhaar" ? "credit" : "cash"),
        order_reference: input.order_reference?.trim() || null,
        note: input.note?.trim() || null,
        created_by: activeShop.staffName || "Shop Admin",
      })
      .select("*")
      .single();

    if (txErr || !tx) {
      return { transaction: null, newBalance: null, error: txErr?.message || "Failed to record entry." };
    }

    await db
      .from("khata_accounts")
      .update({
        current_balance: nextBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.account_id);

    revalidatePath("/admin/khata");
    return {
      transaction: {
        ...tx,
        amount: Number(tx.amount) || 0,
        balance_after: Number(tx.balance_after) || 0,
      },
      newBalance: nextBalance,
      error: null,
    };
  } catch (err: any) {
    return { transaction: null, newBalance: null, error: err?.message || "Transaction failed." };
  }
}

export async function deleteKhataTransaction(
  txId: number,
  accountId: number
): Promise<{ newBalance: number | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let delQuery = db
      .from("khata_transactions")
      .delete()
      .eq("id", txId)
      .eq("account_id", accountId);
    delQuery = applyShopScope(delQuery, activeShop.shopId);

    const { error } = await delQuery;
    if (error) return { newBalance: null, error: error.message };

    const newBalance = await recalculateAccountLedger(db, accountId, activeShop.shopId);
    revalidatePath("/admin/khata");
    return { newBalance, error: null };
  } catch (err: any) {
    return { newBalance: null, error: err?.message || "Failed to delete entry." };
  }
}

export async function sendKhataWhatsAppStatement(
  accountId: number,
  currencySymbol = "Rs. "
): Promise<{ success: boolean; error?: string; waMeUrl?: string }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let accQuery = db.from("khata_accounts").select("*").eq("id", accountId);
    accQuery = applyShopScope(accQuery, activeShop.shopId);
    const { data: account } = await accQuery.maybeSingle();

    if (!account) {
      return { success: false, error: "Khata account not found." };
    }

    let txQuery = db
      .from("khata_transactions")
      .select("entry_type, amount, note, order_reference, created_at")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .limit(5);
    txQuery = applyShopScope(txQuery, activeShop.shopId);
    const { data: recentTx } = await txQuery;

    const bal = Number(account.current_balance) || 0;
    const statusLine =
      bal > 0
        ? `🔴 *Pending Udhaar (Baqaya):* ${currencySymbol}${bal.toLocaleString()}`
        : bal < 0
        ? `🟢 *Advance Wallet Balance:* ${currencySymbol}${Math.abs(bal).toLocaleString()}`
        : `✅ *Account Clear (Rs. 0)*`;

    const historyLines = (recentTx || [])
      .map((t: any) => {
        const dt = new Date(t.created_at).toLocaleDateString("en-PK", {
          day: "2-digit",
          month: "short",
        });
        const sign = t.entry_type === "udhaar" ? "+" : "-";
        const label =
          t.entry_type === "udhaar"
            ? "Udhaar"
            : t.entry_type === "advance"
            ? "Advance"
            : "Paid";
        const ref = t.order_reference ? ` (${t.order_reference})` : t.note ? ` (${t.note})` : "";
        return `• ${dt} | ${label}: ${sign}${currencySymbol}${Number(t.amount).toLocaleString()}${ref}`;
      })
      .join("\n");

    const message = [
      `📒 *KHATA STATEMENT — ${activeShop.shopName}*`,
      `Assalam-o-Alaikum *${account.customer_name}*,`,
      ``,
      statusLine,
      historyLines ? `\n*Recent Entries:*\n${historyLines}` : "",
      bal > 0
        ? `\nMeherbani farma kar apna baqaya clear kar dein. Shukriya! 🙏`
        : `\nHamare sath juday rehne ka bohat shukriya! 🙏`,
    ]
      .filter(Boolean)
      .join("\n");

    return await sendShopWhatsAppText({
      shopId: activeShop.shopId,
      phone: account.customer_phone,
      text: message,
    });
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to send WhatsApp statement." };
  }
}
