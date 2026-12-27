"use client";

import { useState, useMemo, useTransition } from "react";
import {
  KhataAccount,
  KhataTransaction,
  createKhataAccount,
  updateKhataAccount,
  deleteKhataAccount,
  addKhataTransaction,
  deleteKhataTransaction,
  getKhataAccountLedger,
  sendKhataWhatsAppStatement,
} from "@/lib/khata-actions";
import {
  Plus,
  Search,
  MessageSquare,
  FileText,
  ArrowUpRight,
  Trash2,
  Edit2,
  X,
  Check,
  Printer,
  Phone,
  Users,
  AlertTriangle,
} from "lucide-react";

const Wallet = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
  </svg>
);

const ArrowDownLeft = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 7 7 17" />
    <path d="M17 17H7V7" />
  </svg>
);

interface KhataManagerProps {
  initialAccounts: KhataAccount[];
  initialMonthCollections: number;
  initialMonthUdhaar: number;
  shopName: string;
  currencySymbol: string;
}

const CUSTOMER_TYPES = [
  { value: "regular", label: "Regular Customer", bg: "#f1f5f9", color: "#334155" },
  { value: "office", label: "Office / Shop", bg: "#eff6ff", color: "#1d4ed8" },
  { value: "corporate", label: "Corporate / School", bg: "#f3e8ff", color: "#7e22ce" },
  { value: "vip", label: "VIP Member", bg: "#fef3c7", color: "#b45309" },
] as const;

