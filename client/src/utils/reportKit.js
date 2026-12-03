/**
 * Shared report builder for the list and ledger exports (PDF, Excel, CSV, Print).
 *
 * A screen describes its report once: title, filters, stat cards, columns
 * and rows. The four formats are drawn from that one spec, so they all show
 * the same columns, labels and totals as the screen.
 *
 * Column: { key, label, value(row) → string | number,
 *           money?: true      number, right-aligned, rounded to paise, totalled when in `totals`
 *           percent?: true    fraction (0.25 = 25%), right-aligned; a real % number in Excel
 *           blankZero?: true  money column that shows nothing for 0 (debit/credit columns) }
 *
 * Spec extras:
 *   leadRows    rows shown before the data (e.g. an opening balance), not counted or totalled
 *   footValues  { colKey: number } fixed values for the totals row (e.g. closing balance)
 *   groups      [{ title, rows }] one table per group with subtotals, then a grand total
 */
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { formatAmount, round2 } from "./money";
import { esc, formatDate } from "./format";

/* Labels live in format.js so screens can use them without loading this module. */
export { statusLabel, modeLabel } from "./format";

export const dateText = (d) => formatDate(d) || "—";

/** "Debits_2026-04-01_to_2026-04-30.pdf" (today's local date when no range). */
export function reportFileName(base, { fromDate, toDate } = {}, ext) {
  let range;
  if (fromDate && toDate) range = `${fromDate}_to_${toDate}`;
  else if (fromDate) range = `from_${fromDate}`;
  else if (toDate) range = `to_${toDate}`;
  else {
    const d = new Date();
    range = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return `${base.replace(/[^\w-]+/g, "_").replace(/_+/g, "_")}_${range}.${ext}`;
}

const generatedAt = () => new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Sum of a money column over rows, rounded to paise. */
export const sumColumn = (rows, col) => round2(rows.reduce((s, r) => s + (Number(col.value(r)) || 0), 0));

const isNum = (c) => c.money || c.percent;
const pct = (v) => `${((Number(v) || 0) * 100).toFixed(1)}%`;
const isEmpty = (v) => v === undefined || v === null || v === "";

/** Display text of a cell; `moneyFmt` differs per format (PDF has no ₹ glyph). */
function cellText(c, v, moneyFmt) {
  if (c.money) return c.blankZero && !Number(v) ? "" : moneyFmt(v);
  if (c.percent) return pct(v);
  return v === undefined || v === null ? "—" : String(v); // "" is a deliberately blank cell
}

/** Totals row values: fixed footValues (whole report only) win over column sums. */
function footCells(spec, list, label, moneyFmt, { useFixed = true } = {}) {
  const { columns, totals = [], footValues = {} } = spec;
  const keys = new Set([...totals, ...(useFixed ? Object.keys(footValues) : [])]);
  if (!keys.size) return null;
  const firstNum = columns.findIndex((c) => keys.has(c.key));
  return columns.map((c, i) => {
    if (useFixed && footValues[c.key] !== undefined) return moneyFmt(footValues[c.key]);
    if (totals.includes(c.key)) return moneyFmt(sumColumn(list, c));
    return i === 0 && firstNum !== 0 ? label : "";
  });
}

/* ---------------- PDF ---------------- */

// Design tokens from client/src/index.css (RGB).
const C = {
  blue: [37, 99, 235],
  text: [17, 24, 39],
  body: [55, 65, 81],
  muted: [107, 114, 128],
  faint: [156, 163, 175],
  border: [229, 231, 235],
  divider: [243, 244, 246],
  surface: [249, 250, 251],
};

// jsPDF's built-in fonts have no ₹ glyph, so PDFs write "Rs".
const pdfMoney = (v) => `Rs ${formatAmount(v)}`;

function brandMark(doc, x, y, s) {
  doc.setFillColor(...C.blue);
  doc.roundedRect(x, y, s, s, 2, 2, "F");
  const p = s * 0.24;
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.45);
  doc.roundedRect(x + p, y + p * 1.15, s - p * 2, s - p * 2.3, 0.7, 0.7, "S");
  doc.setFillColor(255, 255, 255);
  doc.circle(x + s - p - 1.4, y + s / 2, 0.45, "F");
}

