"use client";

import { useState, useTransition, useMemo, useEffect } from "react";
import type {
  ExpenseFolderRecipeItem,
  RecipeSheetConfig,
  RecipeSheetCustomColumn,
  RecipeSheetHeaders,
} from "@/types/menu";
import {
  upsertExpenseFolderRecipeItem,
  deleteExpenseFolderRecipeItem,
  updateExpenseFolderBatchYield,
  updateExpenseFolderSheetConfig,
} from "@/lib/admin-actions";

const UNIT_OPTIONS = ["GM", "KG", "ML", "LTR", "PCS", "PACK", "BTL", "TBSP", "TSP"] as const;

type BuiltInHeaderKey = keyof RecipeSheetHeaders;

function getDefaultHeaders(currencySymbol: string): Record<BuiltInHeaderKey, string> {
  return {
    sn: "SN",
    ingredient_name: "INGREDIENTS",
    unit: "UNIT",
    purchase_quantity: "PURCHASE QTY",
    purchase_cost: `COST (${currencySymbol.trim()})`,
    quantity_needed: "QTY NEEDED",
    calculated_cost: "CALCULATED COST",
  };
}

/* ─── Crisp Vector SVG Icons (Zero Blurry Emojis) ─── */
const SvgIcon = ({
  size = 14,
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

const SheetIcon = ({ size = 16, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18" />
    <path d="M3 15h18" />
    <path d="M9 9v12" />
  </SvgIcon>
);

const PlusIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </SvgIcon>
);

const ColumnPlusIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <rect x="3" y="3" width="8" height="18" rx="1.5" />
    <path d="M17 8v8" />
    <path d="M13 12h8" />
  </SvgIcon>
);

const PrinterIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </SvgIcon>
);

