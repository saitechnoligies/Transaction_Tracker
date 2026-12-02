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

// 1. Format currency as ₹xx.xx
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

// 2. Format date
// Same format as the screens (utils/format.js): "05 Jan 2026"
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// 3. Filter Transactions based on filter parameters
export const filterTransactions = (transactions, { fromDate, toDate, vendorId, tenderId, paymentStatus, searchText }) => {
  if (!transactions) return [];

  return transactions.filter(t => {
    // A. Date Range
    if (fromDate) {
      const transactionDateOnly = t.transactionDate.split("T")[0];
      if (transactionDateOnly < fromDate) return false;
    }
    if (toDate) {
      const transactionDateOnly = t.transactionDate.split("T")[0];
      if (transactionDateOnly > toDate) return false;
    }

    // B. Vendor Dropdown
    if (vendorId && t.vendorId?._id !== vendorId) {
      return false;
    }

    // C. Work Dropdown
    if (tenderId && t.tenderId?._id !== tenderId) {
      return false;
    }

    // D. Payment Status Dropdown
    if (paymentStatus && paymentStatus !== "All" && t.paymentStatus !== paymentStatus) {
      return false;
    }

    // E. Search text matching Item names, Vendor name, Work name
    if (searchText) {
      const query = searchText.toLowerCase();
      const vendorName = (t.vendorId?.name || "").toLowerCase();
      const workName = (t.tenderId?.workName || "General Expense").toLowerCase();
      const itemsMatch = t.items?.some(it => (it.itemName || "").toLowerCase().includes(query)) || false;
      
      if (!vendorName.includes(query) && !workName.includes(query) && !itemsMatch) {
        return false;
      }
    }

    return true;
  });
};

// 4. Calculate transaction analytics summary
export const calculateTransactionSummary = (transactions) => {
  if (!transactions || transactions.length === 0) {
    return {
      totalTransactions: 0,
      totalPurchaseAmount: 0,
      paidAmount: 0,
      outstandingBalance: 0,
      averageValue: 0,
      highestValue: 0,
      uniqueVendors: 0,
      uniqueWorks: 0,
      statusTotals: { PAID: 0, PARTIALLY_PAID: 0, UNPAID: 0 }
    };
  }

  const totalTransactions = transactions.length;
  let totalPurchaseAmount = 0;
  let paidAmount = 0;
  let highestValue = 0;

  const uniqueVendorsSet = new Set();
  const uniqueWorksSet = new Set();
  const statusTotals = { PAID: 0, PARTIALLY_PAID: 0, UNPAID: 0 };

  transactions.forEach(t => {
    const total = Number(t.grandTotal || 0);
    const paid = Number(t.paidAmount || 0);

    totalPurchaseAmount += total;
    paidAmount += paid;

    if (total > highestValue) {
      highestValue = total;
    }

    if (t.vendorId?._id) {
      uniqueVendorsSet.add(t.vendorId._id);
    }
    if (t.tenderId?._id) {
      uniqueWorksSet.add(t.tenderId._id);
    }

    const status = t.paymentStatus || "UNPAID";
    if (statusTotals[status] !== undefined) {
      statusTotals[status] += total;
    }
  });

  const outstandingBalance = Math.max(totalPurchaseAmount - paidAmount, 0);

  return {
    totalTransactions,
    totalPurchaseAmount,
    paidAmount,
    outstandingBalance,
    averageValue: totalPurchaseAmount / totalTransactions,
    highestValue,
    uniqueVendors: uniqueVendorsSet.size,
    uniqueWorks: uniqueWorksSet.size,
    statusTotals
  };
};

// 5. Sort transactions dynamically
export const sortTransactions = (transactions, sortKey, sortDirection) => {
  if (!sortKey || !transactions) return transactions || [];
  const sorted = [...transactions];
  sorted.sort((a, b) => {
    let valA = "";
    let valB = "";

    if (sortKey === "transactionDate") {
      valA = new Date(a.transactionDate).getTime();
      valB = new Date(b.transactionDate).getTime();
    } else if (sortKey === "vendor") {
      valA = (a.vendorId?.name || "").toLowerCase();
      valB = (b.vendorId?.name || "").toLowerCase();
    } else if (sortKey === "work") {
      valA = (a.tenderId?.workName || "General Expense").toLowerCase();
      valB = (b.tenderId?.workName || "General Expense").toLowerCase();
    } else if (sortKey === "grandTotal") {
      valA = Number(a.grandTotal || 0);
      valB = Number(b.grandTotal || 0);
    } else if (sortKey === "paymentStatus") {
      valA = (a.paymentStatus || "").toLowerCase();
      valB = (b.paymentStatus || "").toLowerCase();
    }

    if (valA < valB) return sortDirection === "asc" ? -1 : 1;
    if (valA > valB) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });
  return sorted;
};

