"use client";

import { useState, useMemo, useTransition } from "react";
import {
  WorkerProfile,
  WorkerAttendanceRecord,
  WorkerSalaryPayment,
  ImportablePosStaff,
  getWorkerSalaryDashboard,
  createWorkerProfile,
  updateWorkerProfile,
  deleteWorkerProfile,
  markWorkerAttendance,
  markAllWorkersPresent,
  addWorkerSalaryEntry,
  deleteWorkerSalaryEntry,
  sendWorkerSalaryWhatsAppSlip,
} from "@/lib/salary-actions";
import {
  Plus,
  Users,
  Check,
  X,
  Edit2,
  Trash2,
  Printer,
  MessageSquare,
  Coins,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

const Briefcase = ({ size = 18, style }: { size?: number; style?: React.CSSProperties }) => (
  <svg width={size} height={size} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);

const Calendar = ({ size = 14, className }: { size?: number; className?: string }) => (
  <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
    <line x1="16" x2="16" y1="2" y2="6" />
    <line x1="8" x2="8" y1="2" y2="6" />
    <line x1="3" x2="21" y1="10" y2="10" />
  </svg>
);

const UserPlus = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" x2="19" y1="8" y2="14" />
    <line x1="22" x2="16" y1="11" y2="11" />
  </svg>
);

const History = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </svg>
);

interface WorkerSalaryManagerProps {
  initialMonth: string;
  initialDate: string;
  initialWorkers: WorkerProfile[];
  initialAttendance: WorkerAttendanceRecord[];
  initialPayments: WorkerSalaryPayment[];
  initialImportableStaff: ImportablePosStaff[];
  shopName: string;
  currencySymbol: string;
}

