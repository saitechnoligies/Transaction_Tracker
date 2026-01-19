import PDFDocument from "pdfkit";

export function generatePaymentReceipt(res, data) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
  });

  /* ---------------- Headers ---------------- */
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=Payment-Receipt-${data.creditId}.pdf`,
  );

  doc.pipe(res);

  /* ================= HEADER ================= */

  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .text("PAYMENT RECEIPT", { align: "center" });

  doc.moveDown(1.2);

  /* ================= META INFO ================= */

  doc.font("Helvetica").fontSize(10).fillColor("#374151");

  doc.text(`Receipt No : ${data.creditId}`);
  doc.text(`Payment Date : ${new Date(data.paymentDate).toDateString()}`);

  doc.moveDown(1.5);

  /* ================= PAID TO ================= */

  doc.font("Helvetica-Bold").fontSize(12).fillColor("black").text("Paid To");

  doc.moveDown(0.3);

  doc
    .font("Helvetica")
    .fontSize(11)
    .text(data.vendorName || "—");

  doc.moveDown(1.5);

  /* ================= DIVIDER ================= */

  doc
    .strokeColor("#d1d5db")
    .lineWidth(1)
    .moveTo(50, doc.y)
    .lineTo(545, doc.y)
    .stroke();

  doc.moveDown(1.5);

  /* ================= PAYMENT DETAILS ================= */

  doc.font("Helvetica-Bold").fontSize(12).text("Payment Details");

  doc.moveDown(0.6);

  const labelX = 50;
  const valueX = 200;

  doc.font("Helvetica").fontSize(11);

  doc.text("Payment Mode", labelX);
  doc.text(data.paymentMode, valueX, doc.y - 14);

  doc.moveDown(0.6);

  doc.text("Reference No", labelX);
  doc.text(data.referenceNo || "-", valueX, doc.y - 14);

  doc.moveDown(2);

  /* ================= AMOUNT BOX ================= */

  const boxY = doc.y;

  doc.roundedRect(50, boxY, 495, 80, 6).fill("#f0fdf4");

  doc
    .fillColor("#065f46")
    .font("Helvetica-Bold")
    .fontSize(13)
    .text("Amount Paid", 70, boxY + 15);

  doc
    .fontSize(26)
    .text(`Rs ${Number(data.totalPaidAmount).toFixed(2)}`, 70, boxY + 38);

  doc.fillColor("black");

  doc.moveDown(5);

  /* ================= NOTES ================= */

  if (data.notes) {
    doc.font("Helvetica-Bold").fontSize(11).text("Notes");

    doc.moveDown(0.3);

    doc.font("Helvetica").fontSize(10).fillColor("#374151").text(data.notes);

    doc.moveDown(2);
  }

  /* ================= FOOTER ================= */

  doc
    .font("Helvetica-Oblique")
    .fontSize(9)
    .fillColor("#6b7280")
    .text("This is a system-generated receipt. No signature is required.", {
      align: "center",
    });

  doc.end();
}
