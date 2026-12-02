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

// Generate filename for reports based on active filters
export const getExportFilename = (filters, ext) => {
  const dateStr = new Date().toISOString().split("T")[0];
  const projectPart = filters?.projectName ? `_${filters.projectName.replace(/[^a-zA-Z0-9]/g, "_")}` : "";
  const vendorPart = filters?.vendorName ? `_${filters.vendorName.replace(/[^a-zA-Z0-9]/g, "_")}` : "";
  return `Project_Ledger${projectPart}${vendorPart}_${dateStr}.${ext}`;
};

// Quick Date Range selector helper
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

// Filter ledger list
export const filterLedger = (ledger, { fromDate, toDate, searchText }) => {
  if (!ledger) return [];
  return ledger.filter(l => {
    // A. Date Frame
    if (fromDate) {
      const entryDate = l.date.split("T")[0];
      if (entryDate < fromDate) return false;
    }
    if (toDate) {
      const entryDate = l.date.split("T")[0];
      if (entryDate > toDate) return false;
    }
    // B. Search Query Text
    if (searchText) {
      const query = searchText.toLowerCase();
      const item = (l.item || "").toLowerCase();
      const vendor = (l.vendor || "").toLowerCase();
      const project = (l.project || "").toLowerCase();
      const txId = (l.transactionId || "").toLowerCase();
      if (!item.includes(query) && !vendor.includes(query) && !project.includes(query) && !txId.includes(query)) {
        return false;
      }
    }
    return true;
  });
};

// Group items into Transactions
export const groupTransactions = (ledger) => {
  if (!ledger) return [];
  const map = {};
  ledger.forEach(l => {
    if (!map[l.transactionId]) {
      map[l.transactionId] = {
        transactionId: l.transactionId,
        date: l.date,
        vendor: l.vendor,
        project: l.project,
        items: [],
        total: 0
      };
    }
    map[l.transactionId].items.push({
      name: l.item,
      quantity: Number(l.quantity || 0),
      unit: l.unit || "",
      spent: Number(l.spent || 0)
    });
    map[l.transactionId].total += Number(l.spent || 0);
  });
  return Object.values(map);
};

// Sort transactions
export const sortTransactions = (transactions, sortKey, sortDirection) => {
  if (!sortKey || !transactions) return transactions || [];
  const sorted = [...transactions];
  sorted.sort((a, b) => {
    let valA = "";
    let valB = "";

    if (sortKey === "date") {
      valA = new Date(a.date).getTime();
      valB = new Date(b.date).getTime();
    } else if (sortKey === "vendor") {
      valA = (a.vendor || "").toLowerCase();
      valB = (b.vendor || "").toLowerCase();
    } else if (sortKey === "project") {
      valA = (a.project || "").toLowerCase();
      valB = (b.project || "").toLowerCase();
    } else if (sortKey === "total") {
      valA = Number(a.total || 0);
      valB = Number(b.total || 0);
    } else if (sortKey === "transactionId") {
      valA = (a.transactionId || "").toLowerCase();
      valB = (b.transactionId || "").toLowerCase();
    }

    if (valA < valB) return sortDirection === "asc" ? -1 : 1;
    if (valA > valB) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });
  return sorted;
};

// Calculate Project Dashboard metrics
export const calculateProjectSummary = (filteredLedger, projectBudget) => {
  const defaults = {
    budget: projectBudget || 0,
    totalSpent: 0,
    remainingBudget: projectBudget || 0,
    utilization: 0,
    filteredSpent: 0,
    totalTransactions: 0,
    uniqueVendors: 0,
    uniqueItems: 0,
    averageValue: 0,
    largestValue: 0,
    lowestValue: 0,
    totalQty: 0
  };

  if (!filteredLedger || filteredLedger.length === 0) return defaults;

  const grouped = groupTransactions(filteredLedger);

  let filteredSpent = 0;
  let totalQty = 0;
  const vendorsSet = new Set();
  const itemsSet = new Set();

  filteredLedger.forEach(l => {
    filteredSpent += Number(l.spent || 0);
    totalQty += Number(l.quantity || 0);
    if (l.vendor) vendorsSet.add(l.vendor);
    if (l.item) itemsSet.add(l.item);
  });

  const txValues = grouped.map(g => g.total);
  const largestValue = txValues.length > 0 ? Math.max(...txValues) : 0;
  const lowestValue = txValues.length > 0 ? Math.min(...txValues) : 0;
  const averageValue = txValues.length > 0 ? filteredSpent / txValues.length : 0;

  return {
    budget: projectBudget || 0,
    totalSpent: projectBudget ? projectBudget - (defaults.remainingBudget) : filteredSpent, // Will map real spend in dashboard
    remainingBudget: 0, // Computed in component relative to project budget
    utilization: 0,
    filteredSpent,
    totalTransactions: grouped.length,
    uniqueVendors: vendorsSet.size,
    uniqueItems: itemsSet.size,
    averageValue,
    largestValue,
    lowestValue,
    totalQty
  };
};

