import { round2 } from "./money";
import { dateText, exportReportCSV, exportReportExcel, exportReportPDF, printReport, tableSheet } from "./reportKit";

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
      const ref = (l.reference || "").toLowerCase();
      if (!item.includes(query) && !vendor.includes(query) && !project.includes(query) && !ref.includes(query)) {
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
        reference: l.reference || "",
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
    } else if (sortKey === "transactionId" || sortKey === "reference") {
      valA = (a.reference || "").toLowerCase();
      valB = (b.reference || "").toLowerCase();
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
        itemQty: {},
        debits: new Set(),
        qty: 0,
        spent: 0,
        dates: []
      };
    }
    if (l.item) {
      map[l.vendor].items.add(l.item);
      const k = `${l.item}|${l.unit || ""}`;
      map[l.vendor].itemQty[k] = (map[l.vendor].itemQty[k] || 0) + Number(l.quantity || 0);
    }
    if (l.transactionId) map[l.vendor].debits.add(String(l.transactionId));
    map[l.vendor].qty += Number(l.quantity || 0);
    map[l.vendor].spent += Number(l.spent || 0);
    if (l.date) map[l.vendor].dates.push(new Date(l.date).getTime());
  });

  const list = Object.values(map).map(v => {
    const lastDateVal = v.dates.length > 0 ? Math.max(...v.dates) : null;
    return {
      vendorName: v.name,
      itemsCount: v.items.size,
      itemsSupplied: Object.entries(v.itemQty).map(([k, q]) => {
        const [name, unit] = k.split("|");
        return `${name} (${round2(q)}${unit ? ` ${unit}` : ""})`;
      }),
      debitsCount: v.debits.size,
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

/* ---------------- Exports (PDF, Excel, CSV, Print) ----------------
 * PDF, Print and CSV export the tab on screen (Vendor summary, Item summary
 * or Ledger details; Analytics exports the ledger). Excel holds all three as
 * tabs, the current one first. Shares are real percentages of the spend shown.
 */

const VIEW_TITLES = { VENDOR: "Vendor summary", ITEM: "Item summary", LEDGER: "Ledger details" };

function vendorTable(ledger) {
  const spent = round2(ledger.reduce((s, l) => s + Number(l.spent || 0), 0));
  const rows = calculateVendorSummary(ledger, spent);
  return {
    rows,
    columns: [
      { key: "vendor", label: "Vendor", value: (v) => v.vendorName },
      { key: "items", label: "Items supplied", value: (v) => v.itemsSupplied.join(", "), wide: true },
      { key: "debits", label: "Debits", value: (v) => v.debitsCount },
      { key: "last", label: "Last supply", value: (v) => dateText(v.lastSupplyDate) },
      { key: "spent", label: "Spend", value: (v) => v.totalSpent, money: true },
      { key: "share", label: "Share", value: (v) => (spent > 0 ? v.totalSpent / spent : 0), percent: true },
    ],
    totals: ["spent"],
  };
}

function itemTable(ledger) {
  const spent = round2(ledger.reduce((s, l) => s + Number(l.spent || 0), 0));
  const rows = calculateItemSummary(ledger, 0).sort((a, b) => b.totalSpent - a.totalSpent);
  return {
    rows,
    columns: [
      { key: "item", label: "Item", value: (it) => it.itemName },
      { key: "qty", label: "Quantity", value: (it) => round2(it.totalQty) },
      { key: "unit", label: "Unit", value: (it) => it.unit || "" },
      { key: "rate", label: "Avg rate", value: (it) => round2(it.averageCost), money: true },
      { key: "vendors", label: "Vendors", value: (it) => it.vendorsCount },
      { key: "spent", label: "Spend", value: (it) => it.totalSpent, money: true },
      { key: "share", label: "Share", value: (it) => (spent > 0 ? it.totalSpent / spent : 0), percent: true },
    ],
    totals: ["spent"],
  };
}

function ledgerTable(ledger, { visibleColumns = {}, allProjects = true } = {}) {
  const all = [
    { key: "date", label: "Date", value: (tx) => dateText(tx.date) },
    { key: "transactionId", label: "Reference", value: (tx) => tx.reference || "—" },
    { key: "vendor", label: "Vendor", value: (tx) => tx.vendor || "—" },
    ...(allProjects ? [{ key: "project", label: "Work", value: (tx) => tx.project || "—", wide: true }] : []),
    {
      key: "items",
      label: "Items",
      value: (tx) => tx.items.map((it) => `${it.name} (${round2(it.quantity)}${it.unit ? ` ${it.unit}` : ""})`).join(", "),
      wide: true,
    },
    { key: "total", label: "Amount", value: (tx) => tx.total, money: true },
  ];
  let columns = all.filter((c) => visibleColumns[c.key] !== false);
  if (!columns.length) columns = all;
  const rows = groupTransactions(ledger).sort((a, b) => new Date(b.date) - new Date(a.date));
  return { rows, columns, totals: columns.some((c) => c.key === "total") ? ["total"] : [] };
}

function projectReport(view, ledger, project, filters = {}, options = {}) {
  const v = VIEW_TITLES[view] ? view : "LEDGER";
  const allProjects = !filters.projectName;
  const tables = {
    VENDOR: () => vendorTable(ledger),
    ITEM: () => itemTable(ledger),
    LEDGER: () => ledgerTable(ledger, { ...options, allProjects }),
  };
  const t = tables[v]();
  const shown = round2(ledger.reduce((s, l) => s + Number(l.spent || 0), 0));
  const name = project.name || "All projects";
  return {
    view: v,
    tables,
    spec: {
      title: `Project ledger · ${VIEW_TITLES[v]}`,
      sheetName: VIEW_TITLES[v],
      subtitle: name,
      fileBase: `Project_Ledger_${name}_${VIEW_TITLES[v]}`,
      dateRange: filters,
      filters: [
        ["Project", name],
        ["Vendor", filters.vendorName || "All"],
        ["Item", filters.itemName || "All"],
        ["From", filters.fromDate || "Any"],
        ["To", filters.toDate || "Any"],
        ...(filters.searchText ? [["Search", `"${filters.searchText}"`]] : []),
      ],
      stats: [
        { label: "Work value", value: project.budget || 0, money: true },
        { label: "Spent", value: project.totalSpent || 0, money: true },
        { label: "Remaining", value: project.remainingBudget || 0, money: true },
        { label: "Spend shown", value: shown, money: true },
      ],
      columns: t.columns,
      rows: t.rows,
      totals: t.totals,
    },
  };
}

export const exportProjectPDF = (view, ledger, project, filters, options) => {
  if (!ledger?.length) return;
  exportReportPDF(projectReport(view, ledger, project, filters, options).spec);
};

export const exportProjectExcel = (view, ledger, project, filters, options) => {
  if (!ledger?.length) return;
  const r = projectReport(view, ledger, project, filters, options);
  const extraSheets = Object.keys(VIEW_TITLES)
    .filter((k) => k !== r.view)
    .map((k) => {
      const t = r.tables[k]();
      return tableSheet(VIEW_TITLES[k], t.columns, t.rows, t.totals);
    });
  exportReportExcel({ ...r.spec, fileBase: `Project_Ledger_${project.name || "All projects"}` }, { extraSheets });
};

export const exportProjectCSV = (view, ledger, project, filters, options) => {
  if (!ledger?.length) return;
  exportReportCSV(projectReport(view, ledger, project, filters, options).spec);
};

/** Returns false when the browser blocked the print window. */
export const printProject = (view, ledger, project, filters, options) =>
  printReport(projectReport(view, ledger, project, filters, options).spec);