/**
 * @param spec { title, subtitle?, fileBase, dateRange, filters: [[label, value]], stats: [{label, value, money}],
 *               columns, rows, totals: [colKey], leadRows?, footValues?, groups? }
 */
export function exportReportPDF(spec) {
  const { columns, rows, leadRows = [] } = spec;
  const doc = new jsPDF({ orientation: columns.length > 6 ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const M = 14;
  const W = pw - M * 2;

  /* Header */
  brandMark(doc, M, 12, 9);
  doc.setFont("helvetica", "bold").setFontSize(11.5).setTextColor(...C.text);
  doc.text("Transaction Tracker", M + 12, 16.2);
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...C.muted);
  doc.text("Tenders, vendors, debits & payments", M + 12, 20.2);

  doc.setFont("helvetica", "bold").setFontSize(13).setTextColor(...C.text);
  doc.text(spec.title, pw - M, 16.2, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...C.muted);
  doc.text(spec.subtitle ? `${spec.subtitle}  ·  Generated ${generatedAt()}` : `Generated ${generatedAt()}`, pw - M, 20.2, { align: "right" });

  doc.setDrawColor(...C.border).setLineWidth(0.25);
  doc.line(M, 25, pw - M, 25);

  /* Filters */
  let y = 31;
  const filterText = spec.filters.map(([k, v]) => `${k}: ${v}`).join("   ·   ");
  doc.setFont("helvetica", "bold").setFontSize(6.5).setTextColor(...C.muted);
  doc.text("FILTERS", M, y);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...C.body);
  const filterLines = doc.splitTextToSize(filterText, W - 16);
  doc.text(filterLines, M + 16, y);
  y += filterLines.length * 3.6 + 3;

  /* Stat cards */
  if (spec.stats?.length) {
    const gap = 3;
    const cw = (W - gap * (spec.stats.length - 1)) / spec.stats.length;
    spec.stats.forEach((s, i) => {
      const x = M + i * (cw + gap);
      doc.setFillColor(...C.surface).setDrawColor(...C.border).setLineWidth(0.25);
      doc.roundedRect(x, y, cw, 15, 2, 2, "FD");
      doc.setFont("helvetica", "bold").setFontSize(6.5).setTextColor(...C.muted);
      doc.text(s.label.toUpperCase(), x + 3.5, y + 5.2);
      doc.setFont("helvetica", "bold").setFontSize(10.5).setTextColor(...C.text);
      doc.text(s.money ? pdfMoney(s.value) : String(s.value), x + 3.5, y + 11.3, { maxWidth: cw - 7 });
    });
    y += 15 + 7;
  }

  /* Table(s) */
  const head = [columns.map((c) => c.label)];
  const toRow = (r) => columns.map((c) => cellText(c, c.value(r), formatAmount));
  const columnStyles = {};
  columns.forEach((c, i) => {
    if (c.money) columnStyles[i] = { halign: "right", cellWidth: 28 };
    else if (c.percent) columnStyles[i] = { halign: "right", cellWidth: 18 };
    else if (c.key === "date" || c.key === "last") columnStyles[i] = { cellWidth: 22 };
  });
  const table = (body, foot, startY, leadCount = 0) =>
    autoTable(doc, {
      startY,
      head,
      body,
      foot: foot ? [foot] : undefined,
      theme: "plain",
      margin: { left: M, right: M, top: 18, bottom: 16 },
      styles: { font: "helvetica", fontSize: 8, textColor: C.body, cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 }, overflow: "linebreak" },
      headStyles: { fillColor: C.surface, textColor: C.muted, fontStyle: "bold", fontSize: 6.8, lineColor: C.border, lineWidth: { bottom: 0.3 } },
      bodyStyles: { lineColor: C.divider, lineWidth: { bottom: 0.2 } },
      footStyles: { fillColor: C.surface, textColor: C.text, fontStyle: "bold", lineColor: C.border, lineWidth: { top: 0.3 } },
      columnStyles,
      showFoot: "lastPage",
      didParseCell: (d) => {
        if (d.section === "head") d.cell.text = d.cell.text.map((t) => t.toUpperCase());
        if ((d.section === "head" || d.section === "foot") && isNum(columns[d.column.index] || {})) d.cell.styles.halign = "right";
        if (d.section === "body" && d.row.index < leadCount) {
          d.cell.styles.fontStyle = "italic";
          d.cell.styles.fillColor = C.surface;
        }
      },
    });

  if (spec.groups?.length) {
    for (const g of spec.groups) {
      if (y > ph - 40) {
        doc.addPage();
        y = 18;
      }
      doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...C.text);
      doc.text(g.title, M, y);
      doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...C.muted);
      doc.text(`${g.rows.length} record${g.rows.length === 1 ? "" : "s"}`, pw - M, y, { align: "right" });
      table(g.rows.map(toRow), footCells(spec, g.rows, "Subtotal", formatAmount, { useFixed: false }), y + 2.5);
      y = doc.lastAutoTable.finalY + 9;
    }
    const grand = footCells(spec, rows, "", pdfMoney);
    if (grand) {
      const lines = columns.map((c, i) => [c.label, grand[i]]).filter(([, v], i) => v && isNum(columns[i]));
      if (y > ph - 30) {
        doc.addPage();
        y = 18;
      }
      doc.setFillColor(...C.surface).setDrawColor(...C.border).setLineWidth(0.25);
      doc.roundedRect(M, y - 5, W, 10 + lines.length * 5, 2, 2, "FD");
      doc.setFont("helvetica", "bold").setFontSize(8.5).setTextColor(...C.text);
      doc.text("Grand total", M + 4, y + 1);
      lines.forEach(([label, value], i) => {
        doc.setFont("helvetica", "normal").setTextColor(...C.muted);
        doc.text(label, pw - M - 50, y + 1 + i * 5, { align: "right" });
        doc.setFont("helvetica", "bold").setTextColor(...C.text);
        doc.text(value, pw - M - 4, y + 1 + i * 5, { align: "right" });
      });
    }
  } else {
    table([...leadRows, ...rows].map(toRow), footCells(spec, rows, "Total", formatAmount), y, leadRows.length);
  }

  /* Footer on every page */
  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.border).setLineWidth(0.2);
    doc.line(M, ph - 12, pw - M, ph - 12);
    doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(...C.faint);
    doc.text(`Transaction Tracker · ${spec.title} · ${rows.length} record${rows.length === 1 ? "" : "s"}`, M, ph - 8);
    doc.text(`Page ${i} of ${pages}`, pw - M, ph - 8, { align: "right" });
  }

  doc.save(reportFileName(spec.fileBase, spec.dateRange, "pdf"));
}

