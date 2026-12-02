import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const toNumber = (val) => {
  const num = Number(val);
  return isNaN(num) ? 0 : num;
};

const formatExcelCells = (ws, isSummary = false) => {
  if (!ws) return;
  Object.keys(ws).forEach(key => {
    if (key[0] === '!') return;
    const cell = ws[key];
    if (cell && typeof cell.v === 'number') {
      cell.t = 'n';
      if (isSummary) {
        const rowNum = key.replace(/[A-Z]/g, '');
        const metricCell = ws['A' + rowNum] || ws['Filter' + rowNum];
        const metricName = metricCell ? String(metricCell.v).toLowerCase() : '';
        if (
          metricName.includes('amount') ||
          metricName.includes('balance') ||
          metricName.includes('value') ||
          metricName.includes('spent') ||
          metricName.includes('payable') ||
          metricName.includes('paid') ||
          metricName.includes('credit') ||
          metricName.includes('budget') ||
          metricName.includes('cost') ||
          metricName.includes('spend')
        ) {
          cell.z = '₹#,##0.00';
        } else {
          cell.z = '#,##0';
        }
      } else {
        const colLetter = key.replace(/[0-9]/g, '');
        const headerCell = ws[colLetter + '1'];
        const headerName = headerCell ? String(headerCell.v).toLowerCase() : '';
        if (
          headerName.includes('total') ||
          headerName.includes('paid') ||
          headerName.includes('balance') ||
          headerName.includes('amount') ||
          headerName.includes('average') ||
          headerName.includes('value') ||
          headerName.includes('spend') ||
          headerName.includes('payable') ||
          headerName.includes('credit') ||
          headerName.includes('budget') ||
          headerName.includes('cost')
        ) {
          cell.z = '₹#,##0.00';
        } else {
          cell.z = '#,##0';
        }
      }
    }
  });
};

