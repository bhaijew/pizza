import Link from "next/link";
import { getActiveShopContext } from "@/lib/admin-actions";
import { fetchSettings } from "@/lib/menu-data";
import { getKhataDashboardData } from "@/lib/khata-actions";
import KhataManager from "@/components/admin/KhataManager";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Digital Khata | Store Admin",
  description: "Track monthly Udhaar, prepaid customer wallet balances, and WhatsApp statements.",
};

export default async function AdminKhataPage() {
  const activeShop = await getActiveShopContext();
  const settings = await fetchSettings(activeShop.shopId);

  if (!settings.khata_enabled) {
    return (
      <div
        style={{
          maxWidth: "620px",
          margin: "48px auto",
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "5px",
          padding: "32px 28px",
          textAlign: "center",
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.06)",
        }}
      >
        <div
          style={{
            width: "56px",
            height: "56px",
            margin: "0 auto 14px",
            borderRadius: "10px",
            background: "#eef2ff",
            color: "#4f46e5",
            border: "1px solid #c7d2fe",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "26px",
          }}
        >
          📒
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
          Customer Digital Khata is OFF
        </h1>
        <p style={{ margin: "0 0 22px", fontSize: "13px", color: "#64748b", lineHeight: 1.6 }}>
          This branch currently has <b>Customer Digital Khata (Udhaar &amp; Prepaid Wallet)</b> turned OFF in Shop Settings. Turn it ON anytime to start tracking regular customer balances &amp; WhatsApp statements.
        </p>
        <Link
          href="/admin/settings"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 20px",
            borderRadius: "5px",
            background: "#4f46e5",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 800,
            textDecoration: "none",
          }}
        >
          Open Shop Settings to Turn ON →
        </Link>
      </div>
    );
  }

  const data = await getKhataDashboardData();

  return (
    <KhataManager
      initialAccounts={data.accounts}
      initialMonthCollections={data.monthCollections}
      initialMonthUdhaar={data.monthUdhaar}
      shopName={activeShop.shopName}
      currencySymbol={settings.currency_symbol || "Rs. "}
    />
  );
}