// Calculate Vendor Summaries
export const calculateVendorSummary = (ledger, totalSpent) => {
  if (!ledger) return [];
  const map = {};

  ledger.forEach(l => {
    if (!l.vendor) return;
    if (!map[l.vendor]) {
      map[l.vendor] = {
        name: l.vendor,
        items: new Set(),
        qty: 0,
        spent: 0,
        dates: []
      };
    }
    if (l.item) map[l.vendor].items.add(l.item);
    map[l.vendor].qty += Number(l.quantity || 0);
    map[l.vendor].spent += Number(l.spent || 0);
    if (l.date) map[l.vendor].dates.push(new Date(l.date).getTime());
  });

  const list = Object.values(map).map(v => {
    const lastDateVal = v.dates.length > 0 ? Math.max(...v.dates) : null;
    return {
      vendorName: v.name,
      itemsCount: v.items.size,
      totalQty: v.qty,
      totalSpent: v.spent,
      averageCost: v.qty > 0 ? v.spent / v.qty : 0,
      lastSupplyDate: lastDateVal ? new Date(lastDateVal).toISOString() : null,
      pctSpend: totalSpent > 0 ? (v.spent / totalSpent) * 100 : 0
    };
  });

  // Sort descending by totalSpent to calculate rank
  list.sort((a, b) => b.totalSpent - a.totalSpent);
  list.forEach((v, idx) => {
    v.rank = idx + 1;
  });

  return list;
};

// Calculate Item Summaries
export const calculateItemSummary = (ledger, projectBudget) => {
  if (!ledger) return [];
  const map = {};

  ledger.forEach(l => {
    if (!l.item) return;
    if (!map[l.item]) {
      map[l.item] = {
        itemName: l.item,
        qty: 0,
        unit: l.unit || "",
        spent: 0,
        vendors: new Set()
      };
    }
    map[l.item].qty += Number(l.quantity || 0);
    map[l.item].spent += Number(l.spent || 0);
    if (l.vendor) map[l.item].vendors.add(l.vendor);
  });

  return Object.values(map).map(it => ({
    itemName: it.itemName,
    totalQty: it.qty,
    unit: it.unit,
    totalSpent: it.spent,
    averageCost: it.qty > 0 ? it.spent / it.qty : 0,
    vendorsCount: it.vendors.size,
    pctBudget: projectBudget > 0 ? (it.spent / projectBudget) * 100 : 0
  }));
};