const ATTENDANCE_STATUSES = [
  { id: "present", label: "Present", short: "P", bg: "#dcfce7", color: "#15803d", border: "#86efac" },
  { id: "half_day", label: "Half Day", short: "H", bg: "#fef3c7", color: "#b45309", border: "#fcd34d" },
  { id: "late", label: "Late", short: "L", bg: "#e0f2fe", color: "#0369a1", border: "#7dd3fc" },
  { id: "leave", label: "Leave", short: "LV", bg: "#f3e8ff", color: "#7e22ce", border: "#d8b4fe" },
  { id: "absent", label: "Absent", short: "A", bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5" },
] as const;

export default function WorkerSalaryManager({
  initialMonth,
  initialDate,
  initialWorkers,
  initialAttendance,
  initialPayments,
  initialImportableStaff,
  shopName,
  currencySymbol,
}: WorkerSalaryManagerProps) {
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [activeTab, setActiveTab] = useState<"payroll" | "attendance" | "workers">("payroll");
  const [workers, setWorkers] = useState<WorkerProfile[]>(initialWorkers);
  const [attendance, setAttendance] = useState<WorkerAttendanceRecord[]>(initialAttendance);
  const [payments, setPayments] = useState<WorkerSalaryPayment[]>(initialPayments);
  const [importableStaff, setImportableStaff] = useState<ImportablePosStaff[]>(initialImportableStaff);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [sendingWaId, setSendingWaId] = useState<number | null>(null);

  // Add/Edit Worker Modal
  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<WorkerProfile | null>(null);
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wDesignation, setWDesignation] = useState("Chef / Pizza Maker");
  const [wSalaryType, setWSalaryType] = useState<"monthly" | "daily" | "weekly">("monthly");
  const [wBaseSalary, setWBaseSalary] = useState("");
  const [wWorkingDays, setWWorkingDays] = useState("30");
  const [wNotes, setWNotes] = useState("");
  const [wLinkedStaffId, setWLinkedStaffId] = useState<string | null>(null);

  // Salary / Advance / Bonus / Deduction Modal
  const [payModalWorker, setPayModalWorker] = useState<WorkerProfile | null>(null);
  const [payType, setPayType] = useState<"salary" | "advance" | "bonus" | "deduction">("salary");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "bank" | "jazzcash" | "easypaisa">("cash");
  const [payNote, setPayNote] = useState("");

  // Payment History Modal
  const [historyWorker, setHistoryWorker] = useState<WorkerProfile | null>(null);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleMonthChange = (nextMonth: string) => {
    setSelectedMonth(nextMonth);
    startTransition(async () => {
      const data = await getWorkerSalaryDashboard(nextMonth);
      if (data.error) {
        showToast("err", data.error);
        return;
      }
      setWorkers(data.workers);
      setAttendance(data.attendance);
      setPayments(data.payments);
      setImportableStaff(data.importableStaff);
    });
  };

  // Compute monthly payroll per worker
  const payrollRows = useMemo(() => {
    return workers.map((w) => {
      const wAtt = attendance.filter((a) => a.worker_id === w.id);
      let presentDays = 0;
      let halfDays = 0;
      let absentDays = 0;
      let leaveDays = 0;
      let lateDays = 0;

      for (const a of wAtt) {
        if (a.status === "present") presentDays++;
        else if (a.status === "half_day") halfDays++;
        else if (a.status === "absent") absentDays++;
        else if (a.status === "leave") leaveDays++;
        else if (a.status === "late") lateDays++;
      }

      const workDays = w.working_days_per_month || 30;
      let earned = w.base_salary;
      if (w.salary_type === "monthly") {
        const perDay = w.base_salary / workDays;
        earned = Math.max(0, w.base_salary - absentDays * perDay - halfDays * 0.5 * perDay);
      } else if (w.salary_type === "daily") {
        earned = (presentDays + lateDays + halfDays * 0.5) * w.base_salary;
      } else if (w.salary_type === "weekly") {
        const perDay = w.base_salary / 7;
        earned = (presentDays + lateDays + halfDays * 0.5) * perDay;
      }

      const wPay = payments.filter((p) => p.worker_id === w.id);
      let paid = 0;
      let advance = 0;
      let bonus = 0;
      let deduction = 0;
      for (const p of wPay) {
        if (p.entry_type === "salary") paid += p.amount;
        else if (p.entry_type === "advance") advance += p.amount;
        else if (p.entry_type === "bonus") bonus += p.amount;
        else if (p.entry_type === "deduction") deduction += p.amount;
      }

      const netPayable = earned + bonus - deduction - advance;
      const remaining = netPayable - paid;

      return {
        worker: w,
        presentDays,
        halfDays,
        absentDays,
        leaveDays,
        lateDays,
        earned,
        bonus,
        deduction,
        advance,
        paid,
        netPayable,
        remaining,
        payments: wPay,
      };
    });
  }, [workers, attendance, payments]);

  const kpis = useMemo(() => {
    const activeWorkers = workers.filter((w) => w.is_active).length;
    const todayAtt = attendance.filter((a) => a.attendance_date === selectedDate);
    const todayPresent = todayAtt.filter(
      (a) => a.status === "present" || a.status === "late" || a.status === "half_day"
    ).length;

    let totalEarned = 0;
    let totalAdvance = 0;
    let totalPaid = 0;
    let totalRemaining = 0;
    for (const r of payrollRows) {
      if (!r.worker.is_active && r.paid === 0 && r.advance === 0) continue;
      totalEarned += r.earned + r.bonus - r.deduction;
      totalAdvance += r.advance;
      totalPaid += r.paid;
      totalRemaining += Math.max(0, r.remaining);
    }
    return { activeWorkers, todayPresent, totalEarned, totalAdvance, totalPaid, totalRemaining };
  }, [workers, attendance, selectedDate, payrollRows]);

  const openAddWorker = (staffPreset?: ImportablePosStaff) => {
    setEditingWorker(null);
    setWName(staffPreset?.name || "");
    setWPhone("");
    setWDesignation(staffPreset ? staffPreset.role.toUpperCase() : "Chef / Pizza Maker");
    setWSalaryType("monthly");
    setWBaseSalary("");
    setWWorkingDays("30");
    setWNotes("");
    setWLinkedStaffId(staffPreset?.id || null);
    setWorkerModalOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const openEditWorker = (w: WorkerProfile) => {
    setEditingWorker(w);
    setWName(w.worker_name);
    setWPhone(w.worker_phone || "");
    setWDesignation(w.designation);
    setWSalaryType(w.salary_type);
    setWBaseSalary(String(w.base_salary));
    setWWorkingDays(String(w.working_days_per_month || 30));
    setWNotes(w.notes || "");
    setWLinkedStaffId(w.staff_id);
    setWorkerModalOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (editingWorker) {
        const res = await updateWorkerProfile({
          id: editingWorker.id,
          worker_name: wName,
          worker_phone: wPhone,
          designation: wDesignation,
          salary_type: wSalaryType,
          base_salary: Number(wBaseSalary) || 0,
          working_days_per_month: Number(wWorkingDays) || 30,
          is_active: editingWorker.is_active,
          notes: wNotes,
        });
        if (res.error || !res.worker) {
          showToast("err", res.error || "Update failed.");
          return;
        }
        setWorkers((prev) => prev.map((x) => (x.id === res.worker!.id ? res.worker! : x)));
        setWorkerModalOpen(false);
        showToast("ok", `${res.worker.worker_name} updated!`);
      } else {
        const res = await createWorkerProfile({
          worker_name: wName,
          worker_phone: wPhone,
          designation: wDesignation,
          salary_type: wSalaryType,
          base_salary: Number(wBaseSalary) || 0,
          working_days_per_month: Number(wWorkingDays) || 30,
          staff_id: wLinkedStaffId,
          notes: wNotes,
        });
        if (res.error || !res.worker) {
          showToast("err", res.error || "Failed to add worker.");
          return;
        }
        setWorkers((prev) => [...prev, res.worker!]);
        if (wLinkedStaffId) {
          setImportableStaff((prev) => prev.filter((s) => s.id !== wLinkedStaffId));
        }
        setWorkerModalOpen(false);
        showToast("ok", `${res.worker.worker_name} added to Worker Payroll!`);
      }
    });
  };

  const handleDeleteWorker = (w: WorkerProfile) => {
    if (!window.confirm(`Delete worker "${w.worker_name}" and their salary/attendance records?`)) return;
    startTransition(async () => {
      const res = await deleteWorkerProfile(w.id);
      if (!res.success) {
        showToast("err", res.error || "Delete failed.");
        return;
      }
      setWorkers((prev) => prev.filter((x) => x.id !== w.id));
      showToast("ok", `${w.worker_name} removed.`);
    });
  };

  const handleSetAttendance = (
    workerId: number,
    status: "present" | "half_day" | "absent" | "leave" | "late"
  ) => {
    startTransition(async () => {
      const res = await markWorkerAttendance({
        worker_id: workerId,
        attendance_date: selectedDate,
        status,
      });
      if (res.error || !res.record) {
        showToast("err", res.error || "Attendance failed.");
        return;
      }
      setAttendance((prev) => {
        const filtered = prev.filter(
          (a) => !(a.worker_id === workerId && a.attendance_date === selectedDate)
        );
        return [res.record!, ...filtered];
      });
    });
  };

  const handleMarkAllPresent = () => {
    startTransition(async () => {
      const res = await markAllWorkersPresent(selectedDate);
      if (res.error) {
        showToast("err", res.error);
        return;
      }
      setAttendance((prev) => {
        const filtered = prev.filter((a) => a.attendance_date !== selectedDate);
        return [...res.records, ...filtered];
      });
      showToast("ok", `All active workers marked Present for ${selectedDate}!`);
    });
  };

  const openPayModal = (
    w: WorkerProfile,
    type: "salary" | "advance" | "bonus" | "deduction",
    suggestedAmount?: number
  ) => {
    setWorkerModalOpen(false);
    setHistoryWorker(null);
    setPayModalWorker(w);
    setPayType(type);
    setPayAmount(suggestedAmount && suggestedAmount > 0 ? String(Math.round(suggestedAmount)) : "");
    setPayMethod("cash");
    setPayNote("");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalWorker) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      showToast("err", "Enter a valid amount greater than 0.");
      return;
    }

    startTransition(async () => {
      const res = await addWorkerSalaryEntry({
        worker_id: payModalWorker.id,
        salary_month: selectedMonth,
        entry_type: payType,
        amount: amt,
        payment_method: payMethod,
        note: payNote,
      });
      if (res.error || !res.payment) {
        showToast("err", res.error || "Failed to record entry.");
        return;
      }
      setPayments((prev) => [res.payment!, ...prev]);
      setPayModalWorker(null);
      showToast(
        "ok",
        `Recorded ${payType.toUpperCase()} (${currencySymbol}${amt.toLocaleString()}) for ${payModalWorker.worker_name}`
      );
    });
  };

  const handleDeletePayment = (p: WorkerSalaryPayment) => {
    if (!window.confirm(`Delete this ${p.entry_type} entry of ${currencySymbol}${p.amount}?`)) return;
    startTransition(async () => {
      const res = await deleteWorkerSalaryEntry(p.id);
      if (!res.success) {
        showToast("err", res.error || "Delete failed.");
        return;
      }
      setPayments((prev) => prev.filter((x) => x.id !== p.id));
      showToast("ok", "Salary entry deleted.");
    });
  };

  const handleWhatsAppSlip = async (row: (typeof payrollRows)[number]) => {
    setSendingWaId(row.worker.id);
    const res = await sendWorkerSalaryWhatsAppSlip({
      workerId: row.worker.id,
      month: selectedMonth,
      currencySymbol,
      summary: {
        baseSalary: row.worker.base_salary,
        earned: row.earned,
        presentDays: row.presentDays + row.lateDays,
        halfDays: row.halfDays,
        absentDays: row.absentDays,
        bonus: row.bonus,
        deduction: row.deduction,
        advance: row.advance,
        paid: row.paid,
        remaining: row.remaining,
      },
    });
    setSendingWaId(null);
    if (res.success) {
      showToast("ok", `Salary slip sent on WhatsApp to ${row.worker.worker_name}!`);
    } else if (res.waMeUrl) {
      showToast("err", `${res.error} — Opening WhatsApp Web...`);
      window.open(res.waMeUrl, "_blank", "noopener,noreferrer");
    } else {
      showToast("err", res.error || "Could not send WhatsApp slip.");
    }
  };

  const handlePrintSlip = (row: (typeof payrollRows)[number]) => {
    const win = window.open("", "_blank", "width=640,height=820");
    if (!win) return;
    const payRowsHtml = row.payments
      .map(
        (p) => `<tr>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;">${new Date(p.paid_at).toLocaleDateString("en-PK")}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-transform:uppercase;font-weight:700;">${p.entry_type}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;">${p.note || p.payment_method}</td>
          <td style="padding:7px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${currencySymbol}${p.amount.toLocaleString()}</td>
        </tr>`
      )
      .join("");

    win.document.write(`<!doctype html><html><head><title>Salary Slip - ${row.worker.worker_name}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:28px;color:#0f172a;">
        <div style="border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px;display:flex;justify-content:space-between;">
          <div>
            <h1 style="margin:0;font-size:21px;">${shopName} — Worker Salary Slip</h1>
            <p style="margin:4px 0 0;font-size:13px;color:#475569;"><b>${row.worker.worker_name}</b> (${row.worker.designation}) ${row.worker.worker_phone ? "• " + row.worker.worker_phone : ""}</p>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px;color:#64748b;">Payroll Month</div>
            <div style="font-size:18px;font-weight:900;">${selectedMonth}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;font-size:13px;">
          <div style="background:#f8fafc;padding:10px;border:1px solid #cbd5e1;border-radius:6px;">
            <div>Base Salary (${row.worker.salary_type}): <b>${currencySymbol}${row.worker.base_salary.toLocaleString()}</b></div>
            <div>Attendance: <b>P:${row.presentDays + row.lateDays} | Half:${row.halfDays} | Absent:${row.absentDays}</b></div>
            <div>Earned Salary: <b>${currencySymbol}${Math.round(row.earned).toLocaleString()}</b></div>
          </div>
          <div style="background:#f8fafc;padding:10px;border:1px solid #cbd5e1;border-radius:6px;">
            <div>Bonus: <b style="color:#15803d;">+${currencySymbol}${row.bonus.toLocaleString()}</b> | Cut: <b style="color:#dc2626;">-${currencySymbol}${row.deduction.toLocaleString()}</b></div>
            <div>Advance (Peshgi): <b>${currencySymbol}${row.advance.toLocaleString()}</b> | Paid: <b>${currencySymbol}${row.paid.toLocaleString()}</b></div>
            <div style="font-size:15px;margin-top:4px;">Remaining Payable: <b style="color:#059669;">${currencySymbol}${Math.round(row.remaining).toLocaleString()}</b></div>
          </div>
        </div>
        <h3 style="font-size:13px;margin:0 0 8px;">Transactions (${selectedMonth})</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead><tr style="background:#f1f5f9;"><th style="text-align:left;padding:7px;">Date</th><th style="text-align:left;padding:7px;">Type</th><th style="text-align:left;padding:7px;">Note</th><th style="text-align:right;padding:7px;">Amount</th></tr></thead>
          <tbody>${payRowsHtml || '<tr><td colspan="4" style="padding:14px;text-align:center;">No payments recorded this month.</td></tr>'}</tbody>
        </table>
        <div style="margin-top:40px;display:flex;justify-content:space-between;font-size:12px;color:#475569;">
          <div>Employer Signature: ____________________</div>
          <div>Worker Signature: ____________________</div>
        </div>
        <script>window.onload = function(){ window.print(); }</script>
      </body></html>`);
    win.document.close();
  };

  return (
    <div style={{ width: "100%", paddingBottom: "80px" }}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            zIndex: 9999,
            background: toast.type === "ok" ? "#0f172a" : "#dc2626",
            color: "#ffffff",
            padding: "12px 18px",
            borderRadius: "6px",
            fontSize: "13px",
            fontWeight: 700,
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {toast.type === "ok" ? <Check size={16} className="text-emerald-400" /> : <AlertTriangle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "6px",
              background: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Briefcase size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
              Worker Salary &amp; Attendance
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
              {shopName} &bull; Monthly/Daily Payroll, Attendance, Peshgi (Advances) &amp; WhatsApp Slips
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", padding: "6px 10px" }}>
            <Calendar size={14} className="text-emerald-600" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              style={{ border: "none", fontSize: "13px", fontWeight: 800, color: "#0f172a", outline: "none" }}
            />
          </div>

          <button
            type="button"
            onClick={() => (workerModalOpen ? setWorkerModalOpen(false) : openAddWorker())}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 16px",
              borderRadius: "5px",
              background: workerModalOpen
                ? "#475569"
                : "linear-gradient(135deg, #059669 0%, #047857 100%)",
              color: "#ffffff",
              border: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 3px 10px rgba(5, 150, 105, 0.3)",
            }}
          >
            {workerModalOpen ? <X size={16} /> : <Plus size={16} />}
            <span>{workerModalOpen ? "Close Form" : "Add Worker"}</span>
          </button>
        </div>
      </div>

      {/* Inline Add / Edit Worker Form (Inside Page) */}
      {workerModalOpen && (
        <div
          id="worker-inline-form"
          style={{
            background: "#ffffff",
            border: "2px solid #10b981",
            borderRadius: "6px",
            padding: "20px",
            marginBottom: "18px",
            boxShadow: "0 6px 20px rgba(5, 150, 105, 0.1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid #e2e8f0", paddingBottom: "10px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                {editingWorker ? `Edit Worker: ${editingWorker.worker_name}` : "Add New Worker to Payroll"}
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
                Set worker name, role, WhatsApp number, and monthly/daily salary rate.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWorkerModalOpen(false)}
              style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "5px", cursor: "pointer", color: "#475569", padding: "5px" }}
              title="Close Form"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSaveWorker} style={{ display: "grid", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Worker Name *</label>
                <input required value={wName} onChange={(e) => setWName(e.target.value)} placeholder="e.g. Bilal Ahmed" style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>WhatsApp Phone</label>
                <input value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="03XX-XXXXXXX" style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Role / Designation *</label>
                <input required value={wDesignation} onChange={(e) => setWDesignation(e.target.value)} placeholder="Chef / Rider / Helper" style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Salary Type</label>
                <select value={wSalaryType} onChange={(e) => setWSalaryType(e.target.value as any)} style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px", background: "#ffffff" }}>
                  <option value="monthly">Monthly</option>
                  <option value="daily">Daily Wage</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Base Salary ({currencySymbol.trim()}) *</label>
                <input required type="number" min="0" value={wBaseSalary} onChange={(e) => setWBaseSalary(e.target.value)} placeholder="35000" style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px", fontWeight: 800 }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Working Days / Month</label>
                <input type="number" min="1" max="31" value={wWorkingDays} onChange={(e) => setWWorkingDays(e.target.value)} style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Notes (CNIC / Shift)</label>
                <input value={wNotes} onChange={(e) => setWNotes(e.target.value)} placeholder="Optional notes..." style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button type="button" onClick={() => setWorkerModalOpen(false)} style={{ padding: "9px 15px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#f8fafc", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
              <button type="submit" disabled={isPending} style={{ padding: "9px 20px", borderRadius: "5px", border: "none", background: "#059669", color: "#ffffff", fontSize: "13px", fontWeight: 800, cursor: "pointer" }}>
                {isPending ? "Saving..." : editingWorker ? "Update Worker" : "Save Worker"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Pay Salary / Advance / Bonus / Deduction Panel (Inside Page) */}
      {payModalWorker && (
        <div
          style={{
            background: "#ffffff",
            border: "2px solid #059669",
            borderRadius: "6px",
            padding: "20px",
            marginBottom: "18px",
            boxShadow: "0 6px 20px rgba(5, 150, 105, 0.1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid #e2e8f0", paddingBottom: "10px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                Record Payment — {payModalWorker.worker_name}
              </h2>
              <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>Month: {selectedMonth}</div>
            </div>
            <button
              type="button"
              onClick={() => setPayModalWorker(null)}
              style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "5px", cursor: "pointer", color: "#475569", padding: "5px" }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "8px", marginBottom: "14px" }}>
            {(
              [
                { id: "salary", label: "Pay Salary", color: "#059669", bg: "#ecfdf5" },
                { id: "advance", label: "Advance (Peshgi)", color: "#b45309", bg: "#fffbeb" },
                { id: "bonus", label: "+ Bonus", color: "#2563eb", bg: "#eff6ff" },
                { id: "deduction", label: "- Deduction / Cut", color: "#dc2626", bg: "#fef2f2" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPayType(t.id)}
                style={{
                  padding: "8px",
                  borderRadius: "5px",
                  border: payType === t.id ? `2px solid ${t.color}` : "1px solid #cbd5e1",
                  background: payType === t.id ? t.bg : "#ffffff",
                  color: payType === t.id ? t.color : "#475569",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSavePayment} style={{ display: "grid", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Amount ({currencySymbol.trim()}) *</label>
                <input required type="number" min="1" step="any" autoFocus value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="e.g. 5000" style={{ width: "100%", padding: "9px 12px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "15px", fontWeight: 800 }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Payment Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as any)} style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px", background: "#ffffff" }}>
                  <option value="cash">Cash</option>
                  <option value="jazzcash">JazzCash</option>
                  <option value="easypaisa">EasyPaisa</option>
                  <option value="bank">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>Note</label>
                <input value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="Optional note..." style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }} />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button type="button" onClick={() => setPayModalWorker(null)} style={{ padding: "9px 16px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#f8fafc", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>
                Cancel
              </button>
              <button type="submit" disabled={isPending} style={{ padding: "9px 20px", borderRadius: "5px", border: "none", background: "#059669", color: "#ffffff", fontSize: "13px", fontWeight: 800, cursor: "pointer" }}>
                {isPending ? "Saving..." : "Record Entry"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Entries History Panel (Inside Page) */}
      {historyWorker && (
        <div
          style={{
            background: "#ffffff",
            border: "2px solid #0f172a",
            borderRadius: "6px",
            marginBottom: "18px",
            overflow: "hidden",
            boxShadow: "0 6px 20px rgba(15, 23, 42, 0.08)",
          }}
        >
          <div style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
              {historyWorker.worker_name} — Salary &amp; Advance Entries ({selectedMonth})
            </h2>
            <button
              type="button"
              onClick={() => setHistoryWorker(null)}
              style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", cursor: "pointer", color: "#475569", padding: "5px" }}
            >
              <X size={16} />
            </button>
          </div>
          <div style={{ padding: "14px 18px", maxHeight: "360px", overflowY: "auto", display: "grid", gap: "8px" }}>
            {payments.filter((p) => p.worker_id === historyWorker.id).length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px", color: "#64748b", fontSize: "13px" }}>
                No salary, advance, or bonus entries in {selectedMonth}.
              </div>
            ) : (
              payments
                .filter((p) => p.worker_id === historyWorker.id)
                .map((p) => (
                  <div key={p.id} style={{ border: "1px solid #e2e8f0", borderRadius: "5px", padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", padding: "2px 6px", borderRadius: "4px", background: "#f1f5f9", marginRight: "8px" }}>
                        {p.entry_type}
                      </span>
                      <span style={{ fontSize: "12.5px", fontWeight: 700 }}>{p.note || p.payment_method.toUpperCase()}</span>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>
                        {new Date(p.paid_at).toLocaleString("en-PK")} &bull; By {p.paid_by}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontSize: "14px", fontWeight: 900 }}>
                        {currencySymbol}
                        {p.amount.toLocaleString()}
                      </span>
                      <button type="button" onClick={() => handleDeletePayment(p)} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", padding: "15px" }}>
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
            Active Workers
          </div>
          <div style={{ fontSize: "23px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {kpis.activeWorkers}
          </div>
          <div style={{ fontSize: "11px", color: "#059669", fontWeight: 700, marginTop: "2px" }}>
            Present on {selectedDate}: {kpis.todayPresent}
          </div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", padding: "15px" }}>
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
            Month Earned ({selectedMonth})
          </div>
          <div style={{ fontSize: "23px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {currencySymbol}
            {Math.round(kpis.totalEarned).toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>After attendance &amp; bonuses</div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #fde68a", borderRadius: "5px", padding: "15px" }}>
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#b45309", textTransform: "uppercase" }}>
            Advances (Peshgi) + Paid
          </div>
          <div style={{ fontSize: "23px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {currencySymbol}
            {Math.round(kpis.totalAdvance + kpis.totalPaid).toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            Peshgi: {currencySymbol}
            {kpis.totalAdvance.toLocaleString()} &bull; Paid: {currencySymbol}
            {kpis.totalPaid.toLocaleString()}
          </div>
        </div>

        <div style={{ background: "#ffffff", border: "1px solid #bbf7d0", borderRadius: "5px", padding: "15px" }}>
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#059669", textTransform: "uppercase" }}>
            Net Remaining Payable
          </div>
          <div style={{ fontSize: "23px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>
            {currencySymbol}
            {Math.round(kpis.totalRemaining).toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>Balance due to workers</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
        {(
          [
            { id: "payroll", label: "Monthly Salary Sheet", icon: Coins },
            { id: "attendance", label: "Daily Attendance", icon: CheckCircle2 },
            { id: "workers", label: `Workers Directory (${workers.length})`, icon: Users },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                padding: "9px 15px",
                borderRadius: "5px",
                border: active ? "1px solid #059669" : "1px solid #cbd5e1",
                background: active ? "#059669" : "#ffffff",
                color: active ? "#ffffff" : "#334155",
                fontSize: "12.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PAYROLL / SALARY SHEET */}
      {activeTab === "payroll" && (
        <div style={{ display: "grid", gap: "10px" }}>
          {payrollRows.length === 0 ? (
            <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", padding: "46px 20px", textAlign: "center" }}>
              <Briefcase size={34} style={{ margin: "0 auto 10px", color: "#94a3b8" }} />
              <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>No Workers Added Yet</div>
              <p style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px" }}>
                Click &quot;Add Worker&quot; or import existing POS staff from the Workers Directory tab.
              </p>
            </div>
          ) : (
            payrollRows.map((row) => (
              <div
                key={row.worker.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "5px",
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "15px", fontWeight: 900, color: "#0f172a" }}>
                        {row.worker.worker_name}
                      </span>
                      <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 7px", borderRadius: "4px", background: "#f1f5f9", color: "#334155" }}>
                        {row.worker.designation}
                      </span>
                      <span style={{ fontSize: "10.5px", fontWeight: 800, padding: "2px 7px", borderRadius: "4px", background: "#ecfdf5", color: "#047857", textTransform: "uppercase" }}>
                        {row.worker.salary_type}: {currencySymbol}
                        {row.worker.base_salary.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "4px" }}>
                      Attendance ({selectedMonth}):{" "}
                      <b style={{ color: "#15803d" }}>P: {row.presentDays + row.lateDays}</b> &bull;{" "}
                      <b style={{ color: "#b45309" }}>Half: {row.halfDays}</b> &bull;{" "}
                      <b style={{ color: "#dc2626" }}>Absent: {row.absentDays}</b> &bull;{" "}
                      <span>Leave: {row.leaveDays}</span>
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>REMAINING PAYABLE</div>
                    <div
                      style={{
                        fontSize: "20px",
                        fontWeight: 900,
                        color: row.remaining > 0 ? "#059669" : row.remaining < 0 ? "#dc2626" : "#475569",
                      }}
                    >
                      {currencySymbol}
                      {Math.round(row.remaining).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Breakdown Bar */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                    gap: "8px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "5px",
                    padding: "8px 10px",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b" }}>Earned:</span>{" "}
                    <b>
                      {currencySymbol}
                      {Math.round(row.earned).toLocaleString()}
                    </b>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Bonus:</span>{" "}
                    <b style={{ color: "#15803d" }}>
                      +{currencySymbol}
                      {row.bonus.toLocaleString()}
                    </b>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Cut:</span>{" "}
                    <b style={{ color: "#dc2626" }}>
                      -{currencySymbol}
                      {row.deduction.toLocaleString()}
                    </b>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Peshgi:</span>{" "}
                    <b style={{ color: "#b45309" }}>
                      -{currencySymbol}
                      {row.advance.toLocaleString()}
                    </b>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Paid:</span>{" "}
                    <b style={{ color: "#0369a1" }}>
                      {currencySymbol}
                      {row.paid.toLocaleString()}
                    </b>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => openPayModal(row.worker, "salary", row.remaining)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "5px",
                      border: "none",
                      background: "#059669",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Pay Salary
                  </button>
                  <button
                    type="button"
                    onClick={() => openPayModal(row.worker, "advance")}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "5px",
                      border: "1px solid #fcd34d",
                      background: "#fffbeb",
                      color: "#b45309",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    + Peshgi / Advance
                  </button>
                  <button
                    type="button"
                    onClick={() => openPayModal(row.worker, "bonus")}
                    style={{
                      padding: "6px 11px",
                      borderRadius: "5px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      color: "#334155",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Bonus / Cut
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkerModalOpen(false);
                      setPayModalWorker(null);
                      setHistoryWorker(row.worker);
                      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 11px",
                      borderRadius: "5px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <History size={13} /> Entries ({row.payments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintSlip(row)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 11px",
                      borderRadius: "5px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Printer size={13} /> Print Slip
                  </button>
                  <button
                    type="button"
                    disabled={sendingWaId === row.worker.id}
                    onClick={() => handleWhatsAppSlip(row)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "6px 11px",
                      borderRadius: "5px",
                      border: "none",
                      background: "#25d366",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                      opacity: sendingWaId === row.worker.id ? 0.65 : 1,
                    }}
                  >
                    <MessageSquare size={13} />
                    <span>{sendingWaId === row.worker.id ? "Sending..." : "WhatsApp Slip"}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: DAILY ATTENDANCE */}
      {activeTab === "attendance" && (
        <div style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "5px", padding: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <label style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>Attendance Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  const dt = e.target.value;
                  setSelectedDate(dt);
                  if (dt && dt.slice(0, 7) !== selectedMonth) {
                    handleMonthChange(dt.slice(0, 7));
                  }
                }}
                style={{ padding: "7px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px", fontWeight: 700 }}
              />
            </div>

            <button
              type="button"
              disabled={isPending || workers.length === 0}
              onClick={handleMarkAllPresent}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "5px",
                border: "none",
                background: "#15803d",
                color: "#ffffff",
                fontSize: "12.5px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Check size={15} /> Mark All Present
            </button>
          </div>

          <div style={{ display: "grid", gap: "8px" }}>
            {workers
              .filter((w) => w.is_active)
              .map((w) => {
                const rec = attendance.find(
                  (a) => a.worker_id === w.id && a.attendance_date === selectedDate
                );
                return (
                  <div
                    key={w.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "5px",
                      padding: "10px 12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{w.worker_name}</div>
                      <div style={{ fontSize: "11.5px", color: "#64748b" }}>{w.designation}</div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {ATTENDANCE_STATUSES.map((st) => {
                        const active = rec?.status === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isPending}
                            onClick={() => handleSetAttendance(w.id, st.id)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "5px",
                              border: active ? `2px solid ${st.color}` : "1px solid #cbd5e1",
                              background: active ? st.bg : "#f8fafc",
                              color: active ? st.color : "#475569",
                              fontSize: "12px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: WORKERS DIRECTORY + IMPORT FROM POS STAFF */}
      {activeTab === "workers" && (
        <div style={{ display: "grid", gap: "14px" }}>
          {importableStaff.length > 0 && (
            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "5px", padding: "14px 16px" }}>
              <div style={{ fontSize: "13px", fontWeight: 800, color: "#1e40af", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                <UserPlus size={16} /> Quick Import from Existing POS Staff
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {importableStaff.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => openAddWorker(s)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "5px",
                      border: "1px solid #93c5fd",
                      background: "#ffffff",
                      color: "#1d4ed8",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    + {s.name} ({s.role})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "grid", gap: "8px" }}>
            {workers.map((w) => (
              <div
                key={w.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "5px",
                  padding: "12px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#0f172a" }}>
                    {w.worker_name}{" "}
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>({w.designation})</span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                    {w.worker_phone || "No phone"} &bull; {w.salary_type.toUpperCase()}:{" "}
                    <b>
                      {currencySymbol}
                      {w.base_salary.toLocaleString()}
                    </b>{" "}
                    ({w.working_days_per_month} days/mo)
                  </div>
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => openEditWorker(w)}
                    style={{ padding: "7px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#f8fafc", fontSize: "12px", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "4px" }}
                  >
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteWorker(w)}
                    style={{ padding: "7px 10px", borderRadius: "5px", border: "1px solid #fecdd3", background: "#fff1f2", color: "#e11d48", cursor: "pointer" }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