// 6. Get Date Range for Quick Shortcuts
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
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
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
    case "thisFinancialYear": {
      const currentYear = now.getFullYear();
      if (now.getMonth() >= 3) {
        start.setFullYear(currentYear, 3, 1); // April 1st
        end.setFullYear(currentYear + 1, 2, 31); // March 31st
      } else {
        start.setFullYear(currentYear - 1, 3, 1);
        end.setFullYear(currentYear, 2, 31);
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

// Internal Helper for filename format with date ranges
const getExportFilename = (filters, extension) => {
  const base = "Debit_Transactions";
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
export const exportTransactionsToPDF = (transactions, filters, options) => {
  if (!transactions) return;

  const allColumns = [
    { key: "date", label: "Date" },
    { key: "vendor", label: "Vendor" },
    { key: "work", label: "Work" },
    { key: "items", label: "Item(s)" },
    { key: "status", label: "Payment Status" },
    { key: "grandTotal", label: "Grand Total" },
    { key: "paidAmount", label: "Paid Amount" },
    { key: "balance", label: "Outstanding Balance" }
  ];

  const activeCols = allColumns.filter(col => options.visibleColumns[col.key] !== false);
  const headLabels = activeCols.map(col => col.label);
  const currencyCols = [];
  activeCols.forEach((col, idx) => {
    if (["grandTotal", "paidAmount", "balance"].includes(col.key)) {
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
  doc.text("Debit Transactions Report", 14, 20);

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
    `From Date: ${filters.fromDate || "Any"}`,
    `To Date: ${filters.toDate || "Any"}`,
    `Vendor: ${filters.vendorName || "All"}`,
    `Work: ${filters.workName || "All"}`,
    `Status: ${filters.paymentStatus || "All"}`,
    `Search: ${filters.searchText || "None"}`
  ];
  doc.text(filterList.slice(0, 3).join("   |   "), 14, 46);
  doc.text(filterList.slice(3).join("   |   "), 14, 51);

  // Summary Metrics Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text("Summary Analytics:", 14, 59);

  const summary = calculateTransactionSummary(transactions);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);

  // Draw 8 mini metrics boxes
  const metrics = [
    { label: "Total Trans", val: String(summary.totalTransactions) },
    { label: "Total Purchase", val: formatCurrency(summary.totalPurchaseAmount) },
    { label: "Total Paid", val: formatCurrency(summary.paidAmount) },
    { label: "Outstanding", val: formatCurrency(summary.outstandingBalance) },
    { label: "Avg Value", val: formatCurrency(summary.averageValue) },
    { label: "Highest Value", val: formatCurrency(summary.highestValue) },
    { label: "Unique Vendors", val: String(summary.uniqueVendors) },
    { label: "Unique Works", val: String(summary.uniqueWorks) }
  ];

  const colWidth = (pw - 28) / 8;
  metrics.forEach((m, idx) => {
    const x = 14 + idx * colWidth;
    doc.setDrawColor(243, 244, 246);
    doc.setFillColor(249, 250, 251);
    doc.rect(x, 63, colWidth - 1, 15, "FD");

    // Value
    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.setFontSize(7.5);
    doc.text(m.val, x + 1.5, 68, { maxWidth: colWidth - 3 });

    // Label
    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.setFontSize(6.5);
    doc.text(m.label, x + 1.5, 74, { maxWidth: colWidth - 3 });
  });

  // Table creation based on options.groupByVendor
  const createRowData = (t) => {
    return activeCols.map(col => {
      switch (col.key) {
        case "date":
          return formatDate(t.transactionDate);
        case "vendor":
          return t.vendorId?.name || "—";
        case "work":
          return t.tenderId?.workName || "General Expense";
        case "items":
          return t.items?.map(it => it.itemName).join(", ") || "—";
        case "status":
          return t.paymentStatus || "—";
        case "grandTotal":
          return formatCurrency(t.grandTotal);
        case "paidAmount":
          return formatCurrency(t.paidAmount);
        case "balance":
          return formatCurrency(Math.max(t.grandTotal - (t.paidAmount || 0), 0));
        default:
          return "";
      }
    });
  };

  const drawPageBackgroundAndFooter = () => {
    for (let i = 1; i <= doc.internal.getNumberOfPages(); i++) {
      doc.setPage(i);
      
      // Rotated Watermark
      doc.saveGraphicsState();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(26);
      doc.setTextColor(242, 242, 242);
      doc.text("Generated by Inventory Management System", pw / 2, ph / 2, {
        align: "center",
        angle: 45
      });
      doc.restoreGraphicsState();

      // Page numbers and footer
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(`Page ${i} of ${doc.internal.getNumberOfPages()}`, 14, ph - 10);
      doc.text("Prepared By: System", pw - 14 - 30, ph - 10);
    }
  };

  if (options.groupByVendor) {
    const grouped = {};
    transactions.forEach(t => {
      const vName = t.vendorId?.name || "Unassigned Vendor";
      if (!grouped[vName]) grouped[vName] = [];
      grouped[vName].push(t);
    });

    let currentY = 83;
    Object.entries(grouped).forEach(([vendorName, groupTransactions]) => {
      if (currentY > ph - 40) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(37, 99, 235);
      doc.text(`Vendor Name: ${vendorName}`, 14, currentY);
      currentY += 4;

      const groupRows = groupTransactions.map(createRowData);
      const groupTotal = groupTransactions.reduce((sum, t) => sum + t.grandTotal, 0);
      const groupPaid = groupTransactions.reduce((sum, t) => sum + (t.paidAmount || 0), 0);
      const groupBal = Math.max(groupTotal - groupPaid, 0);

      const footRow = activeCols.map(col => {
        if (col.key === "items") return "Vendor Subtotal";
        if (col.key === "grandTotal") return formatCurrency(groupTotal);
        if (col.key === "paidAmount") return formatCurrency(groupPaid);
        if (col.key === "balance") return formatCurrency(groupBal);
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
    const rows = transactions.map(createRowData);
    const footRow = activeCols.map(col => {
      if (col.key === "items") return "Grand Total";
      if (col.key === "grandTotal") return formatCurrency(summary.totalPurchaseAmount);
      if (col.key === "paidAmount") return formatCurrency(summary.paidAmount);
      if (col.key === "balance") return formatCurrency(summary.outstandingBalance);
      return "";
    });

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

  // Draw background details and page counts
  drawPageBackgroundAndFooter();

  const pdfFilename = getExportFilename(filters, "pdf");
  doc.save(pdfFilename);
};

// 8. Excel Export
export const exportTransactionsToExcel = (transactions, filters, options) => {
  if (!transactions) return;

  const allColumns = [
    { key: "date", label: "Date" },
    { key: "vendor", label: "Vendor" },
    { key: "work", label: "Work" },
    { key: "items", label: "Item(s)" },
    { key: "status", label: "Payment Status" },
    { key: "grandTotal", label: "Grand Total" },
    { key: "paidAmount", label: "Paid Amount" },
    { key: "balance", label: "Outstanding Balance" }
  ];

  const activeCols = allColumns.filter(col => options.visibleColumns[col.key] !== false);

  // Sheet 1: Debit Transactions Data
  const dataSheet1 = transactions.map(t => {
    const row = {};
    activeCols.forEach(col => {
      switch (col.key) {
        case "date":
          row[col.label] = formatDate(t.transactionDate);
          break;
        case "vendor":
          row[col.label] = t.vendorId?.name || "—";
          break;
        case "work":
          row[col.label] = t.tenderId?.workName || "General Expense";
          break;
        case "items":
          row[col.label] = t.items?.map(it => it.itemName).join(", ") || "—";
          break;
        case "status":
          row[col.label] = t.paymentStatus || "—";
          break;
        case "grandTotal":
          row[col.label] = toNumber(t.grandTotal);
          break;
        case "paidAmount":
          row[col.label] = toNumber(t.paidAmount);
          break;
        case "balance":
          row[col.label] = toNumber(Math.max(t.grandTotal - (t.paidAmount || 0), 0));
          break;
      }
    });
    return row;
  });

  // Sheet 2: Summary metrics & applied filters
  const summary = calculateTransactionSummary(transactions);
  const summaryData = [
    { Metric: "Total Transactions", Value: toNumber(summary.totalTransactions) },
    { Metric: "Total Purchase Amount", Value: toNumber(summary.totalPurchaseAmount) },
    { Metric: "Total Paid Amount", Value: toNumber(summary.paidAmount) },
    { Metric: "Outstanding Balance", Value: toNumber(summary.outstandingBalance) },
    { Metric: "Highest Transaction Value", Value: toNumber(summary.highestValue) },
    { Metric: "Average Transaction Value", Value: toNumber(summary.averageValue) },
    { Metric: "Unique Vendors", Value: toNumber(summary.uniqueVendors) },
    { Metric: "Unique Works", Value: toNumber(summary.uniqueWorks) },
    { Metric: "", Value: "" },
    { Metric: "APPLIED FILTERS", Value: "" },
    { Metric: "From Date", Value: filters.fromDate || "Any" },
    { Metric: "To Date", Value: filters.toDate || "Any" },
    { Metric: "Vendor", Value: filters.vendorName || "All" },
    { Metric: "Work", Value: filters.workName || "All" },
    { Metric: "Payment Status", Value: filters.paymentStatus || "All" },
    { Metric: "Search Text", Value: filters.searchText || "None" }
  ];

  const ws1 = XLSX.utils.json_to_sheet(dataSheet1);
  const ws2 = XLSX.utils.json_to_sheet(summaryData);

  // Format cells as numbers/currencies in excel sheets
  formatExcelCells(ws1, false);
  formatExcelCells(ws2, true);

  // Freeze header row
  ws1["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws2["!views"] = [{ state: "frozen", ySplit: 1 }];

  // Bold headers formatting
  const boldStyle = { font: { bold: true } };
  activeCols.forEach((col, idx) => {
    const cellId = String.fromCharCode(65 + idx) + "1"; // e.g. A1, B1...
    if (ws1[cellId]) ws1[cellId].s = boldStyle;
  });
  ["A1", "B1"].forEach(cell => {
    if (ws2[cell]) ws2[cell].s = boldStyle;
  });

  // Auto-size columns ws1
  const ws1Widths = activeCols.map(col => {
    let maxLength = col.label.length;
    dataSheet1.forEach(row => {
      const rawVal = row[col.label];
      const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
      let valLength = valStr.length;
      if (typeof rawVal === "number" && (
        col.key === "grandTotal" || col.key === "paidAmount" || col.key === "balance"
      )) {
        valLength = formatCurrency(rawVal).length;
      }
      if (valLength > maxLength) maxLength = valLength;
    });
    return { wch: Math.max(maxLength + 3, 10) };
  });
  ws1["!cols"] = ws1Widths;

  // Auto-size columns ws2
  const ws2Keys = ["Metric", "Value"];
  const ws2Widths = ws2Keys.map(key => {
    let maxLength = key.length;
    summaryData.forEach(row => {
      const rawVal = row[key];
      const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
      let valLength = valStr.length;
      if (key === "Value" && typeof rawVal === "number") {
        const metricLower = String(row.Metric || "").toLowerCase();
        if (
          metricLower.includes("purchase") ||
          metricLower.includes("paid") ||
          metricLower.includes("balance") ||
          metricLower.includes("value") ||
          metricLower.includes("transaction") ||
          metricLower.includes("outstanding")
        ) {
          valLength = formatCurrency(rawVal).length;
        }
      }
      if (valLength > maxLength) maxLength = valLength;
    });
    return { wch: Math.max(maxLength + 3, 10) };
  });
  ws2["!cols"] = ws2Widths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ws1, "Debit Transactions");
  XLSX.utils.book_append_sheet(workbook, ws2, "Summary");

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });
  
  const excelFilename = getExportFilename(filters, "xlsx");
  saveAs(dataBlob, excelFilename);
};

// 9. CSV Export
export const exportTransactionsToCSV = (transactions, options) => {
  if (!transactions) return;

  const allColumns = [
    { key: "date", label: "Date" },
    { key: "vendor", label: "Vendor" },
    { key: "work", label: "Work" },
    { key: "items", label: "Item(s)" },
    { key: "status", label: "Payment Status" },
    { key: "grandTotal", label: "Grand Total" },
    { key: "paidAmount", label: "Paid Amount" },
    { key: "balance", label: "Outstanding Balance" }
  ];

  const activeCols = allColumns.filter(col => options.visibleColumns[col.key] !== false);
  const headers = activeCols.map(col => `"${col.label.replace(/"/g, '""')}"`).join(",");

  const rows = transactions.map(t => {
    return activeCols.map(col => {
      let val = "";
      switch (col.key) {
        case "date":
          val = formatDate(t.transactionDate);
          break;
        case "vendor":
          val = t.vendorId?.name || "—";
          break;
        case "work":
          val = t.tenderId?.workName || "General Expense";
          break;
        case "items":
          val = t.items?.map(it => it.itemName).join(", ") || "—";
          break;
        case "status":
          val = t.paymentStatus || "—";
          break;
        case "grandTotal":
          val = toNumber(t.grandTotal);
          break;
        case "paidAmount":
          val = toNumber(t.paidAmount);
          break;
        case "balance":
          val = toNumber(Math.max(t.grandTotal - (t.paidAmount || 0), 0));
          break;
      }
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(",");
  });

  const csvContent = [headers, ...rows].join("\n");
  const dataBlob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });

  const filename = getExportFilename(options.filters, "csv");
  saveAs(dataBlob, filename);
};