/* ---------------- Excel ---------------- */

const XLSX_MONEY = '"₹"#,##0.00';
const XLSX_PCT = "0.0%";

/** Raw spreadsheet value: numbers stay numbers, empties stay blank. */
function sheetValue(c, v) {
  if (c.money) return c.blankZero && !Number(v) ? "" : round2(v);
  if (c.percent) return Math.round((Number(v) || 0) * 10000) / 10000;
  return isEmpty(v) || v === "—" ? "" : v; // blank, not a dash, in spreadsheets
}

function sheetFromRows(header, data, { money = [], percent = [] } = {}) {
  const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
  for (let r = 1; r <= data.length; r++) {
    for (const [cols, z] of [[money, XLSX_MONEY], [percent, XLSX_PCT]]) {
      cols.forEach((c) => {
        const ref = XLSX.utils.encode_cell({ r, c });
        if (ws[ref] && typeof ws[ref].v === "number") ws[ref].z = z;
      });
    }
  }
  ws["!cols"] = header.map((h, c) => {
    const longest = data.reduce((m, row) => {
      const v = row[c];
      const len = typeof v === "number" && money.includes(c) ? formatAmount(v).length + 2 : String(v ?? "").length;
      return Math.max(m, len);
    }, String(h).length);
    return { wch: Math.min(Math.max(longest + 2, 10), 60) };
  });
  ws["!views"] = [{ state: "frozen", ySplit: 1 }];
  return ws;
}

