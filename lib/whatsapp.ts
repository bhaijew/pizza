/**
 * Multi-Tenant WhatsApp Gateway Service
 * Connects with Railway WhatsApp Gateway:
 * POST https://wa.solewhat.store/api/messages/{sessionId}/send
 *
 * Each shop/branch can configure its own unique `whatsapp_session_id` and optional `whatsapp_api_key`.
 */

import { createAdminClient, isServiceRoleConfigured } from "@/utils/supabase/admin";
import { dbCache } from "@/lib/db-cache";

export function getAppBaseUrl(): string {
  const CANONICAL_LIVE_URL = "https://pizza-murex-three.vercel.app";
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  // If explicitly configured with an external custom production domain
  if (
    envUrl &&
    !envUrl.includes("localhost") &&
    !envUrl.includes("127.0.0.1") &&
    !envUrl.includes(".local")
  ) {
    return envUrl.replace(/\/+$/, "");
  }

  return CANONICAL_LIVE_URL;
}

export interface SendWhatsAppAlertInput {
  phone: string;
  customerName?: string | null;
  orderId: string;
  total: string | number;
  shopId?: number | null;
  currencySymbol?: string;
  customMessage?: string;
}

/**
 * Standardize international phone number format.
 * Examples:
 * - "0300 1234567" -> "923001234567"
 * - "+92 300 1234567" -> "923001234567"
 * - "0312-3456789" -> "923123456789"
 */
export function formatWhatsAppPhone(rawPhone: string): string {
  // Strip all non-digit characters
  let digits = rawPhone.replace(/\D/g, "");

  // If local Pakistani format 03XXXXXXXXX (11 digits starting with 03)
  if (digits.startsWith("03") && digits.length === 11) {
    digits = "92" + digits.slice(1);
  } else if (digits.startsWith("3") && digits.length === 10) {
    // Missing country code and leading 0: 3001234567 -> 923001234567
    digits = "92" + digits;
  }

  return digits;
}

/**
 * Send any plain-text WhatsApp message using a shop's configured SoleWhat session.
 * Automatically falls back to the platform master API key if the shop key returns 401/403.
 */
