"use client";

/**
 * ExpenseManager — Modern Restaurant Cost & Outgoings Tracking for Sole What.
 * Manages daily shop outgoings with user-defined & standard categories:
 * Ingredients, Utilities, Wages, Packaging, Rent, Fuel, Delivery, Maintenance, etc.
 * Features:
 * - Direct Custom Category entry: user can type ANY category name directly
 * - 1-Click Quick Category Preset Pills
 * - Dynamic Category Filter Pills in the Table
 * - Financial KPIs & Daily Closing Integration
 */
import { useState, useTransition, useMemo, useEffect } from "react";
import type { Expense, ExpenseFolder, ExpenseFolderRecipeItem, RecipeSheetConfig } from "@/types/menu";
import {
  createExpense,
  deleteExpense,
  createExpenseFolder,
  deleteExpenseFolder,
} from "@/lib/admin-actions";
import FolderRecipeCostSheet, { computeIngredientCost } from "@/components/admin/FolderRecipeCostSheet";

/* ─── Crisp Professional Vector Icons (Zero Blurry Emojis) ─── */
const IconSvg = ({
  size = 15,
  className = "",
  children,
}: {
  size?: number;
  className?: string;
  children: React.ReactNode;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={{ flexShrink: 0 }}
  >
    {children}
  </svg>
);

const FolderIcon = ({ size = 15, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
  </IconSvg>
);

const FolderPlusIcon = ({ size = 15, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <path d="M12 10v6" />
    <path d="M9 13h6" />
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </IconSvg>
);

const LayersIcon = ({ size = 15, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </IconSvg>
);

const FileTextIcon = ({ size = 15, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </IconSvg>
);

const PrinterIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </IconSvg>
);

const TrashIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </IconSvg>
);

const InfoIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </IconSvg>
);

const ClockIcon = ({ size = 13, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </IconSvg>
);

const PlusIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </IconSvg>
);

const CloseIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </IconSvg>
);

const SearchIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </IconSvg>
);

const WalletIcon = ({ size = 20, className = "" }: { size?: number; className?: string }) => (
  <IconSvg size={size} className={className}>
    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
  </IconSvg>
);

interface ExpenseManagerProps {
  initialExpenses: Expense[];
  initialFolders?: ExpenseFolder[];
  initialRecipeItems?: ExpenseFolderRecipeItem[];
  recipeCostSheetEnabled?: boolean;
  currencySymbol?: string;
  shopId?: number | null;
  shopName?: string;
}