/** A spreadsheet tab from columns + rows (with a totals row for `totals`). */
export function tableSheet(name, columns, rows, totals = []) {
  const data = rows.map((r) => columns.map((c) => sheetValue(c, c.value(r))));
  if (totals.length) data.push(columns.map((c, i) => (totals.includes(c.key) ? sumColumn(rows, c) : i === 0 ? "Total" : "")));
  const idx = (pred) => columns.map((c, i) => (pred(c) ? i : -1)).filter((i) => i >= 0);
  return { name, header: columns.map((c) => c.label), rows: data, money: idx((c) => c.money), percent: idx((c) => c.percent) };
}

/**
 * Sheet 1: the rows (with any `extraColumns` for data-only fields), then a totals row.
 * Sheet 2: summary stats and the filters. `extraSheets`: tableSheet(...) results.
 */
export function exportReportExcel(spec, { extraColumns = [], extraSheets = [] } = {}) {
  const cols = [...spec.columns, ...extraColumns];
  const header = cols.map((c) => c.label);
  const lead = (spec.leadRows || []).map((r) => cols.map((c) => sheetValue(c, c.value(r))));
  const data = [...lead, ...spec.rows.map((r) => cols.map((c) => sheetValue(c, c.value(r))))];
  const foot = footCells({ ...spec, columns: cols }, spec.rows, "Total", (v) => round2(v));
  if (foot) data.push(foot);
  const idx = (pred) => cols.map((c, i) => (pred(c) ? i : -1)).filter((i) => i >= 0);

  const summary = [
    ...(spec.stats || []).map((s) => [s.label, s.money ? round2(s.value) : s.value]),
    ["", ""],
    ["Filters", ""],
    ...spec.filters,
    ["", ""],
    ["Generated", generatedAt()],
  ];
  const wsSummary = sheetFromRows(["Summary", "Value"], summary);
  (spec.stats || []).forEach((s, i) => {
    const ref = XLSX.utils.encode_cell({ r: i + 1, c: 1 });
    if (s.money && wsSummary[ref]) wsSummary[ref].z = XLSX_MONEY;
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetFromRows(header, data, { money: idx((c) => c.money), percent: idx((c) => c.percent) }), (spec.sheetName || spec.title).slice(0, 31));
  XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");
  for (const s of extraSheets) XLSX.utils.book_append_sheet(wb, sheetFromRows(s.header, s.rows, s), s.name.slice(0, 31));

  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  saveAs(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), reportFileName(spec.fileBase, spec.dateRange, "xlsx"));
}

/* ---------------- CSV ---------------- */