// PDF Report Builder
export const exportProjectPDF = (ledger, project, filters, options) => {
  if (!ledger) return;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const pw = doc.internal.pageSize.width;
  const ph = doc.internal.pageSize.height;

  // Title
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235);
  doc.text("Project Cost Analytics Report", 14, 20);

  // Metadata
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text(`Project Name: ${project.name}`, 14, 26);
  doc.text(`Generated: ${new Date().toLocaleString()} | Prepared By: System`, 14, 31);

  // Logo Shape
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.8);
  doc.rect(pw - 45, 14, 30, 14);
  doc.setFontSize(8);
  doc.setTextColor(37, 99, 235);
  doc.text("LOGO PLACEHOLDER", pw - 43, 22);

  // Line
  doc.setDrawColor(229, 231, 235);
  doc.line(14, 35, pw - 14, 35);

  // Filters
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.setFont("helvetica", "bold");
  doc.text("Applied Filter Metrics:", 14, 41);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  const filterList = [
    `Project filter: ${project.name}`,
    `Vendor filter: ${filters.vendorName || "All"}`,
    `Item filter: ${filters.itemName || "All"}`,
    `From Date: ${filters.fromDate || "Any"}`,
    `To Date: ${filters.toDate || "Any"}`,
    `Search Box: ${filters.searchText || "None"}`
  ];
  doc.text(filterList.slice(0, 3).join("   |   "), 14, 46);
  doc.text(filterList.slice(3).join("   |   "), 14, 51);

  // Project Budget Summary
  const summary = calculateProjectSummary(ledger, project.budget);
  const totalSpend = project.totalSpent;
  const remaining = project.remainingBudget;
  const util = project.budget > 0 ? (totalSpend / project.budget) * 100 : 0;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text("Budget Summary Analysis:", 14, 59);

  const metrics = [
    { label: "Project Budget", val: formatCurrency(project.budget) },
    { label: "Total Spent", val: formatCurrency(totalSpend) },
    { label: "Remaining Budget", val: formatCurrency(remaining) },
    { label: "Utilization %", val: `${util.toFixed(1)}%` },
    { label: "Filtered Spend", val: formatCurrency(summary.filteredSpent) },
    { label: "Total Transactions", val: String(summary.totalTransactions) },
    { label: "Unique Vendors", val: String(summary.uniqueVendors) },
    { label: "Unique Items", val: String(summary.uniqueItems) }
  ];

  const colWidth = (pw - 28) / 8;
  metrics.forEach((m, idx) => {
    const x = 14 + idx * colWidth;
    doc.setDrawColor(243, 244, 246);
    doc.setFillColor(249, 250, 251);
    doc.rect(x, 63, colWidth - 1, 15, "FD");

    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.setFontSize(7.5);
    doc.text(m.val, x + 1.5, 68);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(107, 114, 128);
    doc.setFontSize(6.5);
    doc.text(m.label, x + 1.5, 74, { maxWidth: colWidth - 3 });
  });

  // Table 1: Vendor Summary Table
  const vendorsSumList = calculateVendorSummary(ledger, summary.filteredSpent);
  const vendorCols = ["Rank", "Vendor Name", "Items Supplied", "Total Quantity", "Total Spend", "Average Cost", "Last Supply Date", "Pct Spend"];
  const vendorRows = vendorsSumList.map(v => [
    v.rank,
    v.vendorName,
    v.itemsCount,
    v.totalQty,
    formatCurrency(v.totalSpent),
    formatCurrency(v.averageCost),
    formatDate(v.lastSupplyDate),
    `${v.pctSpend.toFixed(1)}%`
  ]);

  autoTable(doc, {
    startY: 84,
    head: [vendorCols],
    body: vendorRows,
    theme: "striped",
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if ([4, 5].includes(data.column.index)) {
        data.cell.styles.halign = "right";
      }
    }
  });

  // Table 2: Item Summary Table
  if (doc.lastAutoTable.finalY > ph - 40) {
    doc.addPage();
    doc.text("Item Summary & Ledger Details", 14, 15);
    doc.lastAutoTable.finalY = 20;
  }

  const itemsSumList = calculateItemSummary(ledger, project.budget);
  const itemCols = ["Item Name", "Total Quantity", "Unit", "Total Spend", "Average Cost", "Vendors", "Pct Budget"];
  const itemRows = itemsSumList.map(it => [
    it.itemName,
    it.totalQty,
    it.unit,
    formatCurrency(it.totalSpent),
    formatCurrency(it.averageCost),
    it.vendorsCount,
    `${it.pctBudget.toFixed(1)}%`
  ]);

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [itemCols],
    body: itemRows,
    theme: "striped",
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if ([3, 4].includes(data.column.index)) {
        data.cell.styles.halign = "right";
      }
    }
  });

  // Table 3: Ledger Details Table
  if (doc.lastAutoTable.finalY > ph - 40) {
    doc.addPage();
    doc.text("Ledger Details", 14, 15);
    doc.lastAutoTable.finalY = 20;
  }

  const ledgerCols = ["Date", "Transaction ID", "Vendor", "Items", "Total Amount"];
  const groupedTx = groupTransactions(ledger);
  const ledgerRows = groupedTx.map(tx => [
    formatDate(tx.date),
    tx.transactionId,
    tx.vendor,
    tx.items?.map(it => `${it.name} (${it.quantity} ${it.unit})`).join(", ") || "—",
    formatCurrency(tx.total)
  ]);

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [ledgerCols],
    body: ledgerRows,
    theme: "striped",
    headStyles: { fillColor: [220, 38, 38] },
    styles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (data.column.index === 4) {
        data.cell.styles.halign = "right";
      }
    }
  });

  // Add Watermark & Footer Page Numbers
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    // Watermark
    doc.saveGraphicsState();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(26);
    doc.setTextColor(242, 242, 242);
    doc.text("Generated by Inventory Management System", pw / 2, ph / 2, {
      align: "center",
      angle: 45
    });
    doc.restoreGraphicsState();

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(`Page ${i} of ${totalPages}`, 14, ph - 10);
    doc.text("Prepared By: System", pw - 14 - 30, ph - 10);
  }

  const pdfFilename = getExportFilename(filters, "pdf");
  doc.save(pdfFilename);
};

