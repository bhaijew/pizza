"use client";

import { useState, useEffect } from "react";
import { X, Send, Download, CheckCircle2, Phone, Receipt, RefreshCw, AlertCircle } from "lucide-react";
import { normalizeOrderForPrint } from "@/components/admin/ThermalDualPrintModal";
import { generateOrderSlipImage, type GeneratedReceiptImage } from "@/lib/receipt-image-generator";
import type { Order } from "@/types/menu";

interface WhatsAppSlipModalProps {
  order: Order;
  shopInfo: {
    id?: number | null;
    name?: string;
    address?: string | null;
    phone?: string | null;
    currencySymbol?: string;
  };
  onClose: () => void;
  onSent?: (orderId: number, phone: string) => void;
}

export default function WhatsAppSlipModal({
  order,
  shopInfo,
  onClose,
  onSent,
}: WhatsAppSlipModalProps) {
  const [phone, setPhone] = useState<string>(order.customer_phone || "");
  const [caption, setCaption] = useState<string>(
    `🧾 *Order Receipt #${order.order_number}*\nThank you for ordering from *${shopInfo.name || "our restaurant"}*!`
  );
  const [slipImage, setSlipImage] = useState<GeneratedReceiptImage | null>(null);
  const [generating, setGenerating] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setGenerating(true);
    setError(null);

    const normalized = normalizeOrderForPrint(order, {
      name: shopInfo.name,
      address: shopInfo.address,
      phone: shopInfo.phone,
      currencySymbol: shopInfo.currencySymbol,
    });

    generateOrderSlipImage(normalized)
      .then((res) => {
        if (!active) return;
        setSlipImage(res);
        setGenerating(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "Could not generate slip image.");
        setGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [order, shopInfo.name, shopInfo.address, shopInfo.phone, shopInfo.currencySymbol]);

  const handleSend = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError("Please enter the customer's WhatsApp number (e.g. 03001234567).");
      return;
    }
    if (!slipImage) {
      setError("Slip image is still generating. Please wait a second.");
      return;
    }

    setSending(true);
    setError(null);
    setSentSuccess(null);

    try {
      const formData = new FormData();
      formData.append("file", slipImage.blob, slipImage.fileName);
      formData.append("phone", trimmedPhone);
      formData.append("orderId", String(order.id));
      formData.append("orderNumber", order.order_number);
      if (shopInfo.id || order.shop_id) {
        formData.append("shopId", String(order.shop_id || shopInfo.id));
      }
      formData.append("caption", caption.trim());

      const res = await fetch("/api/orders/send-whatsapp-slip", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || `Failed to send slip (HTTP ${res.status})`);
        setSending(false);
        return;
      }

      setSentSuccess(`Real slip image sent on WhatsApp to +${data.phone || trimmedPhone}!`);
      setSending(false);
      if (onSent) {
        onSent(order.id, data.phone || trimmedPhone);
      }

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || "Network error while sending WhatsApp slip.");
      setSending(false);
    }
  };

  const handleDownload = () => {
    if (!slipImage) return;
    const link = document.createElement("a");
    link.href = slipImage.dataUrl;
    link.download = slipImage.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <Receipt size={18} />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight leading-tight">
                Send Order Slip on WhatsApp
              </h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                Order #{order.order_number} &bull; Sends real PNG slip image
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Recipient WhatsApp Number Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
              <Phone size={13} className="text-emerald-600" />
              <span>Customer WhatsApp Number</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 03051234567 or +92 305 1234567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-500">
              Only this specific number will receive the order slip photo — no auto-broadcast.
            </p>
          </div>

          {/* Live Receipt Image Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-700">
                Real Slip Image Preview
              </span>
              {slipImage && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
                >
                  <Download size={12} />
                  <span>Save PNG</span>
                </button>
              )}
            </div>

            <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 flex items-center justify-center max-h-[340px] overflow-y-auto">
              {generating ? (
                <div className="py-12 flex flex-col items-center gap-2 text-slate-500">
                  <RefreshCw size={24} className="animate-spin text-emerald-600" />
                  <span className="text-xs font-semibold">Generating crisp slip image...</span>
                </div>
              ) : slipImage ? (
                <img
                  src={slipImage.dataUrl}
                  alt={`Order Slip #${order.order_number}`}
                  className="w-full max-w-[330px] rounded-lg shadow-md border border-slate-200/80"
                />
              ) : (
                <div className="py-8 text-xs text-red-600 font-semibold">
                  Failed to render slip preview.
                </div>
              )}
            </div>
          </div>

          {/* Optional Caption */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600">
              WhatsApp Photo Caption (Optional)
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Feedback Alerts */}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {sentSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              <span>{sentSuccess}</span>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || generating || !slipImage || !!sentSuccess}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 disabled:opacity-60 text-white text-xs font-black shadow-md shadow-emerald-600/20 flex items-center gap-2 transition cursor-pointer"
          >
            {sending ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Sending Slip Image...</span>
              </>
            ) : sentSuccess ? (
              <>
                <CheckCircle2 size={14} />
                <span>Sent on WhatsApp!</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Send Slip Image on WhatsApp</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
