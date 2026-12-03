import { round2 } from "./money";
import { dateText, exportReportCSV, exportReportExcel, exportReportPDF, printReport, statusLabel } from "./reportKit";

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
      const ref = (t.referenceNumber || "").toLowerCase();
      const itemsMatch = t.items?.some(it => (it.itemName || "").toLowerCase().includes(query)) || false;

      if (!vendorName.includes(query) && !workName.includes(query) && !ref.includes(query) && !itemsMatch) {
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

  totalPurchaseAmount = round2(totalPurchaseAmount);
  paidAmount = round2(paidAmount);
  const outstandingBalance = round2(Math.max(totalPurchaseAmount - paidAmount, 0));

  return {
    totalTransactions,
    totalPurchaseAmount,
    paidAmount,
    outstandingBalance,
    averageValue: round2(totalPurchaseAmount / totalTransactions),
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

/* ---------------- Exports (PDF, Excel, CSV, Print) ----------------
 * One column list, same labels and order as the Debits screen. Every format
 * follows the screen's Columns menu; Excel and CSV also carry the data-only
 * fields (reference, work, instant) so nothing is lost in a spreadsheet.
 */

const balanceOf = (t) => round2(Math.max((Number(t.grandTotal) || 0) - (Number(t.paidAmount) || 0), 0));
const itemsOf = (t) => t.items?.map((it) => it.itemName).filter(Boolean).join(", ") || "—";
const workOf = (t) => t.tenderId?.workName || "—";

const DEBIT_COLUMNS = [
  { key: "date", label: "Date", value: (t) => dateText(t.transactionDate) },
  { key: "items", label: "Items", value: itemsOf, wide: true },
  { key: "vendor", label: "Vendor", value: (t) => t.vendorId?.name || "—" },
  { key: "work", label: "Work", value: workOf, wide: true },
  { key: "status", label: "Status", value: (t) => statusLabel(t.paymentStatus) },
  { key: "grandTotal", label: "Total", value: (t) => Number(t.grandTotal) || 0, money: true },
  { key: "paidAmount", label: "Paid", value: (t) => Number(t.paidAmount) || 0, money: true },
  { key: "balance", label: "Balance", value: balanceOf, money: true },
];
const MONEY_KEYS = ["grandTotal", "paidAmount", "balance"];

/**
 * Builds the report spec shared by all formats.
 * `detailed` (PDF/Print): like the screen, the reference sits under the date,
 * the work under the vendor when Work is hidden, and instant debits are marked.
 */
function debitReport(transactions, filters = {}, { visibleColumns = {}, groupByVendor = false, detailed = false } = {}) {
  const visible = (key) => visibleColumns[key] !== false;
  let columns = DEBIT_COLUMNS.filter((c) => visible(c.key));
  if (!columns.length) columns = DEBIT_COLUMNS;

  if (detailed) {
    columns = columns.map((c) => {
      if (c.key === "date") return { ...c, value: (t) => [dateText(t.transactionDate), t.referenceNumber].filter(Boolean).join("\n") };
      if (c.key === "vendor" && !visible("work"))
        return { ...c, value: (t) => [t.vendorId?.name || "—", t.tenderId?.workName].filter(Boolean).join("\n") };
      if (c.key === "status") return { ...c, value: (t) => statusLabel(t.paymentStatus) + (t.isInstant ? " (instant)" : "") };
      return c;
    });
  }

  const s = calculateTransactionSummary(transactions);
  const spec = {
    title: "Debits",
    fileBase: "Debits",
    dateRange: filters,
    filters: [
      ["From", filters.fromDate || "Any"],
      ["To", filters.toDate || "Any"],
      ["Vendor", filters.vendorName || "All"],
      ["Work", filters.workName || "All"],
      ["Status", filters.paymentStatus && filters.paymentStatus !== "All" ? statusLabel(filters.paymentStatus) : "All"],
      ...(filters.searchText ? [["Search", `"${filters.searchText}"`]] : []),
    ],
    stats: [
      { label: "Debits", value: s.totalTransactions },
      { label: "Total amount", value: s.totalPurchaseAmount, money: true },
      { label: "Paid", value: s.paidAmount, money: true },
      { label: "Outstanding", value: s.outstandingBalance, money: true },
    ],
    columns,
    rows: transactions,
    totals: columns.filter((c) => MONEY_KEYS.includes(c.key)).map((c) => c.key),
  };

  if (groupByVendor) {
    const groups = new Map();
    transactions.forEach((t) => {
      const name = t.vendorId?.name || "No vendor";
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(t);
    });
    spec.groups = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([title, rows]) => ({ title, rows }));
  }
  return spec;
}

/** Data-only columns added to Excel/CSV (skipped when already shown). */
const extraDebitColumns = (visibleColumns = {}) =>
  [
    { key: "reference", label: "Reference", value: (t) => t.referenceNumber || "" },
    visibleColumns.work === false ? { key: "work", label: "Work", value: workOf } : null,
    { key: "instant", label: "Instant", value: (t) => (t.isInstant ? "Yes" : "No") },
  ].filter(Boolean);

export const exportTransactionsToPDF = (transactions, filters, options = {}) => {
  if (!transactions?.length) return;
  exportReportPDF(debitReport(transactions, filters, { ...options, detailed: true }));
};

export const exportTransactionsToExcel = (transactions, filters, options = {}) => {
  if (!transactions?.length) return;
  exportReportExcel(debitReport(transactions, filters, options), { extraColumns: extraDebitColumns(options.visibleColumns) });
};

export const exportTransactionsToCSV = (transactions, options = {}) => {
  if (!transactions?.length) return;
  exportReportCSV(debitReport(transactions, options.filters, options), { extraColumns: extraDebitColumns(options.visibleColumns) });
};

/** Returns false when the browser blocked the print window. */
export const printTransactions = (transactions, filters, options = {}) =>
  printReport(debitReport(transactions, filters, { ...options, detailed: true }));