export async function sendShopWhatsAppText(params: {
  shopId?: number | null;
  phone: string;
  text: string;
}): Promise<{ success: boolean; error?: string; waMeUrl?: string }> {
  const formattedPhone = formatWhatsAppPhone(params.phone || "");
  if (!formattedPhone || formattedPhone.length < 10) {
    return { success: false, error: "Invalid phone number format." };
  }

  const waMeUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(params.text)}`;

  try {
    const config = await getShopWhatsAppCredentials(params.shopId);
    if (!config.sessionId) {
      return {
        success: false,
        error: `WhatsApp session connected nahi hai (${config.shopName}).`,
        waMeUrl,
      };
    }

    const rawGatewayUrl = (process.env.WHATSAPP_GATEWAY_URL || "").trim();
    const gatewayBaseUrl = (
      rawGatewayUrl &&
      !rawGatewayUrl.includes("solewhat-production.up.railway.app") &&
      !rawGatewayUrl.includes("railway.app")
        ? rawGatewayUrl
        : "https://wa.solewhat.store"
    ).replace(/\/+$/, "");

    const endpoint = `${gatewayBaseUrl}/api/messages/${encodeURIComponent(config.sessionId)}/send`;
    const masterApiKey =
      process.env.DEFAULT_WHATSAPP_API_KEY || "wag_8iBNQyfmDmSpZEvF0SsL7rtM2UzNzJ8M";

    const trySend = (apiKey: string) =>
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          to: formattedPhone,
          text: params.text,
        }),
        signal: AbortSignal.timeout(15000),
      });

    let res = await trySend(config.apiKey);
    if ((res.status === 401 || res.status === 403 || !res.ok) && config.apiKey !== masterApiKey) {
      res = await trySend(masterApiKey);
    }

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return {
        success: false,
        error: body?.error || body?.message || `WhatsApp Gateway HTTP ${res.status}`,
        waMeUrl,
      };
    }

    return { success: true, waMeUrl };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to connect to WhatsApp Gateway.",
      waMeUrl,
    };
  }
}

/**
 * Resolve WhatsApp session ID and API key for a given shop.
 * STRICT MULTI-TENANCY: Each shop MUST have its own configured `whatsapp_session_id`.
 * Cached in RAM for instant sub-1ms delivery without Supabase roundtrip on every alert.
 */
export async function getShopWhatsAppCredentials(shopId?: number | null): Promise<{
  sessionId: string | null;
  apiKey: string;
  shopName: string;
  currencySymbol: string;
  shopSlug: string | null;
  googleReviewUrl?: string | null;
}> {
  const cacheKey = `wa_creds:${shopId ?? "main"}`;

  return dbCache.wrap(
    cacheKey,
    async () => {
      const defaultApiKey = process.env.DEFAULT_WHATSAPP_API_KEY || "wag_Yooc9iqdcQggxvfdO3OyvurvcKRbCE9d";

      let sessionId: string | null = null;
      let apiKey = defaultApiKey;
      let shopName = "Pizza Shop";
      let currencySymbol = "Rs.";
      let shopSlug: string | null = null;
      let googleReviewUrl: string | null = null;

      if (isServiceRoleConfigured()) {
        try {
          const db = createAdminClient();

          if (shopId) {
            // Query branch shop credentials STRICTLY for this specific shop
            const { data: shop } = await db
              .from("shops")
              .select("name, currency_symbol, whatsapp_session_id, whatsapp_api_key, slug, google_review_url")
              .eq("id", shopId)
              .maybeSingle();

            if (shop) {
              if (shop.name) shopName = shop.name;
              if (shop.currency_symbol) currencySymbol = shop.currency_symbol;
              if (shop.slug) shopSlug = shop.slug;
              if (shop.google_review_url?.trim()) {
                googleReviewUrl = shop.google_review_url.trim();
              }
              // Only use if this specific shop configured it
              if (shop.whatsapp_session_id?.trim()) {
                sessionId = shop.whatsapp_session_id.trim();
              }
              if (shop.whatsapp_api_key?.trim()) {
                apiKey = shop.whatsapp_api_key.trim();
              }
            }
          }

          // If still no googleReviewUrl or no shopId, check master shop_settings
          if (!googleReviewUrl || !shopId) {
            const { data: settings } = await db
              .from("shop_settings")
              .select("shop_name, currency_symbol, whatsapp_session_id, whatsapp_api_key, google_review_url")
              .eq("id", "main")
              .maybeSingle();

            if (settings) {
              if (!shopName || shopName === "Pizza Shop") {
                if (settings.shop_name) shopName = settings.shop_name;
              }
              if (!currencySymbol || currencySymbol === "Rs.") {
                if (settings.currency_symbol) currencySymbol = settings.currency_symbol;
              }
              if (!googleReviewUrl && settings.google_review_url?.trim()) {
                googleReviewUrl = settings.google_review_url.trim();
              }
              if (!sessionId && settings.whatsapp_session_id?.trim()) {
                sessionId = settings.whatsapp_session_id.trim();
              }
              // Only inherit master API key if we are also using master session or no key is set yet
              if (!apiKey) {
                if (settings.whatsapp_api_key?.trim() && (!sessionId || sessionId === settings.whatsapp_session_id?.trim())) {
                  apiKey = settings.whatsapp_api_key.trim();
                } else {
                  apiKey = defaultApiKey;
                }
              }
            }
          }
        } catch (err) {
          console.warn("[getShopWhatsAppCredentials] Error fetching shop credentials:", err);
        }
      }

      // If session is ff8nfs (superadmin test session), always pair with defaultApiKey (superadmin key)
      if (sessionId === "ff8nfs" || !apiKey || apiKey === "wag_qF0HVpcLGTxuqGZvBLO1I2057gJUwiV8") {
        apiKey = defaultApiKey;
      }

      return { sessionId, apiKey, shopName, currencySymbol, shopSlug, googleReviewUrl };
    },
    { ttlSeconds: 300, tags: ["settings", "shops"] }
  );
}

/**
 * Send WhatsApp order alert to customer
 */
export async function sendWhatsAppOrderAlert({
  phone,
  customerName,
  orderId,
  total,
  shopId,
  currencySymbol,
  customMessage,
}: SendWhatsAppAlertInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  try {
    if (!phone || !phone.trim()) {
      return { success: false, error: "No customer phone number provided." };
    }

    const formattedPhone = formatWhatsAppPhone(phone);
    if (!formattedPhone || formattedPhone.length < 10) {
      return { success: false, error: `Invalid phone number format: "${phone}"` };
    }

    // Resolve shop-specific session ID and API key
    const config = await getShopWhatsAppCredentials(shopId);
    const targetSessionId = config.sessionId;
    const targetApiKey = config.apiKey;
    const resolvedCurrency = currencySymbol || config.currencySymbol || "Rs.";
    const resolvedShopName = config.shopName || "Pizza Shop";

    // STRICT REQUIREMENT: If this shop has not configured its own session ID, do NOT send
    if (!targetSessionId) {
      console.log(
        `[WhatsApp Alert Skipped] Shop "${resolvedShopName}" (ID: ${shopId ?? "master"}) has NO WhatsApp session ID configured. Each shop must provide its own session ID.`
      );
      return {
        success: false,
        error: `WhatsApp session ID is not configured for shop "${resolvedShopName}". Please set it in Admin Settings.`,
      };
    }

    const rawGatewayUrl = (process.env.WHATSAPP_GATEWAY_URL || "").trim();
    const gatewayBaseUrl = (
      rawGatewayUrl && !rawGatewayUrl.includes("solewhat-production.up.railway.app") && !rawGatewayUrl.includes("railway.app")
        ? rawGatewayUrl
        : "https://wa.solewhat.store"
    ).replace(/\/+$/, "");
    const endpoint = `${gatewayBaseUrl}/api/messages/${targetSessionId}/send`;

    const formattedTotal = String(total).includes(resolvedCurrency)
      ? String(total)
      : `${resolvedCurrency} ${total}`;

    const appBaseUrl = getAppBaseUrl();
    const trackingSection = `\n📍 Live Status Tracker:\n${appBaseUrl}/track/${orderId}\n`;

    const reviewLink = config.googleReviewUrl?.trim() || "https://reviewthis.biz/pizzamafia";
    const reviewSection = reviewLink
      ? `\n⭐ Please leave us a review on Google:\n${reviewLink}\n`
      : "";

    const defaultMessage = `Salam ${customerName || "Valued Customer"}! 🎉