// Format currency
export const formatIndianNumber = (amount) => {
  return Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const formatCurrency = (amount) => {
  return "₹" + formatIndianNumber(amount);
};

export const formatCompactCurrency = (amount) => {
  const num = Number(amount || 0);
  const absNum = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (absNum >= 10000000) {
    return sign + "₹" + (absNum / 10000000).toFixed(2) + " Cr";
  }
  if (absNum >= 100000) {
    return sign + "₹" + (absNum / 100000).toFixed(2) + " L";
  }
  return formatCurrency(num);
};

// Format date
// Same format as the screens (utils/format.js): "05 Jan 2026"
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// Date range range calculation
export const getDateShortcutRange = (shortcut) => {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  switch (shortcut) {
    case "today":
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "yesterday":
      start.setDate(now.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(now.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case "thisWeek": {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case "lastWeek": {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1) - 7;
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case "thisMonth":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(now.getMonth() + 1);
      end.setDate(0);
      end.setHours(23, 59, 59, 999);
      break;
    case "lastMonth":
      start.setMonth(now.getMonth() - 1);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(now.getMonth());
      end.setDate(0);
      end.setHours(23, 59, 59, 999);
      break;
    case "last3Months":
      start.setMonth(now.getMonth() - 3);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "last6Months":
      start.setMonth(now.getMonth() - 6);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "thisFinancialYear": {
      const currentYear = now.getFullYear();
      if (now.getMonth() >= 3) {
        start.setFullYear(currentYear, 3, 1);
        end.setFullYear(currentYear + 1, 2, 31);
      } else {
        start.setFullYear(currentYear - 1, 3, 1);
        end.setFullYear(currentYear, 2, 31);
      }
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case "previousFinancialYear": {
      const currentYear = now.getFullYear();
      if (now.getMonth() >= 3) {
        start.setFullYear(currentYear - 1, 3, 1);
        end.setFullYear(currentYear, 2, 31);
      } else {
        start.setFullYear(currentYear - 2, 3, 1);
        end.setFullYear(currentYear - 1, 2, 31);
      }
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    }
    default:
      return { from: "", to: "" };
  }

  const formatDateForInput = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  return {
    from: formatDateForInput(start),
    to: formatDateForInput(end)
  };
};

// Filter entries
export const filterLedger = (ledger, { fromDate, toDate, entryType, searchText }, isAllVendors) => {
  if (!ledger) return [];
  if (isAllVendors) {
    return ledger.filter(v => {
      if (searchText) {
        const query = searchText.toLowerCase();
        const vendorName = (v.vendorName || "").toLowerCase();
        const phone = (v.phone || "").toLowerCase();
        if (!vendorName.includes(query) && !phone.includes(query)) return false;
      }
      return true;
    });
  } else {
    return ledger.filter(l => {
      if (fromDate) {
        const entryDate = l.date.split("T")[0];
        if (entryDate < fromDate) return false;
      }
      if (toDate) {
        const entryDate = l.date.split("T")[0];
        if (entryDate > toDate) return false;
      }
      if (entryType && entryType !== "ALL" && entryType !== "All") {
        if (l.type !== entryType) return false;
      }
      if (searchText) {
        const query = searchText.toLowerCase();
        const workName = (l.workName || "General").toLowerCase();
        const desc = (l.description || "").toLowerCase();
        const itemsMatch = l.items?.some(it => (it.name || "").toLowerCase().includes(query)) || false;
        
        if (!workName.includes(query) && !desc.includes(query) && !itemsMatch) return false;
      }
      return true;
    });
  }
};

// Calculate summary calculations
export const calculateLedgerSummary = (ledger, isAllVendors) => {
  const defaults = {
    totalPayable: 0,
    totalPaid: 0,
    outstandingBalance: 0,
    availableCredit: 0,
    totalDebitEntries: 0,
    totalCreditEntries: 0,
    netBalance: 0,
    averageValue: 0,
    largestDebit: 0,
    largestCredit: 0,
    uniqueVendors: 0,
    totalLedgerEntries: 0
  };

  if (!ledger || ledger.length === 0) return defaults;

  if (isAllVendors) {
    let totalPayable = 0;
    let totalPaid = 0;
    let outstandingBalance = 0;
    let availableCredit = 0;
    let largestPayable = 0;
    let largestPaid = 0;

    ledger.forEach(v => {
      totalPayable += Number(v.totalPayable || 0);
      totalPaid += Number(v.totalPaid || 0);
      outstandingBalance += Number(v.outstandingBalance || 0);
      availableCredit += Number(v.availableCredit || 0);
      if (Number(v.totalPayable || 0) > largestPayable) largestPayable = Number(v.totalPayable);
      if (Number(v.totalPaid || 0) > largestPaid) largestPaid = Number(v.totalPaid);
    });

    return {
      totalPayable,
      totalPaid,
      outstandingBalance,
      availableCredit,
      totalDebitEntries: 0,
      totalCreditEntries: 0,
      netBalance: outstandingBalance - availableCredit,
      averageValue: (totalPayable + totalPaid) / (ledger.length * 2 || 1),
      largestDebit: largestPayable,
      largestCredit: largestPaid,
      uniqueVendors: ledger.length,
      totalLedgerEntries: ledger.length
    };
  } else {
    let totalPayable = 0;
    let totalPaid = 0;
    let totalDebitEntries = 0;
    let totalCreditEntries = 0;
    let largestDebit = 0;
    let largestCredit = 0;
    let nonZeroCount = 0;
    let sumValues = 0;

    ledger.forEach(l => {
      if (l.type === "DEBIT") {
        const val = Number(l.debit || 0);
        totalPayable += val;
        totalDebitEntries++;
        if (val > largestDebit) largestDebit = val;
        if (val > 0) {
          nonZeroCount++;
          sumValues += val;
        }
      } else {
        const val = Number(l.credit || 0);
        totalPaid += val;
        totalCreditEntries++;
        if (val > largestCredit) largestCredit = val;
        if (val > 0) {
          nonZeroCount++;
          sumValues += val;
        }
      }
    });

    return {
      totalPayable,
      totalPaid,
      outstandingBalance: Math.max(totalPayable - totalPaid, 0),
      availableCredit: Math.max(totalPaid - totalPayable, 0),
      totalDebitEntries,
      totalCreditEntries,
      netBalance: totalPayable - totalPaid,
      averageValue: nonZeroCount > 0 ? sumValues / nonZeroCount : 0,
      largestDebit,
      largestCredit,
      uniqueVendors: 1,
      totalLedgerEntries: ledger.length
    };
  }
};

// Sort entries
export const sortLedger = (ledger, sortKey, sortDirection, isAllVendors) => {
  if (!sortKey || !ledger) return ledger || [];
  const sorted = [...ledger];
  sorted.sort((a, b) => {
    let valA = "";
    let valB = "";

    if (isAllVendors) {
      if (sortKey === "vendor") {
        valA = (a.vendorName || "").toLowerCase();
        valB = (b.vendorName || "").toLowerCase();
      } else if (sortKey === "phone") {
        valA = (a.phone || "").toLowerCase();
        valB = (b.phone || "").toLowerCase();
      } else if (sortKey === "payable") {
        valA = Number(a.totalPayable || 0);
        valB = Number(b.totalPayable || 0);
      } else if (sortKey === "paid") {
        valA = Number(a.totalPaid || 0);
        valB = Number(b.totalPaid || 0);
      } else if (sortKey === "outstanding") {
        valA = Number(a.outstandingBalance || 0);
        valB = Number(b.outstandingBalance || 0);
      } else if (sortKey === "credit") {
        valA = Number(a.availableCredit || 0);
        valB = Number(b.availableCredit || 0);
      }
    } else {
      if (sortKey === "date") {
        valA = new Date(a.date).getTime();
        valB = new Date(b.date).getTime();
      } else if (sortKey === "debit") {
        valA = Number(a.debit || 0);
        valB = Number(b.debit || 0);
      } else if (sortKey === "credit") {
        valA = Number(a.credit || 0);
        valB = Number(b.credit || 0);
      } else if (sortKey === "balance") {
        valA = Number(a.balance || 0);
        valB = Number(b.balance || 0);
      } else if (sortKey === "workName") {
        valA = (a.workName || "General").toLowerCase();
        valB = (b.workName || "General").toLowerCase();
      }
    }

    if (valA < valB) return sortDirection === "asc" ? -1 : 1;
    if (valA > valB) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });
  return sorted;
};

// Group ledger entries
export const groupLedger = (ledger, groupBy, isAllVendors) => {
  if (isAllVendors || !groupBy || groupBy === "none") return null;

  const groups = {};
  ledger.forEach(item => {
    let key = "Other";
    if (groupBy === "date") {
      key = formatDate(item.date);
    } else if (groupBy === "work") {
      key = item.workName || "General Expense";
    } else if (groupBy === "type") {
      key = item.type === "DEBIT" ? "Expenses (Debits)" : "Payments (Credits)";
    }

    if (!groups[key]) {
      groups[key] = {
        name: key,
        entries: [],
        debitSubtotal: 0,
        creditSubtotal: 0
      };
    }

    groups[key].entries.push(item);
    groups[key].debitSubtotal += Number(item.debit || 0);
    groups[key].creditSubtotal += Number(item.credit || 0);
  });

  return Object.values(groups);
};

// Filename computation
const getExportFilename = (filters, extension) => {
  const base = "Vendor_Ledger";
  let rangeStr = "";
  if (filters.fromDate && filters.toDate) {
    rangeStr = `_${filters.fromDate}_to_${filters.toDate}`;
  } else if (filters.fromDate) {
    rangeStr = `_from_${filters.fromDate}`;
  } else if (filters.toDate) {
    rangeStr = `_to_${filters.toDate}`;
  } else {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    rangeStr = `_${y}-${m}-${day}`;
  }
  return `${base}${rangeStr}.${extension}`;
};

// 7. PDF Export
export const exportLedgerPDF = (ledger, filters, options) => {
  if (!ledger) return;

  const isAllVendors = options.isAllVendors;
  const summary = calculateLedgerSummary(ledger, isAllVendors);

  let allColumns = [];
  if (isAllVendors) {
    allColumns = [
      { key: "vendor", label: "Vendor" },
      { key: "phone", label: "Phone" },
      { key: "payable", label: "Payable" },
      { key: "paid", label: "Paid" },
      { key: "outstanding", label: "Outstanding" },
      { key: "credit", label: "Credit" }
    ];
  } else {
    allColumns = [
      { key: "date", label: "Date" },
      { key: "type", label: "Entry Type" },
      { key: "details", label: "Description" },
      { key: "work", label: "Work" },
      { key: "debit", label: "Debit" },
      { key: "credit", label: "Credit" },
      { key: "balance", label: "Running Balance" }
    ];
  }

  const activeCols = allColumns.filter(c => options.visibleColumns[c.key] !== false);
  const headLabels = activeCols.map(c => c.label);
  const currencyCols = [];
  activeCols.forEach((col, idx) => {
    if (["payable", "paid", "outstanding", "credit", "debit", "balance"].includes(col.key)) {
      currencyCols.push(idx);
    }
  });

  const useLandscape = activeCols.length > 5;
  const doc = new jsPDF({
    orientation: useLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: "a4"
  });

  const pw = doc.internal.pageSize.width;
  const ph = doc.internal.pageSize.height;

  // Header Title
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235); // blue-600
  doc.text("Vendor Ledger Report", 14, 20);

  // Metadata
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text("Company Name: TransactionTracker Inc.", 14, 26);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 31);

  // Logo Placeholder
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.8);
  doc.rect(pw - 45, 14, 30, 14);
  doc.setFontSize(8);
  doc.setTextColor(37, 99, 235);
  doc.text("LOGO PLACEHOLDER", pw - 43, 22);

  // Divider
  doc.setDrawColor(229, 231, 235);
  doc.line(14, 35, pw - 14, 35);

  // Applied Filters Section
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.setFont("helvetica", "bold");
  doc.text("Applied Filters:", 14, 41);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  const filterList = [
    `Vendor: ${filters.vendorName || "All"}`,
    `From Date: ${filters.fromDate || "Any"}`,
    `To Date: ${filters.toDate || "Any"}`,
    `Entry Type: ${filters.entryType || "All"}`,
    `Search: ${filters.searchText || "None"}`
  ];
  doc.text(filterList.slice(0, 3).join("   |   "), 14, 46);
  doc.text(filterList.slice(3).join("   |   "), 14, 51);

  // Summary Metrics Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text("Summary Analytics:", 14, 59);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);

  // Layout Summary boxes
  const metrics = [
    { label: "Payable", val: formatCurrency(summary.totalPayable) },
    { label: "Paid", val: formatCurrency(summary.totalPaid) },
    { label: "Outstanding", val: formatCurrency(summary.outstandingBalance) },
    { label: "Credit Avail", val: formatCurrency(summary.availableCredit) },
    { label: "Net Balance", val: formatCurrency(summary.netBalance) }
  ];

  const colWidth = (pw - 28) / 5;
  metrics.forEach((m, idx) => {
    const x = 14 + idx * colWidth;
    doc.setDrawColor(243, 244, 246);
    doc.setFillColor(249, 250, 251);
    doc.rect(x, 63, colWidth - 1, 15, "FD");

    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.setFontSize(8);
    doc.text(m.val, x + 1.5, 68);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.setFontSize(7);
    doc.text(m.label, x + 1.5, 74);
  });

  const createRowData = (item) => {
    return activeCols.map(col => {
      if (isAllVendors) {
        switch (col.key) {
          case "vendor": return item.vendorName || "—";
          case "phone": return item.phone || "—";
          case "payable": return formatCurrency(item.totalPayable);
          case "paid": return formatCurrency(item.totalPaid);
          case "outstanding": return formatCurrency(item.outstandingBalance);
          case "credit": return formatCurrency(item.availableCredit);
          default: return "";
        }
      } else {
        switch (col.key) {
          case "date": return formatDate(item.date);
          case "type": return item.type || "—";
          case "details":
            if (item.type === "DEBIT") {
              const itNames = item.items?.map(it => it.name).join(", ");
              return itNames ? `${itNames} (${item.items?.length} items)` : "—";
            }
            return item.description || "—";
          case "work": return item.workName || "General";
          case "debit": return item.debit ? formatCurrency(item.debit) : "—";
          case "credit": return item.credit ? formatCurrency(item.credit) : "—";
          case "balance": return formatCurrency(item.balance);
          default: return "";
        }
      }
    });
  };

  const drawPageBackgroundAndFooter = () => {
    for (let i = 1; i <= doc.internal.getNumberOfPages(); i++) {
      doc.setPage(i);
      
      // Watermark
      doc.saveGraphicsState();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.setTextColor(243, 243, 243);
      doc.text("Generated by Inventory Management System", pw / 2, ph / 2, {
        align: "center",
        angle: 45
      });
      doc.restoreGraphicsState();

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(`Page ${i} of ${doc.internal.getNumberOfPages()}`, 14, ph - 10);
      doc.text("Prepared By: System", pw - 14 - 30, ph - 10);
    }
  };

  if (!isAllVendors && options.groupBy && options.groupBy !== "none") {
    const groups = groupLedger(ledger, options.groupBy, false);
    let currentY = 83;

    groups.forEach(group => {
      if (currentY > ph - 40) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(37, 99, 235);
      doc.text(`Group: ${group.name}`, 14, currentY);
      currentY += 4;

      const groupRows = group.entries.map(createRowData);
      const footRow = activeCols.map(col => {
        if (col.key === "details") return "Subtotal";
        if (col.key === "debit") return formatCurrency(group.debitSubtotal);
        if (col.key === "credit") return formatCurrency(group.creditSubtotal);
        return "";
      });

      autoTable(doc, {
        startY: currentY,
        head: [headLabels],
        body: groupRows,
        foot: [footRow],
        theme: "striped",
        headStyles: { fillColor: [37, 99, 235] },
        footStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39], fontStyle: "bold" },
        styles: { fontSize: 8 },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          if (currencyCols.includes(data.column.index)) {
            data.cell.styles.halign = "right";
          }
        }
      });

      currentY = doc.lastAutoTable.finalY + 8;
    });
  } else {
    const rows = ledger.map(createRowData);
    let footRow = [];
    if (isAllVendors) {
      footRow = activeCols.map(col => {
        if (col.key === "phone") return "Grand Total";
        if (col.key === "payable") return formatCurrency(summary.totalPayable);
        if (col.key === "paid") return formatCurrency(summary.totalPaid);
        if (col.key === "outstanding") return formatCurrency(summary.outstandingBalance);
        if (col.key === "credit") return formatCurrency(summary.availableCredit);
        return "";
      });
    } else {
      footRow = activeCols.map(col => {
        if (col.key === "work") return "Totals";
        if (col.key === "debit") return formatCurrency(summary.totalPayable);
        if (col.key === "credit") return formatCurrency(summary.totalPaid);
        if (col.key === "balance") return formatCurrency(summary.netBalance);
        return "";
      });
    }

    autoTable(doc, {
      startY: 83,
      head: [headLabels],
      body: rows,
      foot: [footRow],
      theme: "striped",
      headStyles: { fillColor: [37, 99, 235] },
      footStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39], fontStyle: "bold" },
      styles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        if (currencyCols.includes(data.column.index)) {
          data.cell.styles.halign = "right";
        }
      }
    });
  }

  drawPageBackgroundAndFooter();

  const pdfFilename = getExportFilename(filters, "pdf");
  doc.save(pdfFilename);
};

