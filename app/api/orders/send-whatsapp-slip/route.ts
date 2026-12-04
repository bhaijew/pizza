import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, verifySessionToken } from "@/lib/admin-auth";
import { SUPER_ADMIN_COOKIE, verifySuperAdminSessionToken } from "@/lib/super-admin-auth";
import { formatWhatsAppPhone, getShopWhatsAppCredentials } from "@/lib/whatsapp";
import { createAdminClient, isServiceRoleConfigured } from "@/utils/supabase/admin";

export const dynamic = "force-dynamic";

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const adminCookie = request.cookies.get(ADMIN_COOKIE)?.value;
  if (adminCookie && (await verifySessionToken(adminCookie))) return true;

  const superCookie = request.cookies.get(SUPER_ADMIN_COOKIE)?.value;
  if (superCookie && (await verifySuperAdminSessionToken(superCookie))) return true;

  return false;
}

/**
 * POST /api/orders/send-whatsapp-slip
 * Manually triggered by Pizza Admin to send a generated PNG receipt slip
 * directly to a specific customer's WhatsApp via the shop's connected WhatsApp session.
 */
export async function POST(request: NextRequest) {
  try {
    if (!(await isAuthorizedAdmin(request))) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Active Admin login required." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawPhone = String(formData.get("phone") || "").trim();
    const orderNumber = String(formData.get("orderNumber") || "").trim();
    const orderIdRaw = formData.get("orderId");
    const shopIdRaw = formData.get("shopId");
    const customCaption = String(formData.get("caption") || "").trim();

    if (!file) {
      return NextResponse.json(
        { success: false, error: "Receipt slip image file is missing." },
        { status: 400 }
      );
    }

    if (!rawPhone) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid customer WhatsApp number." },
        { status: 400 }
      );
    }

    const formattedPhone = formatWhatsAppPhone(rawPhone);
    if (!formattedPhone || formattedPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: `Invalid WhatsApp phone number: "${rawPhone}"` },
        { status: 400 }
      );
    }

    const shopId =
      shopIdRaw && !isNaN(Number(shopIdRaw)) && Number(shopIdRaw) > 0
        ? Number(shopIdRaw)
        : null;

    // Resolve shop's configured WhatsApp session & API key
    const config = await getShopWhatsAppCredentials(shopId);
    const targetSessionId = config.sessionId;
    const targetApiKey = config.apiKey;
    const shopName = config.shopName || "Pizza Shop";

    if (!targetSessionId) {
      return NextResponse.json(
        {
          success: false,
          error: `WhatsApp session is not connected for "${shopName}". Please connect WhatsApp in Admin -> Sole-What settings.`,
        },
        { status: 400 }
      );
    }

    const rawGatewayUrl = (process.env.WHATSAPP_GATEWAY_URL || "").trim();
    const gatewayBaseUrl = (
      rawGatewayUrl &&
      !rawGatewayUrl.includes("solewhat-production.up.railway.app") &&
      !rawGatewayUrl.includes("railway.app")
        ? rawGatewayUrl
        : "https://wa.solewhat.store"
    ).replace(/\/+$/, "");

    const jid = `${formattedPhone}@s.whatsapp.net`;
    const endpoint = `${gatewayBaseUrl}/api/messages/${encodeURIComponent(targetSessionId)}/${encodeURIComponent(jid)}/media`;

    const caption =
      customCaption ||
      `🧾 *Order Receipt #${orderNumber || "Order"}*\nThank you for ordering from *${shopName}*!`;

    const fileBuffer = await file.arrayBuffer();
    const fileName = file.name || `receipt-${orderNumber || "slip"}.png`;
    const fileType = file.type || "image/png";

    const sendToGateway = async (apiKeyToUse: string) => {
      const fd = new FormData();
      fd.append("file", new Blob([fileBuffer], { type: fileType }), fileName);
      fd.append("type", "image");
      fd.append("caption", caption);

      return fetch(endpoint, {
        method: "POST",
        headers: {
          "x-api-key": apiKeyToUse,
        },
        body: fd,
        signal: AbortSignal.timeout(25000),
      });
    };

    let response = await sendToGateway(targetApiKey);
    let responseData = await response.json().catch(() => null);

    // Master API key auto-recovery on 401/403 (matches lib/whatsapp.ts)
    const masterApiKey =
      process.env.DEFAULT_WHATSAPP_API_KEY || "wag_8iBNQyfmDmSpZEvF0SsL7rtM2UzNzJ8M";
    if ((response.status === 401 || response.status === 403 || !response.ok) && targetApiKey !== masterApiKey) {
      response = await sendToGateway(masterApiKey);
      responseData = await response.json().catch(() => null);
    }

    if (!response.ok || (responseData && responseData.status === false)) {
      const errMsg =
        responseData?.message ||
        responseData?.error ||
        `WhatsApp Gateway HTTP ${response.status}: Failed to send slip image`;
      return NextResponse.json({ success: false, error: errMsg }, { status: 502 });
    }

    // Persist [SLIP_SENT] tag in order notes so admin sees badge across reloads
    const orderIdNum = orderIdRaw && !isNaN(Number(orderIdRaw)) ? Number(orderIdRaw) : null;
    if (orderIdNum && isServiceRoleConfigured()) {
      try {
        const db = createAdminClient();
        const { data: existingOrder } = await db
          .from("orders")
          .select("notes")
          .eq("id", orderIdNum)
          .maybeSingle();

        const currentNotes = existingOrder?.notes || "";
        if (!currentNotes.includes("[SLIP_SENT]")) {
          const updatedNotes = currentNotes ? `${currentNotes} [SLIP_SENT]` : "[SLIP_SENT]";
          await db.from("orders").update({ notes: updatedNotes }).eq("id", orderIdNum);
        }
      } catch (dbErr) {
        console.warn("[send-whatsapp-slip] Non-blocking note tag update error:", dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      phone: formattedPhone,
      message: `Receipt slip image sent on WhatsApp to +${formattedPhone}`,
    });
  } catch (err: any) {
    console.error("[send-whatsapp-slip] Exception:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Unexpected error sending slip image." },
      { status: 500 }
    );
  }
}