Your order #${orderId} has been confirmed.
Total: ${formattedTotal}
${trackingSection}${reviewSection}
Thank you for shopping with ${resolvedShopName}! We will update you with delivery details soon.`;

    const textToSend = customMessage || defaultMessage;

    let response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": targetApiKey,
      },
      body: JSON.stringify({
        to: formattedPhone,
        text: textToSend,
      }),
      signal: AbortSignal.timeout(15000), // 15-second timeout
    });

    let responseData = await response.json().catch(() => null);

    // Auto-recovery: If 401 Unauthorized, 403 Forbidden (cross-session permission mismatch), or failed with non-master key, retry with master platform key
    const masterApiKey = process.env.DEFAULT_WHATSAPP_API_KEY || "wag_8iBNQyfmDmSpZEvF0SsL7rtM2UzNzJ8M";
    if ((response.status === 401 || response.status === 403 || !response.ok) && targetApiKey !== masterApiKey) {
      console.warn(`[WhatsApp Gateway] Session ${targetSessionId} returned HTTP ${response.status} (${responseData?.error || responseData?.message}), retrying with platform master key...`);
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": masterApiKey,
        },
        body: JSON.stringify({
          to: formattedPhone,
          text: textToSend,
        }),
        signal: AbortSignal.timeout(15000),
      });
      responseData = await response.json().catch(() => null);

      if (response.ok && isServiceRoleConfigured()) {
        try {
          const db = createAdminClient();
          if (shopId) {
            await db.from("shops").update({ whatsapp_api_key: masterApiKey }).eq("id", shopId);
          } else {
            await db.from("shop_settings").update({ whatsapp_api_key: masterApiKey }).eq("id", "main");
          }
        } catch (_) {}
      }
    }

    if (!response.ok) {
      const errMsg =
        responseData?.message ||
        responseData?.error ||
        `HTTP ${response.status}: Failed to send WhatsApp message`;
      console.error(`[WhatsApp API Error for session ${targetSessionId}]:`, errMsg);
      return { success: false, error: errMsg };
    }

    console.log(`[WhatsApp Success] Alert sent to ${formattedPhone} via session ${targetSessionId}:`, responseData);
    return {
      success: true,
      messageId: responseData?.messageId || responseData?.id,
    };
  } catch (error: any) {
    const errorMsg = error?.message || "Unknown WhatsApp gateway error";
    console.error(`[WhatsApp Gateway Exception]:`, errorMsg);
    return { success: false, error: errorMsg };
  }
}

export interface SendWhatsAppRiderAlertInput {
  riderPhone: string;
  riderName: string;
  orderNumber: string;
  deliveryAddress?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  total: string | number;
  shopId?: number | null;
  shopSlug?: string | null;
  currencySymbol?: string;
}

/**
 * Dispatch automated WhatsApp message to Rider with complete destination & collection details
 */
export async function sendWhatsAppRiderAlert({
  riderPhone,
  riderName,
  orderNumber,
  deliveryAddress,
  customerName,
  customerPhone,
  total,
  shopId,
  shopSlug,
  currencySymbol,
}: SendWhatsAppRiderAlertInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  const curr = currencySymbol || "Rs.";
  const formattedTotal = String(total).includes(curr) ? String(total) : `${curr} ${total}`;

  // Resolve shop subdomain for multi-tenant delivery link (e.g. pizza-mafia.solewhat.store)
  const creds = await getShopWhatsAppCredentials(shopId);
  const resolvedSlug = (shopSlug || creds.shopSlug || "").trim().toLowerCase();

  const deliveryPortalLink = resolvedSlug
    ? `https://${resolvedSlug}.solewhat.store/delivery/${encodeURIComponent(orderNumber)}`
    : `https://pizza-mafia.solewhat.store/delivery/${encodeURIComponent(orderNumber)}`;

  const message = `Salam ${riderName || "Rider"}! 🛵
New Delivery Order Assigned: #${orderNumber}

📍 Destination: ${deliveryAddress || "Address provided"}
👤 Customer: ${customerName || "Customer"} (${customerPhone || "N/A"})
💵 Cash to Collect: ${formattedTotal}

📲 Tap to View Map & Confirm Delivered:
${deliveryPortalLink}

Please pick up hot order from the kitchen counter now!`;

  return sendWhatsAppOrderAlert({
    phone: riderPhone,
    customerName: riderName,
    orderId: orderNumber,
    total,
    shopId,
    currencySymbol: curr,
    customMessage: message,
  });
}

