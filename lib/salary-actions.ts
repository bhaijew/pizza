"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createAdminClient, isServiceRoleConfigured } from "@/utils/supabase/admin";
import { getActiveShopContext } from "@/lib/admin-actions";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { sendShopWhatsAppText } from "@/lib/whatsapp";

export interface WorkerProfile {
  id: number;
  shop_id: number | null;
  staff_id: string | null;
  worker_name: string;
  worker_phone: string | null;
  designation: string;
  salary_type: "monthly" | "daily" | "weekly";
  base_salary: number;
  working_days_per_month: number;
  joining_date: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export interface WorkerAttendanceRecord {
  id: number;
  worker_id: number;
  attendance_date: string;
  status: "present" | "half_day" | "absent" | "leave" | "late";
  overtime_hours: number;
  note: string | null;
}

export interface WorkerSalaryPayment {
  id: number;
  worker_id: number;
  salary_month: string;
  entry_type: "salary" | "advance" | "bonus" | "deduction";
  amount: number;
  payment_method: "cash" | "bank" | "jazzcash" | "easypaisa";
  note: string | null;
  paid_by: string;
  paid_at: string;
}

export interface ImportablePosStaff {
  id: string;
  name: string;
  role: string;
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

function getMonthDateBounds(month: string): { start: string; end: string } {
  const [yStr, mStr] = month.split("-");
  const y = parseInt(yStr, 10) || new Date().getFullYear();
  const m = parseInt(mStr, 10) || new Date().getMonth() + 1;
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, "0");
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

export async function getWorkerSalaryDashboard(month: string): Promise<{
  workers: WorkerProfile[];
  attendance: WorkerAttendanceRecord[];
  payments: WorkerSalaryPayment[];
  importableStaff: ImportablePosStaff[];
  error: string | null;
}> {
  if (!isServiceRoleConfigured()) {
    return {
      workers: [],
      attendance: [],
      payments: [],
      importableStaff: [],
      error: "Database not configured.",
    };
  }

  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();
    const { start, end } = getMonthDateBounds(month);

    let workersQuery = db
      .from("worker_salary_profiles")
      .select("*")
      .order("is_active", { ascending: false })
      .order("worker_name", { ascending: true });
    workersQuery = applyShopScope(workersQuery, activeShop.shopId);

    let attQuery = db
      .from("worker_attendance")
      .select("id, worker_id, attendance_date, status, overtime_hours, note")
      .gte("attendance_date", start)
      .lte("attendance_date", end)
      .order("attendance_date", { ascending: false });
    attQuery = applyShopScope(attQuery, activeShop.shopId);

    let payQuery = db
      .from("worker_salary_payments")
      .select("id, worker_id, salary_month, entry_type, amount, payment_method, note, paid_by, paid_at")
      .eq("salary_month", month)
      .order("paid_at", { ascending: false });
    payQuery = applyShopScope(payQuery, activeShop.shopId);

    let staffQuery = db
      .from("pos_staff")
      .select("id, name, role")
      .eq("is_active", true)
      .order("name", { ascending: true });
    staffQuery = applyShopScope(staffQuery, activeShop.shopId);

    const [wRes, aRes, pRes, sRes] = await Promise.all([
      workersQuery,
      attQuery,
      payQuery,
      staffQuery,
    ]);

    if (wRes.error) {
      return {
        workers: [],
        attendance: [],
        payments: [],
        importableStaff: [],
        error: wRes.error.message,
      };
    }

    const workers: WorkerProfile[] = (wRes.data || []).map((w: any) => ({
      ...w,
      base_salary: Number(w.base_salary) || 0,
      working_days_per_month: Number(w.working_days_per_month) || 30,
    }));

    const linkedStaffIds = new Set(workers.map((w) => w.staff_id).filter(Boolean));
    const importableStaff: ImportablePosStaff[] = (sRes.data || []).filter(
      (s: any) => !linkedStaffIds.has(s.id)
    );

    return {
      workers,
      attendance: (aRes.data || []).map((a: any) => ({
        ...a,
        overtime_hours: Number(a.overtime_hours) || 0,
      })),
      payments: (pRes.data || []).map((p: any) => ({
        ...p,
        amount: Number(p.amount) || 0,
      })),
      importableStaff,
      error: null,
    };
  } catch (err: any) {
    return {
      workers: [],
      attendance: [],
      payments: [],
      importableStaff: [],
      error: err?.message || "Failed to load worker salary dashboard.",
    };
  }
}

export async function createWorkerProfile(input: {
  worker_name: string;
  worker_phone?: string;
  designation: string;
  salary_type: "monthly" | "daily" | "weekly";
  base_salary: number;
  working_days_per_month?: number;
  joining_date?: string;
  staff_id?: string | null;
  notes?: string;
}): Promise<{ worker: WorkerProfile | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    const name = input.worker_name?.trim();
    if (!name) return { worker: null, error: "Worker name is required." };

    const { data, error } = await db
      .from("worker_salary_profiles")
      .insert({
        shop_id: activeShop.shopId,
        staff_id: input.staff_id || null,
        worker_name: name,
        worker_phone: input.worker_phone?.trim() || null,
        designation: input.designation?.trim() || "Worker",
        salary_type: input.salary_type || "monthly",
        base_salary: Math.max(0, Number(input.base_salary) || 0),
        working_days_per_month: Math.min(31, Math.max(1, Number(input.working_days_per_month) || 30)),
        joining_date: input.joining_date || new Date().toISOString().slice(0, 10),
        notes: input.notes?.trim() || null,
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      return { worker: null, error: error?.message || "Failed to add worker." };
    }

    revalidatePath("/admin/salary");
    return {
      worker: {
        ...data,
        base_salary: Number(data.base_salary) || 0,
        working_days_per_month: Number(data.working_days_per_month) || 30,
      },
      error: null,
    };
  } catch (err: any) {
    return { worker: null, error: err?.message || "Failed to add worker." };
  }
}

export async function updateWorkerProfile(input: {
  id: number;
  worker_name: string;
  worker_phone?: string;
  designation: string;
  salary_type: "monthly" | "daily" | "weekly";
  base_salary: number;
  working_days_per_month: number;
  is_active: boolean;
  notes?: string;
}): Promise<{ worker: WorkerProfile | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db
      .from("worker_salary_profiles")
      .update({
        worker_name: input.worker_name.trim(),
        worker_phone: input.worker_phone?.trim() || null,
        designation: input.designation.trim() || "Worker",
        salary_type: input.salary_type,
        base_salary: Math.max(0, Number(input.base_salary) || 0),
        working_days_per_month: Math.min(31, Math.max(1, Number(input.working_days_per_month) || 30)),
        is_active: input.is_active,
        notes: input.notes?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);
    query = applyShopScope(query, activeShop.shopId);

    const { data, error } = await query.select("*").single();
    if (error || !data) {
      return { worker: null, error: error?.message || "Update failed." };
    }

    revalidatePath("/admin/salary");
    return {
      worker: {
        ...data,
        base_salary: Number(data.base_salary) || 0,
        working_days_per_month: Number(data.working_days_per_month) || 30,
      },
      error: null,
    };
  } catch (err: any) {
    return { worker: null, error: err?.message || "Update failed." };
  }
}

export async function deleteWorkerProfile(
  workerId: number
): Promise<{ success: boolean; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db.from("worker_salary_profiles").delete().eq("id", workerId);
    query = applyShopScope(query, activeShop.shopId);

    const { error } = await query;
    if (error) return { success: false, error: error.message };

    revalidatePath("/admin/salary");
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || "Delete failed." };
  }
}

