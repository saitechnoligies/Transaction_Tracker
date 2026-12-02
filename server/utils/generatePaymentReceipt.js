/**
 * Payment receipt PDF, styled like the web app: Inter font, blue brand mark,
 * grey cards with thin borders, small uppercase labels, ₹ amounts.
 *
 * Inter is embedded from @fontsource/inter ("latin" files: letters, digits).
 * The ₹ sign only exists in the "latin-ext" files, whose internal font names
 * clash with the latin ones (pdfkit de-duplicates by that name, which drops
 * the glyph and stalls the PDF). So ₹ is drawn as a vector shape taken from
 * the latin-ext outline at the matching weight (see drawRupee). If the fonts
 * can't be loaded, the receipt still renders with Helvetica and "Rs".
 */
import PDFDocument from "pdfkit";
import * as fontkit from "fontkit";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

/* ---------------- Design tokens (match client/src/index.css) ---------------- */
const C = {
  blue: "#2563eb",
  blueSoft: "#eff6ff",
  text: "#111827",
  body: "#374151",
  muted: "#6b7280",
  faint: "#9ca3af",
  border: "#e5e7eb",
  divider: "#f3f4f6",
  surface: "#f9fafb",
  green: "#059669",
  greenSoft: "#ecfdf5",
  purple: "#7e22ce",
  purpleSoft: "#faf5ff",
};

const PAGE = { w: 595.28, h: 841.89, m: 48 };
const CONTENT_W = PAGE.w - PAGE.m * 2;
const FOOTER_H = 52;

/* ---------------- Fonts ---------------- */
const FONT_FILES = (() => {
  try {
    const require = createRequire(import.meta.url);
    const dir = path.join(path.dirname(require.resolve("@fontsource/inter/package.json")), "files");
    const f = (subset, w) => path.join(dir, `inter-${subset}-${w}-normal.woff`);
    const files = {
      regular: f("latin", 400),
      medium: f("latin", 500),
      semibold: f("latin", 600),
      bold: f("latin", 700),
      regularExt: f("latin-ext", 400),
      mediumExt: f("latin-ext", 500),
      semiboldExt: f("latin-ext", 600),
      boldExt: f("latin-ext", 700),
    };
    return Object.values(files).every((p) => fs.existsSync(p)) ? files : null;
  } catch {
    return null;
  }
})();

const HAS_INTER = !!FONT_FILES;
const F = HAS_INTER
  ? { regular: "Inter", medium: "Inter-Medium", semibold: "Inter-SemiBold", bold: "Inter-Bold" }
  : { regular: "Helvetica", medium: "Helvetica", semibold: "Helvetica-Bold", bold: "Helvetica-Bold" };
/** ₹ outline per text weight, read with fontkit (never registered in the PDF). */
const RUPEE = (() => {
  if (!HAS_INTER) return null;
  try {
    const load = (ext, latin) => {
      const extFont = fontkit.create(fs.readFileSync(ext));
      const latinFont = fontkit.create(fs.readFileSync(latin));
      const glyph = extFont.glyphForCodePoint(0x20b9);
      return { path: glyph.path.toSVG(), advance: glyph.advanceWidth, upm: extFont.unitsPerEm, ascent: latinFont.ascent / latinFont.unitsPerEm };
    };
    return {
      [F.regular]: load(FONT_FILES.regularExt, FONT_FILES.regular),
      [F.medium]: load(FONT_FILES.mediumExt, FONT_FILES.medium),
      [F.semibold]: load(FONT_FILES.semiboldExt, FONT_FILES.semibold),
      [F.bold]: load(FONT_FILES.boldExt, FONT_FILES.bold),
    };
  } catch {
    return null;
  }
})();

function registerFonts(doc) {
  if (!HAS_INTER) return;
  doc.registerFont("Inter", FONT_FILES.regular);
  doc.registerFont("Inter-Medium", FONT_FILES.medium);
  doc.registerFont("Inter-SemiBold", FONT_FILES.semibold);
  doc.registerFont("Inter-Bold", FONT_FILES.bold);
}