// 8. Excel Export
export const exportLedgerExcel = (ledger, filters, options) => {
  if (!ledger) return;

  const isAllVendors = options.isAllVendors;
  const summary = calculateLedgerSummary(ledger, isAllVendors);

  let allColumns = [];
  if (isAllVendors) {
    allColumns = [
      { key: "vendor", label: "Vendor" },
      { key: "phone", label: "Phone" },
      { key: "payable", label: "Payable" },
      { key: "paid", label: "Paid" },
      { key: "outstanding", label: "Outstanding" },
      { key: "credit", label: "Credit" }
    ];
  } else {
    allColumns = [
      { key: "date", label: "Date" },
      { key: "type", label: "Entry Type" },
      { key: "details", label: "Description" },
      { key: "work", label: "Work" },
      { key: "debit", label: "Debit" },
      { key: "credit", label: "Credit" },
      { key: "balance", label: "Running Balance" }
    ];
  }

  const activeCols = allColumns.filter(c => options.visibleColumns[c.key] !== false);

  // Sheet 1: Ledger Entries
  const dataSheet1 = ledger.map(item => {
    const row = {};
    activeCols.forEach(col => {
      if (isAllVendors) {
        switch (col.key) {
          case "vendor": row[col.label] = item.vendorName || "—"; break;
          case "phone": row[col.label] = item.phone || "—"; break;
          case "payable": row[col.label] = toNumber(item.totalPayable); break;
          case "paid": row[col.label] = toNumber(item.totalPaid); break;
          case "outstanding": row[col.label] = toNumber(item.outstandingBalance); break;
          case "credit": row[col.label] = toNumber(item.availableCredit); break;
        }
      } else {
        switch (col.key) {
          case "date": row[col.label] = formatDate(item.date); break;
          case "type": row[col.label] = item.type || "—"; break;
          case "details":
            if (item.type === "DEBIT") {
              row[col.label] = item.items?.map(it => it.name).join(", ") || "—";
            } else {
              row[col.label] = item.description || "—";
            }
            break;
          case "work": row[col.label] = item.workName || "General"; break;
          case "debit": row[col.label] = item.debit ? toNumber(item.debit) : ""; break;
          case "credit": row[col.label] = item.credit ? toNumber(item.credit) : ""; break;
          case "balance": row[col.label] = toNumber(item.balance); break;
        }
      }
    });
    return row;
  });

  // Sheet 2: Summary
  const summaryData = [
    { Metric: "Total Payable", Value: toNumber(summary.totalPayable) },
    { Metric: "Total Paid", Value: toNumber(summary.totalPaid) },
    { Metric: "Outstanding Balance", Value: toNumber(summary.outstandingBalance) },
    { Metric: "Available Credit", Value: toNumber(summary.availableCredit) },
    { Metric: "Net Balance", Value: toNumber(summary.netBalance) },
    { Metric: "Largest Debit Value", Value: toNumber(summary.largestDebit) },
    { Metric: "Largest Credit Value", Value: toNumber(summary.largestCredit) },
    { Metric: "Total Ledger Entries", Value: toNumber(summary.totalLedgerEntries) }
  ];

  // Sheet 3: Applied Filters
  const filtersData = [
    { Filter: "Selected Vendor", Value: filters.vendorName || "All" },
    { Filter: "From Date", Value: filters.fromDate || "Any" },
    { Filter: "To Date", Value: filters.toDate || "Any" },
    { Filter: "Entry Type", Value: filters.entryType || "All" },
    { Filter: "Search Text", Value: filters.searchText || "None" }
  ];

  const ws1 = XLSX.utils.json_to_sheet(dataSheet1);
  const ws2 = XLSX.utils.json_to_sheet(summaryData);
  const ws3 = XLSX.utils.json_to_sheet(filtersData);

  // Format cells
  formatExcelCells(ws1, false);
  formatExcelCells(ws2, true);
  formatExcelCells(ws3, true);

  // Freeze headers
  ws1["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws2["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws3["!views"] = [{ state: "frozen", ySplit: 1 }];

  // Bold Style
  const boldStyle = { font: { bold: true } };
  activeCols.forEach((col, idx) => {
    const cellId = String.fromCharCode(65 + idx) + "1";
    if (ws1[cellId]) ws1[cellId].s = boldStyle;
  });
  ["A1", "B1"].forEach(cell => {
    if (ws2[cell]) ws2[cell].s = boldStyle;
    if (ws3[cell]) ws3[cell].s = boldStyle;
  });

  // Auto column widths ws1
  const ws1Widths = activeCols.map(col => {
    let maxLength = col.label.length;
    dataSheet1.forEach(row => {
      const rawVal = row[col.label];
      const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
      let valLength = valStr.length;
      if (typeof rawVal === "number" && (
        col.key === "payable" || col.key === "paid" || col.key === "outstanding" || col.key === "credit" || col.key === "debit" || col.key === "balance"
      )) {
        valLength = formatCurrency(rawVal).length;
      }
      if (valLength > maxLength) maxLength = valLength;
    });
    return { wch: Math.max(maxLength + 3, 10) };
  });
  ws1["!cols"] = ws1Widths;

  // Auto widths ws2 & ws3
  const summaryKeys = ["Metric", "Value"];
  ws2["!cols"] = summaryKeys.map(key => {
    let maxLength = key.length;
    summaryData.forEach(row => {
      const rawVal = row[key];
      const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
      let valLength = valStr.length;
      if (key === "Value" && typeof rawVal === "number") {
        const metricLower = String(row.Metric || "").toLowerCase();
        if (
          metricLower.includes("payable") ||
          metricLower.includes("paid") ||
          metricLower.includes("outstanding") ||
          metricLower.includes("credit") ||
          metricLower.includes("balance") ||
          metricLower.includes("transaction") ||
          metricLower.includes("debit")
        ) {
          valLength = formatCurrency(rawVal).length;
        }
      }
      if (valLength > maxLength) maxLength = valLength;
    });
    return { wch: Math.max(maxLength + 3, 10) };
  });

  const filterKeys = ["Filter", "Value"];
  ws3["!cols"] = filterKeys.map(key => {
    let maxLength = key.length;
    filtersData.forEach(row => {
      const val = row[key] ? String(row[key]) : "";
      if (val.length > maxLength) maxLength = val.length;
    });
    return { wch: Math.max(maxLength + 3, 10) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ws1, "Ledger Entries");
  XLSX.utils.book_append_sheet(workbook, ws2, "Summary");
  XLSX.utils.book_append_sheet(workbook, ws3, "Applied Filters");

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });
  
  const excelFilename = getExportFilename(filters, "xlsx");
  saveAs(dataBlob, excelFilename);
};

// 9. CSV Export
export const exportLedgerCSV = (ledger, options) => {
  if (!ledger) return;

  const isAllVendors = options.isAllVendors;
  let allColumns = [];
  if (isAllVendors) {
    allColumns = [
      { key: "vendor", label: "Vendor" },
      { key: "phone", label: "Phone" },
      { key: "payable", label: "Payable" },
      { key: "paid", label: "Paid" },
      { key: "outstanding", label: "Outstanding" },
      { key: "credit", label: "Credit" }
    ];
  } else {
    allColumns = [
      { key: "date", label: "Date" },
      { key: "type", label: "Entry Type" },
      { key: "details", label: "Description" },
      { key: "work", label: "Work" },
      { key: "debit", label: "Debit" },
      { key: "credit", label: "Credit" },
      { key: "balance", label: "Running Balance" }
    ];
  }

  const activeCols = allColumns.filter(c => options.visibleColumns[c.key] !== false);
  const headers = activeCols.map(col => `"${col.label.replace(/"/g, '""')}"`).join(",");

  const rows = ledger.map(item => {
    return activeCols.map(col => {
      let val = "";
      if (isAllVendors) {
        switch (col.key) {
          case "vendor": val = item.vendorName || "—"; break;
          case "phone": val = item.phone || "—"; break;
          case "payable": val = toNumber(item.totalPayable); break;
          case "paid": val = toNumber(item.totalPaid); break;
          case "outstanding": val = toNumber(item.outstandingBalance); break;
          case "credit": val = toNumber(item.availableCredit); break;
        }
      } else {
        switch (col.key) {
          case "date": val = formatDate(item.date); break;
          case "type": val = item.type || "—"; break;
          case "details":
            if (item.type === "DEBIT") {
              val = item.items?.map(it => it.name).join(", ") || "—";
            } else {
              val = item.description || "—";
            }
            break;
          case "work": val = item.workName || "General"; break;
          case "debit": val = item.debit ? toNumber(item.debit) : ""; break;
          case "credit": val = item.credit ? toNumber(item.credit) : ""; break;
          case "balance": val = toNumber(item.balance); break;
        }
      }
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(",");
  });

  const csvContent = [headers, ...rows].join("\n");
  const dataBlob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });

  const filename = getExportFilename(options.filters, "csv");
  saveAs(dataBlob, filename);
};
