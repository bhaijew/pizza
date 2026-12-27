import Link from "next/link";
import { getActiveShopContext } from "@/lib/admin-actions";
import { fetchSettings } from "@/lib/menu-data";
import { getWorkerSalaryDashboard } from "@/lib/salary-actions";
import WorkerSalaryManager from "@/components/admin/WorkerSalaryManager";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Worker Salary & Attendance | Store Admin",
  description: "Manage monthly and daily worker salaries, daily attendance, advances (peshgi), and salary slips.",
};

function getPakistanDateParts() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const today = fmt.format(now); // YYYY-MM-DD
  return {
    today,
    month: today.slice(0, 7), // YYYY-MM
  };
}

export default async function AdminSalaryPage() {
  const activeShop = await getActiveShopContext();
  const settings = await fetchSettings(activeShop.shopId);

  if (!settings.staff_salary_enabled) {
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
            background: "#ecfdf5",
            color: "#059669",
            border: "1px solid #a7f3d0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "26px",
          }}
        >
          💼
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
          Worker Salary &amp; Attendance is OFF
        </h1>
        <p style={{ margin: "0 0 22px", fontSize: "13px", color: "#64748b", lineHeight: 1.6 }}>
          This branch currently has <b>Worker Salary &amp; Attendance System</b> turned OFF in Shop Settings. Turn it ON anytime to track daily attendance, advances (peshgi), bonuses, and monthly payroll slips.
        </p>
        <Link
          href="/admin/settings"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 20px",
            borderRadius: "5px",
            background: "#059669",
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

  const { today, month } = getPakistanDateParts();
  const data = await getWorkerSalaryDashboard(month);

  return (
    <WorkerSalaryManager
      initialMonth={month}
      initialDate={today}
      initialWorkers={data.workers}
      initialAttendance={data.attendance}
      initialPayments={data.payments}
      initialImportableStaff={data.importableStaff}
      shopName={activeShop.shopName}
      currencySymbol={settings.currency_symbol || "Rs. "}
    />
  );
}