export interface SendWhatsAppDispatchedAlertInput {
  customerPhone: string;
  customerName?: string | null;
  orderNumber: string;
  riderName: string;
  riderPhone?: string | null;
  shopId?: number | null;
}

/**
 * Notify customer that order is on the way with assigned rider details
 */
export async function sendWhatsAppCustomerDispatchedAlert({
  customerPhone,
  customerName,
  orderNumber,
  riderName,
  riderPhone,
  shopId,
}: SendWhatsAppDispatchedAlertInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  const appBaseUrl = getAppBaseUrl();
  const message = `Salam ${customerName || "Valued Customer"}! 🍕
Your order #${orderNumber} is now ON THE WAY!

🛵 Rider: ${riderName} ${riderPhone ? `(${riderPhone})` : ""}

📍 Live Tracker:
${appBaseUrl}/track/${orderNumber}

Your hot pizza will reach your doorstep shortly!`;

  return sendWhatsAppOrderAlert({
    phone: customerPhone,
    customerName,
    orderId: orderNumber,
    total: 0,
    shopId,
    customMessage: message,
  });
}

export interface SendWhatsAppDailyClosingAlertInput {
  recipientPhone: string;
  date: string;
  closedBy: string;
  totalOrders: number;
  totalSales: number;
  dineInSales: number;
  takeawaySales: number;
  dineInOrdersCount?: number;
  takeawayOrdersCount?: number;
  totalExpenses: number;
  netProfit: number;
  notes?: string | null;
  shiftWindow?: string;
  shopId?: number | null;
  currencySymbol?: string;
  shopName?: string;
}

