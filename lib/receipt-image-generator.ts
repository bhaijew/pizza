/**
 * Client-Side High-DPI Thermal Order Slip PNG Image Generator
 * Renders a crisp, print-grade restaurant order receipt using HTML5 Canvas
 * so it can be sent directly as a real WhatsApp image to customers.
 */

import type { ThermalPrintOrderData } from "@/components/admin/ThermalDualPrintModal";

export interface GeneratedReceiptImage {
  blob: Blob;
  dataUrl: string;
  fileName: string;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = String(text || "").trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      // If a single word is wider than maxWidth, break it safely
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function cleanReceiptNotes(notes?: string | null): string {
  if (!notes) return "";
  return notes
    .replace(/\[DELIVERY:[^\]]*\]/gi, "")
    .replace(/\[DINE-IN:[^\]]*\]/gi, "")
    .replace(/\[TAKEAWAY:[^\]]*\]/gi, "")
    .replace(/\[COUPON:[^\]]*\]/gi, "")
    .replace(/\[RIDER:[^\]]*\]/gi, "")
    .replace(/\[REVIEW_PROMPT_SENT\]/gi, "")
    .replace(/\[SLIP_SENT\]/gi, "")
    .replace(/\[RECREATED[^\]]*\]/gi, "")
    .replace(/POS:\s*Phone:\s*[+\d\s-]+/gi, "")
    .trim();
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color = "#cbd5e1",
  dash: number[] = [7, 5]
) {
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateOrderSlipImage(
  data: ThermalPrintOrderData
): Promise<GeneratedReceiptImage> {
  const WIDTH = 680;
  const PAD_X = 42;
  const CONTENT_W = WIDTH - PAD_X * 2;
  const currency = data.currencySymbol || "Rs.";
  const cleanedNote = cleanReceiptNotes(data.notes);

  // Format date & time cleanly
  const dateObj = data.createdAt ? new Date(data.createdAt) : new Date();
  const dateStr = isNaN(dateObj.getTime())
    ? new Date().toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" })
    : dateObj.toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = isNaN(dateObj.getTime())
    ? new Date().toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true })
    : dateObj.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true });

  // Measurement scratch canvas to compute exact required height
  const measureCanvas = document.createElement("canvas");
  measureCanvas.width = WIDTH;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext("2d")!;

  // Pre-wrap address, note, and items to calculate exact height
  mctx.font = "500 20px 'Segoe UI', Roboto, Arial, sans-serif";
  const shopAddrLines = data.shopAddress ? wrapTextLines(mctx, data.shopAddress, CONTENT_W - 20) : [];

  mctx.font = "600 20px 'Segoe UI', Roboto, Arial, sans-serif";
  const deliveryAddrLines =
    data.orderType === "delivery" && data.deliveryAddress
      ? wrapTextLines(mctx, data.deliveryAddress, CONTENT_W - 140)
      : [];

  mctx.font = "500 19px 'Segoe UI', Roboto, Arial, sans-serif";
  const noteLines = cleanedNote ? wrapTextLines(mctx, cleanedNote, CONTENT_W - 28) : [];

  const preparedItems = data.items.map((it) => {
    mctx.font = "700 22px 'Segoe UI', Roboto, Arial, sans-serif";
    const nameLines = wrapTextLines(mctx, it.name, CONTENT_W - 195);
    mctx.font = "500 18px 'Segoe UI', Roboto, Arial, sans-serif";
    const dealLines: string[] = [];
    if (it.dealItems && it.dealItems.length > 0) {
      for (const d of it.dealItems) {
        dealLines.push(...wrapTextLines(mctx, `• ${d}`, CONTENT_W - 210));
      }
    }
    const toppingLines =
      it.toppings && it.toppings.length > 0
        ? wrapTextLines(mctx, `+ ${it.toppings.join(", ")}`, CONTENT_W - 210)
        : [];
    const itemNoteLines = it.notes
      ? wrapTextLines(mctx, `Note: ${it.notes}`, CONTENT_W - 210)
      : [];

    let rowH = Math.max(32, nameLines.length * 28);
    if (it.variation) rowH += 24;
    if (toppingLines.length > 0) rowH += toppingLines.length * 23 + 2;
    if (dealLines.length > 0) rowH += dealLines.length * 22 + 4;
    if (itemNoteLines.length > 0) rowH += itemNoteLines.length * 22 + 4;
    rowH += 16; // bottom padding per item

    return {
      ...it,
      nameLines,
      dealLines,
      toppingLines,
      itemNoteLines,
      rowH,
    };
  });

  // Compute total dynamic height
  let totalH = 44; // top outer margin + tear header
  totalH += 44; // shop name
  if (shopAddrLines.length > 0) totalH += shopAddrLines.length * 24 + 4;
  if (data.shopPhone && data.shopPhone !== "N/A") totalH += 26;
  totalH += 22; // divider + gap

  totalH += 64; // Order Type / Token banner box
  totalH += 64; // Order # + Date/Time row
  totalH += 20; // divider

  // Customer info block
  totalH += 30; // Customer name
  if (data.customerPhone && data.customerPhone !== "N/A") totalH += 28;
  if (deliveryAddrLines.length > 0) totalH += deliveryAddrLines.length * 25 + 6;
  if (data.riderName) totalH += 28;
  totalH += 24; // divider

  // Items header + rows
  totalH += 38;
  for (const it of preparedItems) {
    totalH += it.rowH;
  }
  totalH += 20; // divider

  // Totals block
  totalH += 32; // Subtotal
  if ((data.deliveryFee || 0) > 0) totalH += 30;
  if ((data.discountAmount || 0) > 0) totalH += 30;
  totalH += 14;
  totalH += 72; // Grand Total dark banner
  totalH += 56; // Payment Status pill

  if (noteLines.length > 0) {
    totalH += 24 + noteLines.length * 25 + 24;
  }

  totalH += 94; // Footer thank you + branding + bottom zigzag

  // Create actual high-resolution canvas (2x scale for crystal-clear WhatsApp viewing)
  const SCALE = 2;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * SCALE;
  canvas.height = totalH * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);

  // Outer light slate backdrop so the white receipt pops nicely in WhatsApp dark & light mode
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, WIDTH, totalH);

  // Receipt paper body with subtle shadow
  const PAPER_M = 16;
  const PAPER_W = WIDTH - PAPER_M * 2;
  const PAPER_H = totalH - PAPER_M * 2;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.10)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#ffffff";
  drawRoundedRect(ctx, PAPER_M, PAPER_M, PAPER_W, PAPER_H, 16);
  ctx.fill();
  ctx.restore();

  // Crisp subtle paper border
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, PAPER_M, PAPER_M, PAPER_W, PAPER_H, 16);
  ctx.stroke();

  // Top brand accent strip
  ctx.save();
  drawRoundedRect(ctx, PAPER_M, PAPER_M, PAPER_W, PAPER_H, 16);
  ctx.clip();
  const accentGrad = ctx.createLinearGradient(PAPER_M, PAPER_M, PAPER_M + PAPER_W, PAPER_M);
  accentGrad.addColorStop(0, "#ea580c");
  accentGrad.addColorStop(0.5, "#f97316");
  accentGrad.addColorStop(1, "#f59e0b");
  ctx.fillStyle = accentGrad;
  ctx.fillRect(PAPER_M, PAPER_M, PAPER_W, 9);
  ctx.restore();

  let y = PAPER_M + 42;

  // ── 1. SHOP HEADER ────────────────────────────────────────────────
  ctx.textAlign = "center";
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 32px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText((data.shopName || "PIZZA SHOP").toUpperCase(), WIDTH / 2, y);
  y += 28;

  if (shopAddrLines.length > 0) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 18px 'Segoe UI', Roboto, Arial, sans-serif";
    for (const line of shopAddrLines) {
      ctx.fillText(line, WIDTH / 2, y);
      y += 23;
    }
  }
  if (data.shopPhone && data.shopPhone !== "N/A") {
    ctx.fillStyle = "#334155";
    ctx.font = "700 18px 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(`Tel: ${data.shopPhone}`, WIDTH / 2, y + 2);
    y += 24;
  }

  y += 10;
  drawDashedLine(ctx, PAD_X, WIDTH - PAD_X, y, "#cbd5e1");
  y += 18;

  // ── 2. ORDER TYPE & TOKEN BANNER ──────────────────────────────────
  const badgeLabel =
    data.orderType === "delivery"
      ? `DELIVERY ORDER${data.tokenNumber ? `  •  TOKEN #${data.tokenNumber}` : ""}`
      : data.orderType === "dine_in"
      ? `DINE-IN${data.tableNumber ? `  •  TABLE #${data.tableNumber}` : ""}${data.tokenNumber ? `  •  #${data.tokenNumber}` : ""}`
      : `TAKEAWAY${data.tokenNumber ? `  •  TOKEN #${data.tokenNumber}` : ""}`;

  ctx.fillStyle = "#fff7ed";
  drawRoundedRect(ctx, PAD_X, y, CONTENT_W, 48, 10);
  ctx.fill();
  ctx.strokeStyle = "#fdba74";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#c2410c";
  ctx.font = "800 22px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(badgeLabel, WIDTH / 2, y + 32);
  y += 66;

  // ── 3. ORDER NUMBER & DATE/TIME ───────────────────────────────────
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748b";
  ctx.font = "700 15px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("ORDER NUMBER", PAD_X, y);
  ctx.textAlign = "right";
  ctx.fillText("DATE & TIME", WIDTH - PAD_X, y);
  y += 24;

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 21px Consolas, 'Courier New', monospace";
  ctx.fillText(`#${data.orderNumber}`, PAD_X, y);

  ctx.textAlign = "right";
  ctx.fillStyle = "#1e293b";
  ctx.font = "600 18px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(`${dateStr}  •  ${timeStr}`, WIDTH - PAD_X, y);
  y += 20;

  drawDashedLine(ctx, PAD_X, WIDTH - PAD_X, y, "#cbd5e1");
  y += 26;

  // ── 4. CUSTOMER DETAILS ───────────────────────────────────────────
  const drawDetailRow = (label: string, value: string, bold = false) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(label, PAD_X, y);
    ctx.fillStyle = "#0f172a";
    ctx.font = `${bold ? "700" : "600"} 19px 'Segoe UI', Roboto, Arial, sans-serif`;
    ctx.fillText(value, PAD_X + 125, y);
    y += 28;
  };

  drawDetailRow("Customer:", data.customerName || "Valued Customer", true);
  if (data.customerPhone && data.customerPhone !== "N/A") {
    drawDetailRow("Phone:", data.customerPhone, false);
  }
  if (deliveryAddrLines.length > 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText("Address:", PAD_X, y);
    ctx.fillStyle = "#0f172a";
    ctx.font = "600 19px 'Segoe UI', Roboto, Arial, sans-serif";
    for (const line of deliveryAddrLines) {
      ctx.fillText(line, PAD_X + 125, y);
      y += 25;
    }
    y += 4;
  }
  if (data.riderName) {
    drawDetailRow(
      "Rider:",
      `${data.riderName}${data.riderPhone ? ` (${data.riderPhone})` : ""}`,
      false
    );
  }

  y += 4;
  drawDashedLine(ctx, PAD_X, WIDTH - PAD_X, y, "#94a3b8", [4, 4]);
  y += 26;

  // ── 5. ITEMIZED ORDER TABLE ───────────────────────────────────────
  ctx.fillStyle = "#f8fafc";
  drawRoundedRect(ctx, PAD_X, y - 20, CONTENT_W, 32, 6);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#475569";
  ctx.font = "800 15px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("QTY", PAD_X + 10, y + 2);
  ctx.fillText("ITEM DESCRIPTION", PAD_X + 68, y + 2);
  ctx.textAlign = "right";
  ctx.fillText("AMOUNT", WIDTH - PAD_X - 10, y + 2);
  y += 32;

  for (let i = 0; i < preparedItems.length; i++) {
    const it = preparedItems[i];
    const lineStartY = y;
    const lineTotal = (it.price * it.qty).toFixed(0);

    // Qty pill
    ctx.fillStyle = "#0f172a";
    drawRoundedRect(ctx, PAD_X + 6, y - 19, 44, 26, 6);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 17px Consolas, monospace";
    ctx.fillText(`${it.qty}x`, PAD_X + 28, y - 1);

    // Item name lines
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 21px 'Segoe UI', Roboto, Arial, sans-serif";
    for (const nl of it.nameLines) {
      ctx.fillText(nl, PAD_X + 66, y);
      y += 26;
    }

    // Price right-aligned on first line
    ctx.textAlign = "right";
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 20px Consolas, 'Courier New', monospace";
    ctx.fillText(`${currency} ${Number(lineTotal).toLocaleString()}`, WIDTH - PAD_X - 8, lineStartY);

    // Variation / Size
    if (it.variation) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ea580c";
      ctx.font = "700 17px 'Segoe UI', Roboto, Arial, sans-serif";
      ctx.fillText(`Size/Option: ${it.variation}`, PAD_X + 66, y);
      y += 23;
    }

    // Toppings
    if (it.toppingLines.length > 0) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#475569";
      ctx.font = "600 16px 'Segoe UI', Roboto, Arial, sans-serif";
      for (const tl of it.toppingLines) {
        ctx.fillText(tl, PAD_X + 66, y);
        y += 22;
      }
    }

    // Deal included items
    if (it.dealLines.length > 0) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = "500 16px 'Segoe UI', Roboto, Arial, sans-serif";
      for (const dl of it.dealLines) {
        ctx.fillText(dl, PAD_X + 74, y);
        y += 21;
      }
    }

    // Item notes
    if (it.itemNoteLines.length > 0) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#b45309";
      ctx.font = "italic 600 16px 'Segoe UI', Roboto, Arial, sans-serif";
      for (const inl of it.itemNoteLines) {
        ctx.fillText(inl, PAD_X + 66, y);
        y += 21;
      }
    }

    y += 12;
    if (i < preparedItems.length - 1) {
      drawDashedLine(ctx, PAD_X + 6, WIDTH - PAD_X - 6, y - 6, "#e2e8f0", [4, 4]);
      y += 8;
    }
  }

  y += 6;
  drawDashedLine(ctx, PAD_X, WIDTH - PAD_X, y, "#94a3b8");
  y += 28;

  // ── 6. TOTALS BREAKDOWN ───────────────────────────────────────────
  const drawTotalRow = (label: string, val: string, color = "#334155") => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = "600 19px 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(label, PAD_X + 4, y);

    ctx.textAlign = "right";
    ctx.fillStyle = color;
    ctx.font = "700 20px Consolas, 'Courier New', monospace";
    ctx.fillText(val, WIDTH - PAD_X - 4, y);
    y += 30;
  };

  drawTotalRow("Subtotal", `${currency} ${Math.round(data.subtotal).toLocaleString()}`);

  if ((data.deliveryFee || 0) > 0) {
    drawTotalRow("Delivery Fee", `${currency} ${Math.round(data.deliveryFee!).toLocaleString()}`);
  }
  if ((data.discountAmount || 0) > 0) {
    const discLabel = data.promoCode ? `Discount (${data.promoCode})` : "Discount";
    drawTotalRow(discLabel, `- ${currency} ${Math.round(data.discountAmount!).toLocaleString()}`, "#059669");
  }

  y += 6;

  // Grand Total Dark Box
  ctx.fillStyle = "#0f172a";
  drawRoundedRect(ctx, PAD_X, y, CONTENT_W, 60, 12);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "800 20px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("GRAND TOTAL", PAD_X + 20, y + 38);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px Consolas, 'Courier New', monospace";
  ctx.fillText(`${currency} ${Math.round(data.total).toLocaleString()}`, WIDTH - PAD_X - 20, y + 40);
  y += 76;

  // Payment Status Badge
  const isPaid = String(data.paymentStatus || "").toLowerCase() === "paid";
  const payMethodLabel = String(data.paymentMethod || "Cash").toUpperCase();
  const payText = isPaid
    ? `✓ PAID  •  ${payMethodLabel}`
    : `PAYMENT DUE (${payMethodLabel})`;

  ctx.fillStyle = isPaid ? "#ecfdf5" : "#fffbeb";
  drawRoundedRect(ctx, PAD_X, y, CONTENT_W, 42, 10);
  ctx.fill();
  ctx.strokeStyle = isPaid ? "#6ee7b7" : "#fcd34d";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = isPaid ? "#047857" : "#b45309";
  ctx.font = "800 18px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(payText, WIDTH / 2, y + 27);
  y += 58;

  // Optional Special Note
  if (noteLines.length > 0) {
    const boxH = 26 + noteLines.length * 24 + 10;
    ctx.fillStyle = "#fefce8";
    drawRoundedRect(ctx, PAD_X, y, CONTENT_W, boxH, 8);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#854d0e";
    ctx.font = "800 14px 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText("ORDER NOTE:", PAD_X + 14, y + 20);
    ctx.font = "600 17px 'Segoe UI', Roboto, Arial, sans-serif";
    let ny = y + 42;
    for (const nl of noteLines) {
      ctx.fillText(nl, PAD_X + 14, ny);
      ny += 23;
    }
    y += boxH + 18;
  }

  // ── 7. FOOTER ─────────────────────────────────────────────────────
  drawDashedLine(ctx, PAD_X, WIDTH - PAD_X, y, "#cbd5e1");
  y += 28;

  ctx.textAlign = "center";
  ctx.fillStyle = "#1e293b";
  ctx.font = "800 19px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(`Thank you for ordering from ${data.shopName || "us"}!`, WIDTH / 2, y);
  y += 24;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 14px 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("Official Digital Receipt  •  Powered by SoleWhat POS", WIDTH / 2, y);

  const dataUrl = canvas.toDataURL("image/png", 0.95);
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to encode receipt image"))),
      "image/png",
      0.95
    );
  });

  const safeOrderNum = String(data.orderNumber || "order").replace(/[^a-zA-Z0-9-_]/g, "");
  return {
    blob,
    dataUrl,
    fileName: `receipt-${safeOrderNum}.png`,
  };
}