function formatExactAddedTimestamp(iso?: string | null): {
  dateText: string;
  timeText: string;
  relativeText: string;
} {
  if (!iso) {
    return { dateText: "Unknown", timeText: "—", relativeText: "" };
  }
  const d = new Date(iso);
  if (isNaN(d.getTime())) {
    return { dateText: String(iso), timeText: "—", relativeText: "" };
  }
  const dateText = d.toLocaleDateString("en-PK", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeText = d.toLocaleTimeString("en-PK", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const diffMs = Date.now() - d.getTime();
  let relativeText = "";
  if (diffMs >= 0) {
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) relativeText = "Just now";
    else if (mins < 60) relativeText = `${mins} min${mins === 1 ? "" : "s"} ago`;
    else {
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) relativeText = `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
      else {
        const days = Math.floor(hrs / 24);
        relativeText = `${days} day${days === 1 ? "" : "s"} ago`;
      }
    }
  }
  return { dateText, timeText, relativeText };
}

// Keyword-based emoji and color matching for any custom category
function getCategoryInfo(categoryKey: string) {
  const raw = (categoryKey || "misc").trim();
  const lower = raw.toLowerCase();

  let icon = "🏷️";
  if (lower.includes("oil") || lower.includes("tel") || lower.includes("ghee")) icon = "🫒";
  else if (lower.includes("ingredient") || lower.includes("cheese") || lower.includes("sauce") || lower.includes("flour") || lower.includes("atta") || lower.includes("dough")) icon = "🍅";
  else if (lower.includes("electric") || lower.includes("utility") || lower.includes("water") || lower.includes("bill") || lower.includes("power")) icon = "⚡";
  else if (lower.includes("gas") || lower.includes("cylinder") || lower.includes("lpg")) icon = "🔥";
  else if (lower.includes("wage") || lower.includes("salary") || lower.includes("staff") || lower.includes("worker") || lower.includes("cook") || lower.includes("labor")) icon = "👨‍🍳";
  else if (lower.includes("pack") || lower.includes("box") || lower.includes("carton") || lower.includes("bag")) icon = "📦";
  else if (lower.includes("rent") || lower.includes("shop rent")) icon = "🏢";
  else if (lower.includes("fuel") || lower.includes("petrol") || lower.includes("diesel")) icon = "⛽";
  else if (lower.includes("bike") || lower.includes("rider") || lower.includes("delivery")) icon = "🛵";
  else if (lower.includes("repair") || lower.includes("maintenance")) icon = "🔧";
  else if (lower.includes("clean") || lower.includes("detergent") || lower.includes("wash") || lower.includes("soap")) icon = "🧹";
  else if (lower.includes("market") || lower.includes("ad") || lower.includes("facebook") || lower.includes("print")) icon = "📢";
  else if (lower.includes("grocery") || lower.includes("sabzi") || lower.includes("vegetable") || lower.includes("onion") || lower.includes("tomato")) icon = "🛒";
  else if (lower.includes("chicken") || lower.includes("meat") || lower.includes("beef") || lower.includes("mutton")) icon = "🥩";
  else if (lower.includes("dairy") || lower.includes("milk") || lower.includes("dahi") || lower.includes("cream")) icon = "🥛";
  else if (lower.includes("drink") || lower.includes("beverage") || lower.includes("cold drink") || lower.includes("soda")) icon = "🥤";

  const formatted = raw
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    label: formatted,
    icon,
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  };
}

export default function ExpenseManager({
  initialExpenses,
  initialFolders = [],
  initialRecipeItems = [],
  recipeCostSheetEnabled = false,
  currencySymbol = "Rs.",
  shopId,
  shopName,
}: ExpenseManagerProps) {
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [savedFolders, setSavedFolders] = useState<string[]>(() =>
    initialFolders.map((f) => f.name.trim()).filter(Boolean)
  );
  const [folderBatchYields, setFolderBatchYields] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const f of initialFolders) {
      if (f.name && f.batch_yield) {
        map[f.name.trim().toLowerCase()] = f.batch_yield.trim();
      }
    }
    return map;
  });
  const [folderSheetConfigs, setFolderSheetConfigs] = useState<Record<string, RecipeSheetConfig>>(() => {
    const map: Record<string, RecipeSheetConfig> = {};
    for (const f of initialFolders) {
      if (f.name && f.sheet_config && typeof f.sheet_config === "object") {
        map[f.name.trim().toLowerCase()] = f.sheet_config;
      }
    }
    return map;
  });
  const [recipeItems, setRecipeItems] = useState<ExpenseFolderRecipeItem[]>(initialRecipeItems);
  const [selectedFolder, setSelectedFolder] = useState<string>("__ALL__");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderDraft, setNewFolderDraft] = useState("");
  const [folderError, setFolderError] = useState<string | null>(null);
  const [infoPopover, setInfoPopover] = useState<{
    expense: Expense;
    top: number;
    left: number;
  } | null>(null);

  const handleOpenInfoPopover = (
    exp: Expense,
    ev: React.MouseEvent<HTMLButtonElement>
  ) => {
    ev.stopPropagation();
    if (infoPopover && infoPopover.expense.id === exp.id) {
      setInfoPopover(null);
      return;
    }
    const rect = ev.currentTarget.getBoundingClientRect();
    const popW = 248;
    const popH = 148;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
    const vh = typeof window !== "undefined" ? window.innerHeight : 768;

    let left = rect.right - popW;
    if (left < 12) left = 12;
    if (left + popW > vw - 12) left = vw - popW - 12;

    let top = rect.bottom + 8;
    if (top + popH > vh - 12) {
      top = Math.max(12, rect.top - popH - 8);
    }
    setInfoPopover({ expense: exp, top, left });
  };

  useEffect(() => {
    if (!infoPopover) return;
    const onClose = () => setInfoPopover(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoPopover(null);
    };
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("keydown", onKey);
    };
  }, [infoPopover]);

  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Form state
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    expense_date: todayStr,
    notes: "",
    folder_name: "",
    creatingNewFolder: false,
    new_folder_name: "",
  });

  // Merge explicitly saved folders + any folder_name present on expenses or recipe items
  const allFolders = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of savedFolders) {
      const clean = f.trim();
      if (clean) map.set(clean.toLowerCase(), clean);
    }
    for (const exp of expenses) {
      const clean = (exp.folder_name || "").trim();
      if (clean && !map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), clean);
      }
    }
    if (recipeCostSheetEnabled) {
      for (const r of recipeItems) {
        const clean = (r.folder_name || "").trim();
        if (clean && !map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), clean);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [savedFolders, expenses, recipeItems, recipeCostSheetEnabled]);

  // Per-folder recipe cost sheet stats
  const recipeFolderStats = useMemo(() => {
    const stats = new Map<string, { count: number; totalCost: number }>();
    if (!recipeCostSheetEnabled) return stats;
    for (const item of recipeItems) {
      const key = (item.folder_name || "").trim().toLowerCase();
      if (!key) continue;
      const cost = computeIngredientCost(
        item.purchase_quantity,
        item.purchase_cost,
        item.quantity_needed
      );
      const prev = stats.get(key) || { count: 0, totalCost: 0 };
      stats.set(key, { count: prev.count + 1, totalCost: prev.totalCost + cost });
    }
    return stats;
  }, [recipeItems, recipeCostSheetEnabled]);

  const activeFolderRecipeItems = useMemo(() => {
    if (!recipeCostSheetEnabled || selectedFolder === "__ALL__" || selectedFolder === "__NONE__") {
      return [];
    }
    const target = selectedFolder.toLowerCase();
    return recipeItems.filter((it) => (it.folder_name || "").trim().toLowerCase() === target);
  }, [recipeItems, selectedFolder, recipeCostSheetEnabled]);

  const handleLogRecipeTotalAsExpense = (
    totalCost: number,
    folderName: string,
    batchYield: string
  ) => {
    setFormError(null);
    setSaveNotice(null);
    const label = batchYield
      ? `${folderName} (${batchYield.toUpperCase()}) — Recipe Batch`
      : `${folderName} — Recipe Batch`;
    setFormData({
      title: label,
      amount: totalCost.toFixed(2),
      expense_date: todayStr,
      notes: "Calculated from Recipe Cost Sheet",
      folder_name: folderName,
      creatingNewFolder: false,
      new_folder_name: "",
    });
    setShowAddModal(true);
    setTimeout(() => {
      document.getElementById("expense-inline-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  // Per-folder summary stats
  const folderStats = useMemo(() => {
    const stats = new Map<string, { count: number; total: number }>();
    let standaloneCount = 0;
    let standaloneTotal = 0;

    for (const exp of expenses) {
      const amt = Number(exp.amount) || 0;
      const f = (exp.folder_name || "").trim();
      if (!f) {
        standaloneCount++;
        standaloneTotal += amt;
      } else {
        const key = f.toLowerCase();
        const prev = stats.get(key) || { count: 0, total: 0 };
        stats.set(key, { count: prev.count + 1, total: prev.total + amt });
      }
    }
    return { stats, standaloneCount, standaloneTotal };
  }, [expenses]);

  // Toggle Add Expense Form
  const handleToggleAddModal = (presetFolder?: string) => {
    if (showAddModal && presetFolder === undefined) {
      setShowAddModal(false);
    } else {
      setFormError(null);
      setSaveNotice(null);
      const activeFolderDefault =
        presetFolder !== undefined
          ? presetFolder
          : selectedFolder !== "__ALL__" && selectedFolder !== "__NONE__"
          ? selectedFolder
          : "";
      setFormData({
        title: "",
        amount: "",
        expense_date: todayStr,
        notes: "",
        folder_name: activeFolderDefault,
        creatingNewFolder: false,
        new_folder_name: "",
      });
      setShowAddModal(true);
      setTimeout(() => {
        document.getElementById("expense-inline-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    }
  };

  // Create standalone folder
  const handleCreateStandaloneFolder = () => {
    const name = newFolderDraft.trim();
    setFolderError(null);
    if (!name) {
      setFolderError("Enter a folder name (e.g. Pizza Crust)");
      return;
    }
    if (allFolders.some((f) => f.toLowerCase() === name.toLowerCase())) {
      setFolderError(`Folder "${name}" already exists.`);
      return;
    }

    startTransition(async () => {
      const res = await createExpenseFolder(name);
      if (res.error) {
        setFolderError(res.error);
      } else {
        setSavedFolders((prev) => [...prev, name]);
        setNewFolderDraft("");
        setShowNewFolderInput(false);
        setSelectedFolder(name);
      }
    });
  };

  // Delete folder safely (keeps expenses unfiled)
  const handleDeleteFolder = (folderName: string) => {
    if (
      !confirm(
        `Remove folder "${folderName}"?\n\nNote: Expenses inside this folder will NOT be deleted — they will simply become standalone expenses.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteExpenseFolder(folderName);
      if (res.error) {
        alert("Failed to remove folder: " + res.error);
      } else {
        setSavedFolders((prev) => prev.filter((f) => f.toLowerCase() !== folderName.toLowerCase()));
        setRecipeItems((prev) =>
          prev.filter((r) => (r.folder_name || "").trim().toLowerCase() !== folderName.toLowerCase())
        );
        setExpenses((prev) =>
          prev.map((e) =>
            (e.folder_name || "").trim().toLowerCase() === folderName.toLowerCase()
              ? { ...e, folder_name: null }
              : e
          )
        );
        if (selectedFolder.toLowerCase() === folderName.toLowerCase()) {
          setSelectedFolder("__ALL__");
        }
      }
    });
  };

  // Extract distinct categories actually present in logged expenses
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const exp of expenses) {
      const cat = (exp.category || "").trim();
      if (cat) {
        set.add(cat);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [expenses]);

  // KPI Calculations
  const metrics = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const currentMonth = today.slice(0, 7);

    let todayTotal = 0;
    let monthTotal = 0;
    let allTimeTotal = 0;
    const catTotals: Record<string, number> = {};

    for (const exp of expenses) {
      const amt = Number(exp.amount) || 0;
      allTimeTotal += amt;

      if (exp.expense_date === today) {
        todayTotal += amt;
      }
      if (exp.expense_date && exp.expense_date.startsWith(currentMonth)) {
        monthTotal += amt;
      }

      const catKey = (exp.category || "misc").toLowerCase().trim();
      catTotals[catKey] = (catTotals[catKey] || 0) + amt;
    }

    let topCat = "None";
    let topCatAmt = 0;
    for (const [cat, amt] of Object.entries(catTotals)) {
      if (amt > topCatAmt) {
        topCatAmt = amt;
        topCat = getCategoryInfo(cat).label;
      }
    }

    return {
      todayTotal,
      monthTotal,
      allTimeTotal,
      topCat,
      topCatAmt,
    };
  }, [expenses]);

  // Filtered expenses (by active folder + search query)
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (selectedFolder === "__NONE__") {
        if ((e.folder_name || "").trim() !== "") return false;
      } else if (selectedFolder !== "__ALL__") {
        if ((e.folder_name || "").trim().toLowerCase() !== selectedFolder.toLowerCase()) {
          return false;
        }
      }

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.folder_name && e.folder_name.toLowerCase().includes(q)) ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        (e.expense_date && e.expense_date.includes(q))
      );
    });
  }, [expenses, selectedFolder, searchQuery]);

  // Quick Amount Helper
  const handleQuickAmount = (increment: number) => {
    const current = parseFloat(formData.amount) || 0;
    setFormData((prev) => ({ ...prev, amount: String(current + increment) }));
  };

  // Handle Add Expense (supports optional keepOpen for adding multiple items into a folder)
  const submitExpenseRecord = (keepOpen: boolean) => {
    setFormError(null);
    setSaveNotice(null);

    const amt = parseFloat(formData.amount);
    if (!formData.title.trim()) {
      setFormError("Please enter an expense description / title.");
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      setFormError("Please enter a valid amount greater than 0.");
      return;
    }

    const resolvedFolder = formData.creatingNewFolder
      ? formData.new_folder_name.trim()
      : formData.folder_name.trim();

    if (formData.creatingNewFolder && !resolvedFolder) {
      setFormError("Please enter a folder name or switch back to 'No Folder'.");
      return;
    }

    const finalCategory = resolvedFolder || "General";

    startTransition(async () => {
      const fd = new FormData();
      fd.append("title", formData.title.trim());
      fd.append("amount", String(amt));
      fd.append("category", finalCategory);
      fd.append("folder_name", resolvedFolder);
      fd.append("expense_date", formData.expense_date);
      fd.append("notes", formData.notes.trim());

      const res = await createExpense({ error: null, success: false }, fd);
      if (res.error) {
        setFormError(res.error);
      } else {
        const newRecord: Expense = {
          id: res.expense?.id || Date.now(),
          title: formData.title.trim(),
          amount: amt,
          category: finalCategory,
          folder_name: resolvedFolder || null,
          expense_date: formData.expense_date,
          notes: formData.notes.trim() || null,
          created_at: res.expense?.created_at || new Date().toISOString(),
        };
        setExpenses((prev) => [newRecord, ...prev]);
        if (resolvedFolder && !allFolders.some((f) => f.toLowerCase() === resolvedFolder.toLowerCase())) {
          setSavedFolders((prev) => [...prev, resolvedFolder]);
        }

        if (keepOpen) {
          setSaveNotice(`✓ Added "${newRecord.title}"${resolvedFolder ? ` to 📁 ${resolvedFolder}` : ""}! Enter next item below.`);
          setFormData({
            title: "",
            amount: "",
            expense_date: formData.expense_date,
            notes: "",
            folder_name: resolvedFolder,
            creatingNewFolder: false,
            new_folder_name: "",
          });
        } else {
          setShowAddModal(false);
          setFormData({
            title: "",
            amount: "",
            expense_date: todayStr,
            notes: "",
            folder_name: "",
            creatingNewFolder: false,
            new_folder_name: "",
          });
        }
      }
    });
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    submitExpenseRecord(false);
  };

  // Print Expenses Slip / Voucher (Thermal or A4)
  const handlePrintExpensesSlip = (itemsToPrint?: Expense[]) => {
    const list = itemsToPrint || filteredExpenses;
    const printWindow = window.open("", "_blank", "width=840,height=900");
    if (!printWindow) {
      alert("Please allow pop-ups to open the print view.");
      return;
    }

    const total = list.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const dateFormatted = new Date().toLocaleDateString("en-PK", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    const rows = list
      .map(
        (item, idx) => `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px;">#${idx + 1}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: 700; font-size: 12px; color: #0f172a;">${item.title}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #64748b; font-family: monospace;">${item.expense_date}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #475569;">${item.notes || "—"}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: 800; font-size: 12px; text-align: right; color: #dc2626; font-family: monospace;">${currencySymbol} ${Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
      </tr>
    `
      )
      .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Expense Voucher Slip - ${shopName || "Restaurant"}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #fff; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-start; }
    .title { font-size: 20px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: -0.5px; }
    .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
    .total-box { background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 6px; padding: 12px 18px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background: #f1f5f9; padding: 8px 10px; font-size: 11px; text-align: left; text-transform: uppercase; color: #475569; border-bottom: 1.5px solid #cbd5e1; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px; display: flex; gap: 10px;">
    <button onclick="window.print()" style="padding: 8px 18px; background: #dc2626; color: white; border: none; border-radius: 5px; font-weight: bold; cursor: pointer;">
      🖨️ Print Slip
    </button>
  </div>
  <div class="header">
    <div>
      <h1 class="title">${shopName || "RESTAURANT"}</h1>
      <div class="subtitle">OFFICIAL EXPENSES &amp; OUTGOINGS VOUCHER SLIP</div>
      <div style="font-size: 11px; color: #475569; margin-top: 4px;">Generated on: ${dateFormatted}</div>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 11px; font-weight: bold; color: #64748b; text-transform: uppercase;">Total Entries</div>
      <div style="font-size: 16px; font-weight: 800;">${list.length} Items</div>
    </div>
  </div>
  <div class="total-box">
    <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569;">Total Outgoings Amount:</div>
    <div style="font-size: 22px; font-weight: 900; color: #dc2626; font-family: monospace;">${currencySymbol} ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width: 40px;">#</th>
        <th>Expense Description / Title</th>
        <th>Date</th>
        <th>Notes / Vendor / Bill #</th>
        <th style="text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rows || `<tr><td colspan="5" style="padding: 16px; text-align: center; color: #94a3b8;">No expenses recorded.</td></tr>`}
    </tbody>
  </table>
  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: 1fr auto 1fr; gap: 24px; align-items: center;">
    <div>
      <div style="font-size: 11px; font-weight: 700; margin-bottom: 30px;">Cashier / Operator Signature</div>
      <div style="border-bottom: 1px solid #94a3b8; width: 80%;"></div>
    </div>
    <div style="text-align: center;">
      <div style="display: inline-block; border: 2.5px double #dc2626; outline: 1.5px dashed #dc2626; outline-offset: -5px; border-radius: 8px; padding: 10px 16px; text-align: center; color: #dc2626; transform: rotate(-3deg); background: rgba(220, 38, 38, 0.04); min-width: 175px;">
        <div style="font-size: 8.5px; letter-spacing: 2px;">★ ★ ★</div>
        <div style="font-size: 13px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase; margin: 3px 0;">${(shopName || "RESTAURANT").toUpperCase()}</div>
        <div style="font-size: 8px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase;">EXPENSE AUDIT VOUCHER</div>
        <div style="font-size: 9px; font-weight: 800; color: #047857; margin-top: 3px;">VERIFIED &amp; APPROVED</div>
        <div style="font-size: 8.5px; font-family: monospace; color: #64748b; margin-top: 2px;">${dateFormatted}</div>
      </div>
    </div>
    <div>
      <div style="font-size: 11px; font-weight: 700; margin-bottom: 30px; text-align: right;">Manager / Owner Approval</div>
      <div style="border-bottom: 1px solid #94a3b8; width: 80%; margin-left: auto;"></div>
    </div>
  </div>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Handle Delete Expense
  const handleDelete = async (id: number | string) => {
    if (!confirm("Are you sure you want to delete this expense record?")) return;

    startTransition(async () => {
      const res = await deleteExpense(id);
      if (res.error) {
        alert("Failed to delete: " + res.error);
      } else {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 border-b border-gray-200">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <WalletIcon size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                Expense &amp; Cost Management
              </h1>
              {shopName && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                  {shopName}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Log shop outgoings, group related items into folders, and track exact expense timestamps.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => handlePrintExpensesSlip()}
            className="bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs tracking-wide px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-all rounded-xl border border-slate-300 shadow-2xs cursor-pointer"
            title="Print expenses voucher slip"
          >
            <PrinterIcon size={14} className="text-slate-600" />
            <span>Print Slip</span>
          </button>
          <button
            onClick={() => handleToggleAddModal()}
            className={
              showAddModal
                ? "bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs tracking-wide px-4 py-2.5 flex items-center justify-center gap-1.5 transition-all rounded-xl border border-slate-300 shadow-2xs cursor-pointer"
                : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs tracking-wide px-4 py-2.5 flex items-center justify-center gap-1.5 transition-all rounded-xl shadow-md shadow-red-500/20 hover:shadow-lg cursor-pointer"
            }
          >
            {showAddModal ? <CloseIcon size={14} /> : <PlusIcon size={15} />}
            <span>{showAddModal ? "Close Form" : "Record Expense"}</span>
          </button>
        </div>
      </div>

      {/* Metric KPI Cards (Clean White) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-1">
            Today&apos;s Expenses
          </p>
          <p className="text-2xl font-black text-red-600">
            {currencySymbol}
            {metrics.todayTotal.toFixed(2)}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">Logged today</span>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-1">
            This Month
          </p>
          <p className="text-2xl font-black text-amber-600">
            {currencySymbol}
            {metrics.monthTotal.toFixed(2)}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">Current monthly burn</span>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-1">
            Top Cost Center
          </p>
          <p className="text-xl font-black text-gray-900 truncate">{metrics.topCat}</p>
          <span className="text-[11px] text-gray-500 font-medium">
            {currencySymbol}
            {metrics.topCatAmt.toFixed(2)} total
          </span>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
          <p className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-1">
            All-Time Outgoings
          </p>
          <p className="text-2xl font-black text-gray-900">
            {currencySymbol}
            {metrics.allTimeTotal.toFixed(2)}
          </p>
          <span className="text-[11px] text-gray-500 font-medium">{expenses.length} total entries</span>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* Inline Add Expense Form (Embedded directly in page, NOT popup) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddModal && (
        <div
          id="expense-inline-form"
          className="bg-white rounded-2xl border-2 border-emerald-500/35 shadow-md overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {/* Form Header (Compact) */}
          <div
            style={{
              padding: "12px 20px",
              borderBottom: "1px solid #f1f5f9",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "linear-gradient(to right, #f0fdf4, #ffffff)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "#ecfdf5",
                  border: "1.5px solid #a7f3d0",
                  color: "#059669",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
              </div>
              <div>
                <h2
                  style={{
                    fontSize: 16,
                    fontWeight: 900,
                    margin: 0,
                    color: "#0f172a",
                    letterSpacing: "-0.2px",
                    lineHeight: 1.2,
                  }}
                >
                  Record Expense
                </h2>
                <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "#64748b" }}>
                  Enter restaurant outgoing, e.g. spices, fuel, or daily operational costs.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: "#f1f5f9",
                border: "none",
                color: "#64748b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                transition: "background 0.15s ease",
              }}
              className="hover:bg-slate-200"
              title="Close Form"
            >
              ✕
            </button>
          </div>

          {/* Error Banner */}
          {formError && (
            <div
              style={{
                margin: "12px 20px 0",
                padding: "8px 12px",
                borderRadius: 8,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                fontSize: 12,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>⚠️</span>
              <span>{formError}</span>
            </div>
          )}

          {/* Success Notice for multi-item folder entry */}
          {saveNotice && (
            <div
              style={{
                margin: "12px 20px 0",
                padding: "8px 12px",
                borderRadius: 8,
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                fontSize: 12,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>{saveNotice}</span>
            </div>
          )}

          {/* Form Content */}
          <form onSubmit={handleAddExpense} style={{ margin: 0 }}>
            <div style={{ padding: "16px 20px 14px" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
                  gap: 16,
                }}
              >
                {/* Left Column: Optional Folder, Description & Notes */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {/* Optional Expense Folder Selector */}
                  <div>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: "#0f172a",
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <FolderIcon size={13} className="text-amber-600" />
                        <span>Expense Folder</span>
                        <span style={{ color: "#64748b", fontWeight: 500, fontSize: 10.5 }}>(Optional — e.g. Pizza Crust)</span>
                      </span>
                      {!formData.creatingNewFolder ? (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, creatingNewFolder: true, new_folder_name: "" })
                          }
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            color: "#b45309",
                            background: "#fef3c7",
                            border: "1px solid #fde68a",
                            borderRadius: 6,
                            padding: "2px 8px",
                            cursor: "pointer",
                          }}
                        >
                          + New Folder
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, creatingNewFolder: false, new_folder_name: "" })
                          }
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#475569",
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "2px 8px",
                            cursor: "pointer",
                          }}
                        >
                          Use Existing
                        </button>
                      )}
                    </label>

                    {formData.creatingNewFolder ? (
                      <input
                        type="text"
                        placeholder="Enter new folder name (e.g. Pizza Crust, Sauces, Packaging)..."
                        value={formData.new_folder_name}
                        onChange={(e) => setFormData({ ...formData, new_folder_name: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "6px 12px",
                          height: 38,
                          borderRadius: 8,
                          border: "1.5px solid #f59e0b",
                          background: "#fffbeb",
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: "#78350f",
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      />
                    ) : (
                      <select
                        value={formData.folder_name}
                        onChange={(e) => {
                          if (e.target.value === "__CREATE_NEW__") {
                            setFormData({ ...formData, creatingNewFolder: true, new_folder_name: "" });
                          } else {
                            setFormData({ ...formData, folder_name: e.target.value });
                          }
                        }}
                        style={{
                          width: "100%",
                          padding: "0 10px",
                          height: 38,
                          borderRadius: 8,
                          border: formData.folder_name ? "1.5px solid #f59e0b" : "1.5px solid #cbd5e1",
                          background: formData.folder_name ? "#fffbeb" : "#ffffff",
                          fontSize: 12.5,
                          fontWeight: formData.folder_name ? 700 : 500,
                          color: "#0f172a",
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      >
                        <option value="">— No Folder (Standalone Expense) —</option>
                        {allFolders.map((f) => (
                          <option key={f} value={f}>
                            📁 {f}
                          </option>
                        ))}
                        <option value="__CREATE_NEW__">+ Create New Folder...</option>
                      </select>
                    )}
                  </div>

                  {/* Expense Description */}
                  <div>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: "#0f172a",
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ color: "#059669" }}>🏷️</span>
                      <span>Expense Description / Title</span>
                      <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                      <span style={{ position: "absolute", left: 10, color: "#94a3b8", display: "flex", alignItems: "center" }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                          <line x1="7" y1="7" x2="7.01" y2="7" />
                        </svg>
                      </span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Cooking Oil, Mozzarella Cheese, Gas Cylinder..."
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "6px 12px 6px 32px",
                          height: 38,
                          borderRadius: 8,
                          border: "1.5px solid #cbd5e1",
                          fontSize: 12.5,
                          color: "#0f172a",
                          outline: "none",
                          boxSizing: "border-box",
                          background: "#ffffff",
                        }}
                      />
                    </div>
                  </div>

                  {/* Notes / Vendor / Bill # */}
                  <div>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: "#0f172a",
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ color: "#059669" }}>📃</span>
                      <span>Notes / Vendor / Bill #</span>
                      <span style={{ color: "#94a3b8", fontWeight: 500, fontSize: 10.5 }}>(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Supplier name, receipt number, cash via online payment details..."
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      style={{
                        width: "100%",
                        height: 64,
                        minHeight: 64,
                        maxHeight: 100,
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1.5px solid #cbd5e1",
                        fontSize: 12,
                        color: "#0f172a",
                        outline: "none",
                        resize: "vertical",
                        boxSizing: "border-box",
                        fontFamily: "inherit",
                        lineHeight: 1.35,
                      }}
                    />
                  </div>
                </div>

                {/* Right Column: Amount, Date, and Expense Preview */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {/* Amount & Date Row */}
                  <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: 10 }}>
                    {/* Amount */}
                    <div>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11.5,
                          fontWeight: 800,
                          color: "#0f172a",
                          marginBottom: 4,
                        }}
                      >
                        <span style={{ color: "#059669" }}>💸</span>
                        <span>Amount ({currencySymbol})</span>
                        <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          border: "1.5px solid #cbd5e1",
                          borderRadius: 8,
                          overflow: "hidden",
                          background: "#ffffff",
                          height: 38,
                        }}
                      >
                        <span
                          style={{
                            padding: "0 10px",
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            background: "#f1f5f9",
                            color: "#334155",
                            fontSize: 12,
                            fontWeight: 800,
                            borderRight: "1.5px solid #cbd5e1",
                            fontFamily: "monospace",
                          }}
                        >
                          {currencySymbol}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          placeholder="0.00"
                          value={formData.amount}
                          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                          style={{
                            flex: 1,
                            padding: "0 10px",
                            height: "100%",
                            border: "none",
                            fontSize: 13.5,
                            fontWeight: 800,
                            color: "#0f172a",
                            outline: "none",
                            fontFamily: "monospace",
                            width: "100%",
                          }}
                        />
                      </div>
                      {/* Quick Presets */}
                      <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                        <button
                          type="button"
                          onClick={() => handleQuickAmount(500)}
                          style={{
                            flex: 1,
                            padding: "3px 0",
                            borderRadius: 5,
                            background: "#f1f5f9",
                            border: "1px solid #e2e8f0",
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#475569",
                            cursor: "pointer",
                          }}
                          className="hover:bg-slate-200"
                        >
                          +500
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickAmount(1000)}
                          style={{
                            flex: 1,
                            padding: "3px 0",
                            borderRadius: 5,
                            background: "#f1f5f9",
                            border: "1px solid #e2e8f0",
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#475569",
                            cursor: "pointer",
                          }}
                          className="hover:bg-slate-200"
                        >
                          +1,000
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickAmount(5000)}
                          style={{
                            flex: 1,
                            padding: "3px 0",
                            borderRadius: 5,
                            background: "#f1f5f9",
                            border: "1px solid #e2e8f0",
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: "#475569",
                            cursor: "pointer",
                          }}
                          className="hover:bg-slate-200"
                        >
                          +5,000
                        </button>
                      </div>
                    </div>

                    {/* Date */}
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 4,
                        }}
                      >
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 3,
                            fontSize: 11.5,
                            fontWeight: 800,
                            color: "#0f172a",
                          }}
                        >
                          <span style={{ color: "#059669" }}>📅</span>
                          <span>Date</span>
                          <span style={{ color: "#dc2626" }}>*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, expense_date: todayStr })}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            padding: "1px 6px",
                            borderRadius: 8,
                            background: "#ecfdf5",
                            border: "1px solid #a7f3d0",
                            color: "#059669",
                            fontSize: 10,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#10b981" }} />
                          Today
                        </button>
                      </div>
                      <input
                        type="date"
                        required
                        value={formData.expense_date}
                        onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                        style={{
                          width: "100%",
                          height: 38,
                          padding: "0 8px",
                          borderRadius: 8,
                          border: "1.5px solid #cbd5e1",
                          fontSize: 12,
                          fontWeight: 700,
                          color: "#0f172a",
                          outline: "none",
                          boxSizing: "border-box",
                          background: "#ffffff",
                          fontFamily: "monospace",
                        }}
                      />
                    </div>
                  </div>

                  {/* Expense Preview Card */}
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1.5px dashed #86efac",
                      borderRadius: 10,
                      padding: "10px 14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 800, color: "#166534" }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>Expense Preview</span>
                      </div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: "#15803d", fontFamily: "monospace" }}>
                        {formData.expense_date || todayStr}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 1 }}>
                      <div style={{ minWidth: 0, flex: 1, paddingRight: 8 }}>
                        {(formData.creatingNewFolder ? formData.new_folder_name.trim() : formData.folder_name.trim()) && (
                          <div style={{ marginBottom: 4 }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                fontSize: 10,
                                fontWeight: 800,
                                padding: "1px 7px",
                                borderRadius: 999,
                                background: "#fef3c7",
                                color: "#92400e",
                                border: "1px solid #fde68a",
                              }}
                            >
                              📁 {formData.creatingNewFolder ? formData.new_folder_name.trim() : formData.folder_name.trim()}
                            </span>
                          </div>
                        )}
                        <div style={{ fontSize: 10, color: "#475569", fontWeight: 600 }}>Description</div>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 800,
                            color: "#0f172a",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            lineHeight: 1.2,
                          }}
                        >
                          {formData.title?.trim() || "Untitled Expense"}
                        </div>

                        <div style={{ fontSize: 10, color: "#475569", fontWeight: 600, marginTop: 4 }}>Amount</div>
                        <div
                          style={{
                            fontSize: 18,
                            fontWeight: 900,
                            color: "#0f172a",
                            fontFamily: "monospace",
                            lineHeight: 1.1,
                          }}
                        >
                          {currencySymbol} {Number(formData.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>

                      {/* Aesthetic Receipt Slip Illustration with Checkmark */}
                      <div style={{ flexShrink: 0 }}>
                        <svg width="48" height="48" viewBox="0 0 68 68" fill="none">
                          <rect x="10" y="6" width="44" height="54" rx="6" fill="#ffffff" stroke="#86efac" strokeWidth="2" />
                          <line x1="18" y1="16" x2="38" y2="16" stroke="#86efac" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="18" y1="24" x2="46" y2="24" stroke="#bbf7d0" strokeWidth="2" strokeLinecap="round" />
                          <line x1="18" y1="31" x2="42" y2="31" stroke="#bbf7d0" strokeWidth="2" strokeLinecap="round" />
                          <line x1="18" y1="38" x2="34" y2="38" stroke="#bbf7d0" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="50" cy="50" r="13" fill="#10b981" />
                          <path d="M45 50l3.5 3.5 7.5-7.5" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Footer Bar */}
            <div
              style={{
                padding: "10px 20px",
                borderTop: "1px solid #f1f5f9",
                background: "#fafbfc",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 11.5, color: "#64748b", display: "inline-flex", alignItems: "center", gap: 4 }}>
                <span style={{ color: "#3b82f6" }}>ℹ️</span>
                <span>Fields with <span style={{ color: "#dc2626" }}>*</span> are required</span>
              </span>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{
                    padding: "7px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                  className="hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => submitExpenseRecord(true)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: "1.5px solid #10b981",
                    background: "#ecfdf5",
                    color: "#047857",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: isPending ? "not-allowed" : "pointer",
                    transition: "all 0.15s ease",
                  }}
                  title="Save this item and keep the folder selected to quickly add the next item"
                >
                  <span>＋ Save &amp; Add Another</span>
                </button>

                <button
                  type="submit"
                  disabled={isPending}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: isPending ? "not-allowed" : "pointer",
                    boxShadow: "0 2px 6px rgba(5, 150, 105, 0.3)",
                    transition: "all 0.15s ease",
                  }}
                  className="hover:brightness-110 active:scale-[0.98]"
                >
                  {isPending ? (
                    <span>Saving...</span>
                  ) : (
                    <>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                      <span>Save Expense</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ─── EXPENSE FOLDERS SECTION (Professional SaaS UI, 100% Mobile Responsive) ─── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
              <FolderIcon size={16} />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider leading-tight">
                Expense Folders
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {recipeCostSheetEnabled
                  ? "Click any folder to open its Recipe Cost Calculator Sheet & folder expenses (e.g. Pizza Sauce, Dough)."
                  : "Organize multi-item costs into optional folders (e.g. Pizza Crust, Packaging)."}
              </p>
            </div>
          </div>

          {!showNewFolderInput ? (
            <button
              type="button"
              onClick={() => {
                setFolderError(null);
                setShowNewFolderInput(true);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
            >
              <FolderPlusIcon size={14} />
              <span>New Folder</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <input
                type="text"
                autoFocus
                placeholder="Folder name (e.g. Pizza Crust)"
                value={newFolderDraft}
                onChange={(e) => setNewFolderDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateStandaloneFolder();
                  }
                  if (e.key === "Escape") {
                    setShowNewFolderInput(false);
                    setFolderError(null);
                  }
                }}
                className="flex-1 sm:w-52 px-3 py-1.5 rounded-lg border border-amber-400 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="button"
                disabled={isPending}
                onClick={handleCreateStandaloneFolder}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewFolderInput(false);
                  setFolderError(null);
                }}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                title="Cancel"
              >
                <CloseIcon size={13} />
              </button>
            </div>
          )}
        </div>

        {folderError && (
          <p className="text-[11px] font-semibold text-red-600">{folderError}</p>
        )}

        {/* Responsive Folder Cards Grid */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {/* All Expenses Card */}
          <button
            type="button"
            onClick={() => setSelectedFolder("__ALL__")}
            className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 sm:min-w-[165px] ${
              selectedFolder === "__ALL__"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                : "bg-slate-50/80 hover:bg-slate-100 text-slate-800 border-slate-200"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                selectedFolder === "__ALL__"
                  ? "bg-white/15 text-white"
                  : "bg-white text-slate-600 border border-slate-200"
              }`}
            >
              <LayersIcon size={14} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold leading-tight truncate">All Expenses</div>
              <div
                className={`text-[10.5px] font-mono mt-0.5 ${
                  selectedFolder === "__ALL__" ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {expenses.length} items &bull; {currencySymbol}{metrics.allTimeTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </button>

          {/* Standalone (No Folder) Card */}
          {allFolders.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFolder("__NONE__")}
              className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 sm:min-w-[160px] ${
                selectedFolder === "__NONE__"
                  ? "bg-slate-800 text-white border-slate-800 shadow-sm"
                  : "bg-slate-50/80 hover:bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedFolder === "__NONE__"
                    ? "bg-white/15 text-white"
                    : "bg-white text-slate-500 border border-slate-200"
                }`}
              >
                <FileTextIcon size={14} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">No Folder</div>
                <div
                  className={`text-[10.5px] font-mono mt-0.5 ${
                    selectedFolder === "__NONE__" ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {folderStats.standaloneCount} items &bull; {currencySymbol}{folderStats.standaloneTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
              </div>
            </button>
          )}

          {/* Custom Folder Cards */}
          {allFolders.map((folder) => {
            const st = folderStats.stats.get(folder.toLowerCase()) || { count: 0, total: 0 };
            const rSt = recipeFolderStats.get(folder.toLowerCase());
            const isSelected = selectedFolder.toLowerCase() === folder.toLowerCase();
            return (
              <div
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                className={`px-3.5 py-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 sm:min-w-[205px] ${
                  isSelected
                    ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                    : "bg-white hover:bg-amber-50/60 text-slate-900 border-slate-200 hover:border-amber-300"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-amber-50 text-amber-600 border border-amber-200"
                    }`}
                  >
                    <FolderIcon size={14} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight truncate max-w-[130px]">
                      {folder}
                    </div>
                    <div
                      className={`text-[10.5px] font-mono mt-0.5 ${
                        isSelected ? "text-amber-100" : "text-slate-500"
                      }`}
                    >
                      {st.count} {st.count === 1 ? "item" : "items"} &bull; {currencySymbol}{st.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    {recipeCostSheetEnabled && rSt && rSt.count > 0 && (
                      <div
                        className={`text-[10px] font-mono font-bold mt-0.5 ${
                          isSelected ? "text-white/95" : "text-emerald-700"
                        }`}
                      >
                        Recipe: {currencySymbol}{rSt.totalCost.toFixed(2)} ({rSt.count})
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setSelectedFolder(folder);
                      handleToggleAddModal(folder);
                    }}
                    title={`Add expense inside "${folder}"`}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition ${
                      isSelected
                        ? "bg-white/20 hover:bg-white/30 text-white"
                        : "bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200"
                    }`}
                  >
                    <PlusIcon size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDeleteFolder(folder);
                    }}
                    title={`Delete folder "${folder}" (expenses stay safe)`}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition ${
                      isSelected
                        ? "bg-white/15 hover:bg-red-600 text-white"
                        : "bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200"
                    }`}
                  >
                    <TrashIcon size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Folder Action Bar */}
        {selectedFolder !== "__ALL__" && selectedFolder !== "__NONE__" && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <span>Active Folder:</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                <FolderIcon size={12} />
                <span>{selectedFolder}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleToggleAddModal(selectedFolder)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shadow-2xs"
            >
              <PlusIcon size={12} />
              <span>Add Item to &quot;{selectedFolder}&quot;</span>
            </button>
          </div>
        )}
      </div>

      {/* ─── RECIPE COST CALCULATOR SHEET (Only shown when enabled in Settings & a folder is selected) ─── */}
      {recipeCostSheetEnabled &&
        selectedFolder !== "__ALL__" &&
        selectedFolder !== "__NONE__" && (
          <FolderRecipeCostSheet
            folderName={selectedFolder}
            initialBatchYield={folderBatchYields[selectedFolder.toLowerCase()] || ""}
            initialSheetConfig={folderSheetConfigs[selectedFolder.toLowerCase()] || null}
            items={activeFolderRecipeItems}
            currencySymbol={currencySymbol}
            shopName={shopName}
            onItemSaved={(savedItem) => {
              setRecipeItems((prev) => {
                const exists = prev.some((it) => String(it.id) === String(savedItem.id));
                if (exists) {
                  return prev.map((it) =>
                    String(it.id) === String(savedItem.id) ? savedItem : it
                  );
                }
                return [...prev, savedItem];
              });
            }}
            onItemDeleted={(deletedId) => {
              setRecipeItems((prev) =>
                prev.filter((it) => String(it.id) !== String(deletedId))
              );
            }}
            onBatchYieldSaved={(fName, yieldVal) => {
              setFolderBatchYields((prev) => ({
                ...prev,
                [fName.trim().toLowerCase()]: yieldVal,
              }));
            }}
            onSheetConfigSaved={(fName, cfg) => {
              setFolderSheetConfigs((prev) => ({
                ...prev,
                [fName.trim().toLowerCase()]: cfg,
              }));
            }}
            onLogTotalAsExpense={handleLogRecipeTotalAsExpense}
          />
        )}

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex items-center justify-between gap-2.5">
        <div className="flex-1 relative">
          <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search expense title, folder, notes, or date..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-red-500 focus:bg-white focus:outline-none transition-colors"
          />
        </div>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1.5 rounded-lg bg-slate-100 cursor-pointer shrink-0"
          >
            Clear
          </button>
        )}
      </div>

      {/* Expenses List (Desktop Table + Mobile Responsive Cards) */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        {filteredExpenses.length === 0 ? (
          <div className="p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <FileTextIcon size={22} />
            </div>
            <p className="text-slate-900 font-bold text-sm">No expenses found</p>
            <p className="text-slate-500 text-xs mt-1 max-w-xs">
              Click &quot;Record Expense&quot; to log shop costs, raw materials, or bills.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Responsive Card View (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredExpenses.map((exp) => (
                <div key={exp.id} className="p-3.5 space-y-2.5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 text-sm leading-snug break-words">
                        {exp.title}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap mt-1">
                        <span className="text-[11px] font-mono text-slate-500">
                          {exp.expense_date}
                        </span>
                        {exp.folder_name && (
                          <button
                            type="button"
                            onClick={() => setSelectedFolder(exp.folder_name!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                          >
                            <FolderIcon size={10} />
                            <span>{exp.folder_name}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="font-mono font-black text-red-600 text-sm shrink-0">
                      {currencySymbol}
                      {Number(exp.amount).toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] text-slate-500 truncate flex-1">
                      {exp.notes || "No notes"}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(ev) => handleOpenInfoPopover(exp, ev)}
                        title="Added date & time"
                        className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          infoPopover?.expense.id === exp.id
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-blue-50/70 hover:bg-blue-100 text-blue-600 border-blue-200"
                        }`}
                      >
                        <InfoIcon size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintExpensesSlip([exp])}
                        title="Print voucher slip"
                        className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <PrinterIcon size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(exp.id)}
                        disabled={isPending}
                        title="Delete expense"
                        className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Data Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-bold">Date</th>
                    <th className="py-3 px-4 font-bold">Expense Title / Description</th>
                    <th className="py-3 px-4 font-bold">Notes / Vendor / Bill #</th>
                    <th className="py-3 px-4 font-bold text-right">Amount</th>
                    <th className="py-3 px-4 font-bold text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {exp.expense_date}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{exp.title}</span>
                          {exp.folder_name && (
                            <button
                              type="button"
                              onClick={() => setSelectedFolder(exp.folder_name!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer transition"
                              title={`Filter by folder: ${exp.folder_name}`}
                            >
                              <FolderIcon size={10} />
                              <span>{exp.folder_name}</span>
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                        {exp.notes || "—"}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-red-600 text-right text-sm whitespace-nowrap">
                        {currencySymbol}
                        {Number(exp.amount).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={(ev) => handleOpenInfoPopover(exp, ev)}
                            title="View exact added time"
                            className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                              infoPopover?.expense.id === exp.id
                                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                                : "bg-blue-50/70 hover:bg-blue-100 text-blue-600 border-blue-200"
                            }`}
                          >
                            <InfoIcon size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintExpensesSlip([exp])}
                            title="Print voucher slip"
                            className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <PrinterIcon size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(exp.id)}
                            disabled={isPending}
                            title="Delete expense"
                            className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ─── COMPACT FLOATING INFO POPOVER (Small Dialog Box, NOT Full Popup) ─── */}
      {infoPopover && (() => {
        const ts = formatExactAddedTimestamp(infoPopover.expense.created_at);
        return (
          <>
            {/* Invisible click-outside layer (no dark backdrop) */}
            <div
              className="fixed inset-0 z-[998]"
              onClick={() => setInfoPopover(null)}
            />
            <div
              style={{
                position: "fixed",
                top: `${infoPopover.top}px`,
                left: `${infoPopover.left}px`,
                width: "248px",
                zIndex: 999,
              }}
              className="bg-white rounded-xl shadow-xl border border-slate-200/90 p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                <div className="flex items-center gap-1.5 text-blue-600">
                  <ClockIcon size={13} />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider">
                    Added Time
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {ts.relativeText && (
                    <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 text-[9.5px] font-bold">
                      {ts.relativeText}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setInfoPopover(null)}
                    className="w-5 h-5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 inline-flex items-center justify-center cursor-pointer"
                    title="Close"
                  >
                    <CloseIcon size={11} />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-sm font-mono font-black text-slate-900 leading-tight">
                  {ts.timeText}
                </div>
                <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                  {ts.dateText} (PKT)
                </div>
              </div>

              <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[10.5px] text-slate-500">
                <span className="truncate font-semibold text-slate-700 max-w-[130px]">
                  {infoPopover.expense.title}
                </span>
                {infoPopover.expense.folder_name ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold shrink-0">
                    <FolderIcon size={9} />
                    <span className="max-w-[70px] truncate">{infoPopover.expense.folder_name}</span>
                  </span>
                ) : (
                  <span className="font-mono text-slate-400 shrink-0">
                    {infoPopover.expense.expense_date}
                  </span>
                )}
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
}