export async function markWorkerAttendance(input: {
  worker_id: number;
  attendance_date: string;
  status: "present" | "half_day" | "absent" | "leave" | "late";
  overtime_hours?: number;
  note?: string;
}): Promise<{ record: WorkerAttendanceRecord | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    // Verify worker belongs to this shop
    let check = db
      .from("worker_salary_profiles")
      .select("id")
      .eq("id", input.worker_id);
    check = applyShopScope(check, activeShop.shopId);
    const { data: owned } = await check.maybeSingle();
    if (!owned) return { record: null, error: "Worker not found in this branch." };

    const { data, error } = await db
      .from("worker_attendance")
      .upsert(
        {
          shop_id: activeShop.shopId,
          worker_id: input.worker_id,
          attendance_date: input.attendance_date,
          status: input.status,
          overtime_hours: Math.max(0, Number(input.overtime_hours) || 0),
          note: input.note?.trim() || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "worker_id,attendance_date" }
      )
      .select("id, worker_id, attendance_date, status, overtime_hours, note")
      .single();

    if (error || !data) {
      return { record: null, error: error?.message || "Failed to save attendance." };
    }

    revalidatePath("/admin/salary");
    return {
      record: { ...data, overtime_hours: Number(data.overtime_hours) || 0 },
      error: null,
    };
  } catch (err: any) {
    return { record: null, error: err?.message || "Attendance save failed." };
  }
}

export async function markAllWorkersPresent(
  attendanceDate: string
): Promise<{ records: WorkerAttendanceRecord[]; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let wq = db
      .from("worker_salary_profiles")
      .select("id")
      .eq("is_active", true);
    wq = applyShopScope(wq, activeShop.shopId);
    const { data: activeWorkers } = await wq;

    if (!activeWorkers || activeWorkers.length === 0) {
      return { records: [], error: null };
    }

    const rows = activeWorkers.map((w: any) => ({
      shop_id: activeShop.shopId,
      worker_id: w.id,
      attendance_date: attendanceDate,
      status: "present",
      overtime_hours: 0,
      updated_at: new Date().toISOString(),
    }));

    const { data, error } = await db
      .from("worker_attendance")
      .upsert(rows, { onConflict: "worker_id,attendance_date" })
      .select("id, worker_id, attendance_date, status, overtime_hours, note");

    if (error) return { records: [], error: error.message };

    revalidatePath("/admin/salary");
    return {
      records: (data || []).map((r: any) => ({
        ...r,
        overtime_hours: Number(r.overtime_hours) || 0,
      })),
      error: null,
    };
  } catch (err: any) {
    return { records: [], error: err?.message || "Bulk attendance failed." };
  }
}