export default function KhataManager({
  initialAccounts,
  initialMonthCollections,
  initialMonthUdhaar,
  shopName,
  currencySymbol,
}: KhataManagerProps) {
  const [accounts, setAccounts] = useState<KhataAccount[]>(initialAccounts);
  const [monthCollections, setMonthCollections] = useState(initialMonthCollections);
  const [monthUdhaar, setMonthUdhaar] = useState(initialMonthUdhaar);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "due" | "advance" | "clear">("all");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Add/Edit Account Modal
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<KhataAccount | null>(null);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formType, setFormType] = useState<"regular" | "corporate" | "office" | "vip">("regular");
  const [formCreditLimit, setFormCreditLimit] = useState("0");
  const [formOpeningBal, setFormOpeningBal] = useState("0");
  const [formNotes, setFormNotes] = useState("");

  // Quick Entry Modal (+ Udhaar / + Payment / + Advance)
  const [txModalAccount, setTxModalAccount] = useState<KhataAccount | null>(null);
  const [txType, setTxType] = useState<"udhaar" | "payment" | "advance">("udhaar");
  const [txAmount, setTxAmount] = useState("");
  const [txMethod, setTxMethod] = useState<"cash" | "online" | "bank" | "jazzcash" | "easypaisa" | "credit">("credit");
  const [txOrderRef, setTxOrderRef] = useState("");
  const [txNote, setTxNote] = useState("");

  // Ledger Drawer/Modal
  const [ledgerAccount, setLedgerAccount] = useState<KhataAccount | null>(null);
  const [ledgerRows, setLedgerRows] = useState<KhataTransaction[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [sendingWaId, setSendingWaId] = useState<number | null>(null);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const stats = useMemo(() => {
    let totalDue = 0;
    let totalAdvance = 0;
    let dueCount = 0;
    for (const a of accounts) {
      if (a.current_balance > 0) {
        totalDue += a.current_balance;
        dueCount++;
      } else if (a.current_balance < 0) {
        totalAdvance += Math.abs(a.current_balance);
      }
    }
    return { totalDue, totalAdvance, dueCount };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (filter === "due" && a.current_balance <= 0) return false;
      if (filter === "advance" && a.current_balance >= 0) return false;
      if (filter === "clear" && a.current_balance !== 0) return false;
      if (!q) return true;
      return (
        a.customer_name.toLowerCase().includes(q) ||
        a.customer_phone.toLowerCase().includes(q) ||
        (a.notes || "").toLowerCase().includes(q)
      );
    });
  }, [accounts, search, filter]);

  const openCreateAccount = () => {
    setEditingAccount(null);
    setFormName("");
    setFormPhone("");
    setFormType("regular");
    setFormCreditLimit("0");
    setFormOpeningBal("0");
    setFormNotes("");
    setAccountModalOpen(true);
  };

  const openEditAccount = (acc: KhataAccount) => {
    setEditingAccount(acc);
    setFormName(acc.customer_name);
    setFormPhone(acc.customer_phone);
    setFormType(acc.customer_type);
    setFormCreditLimit(String(acc.credit_limit || 0));
    setFormOpeningBal("0");
    setFormNotes(acc.notes || "");
    setAccountModalOpen(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      if (editingAccount) {
        const res = await updateKhataAccount({
          id: editingAccount.id,
          customer_name: formName,
          customer_phone: formPhone,
          customer_type: formType,
          credit_limit: Number(formCreditLimit) || 0,
          notes: formNotes,
        });
        if (res.error || !res.account) {
          showToast("err", res.error || "Failed to update account.");
          return;
        }
        setAccounts((prev) => prev.map((a) => (a.id === res.account!.id ? res.account! : a)));
        setAccountModalOpen(false);
        showToast("ok", "Khata customer updated!");
      } else {
        const res = await createKhataAccount({
          customer_name: formName,
          customer_phone: formPhone,
          customer_type: formType,
          credit_limit: Number(formCreditLimit) || 0,
          opening_balance: Number(formOpeningBal) || 0,
          notes: formNotes,
        });
        if (res.error || !res.account) {
          showToast("err", res.error || "Failed to create khata account.");
          return;
        }
        setAccounts((prev) => [res.account!, ...prev]);
        setAccountModalOpen(false);
        showToast("ok", `${res.account.customer_name} added to Digital Khata!`);
      }
    });
  };

  const openTxModal = (acc: KhataAccount, type: "udhaar" | "payment" | "advance") => {
    setTxModalAccount(acc);
    setTxType(type);
    setTxAmount("");
    setTxMethod(type === "udhaar" ? "credit" : "cash");
    setTxOrderRef("");
    setTxNote("");
  };

  const handleRecordTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txModalAccount) return;
    const amt = Number(txAmount);
    if (!amt || amt <= 0) {
      showToast("err", "Enter a valid amount greater than 0.");
      return;
    }

    startTransition(async () => {
      const res = await addKhataTransaction({
        account_id: txModalAccount.id,
        entry_type: txType,
        amount: amt,
        payment_method: txMethod,
        order_reference: txOrderRef,
        note: txNote,
      });

      if (res.error || res.newBalance === null) {
        showToast("err", res.error || "Failed to record entry.");
        return;
      }

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === txModalAccount.id
            ? { ...a, current_balance: res.newBalance!, updated_at: new Date().toISOString() }
            : a
        )
      );
      if (txType === "udhaar") {
        setMonthUdhaar((v) => v + amt);
      } else {
        setMonthCollections((v) => v + amt);
      }

      if (ledgerAccount?.id === txModalAccount.id && res.transaction) {
        setLedgerRows((prev) => [res.transaction!, ...prev]);
        setLedgerAccount((prev) => (prev ? { ...prev, current_balance: res.newBalance! } : null));
      }

      setTxModalAccount(null);
      showToast(
        "ok",
        txType === "udhaar"
          ? `Added ${currencySymbol}${amt.toLocaleString()} Udhaar to ${txModalAccount.customer_name}`
          : `Received ${currencySymbol}${amt.toLocaleString()} from ${txModalAccount.customer_name}`
      );
    });
  };

  const openLedger = async (acc: KhataAccount) => {
    setLedgerAccount(acc);
    setLedgerLoading(true);
    setLedgerRows([]);
    const res = await getKhataAccountLedger(acc.id);
    setLedgerLoading(false);
    if (res.error) {
      showToast("err", res.error);
    } else {
      setLedgerRows(res.transactions);
    }
  };

  const handleDeleteTx = (tx: KhataTransaction) => {
    if (!ledgerAccount) return;
    if (!window.confirm(`Delete this ${tx.entry_type} entry of ${currencySymbol}${tx.amount}?`)) return;
    startTransition(async () => {
      const res = await deleteKhataTransaction(tx.id, ledgerAccount.id);
      if (res.error || res.newBalance === null) {
        showToast("err", res.error || "Could not delete entry.");
        return;
      }
      setAccounts((prev) =>
        prev.map((a) => (a.id === ledgerAccount.id ? { ...a, current_balance: res.newBalance! } : a))
      );
      setLedgerAccount((prev) => (prev ? { ...prev, current_balance: res.newBalance! } : null));
      const refreshed = await getKhataAccountLedger(ledgerAccount.id);
      setLedgerRows(refreshed.transactions);
      showToast("ok", "Entry deleted & balance recalculated.");
    });
  };

  const handleDeleteAccount = (acc: KhataAccount) => {
    if (
      !window.confirm(
        `Delete Khata account for "${acc.customer_name}" and ALL its transaction history?`
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteKhataAccount(acc.id);
      if (!res.success) {
        showToast("err", res.error || "Delete failed.");
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.id !== acc.id));
      if (ledgerAccount?.id === acc.id) setLedgerAccount(null);
      showToast("ok", `${acc.customer_name} removed from Khata.`);
    });
  };

  const handleSendWhatsApp = async (acc: KhataAccount) => {
    setSendingWaId(acc.id);
    const res = await sendKhataWhatsAppStatement(acc.id, currencySymbol);
    setSendingWaId(null);
    if (res.success) {
      showToast("ok", `WhatsApp Khata statement sent directly to ${acc.customer_name}!`);
    } else if (res.waMeUrl) {
      showToast("err", `${res.error} — Opening WhatsApp Web fallback...`);
      window.open(res.waMeUrl, "_blank", "noopener,noreferrer");
    } else {
      showToast("err", res.error || "Could not send WhatsApp statement.");
    }
  };

  const handlePrintLedger = () => {
    if (!ledgerAccount) return;
    const win = window.open("", "_blank", "width=720,height=900");
    if (!win) return;
    const rowsHtml = ledgerRows
      .map(
        (t) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${new Date(t.created_at).toLocaleString("en-PK")}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-transform:uppercase;font-weight:700;">${t.entry_type}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${t.note || t.order_reference || "-"} (${t.payment_method})</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:${
          t.entry_type === "udhaar" ? "#dc2626" : "#16a34a"
        };">${t.entry_type === "udhaar" ? "+" : "-"}${currencySymbol}${t.amount.toLocaleString()}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${currencySymbol}${t.balance_after.toLocaleString()}</td>
      </tr>`
      )
      .join("");

    win.document.write(`<!doctype html><html><head><title>Khata Statement - ${ledgerAccount.customer_name}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:28px;color:#0f172a;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
          <div>
            <h1 style="margin:0;font-size:22px;">${shopName} — Digital Khata Statement</h1>
            <p style="margin:4px 0 0;color:#475569;font-size:13px;">Customer: <b>${ledgerAccount.customer_name}</b> (${ledgerAccount.customer_phone})</p>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px;color:#64748b;">Current Balance</div>
            <div style="font-size:22px;font-weight:900;color:${ledgerAccount.current_balance > 0 ? "#dc2626" : "#16a34a"};">
              ${ledgerAccount.current_balance > 0 ? `Due ${currencySymbol}${ledgerAccount.current_balance.toLocaleString()}` : ledgerAccount.current_balance < 0 ? `Credit ${currencySymbol}${Math.abs(ledgerAccount.current_balance).toLocaleString()}` : "Settled (0)"}
            </div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="text-align:left;padding:8px;">Date</th>
              <th style="text-align:left;padding:8px;">Type</th>
              <th style="text-align:left;padding:8px;">Details</th>
              <th style="text-align:right;padding:8px;">Amount</th>
              <th style="text-align:right;padding:8px;">Balance</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="5" style="padding:16px;text-align:center;">No entries yet.</td></tr>'}</tbody>
        </table>
        <script>window.onload = function(){ window.print(); }</script>
      </body></html>`);
    win.document.close();
  };

  return (
    <div style={{ width: "100%", paddingBottom: "80px" }}>
      {/* Toast Notification */}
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
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "6px",
                background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Wallet size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
                Customer Digital Khata
              </h1>
              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
                {shopName} &bull; Monthly Udhaar, Prepaid Wallets &amp; 1-Click WhatsApp Bill Reminders
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (accountModalOpen ? setAccountModalOpen(false) : openCreateAccount())}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "7px",
            padding: "10px 18px",
            borderRadius: "5px",
            background: accountModalOpen
              ? "#475569"
              : "linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)",
            color: "#ffffff",
            border: "none",
            fontSize: "13px",
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 3px 10px rgba(79, 70, 229, 0.3)",
          }}
        >
          {accountModalOpen ? <X size={16} /> : <Plus size={16} />}
          <span>{accountModalOpen ? "Close Form" : "Add Khata Customer"}</span>
        </button>
      </div>

      {/* Inline Add / Edit Customer Form (Inside Page) */}
      {accountModalOpen && (
        <div
          id="khata-inline-form"
          style={{
            background: "#ffffff",
            border: "2px solid #6366f1",
            borderRadius: "6px",
            padding: "20px",
            marginBottom: "18px",
            boxShadow: "0 6px 20px rgba(79, 70, 229, 0.1)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid #e2e8f0", paddingBottom: "10px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                {editingAccount ? `Edit Khata Customer: ${editingAccount.customer_name}` : "New Regular / Office Khata Customer"}
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
                Enter customer details below to open their digital udhaar or prepaid wallet account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAccountModalOpen(false)}
              style={{ background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: "5px", cursor: "pointer", color: "#475569", padding: "5px" }}
              title="Close Form"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSaveAccount} style={{ display: "grid", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                  Customer / Office Name *
                </label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Umar Mobile Shop / Ali Raza"
                  style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                  WhatsApp Phone *
                </label>
                <input
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                  Account Type
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as any)}
                  style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px", background: "#ffffff" }}
                >
                  {CUSTOMER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                  Credit Limit (0 = No Limit)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formCreditLimit}
                  onChange={(e) => setFormCreditLimit(e.target.value)}
                  style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
              </div>

              {!editingAccount && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                    Opening Balance (+Udhaar / -Advance)
                  </label>
                  <input
                    type="number"
                    value={formOpeningBal}
                    onChange={(e) => setFormOpeningBal(e.target.value)}
                    style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px", color: "#0f172a" }}>
                  Notes / Shop Address
                </label>
                <input
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Optional reference..."
                  style={{ width: "100%", padding: "9px 11px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                style={{ padding: "9px 16px", borderRadius: "5px", border: "1px solid #cbd5e1", background: "#f8fafc", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                style={{ padding: "9px 20px", borderRadius: "5px", border: "none", background: "#4f46e5", color: "#ffffff", fontSize: "13px", fontWeight: 800, cursor: "pointer" }}
              >
                {isPending ? "Saving..." : editingAccount ? "Update Customer" : "Save Khata Customer"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #fecaca",
            borderRadius: "5px",
            padding: "16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#dc2626", textTransform: "uppercase" }}>
            Total Market Udhaar (Due)
          </div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {currencySymbol}
            {stats.totalDue.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            {stats.dueCount} customers have pending balance
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #bbf7d0",
            borderRadius: "5px",
            padding: "16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#15803d", textTransform: "uppercase" }}>
            Prepaid Wallet Credit
          </div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {currencySymbol}
            {stats.totalAdvance.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            Advance customer deposits held
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "5px",
            padding: "16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#4f46e5", textTransform: "uppercase" }}>
            This Month Collected
          </div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {currencySymbol}
            {monthCollections.toLocaleString()}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            New Udhaar this month: {currencySymbol}
            {monthUdhaar.toLocaleString()}
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "5px",
            padding: "16px",
          }}
        >
          <div style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
            Total Khata Customers
          </div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
            {accounts.length}
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
            Regular, Office &amp; Corporate accounts
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "5px",
          padding: "12px 14px",
          marginBottom: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 240px", maxWidth: "420px" }}>
          <Search
            size={15}
            style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone, or notes..."
            style={{
              width: "100%",
              padding: "8px 12px 8px 34px",
              borderRadius: "5px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              color: "#0f172a",
              outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          {(
            [
              { id: "all", label: "All" },
              { id: "due", label: "Udhaar Due" },
              { id: "advance", label: "Prepaid Credit" },
              { id: "clear", label: "Settled" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              style={{
                padding: "6px 12px",
                borderRadius: "5px",
                border: filter === tab.id ? "1px solid #4f46e5" : "1px solid #cbd5e1",
                background: filter === tab.id ? "#4f46e5" : "#f8fafc",
                color: filter === tab.id ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Accounts List */}
      {filteredAccounts.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "5px",
            padding: "48px 20px",
            textAlign: "center",
          }}
        >
          <Users size={34} style={{ margin: "0 auto 10px", color: "#94a3b8" }} />
          <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>No Khata Customers Found</div>
          <p style={{ fontSize: "12.5px", color: "#64748b", marginTop: "4px" }}>
            Click &quot;Add Khata Customer&quot; to start tracking monthly credit or prepaid wallet balances.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "10px" }}>
          {filteredAccounts.map((acc) => {
            const typeMeta =
              CUSTOMER_TYPES.find((t) => t.value === acc.customer_type) || CUSTOMER_TYPES[0];
            const overLimit = acc.credit_limit > 0 && acc.current_balance > acc.credit_limit;
            return (
              <div
                key={acc.id}
                style={{
                  background: "#ffffff",
                  border: overLimit ? "1px solid #f87171" : "1px solid #cbd5e1",
                  borderRadius: "5px",
                  padding: "14px 16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "14px",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ minWidth: "220px", flex: "1 1 260px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                      {acc.customer_name}
                    </span>
                    <span
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 800,
                        padding: "2px 7px",
                        borderRadius: "4px",
                        background: typeMeta.bg,
                        color: typeMeta.color,
                      }}
                    >
                      {typeMeta.label}
                    </span>
                    {overLimit && (
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: "4px",
                          background: "#fee2e2",
                          color: "#b91c1c",
                        }}
                      >
                        LIMIT EXCEEDED
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      marginTop: "4px",
                      fontSize: "12px",
                      color: "#64748b",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Phone size={12} /> {acc.customer_phone}
                    </span>
                    {acc.credit_limit > 0 && (
                      <span>
                        Limit: {currencySymbol}
                        {acc.credit_limit.toLocaleString()}
                      </span>
                    )}
                    {acc.notes && <span>&bull; {acc.notes}</span>}
                  </div>
                </div>

                {/* Balance Pill */}
                <div style={{ textAlign: "right", minWidth: "140px" }}>
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: 900,
                      color:
                        acc.current_balance > 0
                          ? "#dc2626"
                          : acc.current_balance < 0
                          ? "#15803d"
                          : "#475569",
                    }}
                  >
                    {acc.current_balance > 0
                      ? `${currencySymbol}${acc.current_balance.toLocaleString()}`
                      : acc.current_balance < 0
                      ? `${currencySymbol}${Math.abs(acc.current_balance).toLocaleString()}`
                      : `${currencySymbol}0`}
                  </div>
                  <div
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 800,
                      color:
                        acc.current_balance > 0
                          ? "#dc2626"
                          : acc.current_balance < 0
                          ? "#15803d"
                          : "#64748b",
                    }}
                  >
                    {acc.current_balance > 0
                      ? "UDHAAR DUE"
                      : acc.current_balance < 0
                      ? "PREPAID CREDIT"
                      : "SETTLED"}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => openTxModal(acc, "udhaar")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "7px 11px",
                      borderRadius: "5px",
                      background: "#fef2f2",
                      color: "#dc2626",
                      border: "1px solid #fecaca",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <ArrowUpRight size={14} /> Udhaar
                  </button>
                  <button
                    type="button"
                    onClick={() => openTxModal(acc, "payment")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "7px 11px",
                      borderRadius: "5px",
                      background: "#f0fdf4",
                      color: "#15803d",
                      border: "1px solid #bbf7d0",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <ArrowDownLeft size={14} /> Receive
                  </button>
                  <button
                    type="button"
                    onClick={() => openLedger(acc)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "7px 11px",
                      borderRadius: "5px",
                      background: "#f8fafc",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <FileText size={14} /> Ledger
                  </button>
                  <button
                    type="button"
                    disabled={sendingWaId === acc.id}
                    onClick={() => handleSendWhatsApp(acc)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "7px 11px",
                      borderRadius: "5px",
                      background: "#25d366",
                      color: "#ffffff",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: 800,
                      cursor: "pointer",
                      opacity: sendingWaId === acc.id ? 0.65 : 1,
                    }}
                    title="Send Khata Statement on WhatsApp"
                  >
                    <MessageSquare size={14} />
                    <span>{sendingWaId === acc.id ? "Sending..." : "WhatsApp"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditAccount(acc)}
                    style={{
                      padding: "7px",
                      borderRadius: "5px",
                      background: "#f8fafc",
                      color: "#475569",
                      border: "1px solid #cbd5e1",
                      cursor: "pointer",
                    }}
                    title="Edit Customer"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAccount(acc)}
                    style={{
                      padding: "7px",
                      borderRadius: "5px",
                      background: "#fff1f2",
                      color: "#e11d48",
                      border: "1px solid #fecdd3",
                      cursor: "pointer",
                    }}
                    title="Delete Account"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Entry Modal */}
      {txModalAccount && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9990,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setTxModalAccount(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "430px",
              background: "#ffffff",
              borderRadius: "8px",
              padding: "22px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 900, color: "#0f172a" }}>
                  {txModalAccount.customer_name}
                </h2>
                <div style={{ fontSize: "12px", color: "#64748b" }}>
                  Current Balance:{" "}
                  <b>
                    {currencySymbol}
                    {txModalAccount.current_balance.toLocaleString()}
                  </b>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTxModalAccount(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", marginBottom: "14px" }}>
              {(
                [
                  { id: "udhaar", label: "+ Udhaar", color: "#dc2626", bg: "#fef2f2" },
                  { id: "payment", label: "- Payment", color: "#15803d", bg: "#f0fdf4" },
                  { id: "advance", label: "+ Advance", color: "#2563eb", bg: "#eff6ff" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTxType(t.id);
                    setTxMethod(t.id === "udhaar" ? "credit" : "cash");
                  }}
                  style={{
                    padding: "8px 6px",
                    borderRadius: "5px",
                    border: txType === t.id ? `2px solid ${t.color}` : "1px solid #cbd5e1",
                    background: txType === t.id ? t.bg : "#ffffff",
                    color: txType === t.id ? t.color : "#475569",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleRecordTx} style={{ display: "grid", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Amount ({currencySymbol.trim()}) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="any"
                  autoFocus
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="e.g. 1500"
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "16px", fontWeight: 800 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Payment Method
                  </label>
                  <select
                    value={txMethod}
                    onChange={(e) => setTxMethod(e.target.value as any)}
                    style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                  >
                    <option value="cash">Cash</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="online">Online</option>
                    <option value="credit">On Credit (Udhaar)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Order # (Optional)
                  </label>
                  <input
                    value={txOrderRef}
                    onChange={(e) => setTxOrderRef(e.target.value)}
                    placeholder="#1045"
                    style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Note / Item Details
                </label>
                <input
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder="e.g. 2 Large Pizza + 1.5L Drink"
                  style={{ width: "100%", padding: "9px 10px", borderRadius: "5px", border: "1px solid #cbd5e1", fontSize: "13px" }}
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                style={{
                  padding: "11px",
                  borderRadius: "5px",
                  border: "none",
                  background: txType === "udhaar" ? "#dc2626" : "#15803d",
                  color: "#ffffff",
                  fontSize: "13.5px",
                  fontWeight: 800,
                  cursor: "pointer",
                  marginTop: "4px",
                }}
              >
                {isPending
                  ? "Saving..."
                  : txType === "udhaar"
                  ? "Save Udhaar Entry"
                  : txType === "advance"
                  ? "Add Prepaid Wallet Deposit"
                  : "Record Payment Received"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full Ledger Modal */}
      {ledgerAccount && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9990,
            background: "rgba(15, 23, 42, 0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setLedgerAccount(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "740px",
              maxHeight: "88vh",
              background: "#ffffff",
              borderRadius: "8px",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 900, color: "#0f172a" }}>
                  {ledgerAccount.customer_name} — Khata Ledger
                </h2>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                  {ledgerAccount.customer_phone} &bull; Balance:{" "}
                  <b style={{ color: ledgerAccount.current_balance > 0 ? "#dc2626" : "#15803d" }}>
                    {ledgerAccount.current_balance > 0
                      ? `Due ${currencySymbol}${ledgerAccount.current_balance.toLocaleString()}`
                      : ledgerAccount.current_balance < 0
                      ? `Credit ${currencySymbol}${Math.abs(ledgerAccount.current_balance).toLocaleString()}`
                      : "Settled (0)"}
                  </b>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  onClick={handlePrintLedger}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "7px 12px",
                    borderRadius: "5px",
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Print
                </button>
                <button
                  type="button"
                  onClick={() => handleSendWhatsApp(ledgerAccount)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "7px 12px",
                    borderRadius: "5px",
                    border: "none",
                    background: "#25d366",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  <MessageSquare size={14} /> WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerAccount(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: "4px" }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ padding: "14px 20px", overflowY: "auto", flex: 1 }}>
              {ledgerLoading ? (
                <div style={{ padding: "36px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                  Loading ledger entries...
                </div>
              ) : ledgerRows.length === 0 ? (
                <div style={{ padding: "36px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                  No transactions recorded yet.
                </div>
              ) : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {ledgerRows.map((tx) => (
                    <div
                      key={tx.id}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "5px",
                        padding: "10px 12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                          <span
                            style={{
                              fontSize: "10.5px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              textTransform: "uppercase",
                              background: tx.entry_type === "udhaar" ? "#fef2f2" : "#f0fdf4",
                              color: tx.entry_type === "udhaar" ? "#dc2626" : "#15803d",
                            }}
                          >
                            {tx.entry_type}
                          </span>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>
                            {tx.note || tx.order_reference || "Khata Entry"}
                          </span>
                          {tx.order_reference && tx.note && (
                            <span style={{ fontSize: "11px", color: "#4f46e5", fontWeight: 700 }}>
                              ({tx.order_reference})
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>
                          {new Date(tx.created_at).toLocaleString("en-PK")} &bull; {tx.payment_method.toUpperCase()} &bull; By {tx.created_by}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{ textAlign: "right" }}>
                          <div
                            style={{
                              fontSize: "14px",
                              fontWeight: 900,
                              color: tx.entry_type === "udhaar" ? "#dc2626" : "#15803d",
                            }}
                          >
                            {tx.entry_type === "udhaar" ? "+" : "-"}
                            {currencySymbol}
                            {tx.amount.toLocaleString()}
                          </div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>
                            Bal: {currencySymbol}
                            {tx.balance_after.toLocaleString()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTx(tx)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#94a3b8",
                            cursor: "pointer",
                            padding: "4px",
                          }}
                          title="Delete Entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