export function exportReportCSV(spec, { extraColumns = [] } = {}) {
  const cols = [...spec.columns, ...extraColumns];
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const line = (r) =>
    cols
      .map((c) => {
        const v = sheetValue(c, c.value(r));
        if (c.money) return v === "" ? "" : v.toFixed(2);
        if (c.percent) return (v * 100).toFixed(1);
        return typeof v === "number" ? String(v) : q(v);
      })
      .join(",");
  const lines = [
    cols.map((c) => q(c.percent ? `${c.label} (%)` : c.label)).join(","),
    ...(spec.leadRows || []).map(line),
    ...spec.rows.map(line),
  ];
  // BOM so Excel opens UTF-8 (₹, non-English names) correctly.
  const blob = new Blob([new Uint8Array([0xef, 0xbb, 0xbf]), lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  saveAs(blob, reportFileName(spec.fileBase, spec.dateRange, "csv"));
}

/* ---------------- Print ---------------- */

/** Opens a print view in the app's style. Returns false if pop-ups are blocked. */
export function printReport(spec) {
  const w = window.open("", "_blank");
  if (!w) return false;
  const { columns, rows, leadRows = [] } = spec;
  const money = (v) => `₹${formatAmount(v)}`;
  const cls = (c) => (isNum(c) ? "r" : "");
  const thead = `<tr>${columns.map((c) => `<th class="${cls(c)}">${esc(c.label)}</th>`).join("")}</tr>`;
  const body = (list, rowClass = "") =>
    list
      .map((r) => `<tr class="${rowClass}">${columns.map((c) => `<td class="${cls(c)}">${esc(cellText(c, c.value(r), money))}</td>`).join("")}</tr>`)
      .join("");
  const foot = (list, label, opts) => {
    const cells = footCells(spec, list, label, money, opts);
    return cells ? `<tfoot><tr>${cells.map((v, i) => `<td class="${cls(columns[i])}">${esc(v)}</td>`).join("")}</tr></tfoot>` : "";
  };
  const tables = spec.groups?.length
    ? spec.groups
        .map((g) => `<h2>${esc(g.title)}</h2><table><thead>${thead}</thead><tbody>${body(g.rows)}</tbody>${foot(g.rows, "Subtotal", { useFixed: false })}</table>`)
        .join("") + `<h2>Grand total</h2><table><thead>${thead}</thead>${foot(rows, "All")}</table>`
    : `<table><thead>${thead}</thead><tbody>${body(leadRows, "lead")}${body(rows)}</tbody>${foot(rows, "Total")}</table>`;

  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(spec.title)}</title><style>
    body{font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#111827;padding:24px;font-size:12px}
    header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #e5e7eb;padding-bottom:10px;margin-bottom:14px}
    h1{font-size:18px;margin:0} h2{font-size:13px;margin:18px 0 6px} .meta{color:#6b7280;font-size:11px}
    .filters{background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px;margin-bottom:14px;color:#374151}
    .stats{display:flex;gap:8px;margin-bottom:16px} .stat{flex:1;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px}
    .stat p{margin:0 0 2px;color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.05em} .stat b{font-size:14px}
    table{width:100%;border-collapse:collapse} th,td{border-bottom:1px solid #e5e7eb;padding:6px 8px;text-align:left;vertical-align:top}
    td{white-space:pre-line} th{background:#f9fafb;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#6b7280}
    .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap} tfoot td{font-weight:600;border-top:2px solid #d1d5db;background:#f9fafb}
    tr.lead td{font-style:italic;background:#f9fafb;color:#374151}
  </style></head><body>
    <header><div><div class="meta">Transaction Tracker${spec.subtitle ? ` · ${esc(spec.subtitle)}` : ""}</div><h1>${esc(spec.title)}</h1></div>
      <div class="meta">Generated ${esc(generatedAt())} · ${rows.length} record${rows.length === 1 ? "" : "s"}</div></header>
    <div class="filters">${spec.filters.map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join(" &nbsp;·&nbsp; ")}</div>
    ${spec.stats?.length ? `<div class="stats">${spec.stats
      .map((s) => `<div class="stat"><p>${esc(s.label)}</p><b>${esc(s.money ? money(s.value) : s.value)}</b></div>`)
      .join("")}</div>` : ""}
    ${tables}
    <script>window.onload=function(){window.print();window.onafterprint=function(){window.close()}}</script>
  </body></html>`);
  w.document.close();
  return true;
}
