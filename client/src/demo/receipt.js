/**
 * Payment receipt for demo mode, drawn in the browser with jsPDF.
 * Same content as the server receipt (server/utils/generatePaymentReceipt.js):
 * paid to, payment details, amount and amount in words, notes.
 */
import { jsPDF } from "jspdf";
import { formatAmount, round2 } from "../utils/money";
import { formatDate, modeLabel } from "../utils/format";

/** "Rupees One Lakh Twenty Thousand and Fifty Paise Only" (Indian system). */
export function amountInWords(value) {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
    "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (n) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`);
  const three = (n) => [Math.floor(n / 100) ? `${ones[Math.floor(n / 100)]} Hundred` : "", n % 100 ? two(n % 100) : ""].filter(Boolean).join(" ");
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
  const v = round2(value);
  const rupees = Math.floor(v);
  const paise = Math.round((v - rupees) * 100);
  return `Rupees ${words(rupees)}${paise ? ` and ${two(paise)} Paise` : ""} Only`;
}

const C = { blue: [37, 99, 235], text: [17, 24, 39], body: [55, 65, 81], muted: [107, 114, 128], faint: [156, 163, 175], border: [229, 231, 235], surface: [249, 250, 251], purple: [126, 34, 206] };

/** Returns the receipt as a PDF Blob. */
export function demoReceiptPdf(c) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const M = 17;
  const W = pw - M * 2;
  const shortId = c._id.slice(-8).toUpperCase();
  const label = (t, x, y, opts) => {
    doc.setFont("helvetica", "bold").setFontSize(6.5).setTextColor(...C.muted);
    doc.text(t.toUpperCase(), x, y, opts);
  };

  /* Header */
  doc.setFillColor(...C.blue).roundedRect(M, 15, 10.5, 10.5, 2.4, 2.4, "F");
  doc.setDrawColor(255, 255, 255).setLineWidth(0.5).roundedRect(M + 2.5, 18.5, 5.5, 3.6, 0.7, 0.7, "S");
  doc.setFont("helvetica", "bold").setFontSize(12.5).setTextColor(...C.text).text("Transaction Tracker", M + 14.5, 19.5);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...C.muted).text("Tenders, vendors, debits & payments", M + 14.5, 24);
  label("Payment receipt", pw - M, 17, { align: "right" });
  doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...C.text).text(`#${shortId}`, pw - M, 22.5, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...C.muted).text(formatDate(c.paymentDate), pw - M, 27, { align: "right" });
  doc.setDrawColor(...C.border).setLineWidth(0.25).line(M, 33, pw - M, 33);

  /* Paid to + details */
  const colW = (W - 6) / 2;
  const top = 40;
  const v = c.vendor || {};
  const vendorLines = [v.phone, v.gstin ? `GSTIN ${v.gstin}` : null, ...(v.address ? doc.splitTextToSize(v.address, colW - 12) : [])].filter(Boolean);
  const boxH = Math.max(34, 22 + vendorLines.length * 4.6);
  doc.setFillColor(255, 255, 255).setDrawColor(...C.border).roundedRect(M, top, colW, boxH, 2.5, 2.5, "FD");
  label("Paid to", M + 6, top + 7);
  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...C.text).text(v.name || "—", M + 6, top + 13.5);
  doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...C.body);
  vendorLines.forEach((l, i) => doc.text(l, M + 6, top + 19.5 + i * 4.6));

  const DX = M + colW + 6;
  doc.roundedRect(DX, top, colW, boxH, 2.5, 2.5, "FD");
  label("Payment details", DX + 6, top + 7);
  [["Date", formatDate(c.paymentDate)], ["Mode", modeLabel(c.paymentMode) + (c.isInstant ? "  ·  Instant" : "")], ["Reference", c.referenceNo || "—"]].forEach(([k, val], i) => {
    const y = top + 14 + i * 6.5;
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...C.muted).text(k, DX + 6, y);
    doc.setFont("helvetica", "bold").setTextColor(...C.text).text(String(val), DX + 32, y, { maxWidth: colW - 38 });
  });

  /* Amount */
  const ay = top + boxH + 6;
  doc.setFillColor(...C.surface).setDrawColor(...C.border).roundedRect(M, ay, W, 31, 2.5, 2.5, "FD");
  label("Amount paid", M + 6, ay + 7);
  doc.setFont("helvetica", "bold").setFontSize(22).setTextColor(...C.text).text(`Rs ${formatAmount(c.totalPaidAmount)}`, M + 6, ay + 18);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...C.muted).text(doc.splitTextToSize(amountInWords(c.totalPaidAmount), W - 12), M + 6, ay + 25);

  /* Notes */
  let y = ay + 38;
  if (c.notes) {
    const lines = doc.splitTextToSize(c.notes, W - 12);
    doc.setFillColor(255, 255, 255).setDrawColor(...C.border).roundedRect(M, y, W, 13 + lines.length * 4.3, 2.5, 2.5, "FD");
    label("Notes", M + 6, y + 6.5);
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...C.body).text(lines, M + 6, y + 12);
    y += 13 + lines.length * 4.3 + 6;
  }

  /* Demo notice + footer */
  doc.setFont("helvetica", "italic").setFontSize(8).setTextColor(...C.purple).text("Demo receipt — sample data, not a real payment.", M, y + 4);
  doc.setDrawColor(...C.border).setLineWidth(0.2).line(M, ph - 22, pw - M, ph - 22);
  doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(...C.faint);
  doc.text("System-generated receipt, no signature required", M, ph - 17);
  doc.text(`Receipt ID ${c._id}`, pw - M, ph - 17, { align: "right" });
  doc.text(`Generated ${new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`, M, ph - 13);

  return doc.output("blob");
}
