"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import type { Product, Category } from "@/types/menu";
import { updateProduct, deleteProduct, quickUpdateProductPrice, quickUpdateProductCostPrice } from "@/lib/admin-actions";
import {
  Plus,
  Search,
  Image as ImageIcon,
  Edit2,
  Trash2,
  Pizza,
  Tag,
  Check,
  X,
} from "lucide-react";

interface ProductManagerProps {
  initialProducts: Product[];
  categories: Category[];
  currencySymbol?: string;
  costSystemEnabled?: boolean;
}

export default function ProductManager({
  initialProducts,
  categories,
  currencySymbol = "$",
  costSystemEnabled = false,
}: ProductManagerProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isPending, startTransition] = useTransition();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");

  // Inline Quick Price Edit State
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [tempPrice, setTempPrice] = useState<string>("");
  const [savingPriceId, setSavingPriceId] = useState<number | null>(null);

  // Inline Quick Cost Price Edit State (when Cost System is ON)
  const [editingCostId, setEditingCostId] = useState<number | null>(null);
  const [tempCost, setTempCost] = useState<string>("");
  const [savingCostId, setSavingCostId] = useState<number | null>(null);

  const handleStartEditCost = (p: Product) => {
    setEditingCostId(Number(p.id));
    setTempCost(p.cost_price != null ? String(p.cost_price) : "");
  };

  const handleSaveCost = async (productId: number) => {
    const trimmed = tempCost.trim();
    const val = trimmed === "" ? null : parseFloat(trimmed);
    if (val !== null && (isNaN(val) || val < 0)) {
      alert("Please enter a valid cost price (0 or greater).");
      return;
    }
    setSavingCostId(productId);
    setProducts((prev) =>
      prev.map((item) => (Number(item.id) === productId ? { ...item, cost_price: val } : item))
    );
    setEditingCostId(null);

    try {
      const res = await quickUpdateProductCostPrice(productId, val);
      if (res?.error) {
        alert(res.error);
        window.location.reload();
      }
    } catch (err: any) {
      alert(err?.message || "Failed to update cost price.");
      window.location.reload();
    } finally {
      setSavingCostId(null);
    }
  };

  const handleStartEditPrice = (p: Product) => {
    setEditingPriceId(Number(p.id));
    setTempPrice(String(p.price || 0));
  };

  const handleSavePrice = async (productId: number) => {
    const val = parseFloat(tempPrice);
    if (isNaN(val) || val < 0) {
      alert("Please enter a valid price.");
      return;
    }
    setSavingPriceId(productId);
    // Optimistic UI update
    setProducts((prev) =>
      prev.map((item) => (Number(item.id) === productId ? { ...item, price: val } : item))
    );
    setEditingPriceId(null);

    try {
      const res = await quickUpdateProductPrice(productId, val);
      if (res?.error) {
        alert(res.error);
        window.location.reload();
      }
    } catch (err: any) {
      alert(err?.message || "Failed to update price.");
      window.location.reload();
    } finally {
      setSavingPriceId(null);
    }
  };

  const handleDelete = (id: string | number, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${name}"?`)) return;

    startTransition(async () => {
      const res = await deleteProduct(Number(id));
      if (res?.error) {
        alert(res.error);
      } else {
        setProducts((prev) => prev.filter((p) => p.id !== id));
      }
    });
  };

  // Quick toggle availability directly from table
  const handleToggleAvailability = (p: Product) => {
    const newStatus = !p.is_available;
    const formData = new FormData();
    formData.set("name", p.name);
    formData.set("slug", p.name.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-"));
    formData.set("category_id", String(p.category_id || categories[0]?.id || 1));
    formData.set("price", String(p.price || 0));
    formData.set("image_url", p.image_url || "");
    formData.set("description", p.description || "");
    formData.set("sort_order", String(p.sort_order ?? 0));
    formData.set("is_available", newStatus ? "true" : "false");
    formData.set("is_active", p.is_active ? "true" : "false");
    if (p.variations) formData.set("variations", JSON.stringify(p.variations));
    if (p.extra_toppings) formData.set("extra_toppings", JSON.stringify(p.extra_toppings));
    formData.set("track_inventory", p.track_inventory ? "true" : "false");
    if (p.stock_quantity != null) formData.set("stock_quantity", String(p.stock_quantity));
    if (p.low_stock_threshold != null) formData.set("low_stock_threshold", String(p.low_stock_threshold));

    // Optimistic update
    setProducts((prev) =>
      prev.map((item) => (item.id === p.id ? { ...item, is_available: newStatus } : item))
    );

    startTransition(async () => {
      const res = await updateProduct(Number(p.id), { error: null, success: false }, formData);
      if (res?.error) {
        alert(res.error);
        window.location.reload();
      }
    });
  };

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        searchQuery === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat =
        selectedCategoryFilter === "all" ||
        String(p.category_id) === selectedCategoryFilter;

      const matchesAvail =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && p.is_available !== false) ||
        (availabilityFilter === "soldout" && p.is_available === false);

      return matchesSearch && matchesCat && matchesAvail;
    });
  }, [products, searchQuery, selectedCategoryFilter, availabilityFilter]);

  return (
    <div>
      {/* ─── ACTION BAR ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h2 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px", color: "#0f172a" }}>
            Product Catalog ({filteredProducts.length} of {products.length})
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Manage menu items, prices, ingredients, and stock availability.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md font-bold text-xs sm:text-[13px] text-white bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 shadow-md shadow-orange-500/20 active:scale-98 transition-all"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Add New Product</span>
        </Link>
      </div>

      {/* ─── SEARCH & FILTER CONTROLS ──────────────────────── */}
      <div
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 mb-5 bg-white p-3 sm:p-3.5 rounded-md border border-slate-200 shadow-2xs"
      >
        {/* Search Input */}
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search products by name or ingredients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2 pl-9 pr-3 text-xs sm:text-[13px] rounded-md border border-slate-300 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none text-slate-900 bg-white"
          />
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        {/* 2 Filter Dropdowns: side-by-side on mobile, auto on desktop */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="py-2 px-2.5 text-xs sm:text-[13px] rounded-md border border-slate-300 text-slate-800 bg-white outline-none w-full sm:w-auto"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Availability Filter */}
          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="py-2 px-2.5 text-xs sm:text-[13px] rounded-md border border-slate-300 text-slate-800 bg-white outline-none w-full sm:w-auto"
          >
            <option value="all">All Stock Status</option>
            <option value="in_stock">In Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* ─── PRODUCT LIST ──────────────────────────────────── */}
      {filteredProducts.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            border: "1px dashed #cbd5e1",
            borderRadius: "10px",
            padding: "54px 24px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "14px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "14px",
                background: "#fff7ed",
                color: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Pizza size={28} />
            </div>
          </div>
          <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 6px", color: "#0f172a" }}>
            {products.length === 0 ? "No products in database yet" : "No products matched your filters"}
          </h3>
          <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 18px", maxWidth: 360, marginInline: "auto" }}>
            {products.length === 0
              ? "Start building your menu by adding your first real food product."
              : "Try clearing your search query or choosing another category."}
          </p>
          <Link
            href="/admin/products/new"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 20px",
              borderRadius: "6px",
              background: "linear-gradient(135deg, #ef4444 0%, #ea580c 100%)",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "13px",
              boxShadow: "0 2px 8px rgba(239, 68, 68, 0.3)",
            }}
          >
            <Plus size={16} />
            <span>Add Product</span>
          </Link>
        </div>
      ) : (
        <div
          className="overflow-x-auto w-full"
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "5px",
            overflowX: "auto",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Item</th>
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Category</th>
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>{costSystemEnabled ? "Sale Price" : "Price"}</th>
                {costSystemEnabled && (
                  <th style={{ padding: "12px 16px", color: "#15803d", fontWeight: 700 }}>Cost Price</th>
                )}
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Stock</th>
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Visibility</th>
                <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const cat = categories.find((c) => c.id === p.category_id);
                const isAvailable = p.is_available !== false;
                return (
                  <tr
                    key={p.id}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                    }}
                  >
                    {/* Item Thumbnail & Info */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div
                          style={{
                            width: "42px",
                            height: "42px",
                            borderRadius: "5px",
                            background: "#f1f5f9",
                            overflow: "hidden",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#94a3b8",
                            flexShrink: 0,
                            border: "1px solid #e2e8f0",
                          }}
                        >
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : (
                            <ImageIcon size={18} />
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: "#0f172a" }}>{p.name}</div>
                          {p.description && (
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                maxWidth: "280px",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "5px",
                          background: "#f1f5f9",
                          color: "#475569",
                          fontSize: "12px",
                          border: "1px solid #e2e8f0",
                          fontWeight: 500,
                        }}
                      >
                        {cat?.name || "Uncategorized"}
                      </span>
                    </td>

                    {/* Price with 1-Click Inline Edit */}
                    <td style={{ padding: "12px 16px" }}>
                      {editingPriceId === Number(p.id) ? (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>{currencySymbol}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={tempPrice}
                            onChange={(e) => setTempPrice(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSavePrice(Number(p.id));
                              if (e.key === "Escape") setEditingPriceId(null);
                            }}
                            autoFocus
                            style={{
                              width: "75px",
                              padding: "3px 6px",
                              borderRadius: "4px",
                              border: "2px solid #ea580c",
                              fontSize: "13px",
                              fontWeight: 700,
                              outline: "none",
                              color: "#0f172a",
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePrice(Number(p.id))}
                            disabled={savingPriceId === Number(p.id)}
                            style={{
                              padding: "4px",
                              borderRadius: "4px",
                              background: "#16a34a",
                              color: "#fff",
                              border: "none",
                              cursor: "pointer",
                              display: "inline-flex",
                            }}
                            title="Save price (instant online update)"
                          >
                            <Check size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            style={{
                              padding: "4px",
                              borderRadius: "4px",
                              background: "#f1f5f9",
                              color: "#64748b",
                              border: "1px solid #cbd5e1",
                              cursor: "pointer",
                              display: "inline-flex",
                            }}
                            title="Cancel"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEditPrice(p)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            background: "transparent",
                            border: "1px solid transparent",
                            borderRadius: "4px",
                            padding: "3px 6px",
                            cursor: "pointer",
                            fontWeight: 700,
                            color: "#dc2626",
                            transition: "all 0.15s ease",
                          }}
                          className="hover:border-red-200 hover:bg-red-50"
                          title="Click to edit price (updates customer menu live)"
                        >
                          <span>
                            {currencySymbol}
                            {p.price != null ? Number(p.price).toFixed(2) : "0.00"}
                          </span>
                          <Edit2 size={11} style={{ opacity: 0.6 }} />
                        </button>
                      )}
                    </td>

                    {/* Cost Price with 1-Click Inline Edit (Only when Cost System is ON) */}
                    {costSystemEnabled && (
                      <td style={{ padding: "12px 16px" }}>
                        {editingCostId === Number(p.id) ? (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <span style={{ fontSize: "12px", fontWeight: 700, color: "#15803d" }}>{currencySymbol}</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={tempCost}
                              placeholder="Cost"
                              onChange={(e) => setTempCost(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveCost(Number(p.id));
                                if (e.key === "Escape") setEditingCostId(null);
                              }}
                              autoFocus
                              style={{
                                width: "75px",
                                padding: "3px 6px",
                                borderRadius: "4px",
                                border: "2px solid #16a34a",
                                fontSize: "13px",
                                fontWeight: 700,
                                outline: "none",
                                color: "#0f172a",
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveCost(Number(p.id))}
                              disabled={savingCostId === Number(p.id)}
                              style={{
                                padding: "4px",
                                borderRadius: "4px",
                                background: "#16a34a",
                                color: "#fff",
                                border: "none",
                                cursor: "pointer",
                                display: "inline-flex",
                              }}
                              title="Save cost price"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCostId(null)}
                              style={{
                                padding: "4px",
                                borderRadius: "4px",
                                background: "#f1f5f9",
                                color: "#64748b",
                                border: "1px solid #cbd5e1",
                                cursor: "pointer",
                                display: "inline-flex",
                              }}
                              title="Cancel"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "2px" }}>
                            <button
                              type="button"
                              onClick={() => handleStartEditCost(p)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                background: p.cost_price != null ? "#f0fdf4" : "#f8fafc",
                                border: p.cost_price != null ? "1px solid #bbf7d0" : "1px dashed #cbd5e1",
                                borderRadius: "4px",
                                padding: "3px 7px",
                                cursor: "pointer",
                                fontWeight: 700,
                                fontSize: "12px",
                                color: p.cost_price != null ? "#15803d" : "#64748b",
                                transition: "all 0.15s ease",
                              }}
                              title="Click to enter or update Cost Price"
                            >
                              <span>
                                {p.cost_price != null
                                  ? `${currencySymbol}${Number(p.cost_price).toFixed(2)}`
                                  : "+ Set Cost"}
                              </span>
                              <Edit2 size={10} style={{ opacity: 0.65 }} />
                            </button>
                            {p.cost_price != null && p.price != null && (
                              <span
                                style={{
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                  color: Number(p.price) - Number(p.cost_price) >= 0 ? "#059669" : "#dc2626",
                                  paddingLeft: "2px",
                                }}
                              >
                                {Number(p.price) - Number(p.cost_price) >= 0 ? "+" : "-"}
                                {currencySymbol}
                                {Math.abs(Number(p.price) - Number(p.cost_price)).toFixed(0)} profit
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    )}

                    {/* Availability toggle */}
                    <td style={{ padding: "12px 16px" }}>
                      <button
                        onClick={() => handleToggleAvailability(p)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "4px 8px",
                          borderRadius: "5px",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          border: isAvailable ? "1px solid #bbf7d0" : "1px solid #fecaca",
                          background: isAvailable ? "#f0fdf4" : "#fef2f2",
                          color: isAvailable ? "#16a34a" : "#dc2626",
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "5px",
                            background: isAvailable ? "#16a34a" : "#dc2626",
                          }}
                        ></span>
                        {isAvailable ? "In Stock" : "Sold Out"}
                      </button>
                    </td>

                    {/* Active/Draft */}
                    <td style={{ padding: "12px 16px" }}>
                      {p.is_active ? (
                        <span style={{ fontSize: "12px", color: "#16a34a", fontWeight: 600 }}>Visible</span>
                      ) : (
                        <span style={{ fontSize: "12px", color: "#94a3b8" }}>Hidden</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "6px" }}>
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            color: "#334155",
                            textDecoration: "none",
                            fontSize: "12px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            transition: "all 0.15s ease",
                          }}
                          className="hover:border-slate-400"
                        >
                          <Edit2 size={13} className="text-slate-600" />
                          <span>Edit</span>
                        </Link>

                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            background: "#fef2f2",
                            color: "#dc2626",
                            border: "1px solid #fecaca",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            transition: "all 0.15s ease",
                          }}
                          className="hover:bg-red-100"
                        >
                          <Trash2 size={13} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