// 9. Excel Export
export const exportProjectExcel = (ledger, project, filters, options) => {
  if (!ledger) return;

  const summary = calculateProjectSummary(ledger, project.budget);
  const totalSpent = project.totalSpent;
  const remaining = project.remainingBudget;
  const util = project.budget > 0 ? (totalSpent / project.budget) * 100 : 0;

  // Sheet 1: Project Summary metrics
  const summaryData = [
    { Metric: "Project Budget", Value: toNumber(project.budget) },
    { Metric: "Total Project Spent", Value: toNumber(totalSpent) },
    { Metric: "Remaining Budget", Value: toNumber(remaining) },
    { Metric: "Budget Utilization %", Value: `${util.toFixed(1)}%` },
    { Metric: "Filtered Spend", Value: toNumber(summary.filteredSpent) },
    { Metric: "Total Transactions", Value: toNumber(summary.totalTransactions) },
    { Metric: "Unique Vendors", Value: toNumber(summary.uniqueVendors) },
    { Metric: "Unique Items", Value: toNumber(summary.uniqueItems) },
    { Metric: "Average Transaction Value", Value: toNumber(summary.averageValue) },
    { Metric: "Largest Transaction Value", Value: toNumber(summary.largestValue) },
    { Metric: "Lowest Transaction Value", Value: toNumber(summary.lowestValue) },
    { Metric: "Total Quantity Purchased", Value: toNumber(summary.totalQty) }
  ];

  // Sheet 2: Vendor Summary
  const vendorsList = calculateVendorSummary(ledger, summary.filteredSpent);
  const dataSheet2 = vendorsList.map(v => ({
    "Rank": toNumber(v.rank),
    "Vendor Name": v.vendorName,
    "Items Supplied": toNumber(v.itemsCount),
    "Total Quantity": toNumber(v.totalQty),
    "Total Spend": toNumber(v.totalSpent),
    "Average Item Cost": toNumber(v.averageCost),
    "Last Supply Date": formatDate(v.lastSupplyDate),
    "Percentage of Total Spend": `${v.pctSpend.toFixed(1)}%`
  }));

  // Sheet 3: Item Summary
  const itemsList = calculateItemSummary(ledger, project.budget);
  const dataSheet3 = itemsList.map(it => ({
    "Item Name": it.itemName,
    "Total Quantity": toNumber(it.totalQty),
    "Unit": it.unit,
    "Total Spend": toNumber(it.totalSpent),
    "Average Cost": toNumber(it.averageCost),
    "Number of Vendors": toNumber(it.vendorsCount),
    "Percentage of Total Budget": `${it.pctBudget.toFixed(1)}%`
  }));

  // Sheet 4: Ledger Details
  const groupedTx = groupTransactions(ledger);
  const dataSheet4 = groupedTx.map(tx => ({
    "Date": formatDate(tx.date),
    "Transaction ID": tx.transactionId,
    "Vendor": tx.vendor,
    "Project": tx.project,
    "Items": tx.items?.map(it => it.name).join(", ") || "—",
    "Quantity": tx.items?.reduce((sum, it) => sum + it.quantity, 0) || 0,
    "Total Amount": toNumber(tx.total)
  }));

  // Sheet 5: Applied Filters
  const filtersData = [
    { Filter: "Selected Project", Value: project.name },
    { Filter: "Selected Vendor", Value: filters.vendorName || "All" },
    { Filter: "Selected Item", Value: filters.itemName || "All" },
    { Filter: "From Date", Value: filters.fromDate || "Any" },
    { Filter: "To Date", Value: filters.toDate || "Any" },
    { Filter: "Search Text", Value: filters.searchText || "None" }
  ];

  const ws1 = XLSX.utils.json_to_sheet(summaryData);
  const ws2 = XLSX.utils.json_to_sheet(dataSheet2);
  const ws3 = XLSX.utils.json_to_sheet(dataSheet3);
  const ws4 = XLSX.utils.json_to_sheet(dataSheet4);
  const ws5 = XLSX.utils.json_to_sheet(filtersData);

  // Format cell numbers/currencies in excel sheets
  formatExcelCells(ws1, true);
  formatExcelCells(ws2, false);
  formatExcelCells(ws3, false);
  formatExcelCells(ws4, false);
  formatExcelCells(ws5, true);

  // Freeze top rows
  ws1["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws2["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws3["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws4["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws5["!views"] = [{ state: "frozen", ySplit: 1 }];

  // Bold Style
  const bold = { font: { bold: true } };
  ["A1", "B1"].forEach(cell => {
    if (ws1[cell]) ws1[cell].s = bold;
    if (ws5[cell]) ws5[cell].s = bold;
  });
  ["A1", "B1", "C1", "D1", "E1", "F1", "G1", "H1"].forEach(cell => {
    if (ws2[cell]) ws2[cell].s = bold;
  });
  ["A1", "B1", "C1", "D1", "E1", "F1", "G1"].forEach(cell => {
    if (ws3[cell]) ws3[cell].s = bold;
    if (ws4[cell]) ws4[cell].s = bold;
  });

  // Auto-size columns ws1-ws5
  const autoWidth = (ws, data, keys) => {
    ws["!cols"] = keys.map(key => {
      let maxLength = String(key).length;
      data.forEach(row => {
        const rawVal = row[key];
        const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
        let valLength = valStr.length;
        if (typeof rawVal === "number") {
          const isCurrency = 
            key.toLowerCase().includes("budget") ||
            key.toLowerCase().includes("spend") ||
            key.toLowerCase().includes("cost") ||
            key.toLowerCase().includes("spent") ||
            key.toLowerCase().includes("amount") ||
            key.toLowerCase().includes("value") ||
            (row.Metric && (
              row.Metric.toLowerCase().includes("budget") ||
              row.Metric.toLowerCase().includes("spent") ||
              row.Metric.toLowerCase().includes("spend") ||
              row.Metric.toLowerCase().includes("cost") ||
              row.Metric.toLowerCase().includes("value")
            ));
          if (isCurrency) {
            valLength = formatCurrency(rawVal).length;
          }
        }
        if (valLength > maxLength) maxLength = valLength;
      });
      return { wch: Math.max(maxLength + 3, 10) };
    });
  };

  autoWidth(ws1, summaryData, ["Metric", "Value"]);
  autoWidth(ws2, dataSheet2, ["Rank", "Vendor Name", "Items Supplied", "Total Quantity", "Total Spend", "Average Item Cost", "Last Supply Date", "Percentage of Total Spend"]);
  autoWidth(ws3, dataSheet3, ["Item Name", "Total Quantity", "Unit", "Total Spend", "Average Cost", "Number of Vendors", "Percentage of Total Budget"]);
  autoWidth(ws4, dataSheet4, ["Date", "Transaction ID", "Vendor", "Project", "Items", "Quantity", "Total Amount"]);
  autoWidth(ws5, filtersData, ["Filter", "Value"]);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ws1, "Project Summary");
  XLSX.utils.book_append_sheet(workbook, ws2, "Vendor Summary");
  XLSX.utils.book_append_sheet(workbook, ws3, "Item Summary");
  XLSX.utils.book_append_sheet(workbook, ws4, "Ledger Details");
  XLSX.utils.book_append_sheet(workbook, ws5, "Applied Filters");

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });
  
  const excelFilename = getExportFilename(filters, "xlsx");
  saveAs(dataBlob, excelFilename);
};