export async function addWorkerSalaryEntry(input: {
  worker_id: number;
  salary_month: string;
  entry_type: "salary" | "advance" | "bonus" | "deduction";
  amount: number;
  payment_method?: "cash" | "bank" | "jazzcash" | "easypaisa";
  note?: string;
}): Promise<{ payment: WorkerSalaryPayment | null; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    const amt = Number(Number(input.amount).toFixed(2));
    if (!amt || amt <= 0) {
      return { payment: null, error: "Amount must be greater than 0." };
    }

    let check = db
      .from("worker_salary_profiles")
      .select("id")
      .eq("id", input.worker_id);
    check = applyShopScope(check, activeShop.shopId);
    const { data: owned } = await check.maybeSingle();
    if (!owned) return { payment: null, error: "Worker not found." };

    const { data, error } = await db
      .from("worker_salary_payments")
      .insert({
        shop_id: activeShop.shopId,
        worker_id: input.worker_id,
        salary_month: input.salary_month,
        entry_type: input.entry_type,
        amount: amt,
        payment_method: input.payment_method || "cash",
        note: input.note?.trim() || null,
        paid_by: activeShop.staffName || "Shop Admin",
      })
      .select("id, worker_id, salary_month, entry_type, amount, payment_method, note, paid_by, paid_at")
      .single();

    if (error || !data) {
      return { payment: null, error: error?.message || "Failed to record salary entry." };
    }

    revalidatePath("/admin/salary");
    return {
      payment: { ...data, amount: Number(data.amount) || 0 },
      error: null,
    };
  } catch (err: any) {
    return { payment: null, error: err?.message || "Salary entry failed." };
  }
}

export async function deleteWorkerSalaryEntry(
  entryId: number
): Promise<{ success: boolean; error: string | null }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let query = db.from("worker_salary_payments").delete().eq("id", entryId);
    query = applyShopScope(query, activeShop.shopId);

    const { error } = await query;
    if (error) return { success: false, error: error.message };

    revalidatePath("/admin/salary");
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || "Delete failed." };
  }
}

export async function sendWorkerSalaryWhatsAppSlip(params: {
  workerId: number;
  month: string;
  currencySymbol: string;
  summary: {
    baseSalary: number;
    earned: number;
    presentDays: number;
    halfDays: number;
    absentDays: number;
    bonus: number;
    deduction: number;
    advance: number;
    paid: number;
    remaining: number;
  };
}): Promise<{ success: boolean; error?: string; waMeUrl?: string }> {
  try {
    const activeShop = await assertAdminRole();
    const db = createAdminClient();

    let wq = db
      .from("worker_salary_profiles")
      .select("worker_name, worker_phone, designation, salary_type")
      .eq("id", params.workerId);
    wq = applyShopScope(wq, activeShop.shopId);
    const { data: worker } = await wq.maybeSingle();

    if (!worker) return { success: false, error: "Worker not found." };
    if (!worker.worker_phone) {
      return { success: false, error: `Phone number missing for ${worker.worker_name}.` };
    }

    const c = params.currencySymbol || "Rs. ";
    const s = params.summary;
    const text = [
      `💼 *SALARY SLIP — ${activeShop.shopName}*`,
      `📅 Month: *${params.month}*`,
      `👤 Worker: *${worker.worker_name}* (${worker.designation})`,
      ``,
      `📊 *Attendance:* Present ${s.presentDays} | Half ${s.halfDays} | Absent ${s.absentDays}`,
      `• Base Salary: ${c}${s.baseSalary.toLocaleString()}`,
      `• Earned Salary: ${c}${Math.round(s.earned).toLocaleString()}`,
      s.bonus > 0 ? `• + Bonus: ${c}${s.bonus.toLocaleString()}` : "",
      s.deduction > 0 ? `• - Deductions: ${c}${s.deduction.toLocaleString()}` : "",
      s.advance > 0 ? `• - Peshgi / Advance: ${c}${s.advance.toLocaleString()}` : "",
      `• Salary Paid: ${c}${s.paid.toLocaleString()}`,
      ``,
      `💰 *Remaining Payable:* *${c}${Math.round(s.remaining).toLocaleString()}*`,
      ``,
      `Thank you for your hard work at ${activeShop.shopName}! 🙏`,
    ]
      .filter(Boolean)
      .join("\n");

    return await sendShopWhatsAppText({
      shopId: activeShop.shopId,
      phone: worker.worker_phone,
      text,
    });
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to send WhatsApp slip." };
  }
}
