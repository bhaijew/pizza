import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAdminClient, isServiceRoleConfigured } from "@/utils/supabase/admin";
import {
  ADMIN_COOKIE,
  ADMIN_SHOP_COOKIE,
  ADMIN_SHOP_NAME_COOKIE,
  ADMIN_SHOP_SLUG_COOKIE,
  ADMIN_ROLE_COOKIE,
  ADMIN_STAFF_NAME_COOKIE,
  ADMIN_STAFF_ID_COOKIE,
  verifyAdminSession,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function clearAllAdminCookies(res: NextResponse) {
  const names = [
    ADMIN_COOKIE,
    ADMIN_SHOP_COOKIE,
    ADMIN_SHOP_NAME_COOKIE,
    ADMIN_SHOP_SLUG_COOKIE,
    ADMIN_ROLE_COOKIE,
    ADMIN_STAFF_NAME_COOKIE,
    ADMIN_STAFF_ID_COOKIE,
  ];
  for (const name of names) {
    res.cookies.set(name, "", { maxAge: 0, path: "/" });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const redirectTarget = searchParams.get("redirect");
  const safeRedirectPath =
    redirectTarget && redirectTarget.startsWith("/") && !redirectTarget.startsWith("//")
      ? redirectTarget
      : null;

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  const claims = token ? await verifyAdminSession(token) : null;

  if (!claims) {
    if (safeRedirectPath) {
      const url = new URL(
        `${safeRedirectPath}${safeRedirectPath.includes("?") ? "&" : "?"}reason=session_expired`,
        request.url
      );
      const res = NextResponse.redirect(url);
      clearAllAdminCookies(res);
      return res;
    }
    const res = NextResponse.json({ valid: false, reason: "expired" }, { status: 200 });
    clearAllAdminCookies(res);
    return res;
  }

  // Super Admin / Master sessions are never revoked by branch-level revocation
  if (claims.isMaster || !claims.shopId) {
    if (safeRedirectPath) {
      return NextResponse.redirect(new URL(safeRedirectPath, request.url));
    }
    return NextResponse.json({ valid: true, isMaster: true }, { status: 200 });
  }

  if (isServiceRoleConfigured()) {
    try {
      const db = createAdminClient();
      const { data: shop } = await db
        .from("shops")
        .select("id, status, session_revoked_at")
        .eq("id", claims.shopId)
        .maybeSingle();

      if (shop) {
        if (shop.status === "suspended") {
          if (safeRedirectPath) {
            const url = new URL(
              `${safeRedirectPath}${safeRedirectPath.includes("?") ? "&" : "?"}reason=suspended`,
              request.url
            );
            const res = NextResponse.redirect(url);
            clearAllAdminCookies(res);
            return res;
          }
          return NextResponse.json(
            { valid: false, reason: "suspended", shopId: claims.shopId },
            { status: 200 }
          );
        }

        if (shop.session_revoked_at) {
          const revokedAtMs = new Date(shop.session_revoked_at).getTime();
          if (!isNaN(revokedAtMs) && claims.issuedAt < revokedAtMs) {
            if (safeRedirectPath) {
              const url = new URL(
                `${safeRedirectPath}${safeRedirectPath.includes("?") ? "&" : "?"}reason=session_expired`,
                request.url
              );
              const res = NextResponse.redirect(url);
              clearAllAdminCookies(res);
              return res;
            }
            const res = NextResponse.json(
              { valid: false, reason: "revoked", shopId: claims.shopId },
              { status: 200 }
            );
            clearAllAdminCookies(res);
            return res;
          }
        }
      }
    } catch {
      // If DB check transiently fails, don't falsely kick out active user
    }
  }

  if (safeRedirectPath) {
    return NextResponse.redirect(new URL(safeRedirectPath, request.url));
  }
  return NextResponse.json({ valid: true, shopId: claims.shopId }, { status: 200 });
}