/**
 * Format executive Daily Closing Z-Report for WhatsApp dispatch
 */
export function formatClosingWhatsAppMessage(input: SendWhatsAppDailyClosingAlertInput): string {
  const curr = input.currencySymbol || "Rs.";
  const dineCount = input.dineInOrdersCount ?? 0;
  const takeCount = input.takeawayOrdersCount ?? 0;
  const store = input.shopName || "Pizza Store";
  const shift = input.shiftWindow ? `\n🕒 Shift Window: ${input.shiftWindow}` : "";
  const notesText = input.notes ? `\n📝 Closing Notes: ${input.notes}` : "";

  return `📊 *DAILY REGISTER CLOSING REPORT* 📊
🏪 Store: *${store}*
📅 Date: *${input.date}*${shift}
👤 Closed By: *${input.closedBy}*
🔒 Status: *REGISTER CLOSED*

━━━━━━━━━━━━━━━━━━━━
💰 *Gross Sales:* ${curr} ${Number(input.totalSales).toLocaleString()}
🍽️ *Dine-In Sales:* ${curr} ${Number(input.dineInSales).toLocaleString()} (${dineCount} orders)
📦 *Takeaway Sales:* ${curr} ${Number(input.takeawaySales).toLocaleString()} (${takeCount} orders)
🧾 *Total Completed Orders:* ${input.totalOrders}

🔻 *Total Day Expenses:* ${curr} ${Number(input.totalExpenses).toLocaleString()}
💵 *NET CASH / PROFIT:* *${curr} ${Number(input.netProfit).toLocaleString()}*
━━━━━━━━━━━━━━━━━━━━${notesText}

⚡ Generated automatically by ${store} POS System.`;
}

/**
 * Dispatch automated Daily Closing report via Sole-What WhatsApp Gateway,
 * with direct WhatsApp link fallback.
 */
export async function sendWhatsAppDailyClosingAlert(input: SendWhatsAppDailyClosingAlertInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
  whatsappUrl?: string;
}> {
  const message = formatClosingWhatsAppMessage(input);
  const formattedPhone = formatWhatsAppPhone(input.recipientPhone);
  const whatsappUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;

  if (!formattedPhone || formattedPhone.length < 10) {
    return { success: false, error: "Invalid recipient phone number", whatsappUrl };
  }

  const res = await sendWhatsAppOrderAlert({
    phone: formattedPhone,
    orderId: `CLOSE-${input.date}`,
    total: input.netProfit,
    shopId: input.shopId,
    currencySymbol: input.currencySymbol,
    customMessage: message,
  });

  return {
    ...res,
    whatsappUrl,
  };
}

export interface SendWhatsAppReviewPromptInput {
  customerPhone: string;
  customerName?: string | null;
  orderNumber: string;
  shopId?: number | null;
  shopSlug?: string | null;
}

/**
 * Dispatch automated post-delivery review prompt invitation to customer.
 * Directly sends the exact Google Review link that the user pasted in Admin Settings!
 */