// 10. CSV Export
export const exportProjectCSV = (ledger, options) => {
  if (!ledger) return;

  const groupedTx = groupTransactions(ledger);
  const activeCols = options.visibleColumns;

  const allColumns = [
    { key: "date", label: "Date" },
    { key: "transactionId", label: "Transaction ID" },
    { key: "vendor", label: "Vendor" },
    { key: "project", label: "Project" },
    { key: "items", label: "Item(s)" },
    { key: "qty", label: "Quantity" },
    { key: "total", label: "Total Amount" }
  ];

  const cols = allColumns.filter(c => activeCols[c.key] !== false);
  const headers = cols.map(c => `"${c.label.replace(/"/g, '""')}"`).join(",");

  const rows = groupedTx.map(tx => {
    return cols.map(c => {
      let val = "";
      switch (c.key) {
        case "date": val = formatDate(tx.date); break;
        case "transactionId": val = tx.transactionId; break;
        case "vendor": val = tx.vendor; break;
        case "project": val = tx.project; break;
        case "items": val = tx.items?.map(it => it.name).join(", ") || "—"; break;
        case "qty": val = tx.items?.reduce((sum, it) => sum + it.quantity, 0) || 0; break;
        case "total": val = toNumber(tx.total); break;
      }
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(",");
  });

  const csvContent = [headers, ...rows].join("\n");
  const dataBlob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });

  const filename = getExportFilename(options.filters, "csv");
  saveAs(dataBlob, filename);
};