/* ---------------- Formatting ---------------- */
const r2 = (n) => Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;
const amount = (n) => r2(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "—";
const MODES = { CASH: "Cash", UPI: "UPI", BANK: "Bank transfer", CHEQUE: "Cheque" };

/** "Rupees One Lakh Twenty Thousand and Fifty Paise Only" (Indian system). */
export function amountInWords(value) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
    "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`);
  const three = (n) => {
    const h = Math.floor(n / 100), rest = n % 100;
    return [h ? `${ones[h]} Hundred` : "", rest ? two(rest) : ""].filter(Boolean).join(" ");
  };
  const words = (n) => {
    if (n === 0) return "Zero";
    const parts = [];
    const crore = Math.floor(n / 1e7); n %= 1e7;
    const lakh = Math.floor(n / 1e5); n %= 1e5;
    const thousand = Math.floor(n / 1e3); n %= 1e3;
    if (crore) parts.push(`${crore > 99 ? words(crore) : two(crore)} Crore`);
    if (lakh) parts.push(`${two(lakh)} Lakh`);
    if (thousand) parts.push(`${two(thousand)} Thousand`);
    if (n) parts.push(three(n));
    return parts.join(" ");
  };
  const v = r2(value);
  const rupees = Math.floor(v);
  const paise = Math.round((v - rupees) * 100);
  return `Rupees ${words(rupees)}${paise ? ` and ${two(paise)} Paise` : ""} Only`;
}

/* ---------------- Drawing helpers ---------------- */

/** Draws the ₹ outline with its baseline where text at (x, y) would sit; returns its width. */
function drawRupee(doc, x, y, size, font, color) {
  const g = RUPEE[font] || RUPEE[F.regular];
  const scale = size / g.upm;
  doc.save();
  doc.translate(x, y + g.ascent * size);
  doc.scale(scale, -scale);
  doc.path(g.path).fill(color);
  doc.restore();
  return g.advance * scale;
}

// Inter's kerning squeezes pairs like "7." and ",1"; amounts use tabular
// digits with kerning off so they read cleanly and line up in columns.
const NUM_FEATURES = HAS_INTER ? { kern: false, tnum: true } : undefined;

/** Draws "₹1,23,456.00"; align left|right within width. */
function drawMoney(doc, value, x, y, { size = 10, font = F.regular, color = C.text, align = "left", width } = {}) {
  const num = amount(value);
  doc.font(font).fontSize(size);
  const nw = doc.widthOfString(num, { features: NUM_FEATURES });
  if (!RUPEE) {
    const text = `Rs ${num}`;
    const tw = doc.widthOfString(text);
    doc.fillColor(color).text(text, align === "right" ? x + width - tw : x, y, { lineBreak: false });
    return tw;
  }
  const g = RUPEE[font] || RUPEE[F.regular];
  const sw = (g.advance * size) / g.upm;
  const startX = align === "right" ? x + width - (sw + nw) : x;
  drawRupee(doc, startX, y, size, font, color);
  doc.font(font).fontSize(size).fillColor(color).text(num, startX + sw, y, { lineBreak: false, features: NUM_FEATURES });
  return sw + nw;
}

function label(doc, text, x, y, opts = {}) {
  doc.font(F.semibold).fontSize(7.5).fillColor(C.muted).text(text.toUpperCase(), x, y, { characterSpacing: 0.6, lineBreak: false, ...opts });
}

function badge(doc, text, x, y, { fg = C.body, bg = C.divider } = {}) {
  doc.font(F.medium).fontSize(8);
  const w = doc.widthOfString(text) + 14;
  doc.roundedRect(x, y, w, 15, 7.5).fill(bg);
  doc.fillColor(fg).text(text, x + 7, y + 3.6, { lineBreak: false });
  return w;
}

function card(doc, x, y, w, h, { fill = "#ffffff", stroke = C.border } = {}) {
  doc.save().roundedRect(x, y, w, h, 8).lineWidth(0.75).fillAndStroke(fill, stroke).restore();
}