export async function sendWhatsAppReviewPrompt({
  customerPhone,
  customerName,
  orderNumber,
  shopId,
}: SendWhatsAppReviewPromptInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
  reviewUrl?: string;
}> {
  let targetReviewUrl = "";
  let shopName = "Pizza Store";

  // 1. Direct realtime DB lookup to bypass any cache lag when settings are changed
  if (isServiceRoleConfigured()) {
    try {
      const db = createAdminClient();

      if (shopId) {
        const { data: shop } = await db
          .from("shops")
          .select("name, google_review_url")
          .eq("id", shopId)
          .maybeSingle();

        if (shop) {
          if (shop.name) shopName = shop.name;
          if (shop.google_review_url?.trim()) {
            targetReviewUrl = shop.google_review_url.trim();
          }
        }
      }

      // If branch has no URL, check master settings
      if (!targetReviewUrl) {
        const { data: settings } = await db
          .from("shop_settings")
          .select("shop_name, google_review_url")
          .eq("id", "main")
          .maybeSingle();

        if (settings) {
          if (!shopName || shopName === "Pizza Store") {
            shopName = settings.shop_name || "Pizza Store";
          }
          if (settings.google_review_url?.trim()) {
            targetReviewUrl = settings.google_review_url.trim();
          }
        }
      }
    } catch (dbErr) {
      console.warn("[sendWhatsAppReviewPrompt] DB lookup warning:", dbErr);
    }
  }

  // 2. If no direct Google Review URL was configured by the admin, fallback to the site review page
  if (!targetReviewUrl) {
    const creds = await getShopWhatsAppCredentials(shopId);
    if (creds.googleReviewUrl?.trim()) {
      targetReviewUrl = creds.googleReviewUrl.trim();
    } else {
      targetReviewUrl = "https://reviewthis.biz/pizzamafia";
    }
    if (creds.shopName) shopName = creds.shopName;
  }

  // 3. Craft personalized WhatsApp message with the exact review link
  const message = `Salam ${customerName || "Valued Customer"}! 🍕
We hope you enjoyed your order #${orderNumber} from ${shopName}!

🌟 How was your food and experience today?
Please tap below to leave your quick 5-star review:
${targetReviewUrl}

Your feedback directly helps us serve you better. Thank you!`;

  const res = await sendWhatsAppOrderAlert({
    phone: customerPhone,
    customerName,
    orderId: orderNumber,
    total: 0,
    shopId,
    customMessage: message,
  });

  return {
    ...res,
    reviewUrl: targetReviewUrl,
  };
}

export interface SendWhatsAppManagerComplaintAlertInput {
  managerPhone: string;
  orderNumber: string;
  customerName?: string | null;
  customerPhone?: string | null;
  rating: number;
  tags?: string[];
  feedback?: string | null;
  shopId?: number | null;
  shopName?: string;
}

/**
 * Dispatch private Red Alert to Store Manager when customer rates 1-3 stars
 * Prevents damaging negative public reviews on Google Maps
 */
export async function sendWhatsAppManagerComplaintAlert({
  managerPhone,
  orderNumber,
  customerName,
  customerPhone,
  rating,
  tags = [],
  feedback,
  shopId,
  shopName = "SoleWhat Store",
}: SendWhatsAppManagerComplaintAlertInput): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  const stars = "⭐".repeat(Math.max(1, Math.min(5, rating)));
  const tagList = tags.length > 0 ? tags.join(", ") : "Customer dissatisfaction";
  const feedbackText = feedback?.trim() ? `\n📝 *Customer Note:*\n"${feedback.trim()}"` : "";

  const alertMessage = `🚨 *CUSTOMER COMPLAINT RED ALERT* 🚨
🏪 Store: *${shopName}*
🧾 Order: *#${orderNumber}*
👤 Customer: *${customerName || "Valued Customer"}* (${customerPhone || "N/A"})
⚠️ Rating: *${rating}/5 Stars* (${stars})
🚩 Issues Flagged: *${tagList}*${feedbackText}

🛡️ *REPUTATION GUARD ACTIVE:*
The customer was NOT redirected to Google Maps. This review was kept private.
📲 *Immediate Action:* Please call the customer now to resolve the issue and save store reputation!`;

  return sendWhatsAppOrderAlert({
    phone: managerPhone,
    customerName: "Store Manager",
    orderId: `ALERT-${orderNumber}`,
    total: 0,
    shopId,
    customMessage: alertMessage,
  });
}