const EditIcon = ({ size = 12, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </SvgIcon>
);

const TrashIcon = ({ size = 13, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </SvgIcon>
);

const CheckIcon = ({ size = 13, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <polyline points="20 6 9 17 4 12" />
  </SvgIcon>
);

const CloseIcon = ({ size = 13, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </SvgIcon>
);

const ReceiptPlusIcon = ({ size = 14, className = "" }: { size?: number; className?: string }) => (
  <SvgIcon size={size} className={className}>
    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
    <path d="M12 8v6" />
    <path d="M9 11h6" />
  </SvgIcon>
);

export function computeIngredientCost(
  purchaseQty: number,
  purchaseCost: number,
  qtyNeeded: number
): number {
  const pq = Number(purchaseQty) || 0;
  const pc = Number(purchaseCost) || 0;
  const qn = Number(qtyNeeded) || 0;
  if (pq <= 0 || pc < 0 || qn <= 0) return 0;
  return (pc / pq) * qn;
}

function parseBatchYield(raw?: string | null): { value: number; unit: string } | null {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
  if (!match) return null;
  const value = parseFloat(match[1]);
  if (isNaN(value) || value <= 0) return null;
  const unit = (match[2] || "UNIT").toUpperCase();
  return { value, unit };
}

function formatQty(n: number): string {
  if (!isFinite(n)) return "0";
  return Number.isInteger(n) ? String(n) : Number(n.toFixed(3)).toString();
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface FolderRecipeCostSheetProps {
  folderName: string;
  initialBatchYield?: string | null;
  initialSheetConfig?: RecipeSheetConfig | null;
  items: ExpenseFolderRecipeItem[];
  currencySymbol: string;
  shopName?: string;
  onItemSaved: (item: ExpenseFolderRecipeItem) => void;
  onItemDeleted: (id: number | string) => void;
  onBatchYieldSaved: (folderName: string, batchYield: string) => void;
  onSheetConfigSaved?: (folderName: string, config: RecipeSheetConfig) => void;
  onLogTotalAsExpense?: (totalCost: number, folderName: string, batchYield: string) => void;
}

export default function FolderRecipeCostSheet({
  folderName,
  initialBatchYield = "",
  initialSheetConfig = null,
  items,
  currencySymbol,
  shopName,
  onItemSaved,
  onItemDeleted,
  onBatchYieldSaved,
  onSheetConfigSaved,
  onLogTotalAsExpense,
}: FolderRecipeCostSheetProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const defaultHeaders = useMemo(() => getDefaultHeaders(currencySymbol), [currencySymbol]);

  // Dynamic editable headers & custom columns (persisted per folder in DB!)
  const [headers, setHeaders] = useState<RecipeSheetHeaders>(
    () => initialSheetConfig?.headers || {}
  );
  const [customColumns, setCustomColumns] = useState<RecipeSheetCustomColumn[]>(
    () => initialSheetConfig?.custom_columns || []
  );

  // Inline heading editing state (either built-in key or custom column id)
  const [editingHeaderKey, setEditingHeaderKey] = useState<string | null>(null);
  const [editingHeaderValue, setEditingHeaderValue] = useState("");

  // "+ Add Column" inline panel state
  const [showAddColumnBar, setShowAddColumnBar] = useState(false);
  const [newColLabel, setNewColLabel] = useState("");
  const [newColType, setNewColType] = useState<"text" | "number">("text");

  // Mobile-friendly "Manage Headings" drawer
  const [showMobileHeadingsPanel, setShowMobileHeadingsPanel] = useState(false);

  // Batch Yield inline edit (e.g. "2KG")
  const [batchYieldDraft, setBatchYieldDraft] = useState(initialBatchYield || "");
  const [editingYield, setEditingYield] = useState(false);

  useEffect(() => {
    setBatchYieldDraft(initialBatchYield || "");
    setHeaders(initialSheetConfig?.headers || {});
    setCustomColumns(initialSheetConfig?.custom_columns || []);
    setEditingYield(false);
    setEditingId(null);
    setEditingHeaderKey(null);
    setShowAddColumnBar(false);
    setShowMobileHeadingsPanel(false);
    setError(null);
  }, [folderName, initialBatchYield, initialSheetConfig]);

  const getHeaderLabel = (key: BuiltInHeaderKey): string => {
    const custom = headers[key];
    return custom && custom.trim() ? custom.trim() : defaultHeaders[key];
  };

  // Persist updated sheet config to DB
  const persistSheetConfig = (
    nextHeaders: RecipeSheetHeaders,
    nextCols: RecipeSheetCustomColumn[]
  ) => {
    const cleanConfig: RecipeSheetConfig = {
      headers: nextHeaders,
      custom_columns: nextCols,
    };
    setHeaders(nextHeaders);
    setCustomColumns(nextCols);
    onSheetConfigSaved?.(folderName, cleanConfig);

    startTransition(async () => {
      const res = await updateExpenseFolderSheetConfig(folderName, {
        headers: nextHeaders as Record<string, string>,
        custom_columns: nextCols,
      });
      if (res.error) {
        setError(res.error);
      }
    });
  };

  const handleStartEditHeader = (key: string, currentLabel: string) => {
    setEditingHeaderKey(key);
    setEditingHeaderValue(currentLabel);
  };

  const handleCommitEditHeader = () => {
    if (!editingHeaderKey) return;
    const trimmed = editingHeaderValue.trim();

    if (editingHeaderKey.startsWith("custom:")) {
      const colId = editingHeaderKey.replace("custom:", "");
      if (!trimmed) {
        setEditingHeaderKey(null);
        return;
      }
      const nextCols = customColumns.map((c) =>
        c.id === colId ? { ...c, label: trimmed } : c
      );
      setEditingHeaderKey(null);
      persistSheetConfig(headers, nextCols);
    } else {
      const builtInKey = editingHeaderKey as BuiltInHeaderKey;
      const nextHeaders: RecipeSheetHeaders = { ...headers };
      if (!trimmed || trimmed.toUpperCase() === defaultHeaders[builtInKey].toUpperCase()) {
        delete nextHeaders[builtInKey];
      } else {
        nextHeaders[builtInKey] = trimmed;
      }
      setEditingHeaderKey(null);
      persistSheetConfig(nextHeaders, customColumns);
    }
  };

  const handleAddCustomColumn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    const label = newColLabel.trim();
    if (!label) {
      setError("Please enter a heading name for the new column (e.g. Supplier, Brand, Notes).");
      return;
    }

    const id = `col_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextCols: RecipeSheetCustomColumn[] = [
      ...customColumns,
      { id, label, type: newColType },
    ];
    setNewColLabel("");
    setNewColType("text");
    setShowAddColumnBar(false);
    persistSheetConfig(headers, nextCols);
  };

  const handleDeleteCustomColumn = (col: RecipeSheetCustomColumn) => {
    if (!confirm(`Remove column "${col.label}" from this sheet?`)) return;
    const nextCols = customColumns.filter((c) => c.id !== col.id);
    persistSheetConfig(headers, nextCols);
  };

  // New ingredient quick-add form state
  const [newRow, setNewRow] = useState<{
    ingredient_name: string;
    unit: string;
    purchase_quantity: string;
    purchase_cost: string;
    quantity_needed: string;
    custom_fields: Record<string, string>;
  }>({
    ingredient_name: "",
    unit: "GM",
    purchase_quantity: "",
    purchase_cost: "",
    quantity_needed: "",
    custom_fields: {},
  });

  // Inline row edit state
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    ingredient_name: string;
    unit: string;
    purchase_quantity: string;
    purchase_cost: string;
    quantity_needed: string;
    custom_fields: Record<string, string>;
  }>({
    ingredient_name: "",
    unit: "GM",
    purchase_quantity: "",
    purchase_cost: "",
    quantity_needed: "",
    custom_fields: {},
  });

  const liveNewRowCost = useMemo(() => {
    return computeIngredientCost(
      parseFloat(newRow.purchase_quantity) || 0,
      parseFloat(newRow.purchase_cost) || 0,
      parseFloat(newRow.quantity_needed) || 0
    );
  }, [newRow.purchase_quantity, newRow.purchase_cost, newRow.quantity_needed]);

  const liveEditRowCost = useMemo(() => {
    return computeIngredientCost(
      parseFloat(editDraft.purchase_quantity) || 0,
      parseFloat(editDraft.purchase_cost) || 0,
      parseFloat(editDraft.quantity_needed) || 0
    );
  }, [editDraft.purchase_quantity, editDraft.purchase_cost, editDraft.quantity_needed]);

  const totalRecipeCost = useMemo(() => {
    return items.reduce(
      (sum, it) => sum + computeIngredientCost(it.purchase_quantity, it.purchase_cost, it.quantity_needed),
      0
    );
  }, [items]);

  const parsedYield = useMemo(() => parseBatchYield(batchYieldDraft), [batchYieldDraft]);

  const handleAddRow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const name = newRow.ingredient_name.trim();
    const pq = newRow.purchase_quantity.trim() === "" ? 0 : parseFloat(newRow.purchase_quantity);
    const pc = newRow.purchase_cost.trim() === "" ? 0 : parseFloat(newRow.purchase_cost);
    const qn = newRow.quantity_needed.trim() === "" ? 0 : parseFloat(newRow.quantity_needed);

    if (!name) {
      setError(`Please enter ${getHeaderLabel("ingredient_name")} (required).`);
      return;
    }
    if (isNaN(pq) || pq < 0) {
      setError(`${getHeaderLabel("purchase_quantity")} cannot be negative.`);
      return;
    }
    if (isNaN(pc) || pc < 0) {
      setError(`${getHeaderLabel("purchase_cost")} cannot be negative.`);
      return;
    }
    if (isNaN(qn) || qn < 0) {
      setError(`${getHeaderLabel("quantity_needed")} cannot be negative.`);
      return;
    }

    startTransition(async () => {
      const res = await upsertExpenseFolderRecipeItem({
        folder_name: folderName,
        ingredient_name: name,
        unit: newRow.unit,
        purchase_quantity: pq,
        purchase_cost: pc,
        quantity_needed: qn,
        custom_fields: newRow.custom_fields,
        sort_order: items.length,
      });

      if (res.error) {
        setError(res.error);
      } else if (res.item) {
        onItemSaved(res.item);
        setNewRow({
          ingredient_name: "",
          unit: newRow.unit,
          purchase_quantity: "",
          purchase_cost: "",
          quantity_needed: "",
          custom_fields: {},
        });
      }
    });
  };

  const handleStartEdit = (item: ExpenseFolderRecipeItem) => {
    setError(null);
    setEditingId(item.id);
    setEditDraft({
      ingredient_name: item.ingredient_name,
      unit: item.unit || "GM",
      purchase_quantity: item.purchase_quantity ? String(item.purchase_quantity) : "",
      purchase_cost: item.purchase_cost ? String(item.purchase_cost) : "",
      quantity_needed: item.quantity_needed ? String(item.quantity_needed) : "",
      custom_fields: { ...(item.custom_fields || {}) },
    });
  };

  const handleSaveEdit = (id: number | string) => {
    setError(null);
    const name = editDraft.ingredient_name.trim();
    const pq = editDraft.purchase_quantity.trim() === "" ? 0 : parseFloat(editDraft.purchase_quantity);
    const pc = editDraft.purchase_cost.trim() === "" ? 0 : parseFloat(editDraft.purchase_cost);
    const qn = editDraft.quantity_needed.trim() === "" ? 0 : parseFloat(editDraft.quantity_needed);

    if (!name) {
      setError(`${getHeaderLabel("ingredient_name")} cannot be empty.`);
      return;
    }
    if (isNaN(pq) || pq < 0) {
      setError(`${getHeaderLabel("purchase_quantity")} cannot be negative.`);
      return;
    }
    if (isNaN(pc) || pc < 0) {
      setError(`${getHeaderLabel("purchase_cost")} cannot be negative.`);
      return;
    }
    if (isNaN(qn) || qn < 0) {
      setError(`${getHeaderLabel("quantity_needed")} cannot be negative.`);
      return;
    }

    startTransition(async () => {
      const res = await upsertExpenseFolderRecipeItem({
        id,
        folder_name: folderName,
        ingredient_name: name,
        unit: editDraft.unit,
        purchase_quantity: pq,
        purchase_cost: pc,
        quantity_needed: qn,
        custom_fields: editDraft.custom_fields,
      });
      if (res.error) {
        setError(res.error);
      } else if (res.item) {
        onItemSaved(res.item);
        setEditingId(null);
      }
    });
  };

  const handleDeleteRow = (id: number | string, ingredientName: string) => {
    if (!confirm(`Remove "${ingredientName}" from ${folderName} recipe sheet?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteExpenseFolderRecipeItem(id);
      if (res.error) {
        setError(res.error);
      } else {
        onItemDeleted(id);
        if (editingId === id) setEditingId(null);
      }
    });
  };

  const handleSaveBatchYield = () => {
    setError(null);
    const clean = batchYieldDraft.trim();
    startTransition(async () => {
      const res = await updateExpenseFolderBatchYield(folderName, clean);
      if (res.error) {
        setError(res.error);
      } else {
        onBatchYieldSaved(folderName, clean);
        setEditingYield(false);
      }
    });
  };

  const handlePrintSheet = () => {
    const printWindow = window.open("", "_blank", "width=980,height=860");
    if (!printWindow) {
      alert("Please allow pop-ups to print the recipe cost sheet.");
      return;
    }

    const displayTitle = batchYieldDraft.trim()
      ? `${folderName.toUpperCase()} (${batchYieldDraft.trim().toUpperCase()})`
      : folderName.toUpperCase();

    const dateStr = new Date().toLocaleDateString("en-PK", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const customHeaderCells = customColumns
      .map(
        (col) =>
          `<th class="col-custom" style="text-align:${col.type === "number" ? "right" : "left"};">${escapeHtml(col.label.toUpperCase())}</th>`
      )
      .join("");

    const totalColCount = 7 + customColumns.length;

    const rowsHtml = items
      .map((it, idx) => {
        const calc = computeIngredientCost(it.purchase_quantity, it.purchase_cost, it.quantity_needed);
        const customCells = customColumns
          .map((col) => {
            const val = it.custom_fields?.[col.id] || "—";
            return `<td style="text-align:${col.type === "number" ? "right;font-family:monospace;" : "left;"}">${escapeHtml(val)}</td>`;
          })
          .join("");
        return `
          <tr>
            <td style="text-align:center;font-weight:700;">${idx + 1}</td>
            <td style="font-weight:700;text-transform:uppercase;">${escapeHtml(it.ingredient_name)}</td>
            <td style="text-align:center;font-weight:600;">${escapeHtml(it.unit)}</td>
            <td style="text-align:right;font-family:monospace;">${it.purchase_quantity ? formatQty(it.purchase_quantity) : "—"}</td>
            <td style="text-align:right;font-family:monospace;">${it.purchase_cost ? Number(it.purchase_cost).toFixed(2) : "—"}</td>
            <td style="text-align:right;font-family:monospace;">${it.quantity_needed ? formatQty(it.quantity_needed) : "—"}</td>
            <td style="text-align:right;font-family:monospace;font-weight:800;color:#0f172a;">${currencySymbol} ${calc.toFixed(2)}</td>
            ${customCells}
          </tr>
        `;
      })
      .join("");

    const trailingEmptyTds = customColumns.map(() => `<td></td>`).join("");

    const perUnitRow =
      parsedYield && totalRecipeCost > 0
        ? `
          <tr style="background:#f8fafc;">
            <td colspan="6" style="text-align:right;font-weight:700;color:#475569;">COST PER 1 ${escapeHtml(parsedYield.unit)}</td>
            <td style="text-align:right;font-family:monospace;font-weight:800;color:#059669;">${currencySymbol} ${(totalRecipeCost / parsedYield.value).toFixed(2)}</td>
            ${trailingEmptyTds}
          </tr>
        `
        : "";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>RECIPE COST - ${escapeHtml(displayTitle)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #fff; }
    .top-bar { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .sheet-title { font-size: 20px; font-weight: 900; letter-spacing: 0.5px; margin: 0; }
    .recipe-name { font-size: 14px; font-weight: 800; margin-top: 4px; color: #1e293b; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th, td { border: 1px solid #94a3b8; padding: 7px 9px; }
    th.col-sn { background: #f1f5f9; color: #0f172a; text-align: center; }
    th.col-yellow { background: #fde047; color: #0f172a; }
    th.col-blue { background: #c7d2fe; color: #0f172a; }
    th.col-custom { background: #ccfbf1; color: #0f172a; }
    tr.total-row td { background: #fef3c7; font-weight: 900; font-size: 13px; border-top: 2px solid #0f172a; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 14px;">
    <button onclick="window.print()" style="padding: 8px 18px; background: #0f172a; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer;">
      Print Recipe Cost Sheet
    </button>
  </div>
  <div class="top-bar">
    <div>
      <div style="font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">${escapeHtml(shopName || "KITCHEN COSTING")}</div>
      <h1 class="sheet-title">RECIPE COST</h1>
      <div class="recipe-name">NAME = ${escapeHtml(displayTitle)}</div>
    </div>
    <div style="text-align: right; font-size: 11px; color: #475569;">
      <div>Date: <b>${dateStr}</b></div>
      <div>Items: <b>${items.length}</b></div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th class="col-sn" style="width: 44px;">${escapeHtml(getHeaderLabel("sn").toUpperCase())}</th>
        <th class="col-yellow" style="text-align:left;">${escapeHtml(getHeaderLabel("ingredient_name").toUpperCase())}</th>
        <th class="col-blue" style="width: 68px; text-align:center;">${escapeHtml(getHeaderLabel("unit").toUpperCase())}</th>
        <th class="col-yellow" style="text-align:right;">${escapeHtml(getHeaderLabel("purchase_quantity").toUpperCase())}</th>
        <th class="col-blue" style="text-align:right;">${escapeHtml(getHeaderLabel("purchase_cost").toUpperCase())}</th>
        <th class="col-yellow" style="text-align:right;">${escapeHtml(getHeaderLabel("quantity_needed").toUpperCase())}</th>
        <th class="col-blue" style="text-align:right;">${escapeHtml(getHeaderLabel("calculated_cost").toUpperCase())}</th>
        ${customHeaderCells}
      </tr>
    </thead>
    <tbody>
      ${
        rowsHtml ||
        `<tr><td colspan="${totalColCount}" style="text-align:center;color:#64748b;padding:18px;">No ingredients added yet.</td></tr>`
      }
      <tr class="total-row">
        <td colspan="6" style="text-align:right;">TOTAL RECIPE COST</td>
        <td style="text-align:right;font-family:monospace;">${currencySymbol} ${totalRecipeCost.toFixed(2)}</td>
        ${trailingEmptyTds}
      </tr>
      ${perUnitRow}
    </tbody>
  </table>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  /* Helper to render an inline-editable column heading inside <th> */
  const renderEditableTh = (
    editKey: string,
    label: string,
    align: "left" | "center" | "right",
    customCol?: RecipeSheetCustomColumn
  ) => {
    const isEditingThis = editingHeaderKey === editKey;

    if (isEditingThis) {
      return (
        <div className="flex items-center gap-1">
          <input
            type="text"
            autoFocus
            value={editingHeaderValue}
            onChange={(e) => setEditingHeaderValue(e.target.value)}
            onBlur={handleCommitEditHeader}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCommitEditHeader();
              }
              if (e.key === "Escape") {
                setEditingHeaderKey(null);
              }
            }}
            className="w-full min-w-[60px] px-1.5 py-0.5 rounded bg-white border border-slate-900 text-[10.5px] font-black text-slate-900 uppercase focus:outline-none"
          />
        </div>
      );
    }

    const justify =
      align === "right"
        ? "justify-end"
        : align === "center"
        ? "justify-center"
        : "justify-start";

    return (
      <div className={`flex items-center gap-1 group ${justify}`}>
        <button
          type="button"
          onClick={() => handleStartEditHeader(editKey, label)}
          title="Click to edit column heading"
          className="inline-flex items-center gap-1 cursor-pointer hover:underline decoration-dotted underline-offset-2 text-inherit uppercase font-black tracking-wide"
        >
          <span>{label}</span>
          <span className="opacity-35 group-hover:opacity-100 transition-opacity">
            <EditIcon size={10} />
          </span>
        </button>
        {customCol && (
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              handleDeleteCustomColumn(customCol);
            }}
            title={`Remove "${customCol.label}" column`}
            className="w-4 h-4 rounded hover:bg-red-100 text-teal-800/50 hover:text-red-600 inline-flex items-center justify-center cursor-pointer transition ml-0.5"
          >
            <CloseIcon size={10} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-amber-200/90 rounded-2xl shadow-2xs overflow-hidden">
      {/* ─── Sheet Header Banner ─── */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-amber-50/90 via-white to-indigo-50/50 border-b border-amber-200/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5">
            <SheetIcon size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                Recipe Cost
              </span>
              <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight uppercase truncate">
                Name = {folderName}
                {batchYieldDraft.trim() && !editingYield ? ` (${batchYieldDraft.trim().toUpperCase()})` : ""}
              </h3>
            </div>

            {/* Editable Batch Yield / Size */}
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              {!editingYield ? (
                <button
                  type="button"
                  onClick={() => setEditingYield(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-amber-800 bg-white hover:bg-amber-50 px-2 py-0.5 rounded-md border border-slate-200 hover:border-amber-300 transition cursor-pointer"
                >
                  <EditIcon size={11} />
                  <span>
                    {batchYieldDraft.trim()
                      ? `Batch Size: ${batchYieldDraft.trim().toUpperCase()}`
                      : "Set Batch Size (e.g. 2KG)"}
                  </span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g. 2KG, 500ML, 10PCS"
                    value={batchYieldDraft}
                    onChange={(e) => setBatchYieldDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSaveBatchYield();
                      }
                      if (e.key === "Escape") {
                        setBatchYieldDraft(initialBatchYield || "");
                        setEditingYield(false);
                      }
                    }}
                    className="w-36 px-2 py-0.5 rounded-md border border-amber-400 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleSaveBatchYield}
                    className="px-2 py-0.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchYieldDraft(initialBatchYield || "");
                      setEditingYield(false);
                    }}
                    className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                    title="Cancel"
                  >
                    <CloseIcon size={11} />
                  </button>
                </div>
              )}

              <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                Click any table heading to rename it, or add custom columns.
              </span>
            </div>
          </div>
        </div>

        {/* Sheet Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAddColumnBar((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
              showAddColumnBar
                ? "bg-teal-600 text-white border-teal-600 shadow-2xs"
                : "bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white border-teal-200 hover:border-teal-600"
            }`}
            title="Add a new heading column with data field"
          >
            <ColumnPlusIcon size={13} />
            <span>Add Column</span>
          </button>

          {/* Mobile Headings Edit Button (< md only) */}
          <button
            type="button"
            onClick={() => setShowMobileHeadingsPanel((prev) => !prev)}
            className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition cursor-pointer"
          >
            <EditIcon size={12} />
            <span>Edit Headings</span>
          </button>

          {onLogTotalAsExpense && totalRecipeCost > 0 && (
            <button
              type="button"
              onClick={() => onLogTotalAsExpense(totalRecipeCost, folderName, batchYieldDraft.trim())}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 hover:border-emerald-600 text-xs font-bold transition cursor-pointer"
              title="Pre-fill this total recipe batch cost into Record Expense"
            >
              <ReceiptPlusIcon size={13} />
              <span>Log as Expense</span>
            </button>
          )}
          <button
            type="button"
            onClick={handlePrintSheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
            title="Print Excel-style Recipe Cost Sheet"
          >
            <PrinterIcon size={13} />
            <span>Print Sheet</span>
          </button>
        </div>
      </div>

      {/* ─── Inline "+ Add Column" Bar ─── */}
      {showAddColumnBar && (
        <form
          onSubmit={handleAddCustomColumn}
          className="px-4 py-3 bg-teal-50/70 border-b border-teal-200/80 flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <div className="flex items-center gap-2 text-teal-900 font-extrabold text-xs shrink-0">
            <ColumnPlusIcon size={14} />
            <span>New Heading + Field:</span>
          </div>
          <input
            type="text"
            autoFocus
            placeholder="Heading name (e.g. Supplier, Brand, Notes, Wastage...)"
            value={newColLabel}
            onChange={(e) => setNewColLabel(e.target.value)}
            className="flex-1 px-3 py-1.5 rounded-lg border border-teal-300 bg-white text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
          <select
            value={newColType}
            onChange={(e) => setNewColType(e.target.value === "number" ? "number" : "text")}
            className="px-2.5 py-1.5 rounded-lg border border-teal-300 bg-white text-xs font-bold text-slate-800 focus:outline-none"
            title="Field input type"
          >
            <option value="text">Text Field</option>
            <option value="number">Number Field</option>
          </select>
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              disabled={isPending}
              className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold cursor-pointer transition shadow-2xs"
            >
              Add Column
            </button>
            <button
              type="button"
              onClick={() => setShowAddColumnBar(false)}
              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 cursor-pointer"
              title="Close"
            >
              <CloseIcon size={13} />
            </button>
          </div>
        </form>
      )}

      {/* ─── Mobile Headings Manager Panel (< md) ─── */}
      {showMobileHeadingsPanel && (
        <div className="md:hidden px-4 py-3 bg-amber-50/70 border-b border-amber-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase text-amber-900">
              Rename Column Headings
            </span>
            <button
              type="button"
              onClick={() => setShowMobileHeadingsPanel(false)}
              className="p-1 rounded-md bg-white text-slate-500 border border-slate-200"
            >
              <CloseIcon size={12} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                "ingredient_name",
                "unit",
                "purchase_quantity",
                "purchase_cost",
                "quantity_needed",
                "calculated_cost",
              ] as BuiltInHeaderKey[]
            ).map((key) => (
              <div key={key}>
                <label className="text-[9.5px] font-bold text-slate-500 uppercase">
                  {defaultHeaders[key]}
                </label>
                <input
                  type="text"
                  defaultValue={getHeaderLabel(key)}
                  onBlur={(e) => {
                    const val = e.target.value.trim();
                    const nextHeaders = { ...headers };
                    if (!val || val.toUpperCase() === defaultHeaders[key].toUpperCase()) {
                      delete nextHeaders[key];
                    } else {
                      nextHeaders[key] = val;
                    }
                    persistSheetConfig(nextHeaders, customColumns);
                  }}
                  className="w-full px-2 py-1 rounded-md border border-amber-300 bg-white text-xs font-bold text-slate-900"
                />
              </div>
            ))}
            {customColumns.map((col) => (
              <div key={col.id} className="col-span-2 flex items-end gap-1.5">
                <div className="flex-1">
                  <label className="text-[9.5px] font-bold text-teal-700 uppercase">
                    Custom ({col.type})
                  </label>
                  <input
                    type="text"
                    defaultValue={col.label}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      if (!val) return;
                      const nextCols = customColumns.map((c) =>
                        c.id === col.id ? { ...c, label: val } : c
                      );
                      persistSheetConfig(headers, nextCols);
                    }}
                    className="w-full px-2 py-1 rounded-md border border-teal-300 bg-white text-xs font-bold text-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCustomColumn(col)}
                  className="px-2 py-1.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-xs font-bold"
                >
                  <TrashIcon size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* ─── DESKTOP EXCEL-STYLE TABLE (>= md) ─── */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-[10.5px] font-black uppercase tracking-wide">
              <th className="py-2.5 px-3 bg-slate-100 text-slate-700 text-center w-14 border-r border-slate-200">
                {renderEditableTh("sn", getHeaderLabel("sn"), "center")}
              </th>
              <th className="py-2.5 px-3 bg-amber-100/90 text-amber-950 border-r border-amber-200/80 min-w-[170px]">
                {renderEditableTh("ingredient_name", getHeaderLabel("ingredient_name"), "left")}
              </th>
              <th className="py-2.5 px-3 bg-indigo-100/80 text-indigo-950 text-center border-r border-indigo-200/80 w-24">
                {renderEditableTh("unit", getHeaderLabel("unit"), "center")}
              </th>
              <th className="py-2.5 px-3 bg-amber-100/90 text-amber-950 text-right border-r border-amber-200/80 w-32">
                {renderEditableTh("purchase_quantity", getHeaderLabel("purchase_quantity"), "right")}
              </th>
              <th className="py-2.5 px-3 bg-indigo-100/80 text-indigo-950 text-right border-r border-indigo-200/80 w-28">
                {renderEditableTh("purchase_cost", getHeaderLabel("purchase_cost"), "right")}
              </th>
              <th className="py-2.5 px-3 bg-amber-100/90 text-amber-950 text-right border-r border-amber-200/80 w-32">
                {renderEditableTh("quantity_needed", getHeaderLabel("quantity_needed"), "right")}
              </th>
              <th className="py-2.5 px-3 bg-indigo-100/80 text-indigo-950 text-right border-r border-indigo-200/80 w-36">
                {renderEditableTh("calculated_cost", getHeaderLabel("calculated_cost"), "right")}
              </th>

              {/* Dynamic Custom Columns */}
              {customColumns.map((col) => (
                <th
                  key={col.id}
                  className={`py-2.5 px-3 bg-teal-100/85 text-teal-950 border-r border-teal-200/80 min-w-[125px] ${
                    col.type === "number" ? "text-right" : "text-left"
                  }`}
                >
                  {renderEditableTh(
                    `custom:${col.id}`,
                    col.label,
                    col.type === "number" ? "right" : "left",
                    col
                  )}
                </th>
              ))}

              <th className="py-2.5 px-3 bg-slate-100 text-slate-600 text-center w-24">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/80">
            {items.map((item, idx) => {
              const isEditing = editingId === item.id;
              const calcCost = isEditing
                ? liveEditRowCost
                : computeIngredientCost(item.purchase_quantity, item.purchase_cost, item.quantity_needed);

              return (
                <tr
                  key={item.id}
                  className={isEditing ? "bg-amber-50/40" : "hover:bg-slate-50/80 transition-colors"}
                >
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500 border-r border-slate-100">
                    {idx + 1}
                  </td>

                  <td className="py-2 px-3 border-r border-slate-100">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editDraft.ingredient_name}
                        onChange={(e) => setEditDraft({ ...editDraft, ingredient_name: e.target.value })}
                        className="w-full px-2 py-1 rounded-md border border-amber-400 bg-white text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <span className="font-bold text-slate-900 uppercase">{item.ingredient_name}</span>
                    )}
                  </td>

                  <td className="py-2 px-2.5 text-center border-r border-slate-100">
                    {isEditing ? (
                      <select
                        value={editDraft.unit}
                        onChange={(e) => setEditDraft({ ...editDraft, unit: e.target.value })}
                        className="w-full px-1.5 py-1 rounded-md border border-indigo-300 bg-white text-xs font-bold text-slate-900 focus:outline-none"
                      >
                        {UNIT_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold text-[10.5px]">
                        {item.unit}
                      </span>
                    )}
                  </td>

                  <td className="py-2 px-3 text-right font-mono border-r border-slate-100">
                    {isEditing ? (
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.purchase_quantity}
                        onChange={(e) => setEditDraft({ ...editDraft, purchase_quantity: e.target.value })}
                        className="w-full px-2 py-1 rounded-md border border-amber-400 bg-white text-xs font-mono font-bold text-right text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <span className="font-semibold text-slate-800">
                        {item.purchase_quantity ? formatQty(item.purchase_quantity) : "—"}
                      </span>
                    )}
                  </td>

                  <td className="py-2 px-3 text-right font-mono border-r border-slate-100">
                    {isEditing ? (
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.purchase_cost}
                        onChange={(e) => setEditDraft({ ...editDraft, purchase_cost: e.target.value })}
                        className="w-full px-2 py-1 rounded-md border border-indigo-300 bg-white text-xs font-mono font-bold text-right text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <span className="font-semibold text-slate-800">
                        {item.purchase_cost ? Number(item.purchase_cost).toFixed(2) : "—"}
                      </span>
                    )}
                  </td>

                  <td className="py-2 px-3 text-right font-mono border-r border-slate-100">
                    {isEditing ? (
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.quantity_needed}
                        onChange={(e) => setEditDraft({ ...editDraft, quantity_needed: e.target.value })}
                        className="w-full px-2 py-1 rounded-md border border-amber-400 bg-white text-xs font-mono font-bold text-right text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <span className="font-semibold text-slate-800">
                        {item.quantity_needed ? formatQty(item.quantity_needed) : "—"}
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700 bg-emerald-50/40 border-r border-slate-100 whitespace-nowrap">
                    {currencySymbol} {calcCost.toFixed(2)}
                  </td>

                  {/* Custom Column Data Cells */}
                  {customColumns.map((col) => (
                    <td
                      key={col.id}
                      className={`py-2 px-3 border-r border-slate-100 ${
                        col.type === "number" ? "text-right font-mono" : "text-left"
                      }`}
                    >
                      {isEditing ? (
                        <input
                          type={col.type === "number" ? "number" : "text"}
                          step={col.type === "number" ? "any" : undefined}
                          placeholder={col.label}
                          value={editDraft.custom_fields[col.id] ?? ""}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              custom_fields: {
                                ...editDraft.custom_fields,
                                [col.id]: e.target.value,
                              },
                            })
                          }
                          className={`w-full px-2 py-1 rounded-md border border-teal-400 bg-white text-xs font-semibold text-slate-900 focus:outline-none ${
                            col.type === "number" ? "text-right font-mono" : ""
                          }`}
                        />
                      ) : (
                        <span className="text-slate-700 font-medium">
                          {item.custom_fields?.[col.id] || "—"}
                        </span>
                      )}
                    </td>
                  ))}

                  <td className="py-2 px-2.5 text-center">
                    {isEditing ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleSaveEdit(item.id)}
                          title="Save changes"
                          className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center cursor-pointer"
                        >
                          <CheckIcon size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          title="Cancel"
                          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <CloseIcon size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          title="Edit row"
                          className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-amber-50 text-slate-500 hover:text-amber-700 border border-slate-200 hover:border-amber-300 inline-flex items-center justify-center cursor-pointer transition"
                        >
                          <EditIcon size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteRow(item.id, item.ingredient_name)}
                          title="Delete row"
                          className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 inline-flex items-center justify-center cursor-pointer transition"
                        >
                          <TrashIcon size={12} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}

            {/* ─── Quick-Add New Ingredient Row (Inline Spreadsheet Entry) ─── */}
            <tr className="bg-slate-50/90 border-t-2 border-slate-200">
              <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-400 border-r border-slate-200/70">
                {items.length + 1}
              </td>
              <td className="py-2 px-2.5 border-r border-slate-200/70">
                <input
                  type="text"
                  placeholder={`Enter ${getHeaderLabel("ingredient_name")}...`}
                  value={newRow.ingredient_name}
                  onChange={(e) => setNewRow({ ...newRow, ingredient_name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddRow();
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
              </td>
              <td className="py-2 px-2 border-r border-slate-200/70">
                <select
                  value={newRow.unit}
                  onChange={(e) => setNewRow({ ...newRow, unit: e.target.value })}
                  className="w-full px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </td>
              <td className="py-2 px-2 border-r border-slate-200/70">
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 180"
                  value={newRow.purchase_quantity}
                  onChange={(e) => setNewRow({ ...newRow, purchase_quantity: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddRow();
                    }
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-right text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
              </td>
              <td className="py-2 px-2 border-r border-slate-200/70">
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 50"
                  value={newRow.purchase_cost}
                  onChange={(e) => setNewRow({ ...newRow, purchase_cost: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddRow();
                    }
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-right text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </td>
              <td className="py-2 px-2 border-r border-slate-200/70">
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="e.g. 50"
                  value={newRow.quantity_needed}
                  onChange={(e) => setNewRow({ ...newRow, quantity_needed: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddRow();
                    }
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-right text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
              </td>
              <td className="py-2 px-3 text-right font-mono font-extrabold text-emerald-700 bg-emerald-50/50 border-r border-slate-200/70 whitespace-nowrap">
                {currencySymbol} {liveNewRowCost.toFixed(2)}
              </td>

              {/* Custom Column Quick-Add Inputs */}
              {customColumns.map((col) => (
                <td key={col.id} className="py-2 px-2 border-r border-slate-200/70">
                  <input
                    type={col.type === "number" ? "number" : "text"}
                    step={col.type === "number" ? "any" : undefined}
                    placeholder={col.label}
                    value={newRow.custom_fields[col.id] ?? ""}
                    onChange={(e) =>
                      setNewRow({
                        ...newRow,
                        custom_fields: {
                          ...newRow.custom_fields,
                          [col.id]: e.target.value,
                        },
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddRow();
                      }
                    }}
                    className={`w-full px-2 py-1.5 rounded-lg border border-teal-300 bg-white text-xs font-semibold text-slate-900 placeholder-slate-400 focus:border-teal-500 focus:outline-none ${
                      col.type === "number" ? "text-right font-mono" : ""
                    }`}
                  />
                </td>
              ))}

              <td className="py-2 px-2 text-center">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleAddRow()}
                  className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer transition shadow-2xs disabled:opacity-50"
                >
                  <PlusIcon size={12} />
                  <span>Add</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ─── MOBILE RESPONSIVE STACKED VIEW (< md) ─── */}
      <div className="md:hidden divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            No ingredients in this recipe sheet yet. Add your first ingredient below.
          </div>
        ) : (
          items.map((item, idx) => {
            const isEditing = editingId === item.id;
            const calcCost = isEditing
              ? liveEditRowCost
              : computeIngredientCost(item.purchase_quantity, item.purchase_cost, item.quantity_needed);

            if (isEditing) {
              return (
                <div key={item.id} className="p-3.5 bg-amber-50/40 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-amber-900 uppercase">
                      Edit Row #{idx + 1}
                    </span>
                    <span className="font-mono text-xs font-black text-emerald-700">
                      {currencySymbol} {calcCost.toFixed(2)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={editDraft.ingredient_name}
                      onChange={(e) => setEditDraft({ ...editDraft, ingredient_name: e.target.value })}
                      placeholder={getHeaderLabel("ingredient_name")}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg border border-amber-400 bg-white text-xs font-bold text-slate-900"
                    />
                    <select
                      value={editDraft.unit}
                      onChange={(e) => setEditDraft({ ...editDraft, unit: e.target.value })}
                      className="px-2 py-1.5 rounded-lg border border-indigo-300 bg-white text-xs font-bold text-slate-900"
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase truncate block">
                        {getHeaderLabel("purchase_quantity")}
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.purchase_quantity}
                        onChange={(e) => setEditDraft({ ...editDraft, purchase_quantity: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase truncate block">
                        {getHeaderLabel("purchase_cost")}
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.purchase_cost}
                        onChange={(e) => setEditDraft({ ...editDraft, purchase_cost: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase truncate block">
                        {getHeaderLabel("quantity_needed")}
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={editDraft.quantity_needed}
                        onChange={(e) => setEditDraft({ ...editDraft, quantity_needed: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  </div>
                  {customColumns.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {customColumns.map((col) => (
                        <div key={col.id}>
                          <label className="text-[10px] font-bold text-teal-700 uppercase truncate block">
                            {col.label}
                          </label>
                          <input
                            type={col.type === "number" ? "number" : "text"}
                            step={col.type === "number" ? "any" : undefined}
                            value={editDraft.custom_fields[col.id] ?? ""}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                custom_fields: {
                                  ...editDraft.custom_fields,
                                  [col.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg border border-teal-300 bg-white text-xs font-semibold text-slate-900"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSaveEdit(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Save Row
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-xs uppercase truncate">
                        {item.ingredient_name}
                      </div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-bold">
                        {item.unit}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {getHeaderLabel("calculated_cost")}
                    </div>
                    <div className="font-mono font-black text-emerald-700 text-sm">
                      {currencySymbol} {calcCost.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-lg p-2 border border-slate-100 text-center">
                  <div>
                    <div className="text-[9.5px] font-bold uppercase text-slate-400 truncate">
                      {getHeaderLabel("purchase_quantity")}
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-800">
                      {item.purchase_quantity ? `${formatQty(item.purchase_quantity)} ${item.unit}` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] font-bold uppercase text-slate-400 truncate">
                      {getHeaderLabel("purchase_cost")}
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-800">
                      {item.purchase_cost ? `${currencySymbol} ${Number(item.purchase_cost).toFixed(2)}` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] font-bold uppercase text-slate-400 truncate">
                      {getHeaderLabel("quantity_needed")}
                    </div>
                    <div className="font-mono text-xs font-bold text-amber-800">
                      {item.quantity_needed ? `${formatQty(item.quantity_needed)} ${item.unit}` : "—"}
                    </div>
                  </div>
                </div>

                {customColumns.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {customColumns.map((col) => (
                      <div
                        key={col.id}
                        className="px-2 py-1 rounded-md bg-teal-50/70 border border-teal-200/70 text-[11px]"
                      >
                        <span className="font-bold text-teal-800 uppercase">{col.label}: </span>
                        <span className="font-semibold text-slate-800">
                          {item.custom_fields?.[col.id] || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                  >
                    <EditIcon size={11} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteRow(item.id, item.ingredient_name)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-red-600 text-[11px] font-bold cursor-pointer"
                  >
                    <TrashIcon size={11} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}

        {/* Mobile Add Ingredient Form */}
        <form onSubmit={handleAddRow} className="p-3.5 bg-slate-50/90 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
              + Add Row
            </span>
            <span className="text-xs font-mono font-black text-emerald-700">
              Calc: {currencySymbol} {liveNewRowCost.toFixed(2)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder={getHeaderLabel("ingredient_name")}
              value={newRow.ingredient_name}
              onChange={(e) => setNewRow({ ...newRow, ingredient_name: e.target.value })}
              className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            />
            <select
              value={newRow.unit}
              onChange={(e) => setNewRow({ ...newRow, unit: e.target.value })}
              className="px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              step="any"
              min="0"
              placeholder={getHeaderLabel("purchase_quantity")}
              value={newRow.purchase_quantity}
              onChange={(e) => setNewRow({ ...newRow, purchase_quantity: e.target.value })}
              className="px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
            />
            <input
              type="number"
              step="any"
              min="0"
              placeholder={getHeaderLabel("purchase_cost")}
              value={newRow.purchase_cost}
              onChange={(e) => setNewRow({ ...newRow, purchase_cost: e.target.value })}
              className="px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
            />
            <input
              type="number"
              step="any"
              min="0"
              placeholder={getHeaderLabel("quantity_needed")}
              value={newRow.quantity_needed}
              onChange={(e) => setNewRow({ ...newRow, quantity_needed: e.target.value })}
              className="px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900"
            />
          </div>
          {customColumns.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {customColumns.map((col) => (
                <input
                  key={col.id}
                  type={col.type === "number" ? "number" : "text"}
                  step={col.type === "number" ? "any" : undefined}
                  placeholder={col.label}
                  value={newRow.custom_fields[col.id] ?? ""}
                  onChange={(e) =>
                    setNewRow({
                      ...newRow,
                      custom_fields: {
                        ...newRow.custom_fields,
                        [col.id]: e.target.value,
                      },
                    })
                  }
                  className="px-2.5 py-2 rounded-lg border border-teal-300 bg-white text-xs font-semibold text-slate-900"
                />
              ))}
            </div>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <PlusIcon size={13} />
            <span>{isPending ? "Saving..." : "Add Ingredient Row"}</span>
          </button>
        </form>
      </div>

      {/* ─── Total Recipe Cost Summary Footer ─── */}
      <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Total Recipe Cost ({items.length} {items.length === 1 ? "ingredient" : "ingredients"})
          </span>
          {parsedYield && totalRecipeCost > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-mono font-bold">
              Per 1 {parsedYield.unit}: {currencySymbol} {(totalRecipeCost / parsedYield.value).toFixed(2)}
            </span>
          )}
        </div>
        <div className="text-lg sm:text-xl font-mono font-black text-amber-400 tracking-tight">
          {currencySymbol} {totalRecipeCost.toFixed(2)}
        </div>
      </div>
    </div>
  );
}