/** Brand mark: blue rounded square with a simple white wallet glyph. */
function brandMark(doc, x, y, s = 30) {
  doc.save();
  doc.roundedRect(x, y, s, s, 7).fill(C.blue);
  const p = s * 0.24;
  doc.lineWidth(1.4).strokeColor("#ffffff");
  doc.roundedRect(x + p, y + p * 1.15, s - p * 2, s - p * 2.3, 2.2).stroke();
  doc.circle(x + s - p - 4, y + s / 2, 1.3).fill("#ffffff");
  doc.restore();
}

/* ---------------- Receipt ---------------- */
export function generatePaymentReceipt(res, data) {
  const doc = new PDFDocument({ size: "A4", margin: PAGE.m, bufferPages: true, info: { Title: "Payment receipt", Producer: "Transaction Tracker" } });
  registerFonts(doc);

  const shortId = String(data.creditId).slice(-8).toUpperCase();
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=Payment-Receipt-${shortId}.pdf`);
  doc.pipe(res);

  const L = PAGE.m;
  const R = PAGE.w - PAGE.m;
  let y = PAGE.m;

  /* ---------- Header ---------- */
  brandMark(doc, L, y);
  doc.font(F.semibold).fontSize(13).fillColor(C.text).text("Transaction Tracker", L + 42, y + 2, { lineBreak: false });
  doc.font(F.regular).fontSize(8.5).fillColor(C.muted).text("Tenders, vendors, debits & payments", L + 42, y + 19, { lineBreak: false });

  label(doc, "Payment receipt", L, y, { width: CONTENT_W, align: "right" });
  doc.font(F.semibold).fontSize(14).fillColor(C.text).text(`#${shortId}`, L, y + 11, { width: CONTENT_W, align: "right", lineBreak: false });
  doc.font(F.regular).fontSize(8.5).fillColor(C.muted).text(date(data.paymentDate), L, y + 30, { width: CONTENT_W, align: "right", lineBreak: false });

  y += 52;
  doc.moveTo(L, y).lineTo(R, y).lineWidth(0.75).strokeColor(C.border).stroke();
  y += 20;

  /* ---------- Paid to + payment details ---------- */
  const colGap = 16;
  const colW = (CONTENT_W - colGap) / 2;
  const v = data.vendor || {};
  const vendorLines = [v.phone, v.gstin ? `GSTIN ${v.gstin}` : null, v.address].filter(Boolean);
  doc.font(F.regular).fontSize(9);
  const addrH = vendorLines.reduce((h, line) => h + doc.heightOfString(line, { width: colW - 32 }) + 2, 0);
  const infoH = Math.max(96, 54 + addrH + 14);

  card(doc, L, y, colW, infoH);
  label(doc, "Paid to", L + 16, y + 16);
  doc.font(F.semibold).fontSize(12).fillColor(C.text).text(v.name || "—", L + 16, y + 30, { width: colW - 32 });
  let vy = doc.y + 4;
  doc.font(F.regular).fontSize(9).fillColor(C.body);
  for (const line of vendorLines) {
    doc.text(line, L + 16, vy, { width: colW - 32 });
    vy = doc.y + 2;
  }

  const DX = L + colW + colGap;
  card(doc, DX, y, colW, infoH);
  label(doc, "Payment details", DX + 16, y + 16);
  const row = (k, ry, drawValue) => {
    doc.font(F.regular).fontSize(9).fillColor(C.muted).text(k, DX + 16, ry, { lineBreak: false });
    drawValue(DX + 100, ry);
  };
  row("Date", y + 34, (x, ry) => doc.font(F.medium).fontSize(9).fillColor(C.text).text(date(data.paymentDate), x, ry, { lineBreak: false }));
  row("Mode", y + 52, (x, ry) => {
    const w = badge(doc, MODES[data.paymentMode] || data.paymentMode || "—", x, ry - 3);
    if (data.isInstant) badge(doc, "Instant", x + w + 6, ry - 3, { fg: C.purple, bg: C.purpleSoft });
  });
  row("Reference", y + 70, (x, ry) =>
    doc.font(F.medium).fontSize(9).fillColor(C.text).text(data.referenceNo || "—", x, ry, { width: colW - 116, lineBreak: false, ellipsis: true }),
  );

  y += infoH + 16;

  /* ---------- Amount ---------- */
  const amountH = 92;
  card(doc, L, y, CONTENT_W, amountH, { fill: C.surface });
  label(doc, "Amount paid", L + 18, y + 18);
  drawMoney(doc, data.totalPaidAmount, L + 18, y + 32, { size: 26, font: F.bold });
  doc.font(F.regular).fontSize(8.5).fillColor(C.muted).text(amountInWords(data.totalPaidAmount), L + 18, y + 66, { width: CONTENT_W * 0.58 });

  const statX = L + CONTENT_W * 0.64;
  const statW = R - 18 - statX;
  const applied = data.allocatedAmount ?? (data.allocations || []).reduce((s, a) => s + (a.paidAmount || 0), 0);
  const advance = data.unallocatedAmount ?? r2(data.totalPaidAmount - applied);
  doc.moveTo(statX - 14, y + 16).lineTo(statX - 14, y + amountH - 16).lineWidth(0.75).strokeColor(C.border).stroke();
  doc.font(F.regular).fontSize(9).fillColor(C.muted).text("Applied to debits", statX, y + 24, { lineBreak: false });
  drawMoney(doc, applied, statX, y + 24, { size: 9, font: F.semibold, color: C.green, align: "right", width: statW });
  doc.font(F.regular).fontSize(9).fillColor(C.muted).text("Kept as advance", statX, y + 44, { lineBreak: false });
  drawMoney(doc, advance, statX, y + 44, { size: 9, font: F.semibold, color: advance > 0 ? C.blue : C.text, align: "right", width: statW });
  doc.moveTo(statX, y + 62).lineTo(statX + statW, y + 62).lineWidth(0.5).strokeColor(C.border).stroke();
  doc.font(F.semibold).fontSize(9).fillColor(C.text).text("Total", statX, y + 68, { lineBreak: false });
  drawMoney(doc, data.totalPaidAmount, statX, y + 68, { size: 9, font: F.semibold, align: "right", width: statW });

  y += amountH + 26;

  /* ---------- Applied to (table) ---------- */
  const allocations = data.allocations || [];
  doc.font(F.semibold).fontSize(11).fillColor(C.text).text("Applied to", L, y, { lineBreak: false });
  doc.font(F.regular).fontSize(8.5).fillColor(C.muted)
    .text(allocations.length ? `${allocations.length} debit${allocations.length === 1 ? "" : "s"}, oldest first` : "", L, y + 2, { width: CONTENT_W, align: "right", lineBreak: false });
  y += 22;

  const cols = [
    { key: "date", title: "Debit date", w: 76 },
    { key: "desc", title: "Work / items", w: CONTENT_W - 76 - 96 - 96 },
    { key: "total", title: "Debit total", w: 96, right: true },
    { key: "paid", title: "Applied", w: 96, right: true },
  ];
  const pad = 10;
  const bottomLimit = PAGE.h - PAGE.m - FOOTER_H;

  const continuationHeader = () => {
    doc.font(F.semibold).fontSize(9).fillColor(C.text).text(`Payment receipt #${shortId}`, L, y, { lineBreak: false });
    doc.font(F.regular).fontSize(9).fillColor(C.muted)
      .text(`${v.name || ""} · ${date(data.paymentDate)} · continued`, L, y, { width: CONTENT_W, align: "right", lineBreak: false });
    y += 22;
  };

  const drawHeader = () => {
    doc.save().rect(L, y, CONTENT_W, 24).fill(C.surface).restore();
    doc.moveTo(L, y + 24).lineTo(R, y + 24).lineWidth(0.75).strokeColor(C.border).stroke();
    let x = L;
    for (const c of cols) {
      label(doc, c.title, x + pad, y + 8.5, c.right ? { width: c.w - pad * 2, align: "right" } : {});
      x += c.w;
    }
    y += 24;
  };

  if (!allocations.length) {
    card(doc, L, y, CONTENT_W, 46);
    doc.font(F.regular).fontSize(9).fillColor(C.muted)
      .text("Not applied to any debit yet — the full amount is kept as advance for this vendor's next debits.", L + 16, y + 17, { width: CONTENT_W - 32 });
    y += 46 + 20;
  } else {
    drawHeader();
    for (const a of allocations) {
      const title = a.workName || "—";
      const items = a.items?.length ? a.items.slice(0, 3).join(", ") + (a.items.length > 3 ? ` +${a.items.length - 3} more` : "") : "";
      const sub = [items, a.reference ? `Ref ${a.reference}` : null, a.deleted ? "debit since deleted" : null].filter(Boolean).join(" · ");
      const descW = cols[1].w - pad * 2;
      doc.font(F.medium).fontSize(9);
      const h1 = doc.heightOfString(title, { width: descW });
      doc.font(F.regular).fontSize(8);
      const h2 = sub ? doc.heightOfString(sub, { width: descW }) + 2 : 0;
      const rowH = Math.max(30, h1 + h2 + 16);

      if (y + rowH > bottomLimit) {
        doc.addPage();
        y = PAGE.m;
        continuationHeader();
        drawHeader();
      }

      let x = L;
      doc.font(F.regular).fontSize(9).fillColor(C.body).text(date(a.debitDate), x + pad, y + 9, { lineBreak: false });
      x += cols[0].w;
      doc.font(F.medium).fontSize(9).fillColor(C.text).text(title, x + pad, y + 9, { width: descW });
      if (sub) doc.font(F.regular).fontSize(8).fillColor(C.muted).text(sub, x + pad, y + 9 + h1 + 2, { width: descW });
      x += cols[1].w;
      drawMoney(doc, a.debitGrandTotal, x + pad, y + 9, { size: 9, color: C.body, align: "right", width: cols[2].w - pad * 2 });
      x += cols[2].w;
      drawMoney(doc, a.paidAmount, x + pad, y + 9, { size: 9, font: F.semibold, color: C.green, align: "right", width: cols[3].w - pad * 2 });

      y += rowH;
      doc.moveTo(L, y).lineTo(R, y).lineWidth(0.5).strokeColor(C.divider).stroke();
    }

    if (y + 30 > bottomLimit) {
      doc.addPage();
      y = PAGE.m;
      continuationHeader();
    }
    doc.moveTo(L, y).lineTo(R, y).lineWidth(0.75).strokeColor(C.border).stroke();
    doc.font(F.semibold).fontSize(9).fillColor(C.text).text("Total applied", L + pad, y + 10, { lineBreak: false });
    drawMoney(doc, applied, R - cols[3].w + pad, y + 10, { size: 9, font: F.bold, color: C.green, align: "right", width: cols[3].w - pad * 2 });
    y += 36;
  }

  /* ---------- Notes ---------- */
  if (data.notes) {
    doc.font(F.regular).fontSize(9);
    const nh = doc.heightOfString(data.notes, { width: CONTENT_W - 32 }) + 40;
    if (y + nh > bottomLimit) {
      doc.addPage();
      y = PAGE.m;
      continuationHeader();
    }
    card(doc, L, y, CONTENT_W, nh);
    label(doc, "Notes", L + 16, y + 14);
    doc.font(F.regular).fontSize(9).fillColor(C.body).text(data.notes, L + 16, y + 28, { width: CONTENT_W - 32 });
  }

  /* ---------- Footer on every page ---------- */
  const generated = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const fy = PAGE.h - PAGE.m - 26;
    doc.moveTo(L, fy - 10).lineTo(R, fy - 10).lineWidth(0.5).strokeColor(C.border).stroke();
    doc.font(F.regular).fontSize(7.5).fillColor(C.faint);
    doc.text("System-generated receipt, no signature required", L, fy, { lineBreak: false });
    doc.text(`Page ${i - range.start + 1} of ${range.count}`, L, fy, { width: CONTENT_W, align: "right", lineBreak: false });
    doc.text(`Generated ${generated} IST`, L, fy + 11, { lineBreak: false });
    doc.text(`Receipt ID ${data.creditId}`, L, fy + 11, { width: CONTENT_W, align: "right", lineBreak: false });
  }

  doc.end();
}
