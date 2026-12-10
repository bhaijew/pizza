"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/utils/supabase/client";

interface AdminSessionGuardProps {
  shopId?: number | null;
  sessionIssuedAt?: number;
  isMasterAdmin?: boolean;
}

/**
 * AdminSessionGuard — Live Realtime + periodic session revocation & suspension watcher.
 * Immediately logs out an open branch Admin / Web POS tab to `/admin/login`
 * whenever the Super Admin revokes sessions (Force Logout) or changes the branch password/PIN,
 * and immediately locks the tab if the branch is suspended.
 */
export default function AdminSessionGuard({
  shopId,
  sessionIssuedAt,
  isMasterAdmin = false,
}: AdminSessionGuardProps) {
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (!shopId || isMasterAdmin) return;

    const triggerLogout = () => {
      if (redirectingRef.current) return;
      redirectingRef.current = true;
      window.location.href = "/api/admin/session-check?redirect=/admin/login";
    };

    const triggerSuspendReload = () => {
      if (redirectingRef.current) return;
      redirectingRef.current = true;
      window.location.reload();
    };

    const verifyNow = async () => {
      if (redirectingRef.current) return;
      try {
        const res = await fetch("/api/admin/session-check", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.valid === false) {
          if (data.reason === "suspended") {
            triggerSuspendReload();
          } else {
            triggerLogout();
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    // 1. Instant Supabase Realtime listener on public.shops for this specific shop
    const supabase = createClient();
    const channel = supabase
      .channel(`shop-session-guard-${shopId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "shops",
          filter: `id=eq.${shopId}`,
        },
        (payload: any) => {
          const next = payload?.new;
          if (!next) return;

          if (next.status === "suspended") {
            triggerSuspendReload();
            return;
          }

          if (next.session_revoked_at) {
            const revokedMs = new Date(next.session_revoked_at).getTime();
            if (!isNaN(revokedMs) && (!sessionIssuedAt || sessionIssuedAt < revokedMs)) {
              triggerLogout();
            }
          }
        }
      )
      .subscribe();

    // 2. Lightweight fallback polling (25s) + tab focus / visibility re-check
    const interval = setInterval(verifyNow, 25000);
    const onFocus = () => verifyNow();
    const onVisibility = () => {
      if (document.visibilityState === "visible") verifyNow();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      supabase.removeChannel(channel);
    };
  }, [shopId, sessionIssuedAt, isMasterAdmin]);

  return null;
}
