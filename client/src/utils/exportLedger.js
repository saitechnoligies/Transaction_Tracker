import { round2 } from "./money";
import { dateText, exportReportCSV, exportReportExcel, exportReportPDF, printReport } from "./reportKit";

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
        const ref = `${l.reference || ""} ${l.receiptNo || ""}`.toLowerCase();
        const itemsMatch = l.items?.some(it => (it.name || "").toLowerCase().includes(query)) || false;

        if (!workName.includes(query) && !desc.includes(query) && !ref.includes(query) && !itemsMatch) return false;
      }
      return true;
    });
  }
};

// Summary of the shown entries. For one vendor, `openingBalance` (what was
// owed before the From date) is carried into the closing balance, so
// outstanding / advance match the running balance.
export const calculateLedgerSummary = (ledger, isAllVendors, openingBalance = 0) => {
  const list = ledger || [];
  if (isAllVendors) {
    const sum = (k) => round2(list.reduce((s, v) => s + Number(v[k] || 0), 0));
    const totalPayable = sum("totalPayable");
    const totalPaid = sum("totalPaid");
    const outstandingBalance = sum("outstandingBalance");
    const availableCredit = sum("availableCredit");
    return {
      openingBalance: 0,
      totalPayable,
      totalPaid,
      outstandingBalance,
      availableCredit,
      netBalance: round2(outstandingBalance - availableCredit),
      totalDebitEntries: 0,
      totalCreditEntries: 0,
      uniqueVendors: list.length,
      totalLedgerEntries: list.length,
    };
  }

  let totalPayable = 0;
  let totalPaid = 0;
  let totalDebitEntries = 0;
  list.forEach((l) => {
    if (l.type === "DEBIT") {
      totalPayable += Number(l.debit || 0);
      totalDebitEntries++;
    } else {
      totalPaid += Number(l.credit || 0);
    }
  });
  totalPayable = round2(totalPayable);
  totalPaid = round2(totalPaid);
  const opening = round2(openingBalance);
  const netBalance = round2(opening + totalPayable - totalPaid);
  return {
    openingBalance: opening,
    totalPayable,
    totalPaid,
    outstandingBalance: Math.max(netBalance, 0),
    availableCredit: Math.max(-netBalance, 0),
    netBalance,
    totalDebitEntries,
    totalCreditEntries: list.length - totalDebitEntries,
    uniqueVendors: 1,
    totalLedgerEntries: list.length,
  };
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


/* ---------------- Exports (PDF, Excel, CSV, Print) ----------------
 * One column list per view (single vendor / all vendors), same labels as the
 * Vendor Ledger screen; every format follows the Columns menu. With a From
 * date the single-vendor report starts with an opening-balance row and the
 * Balance total is the closing balance.
 */

export const ENTRY_LABELS = { DEBIT: "Debit", CREDIT: "Payment" };

/** "Steel rods (40 nos), Binding wire (12 kg)" for debits; mode + reference for payments. */
export const entryDetails = (l) => {
  if (l.opening) return "Opening balance";
  if (l.type === "DEBIT") {
    return l.items?.map((it) => (it.quantity ? `${it.name} (${it.quantity}${it.unit ? ` ${it.unit}` : ""})` : it.name)).join(", ") || "—";
  }
  return [l.description || "Payment", l.reference ? `Ref ${l.reference}` : "", l.isInstant ? "Instant" : ""].filter(Boolean).join(" · ");
};

const SINGLE_COLUMNS = [
  { key: "date", label: "Date", value: (l) => dateText(l.date) },
  { key: "type", label: "Type", value: (l) => (l.opening ? "" : ENTRY_LABELS[l.type] || l.type) },
  { key: "details", label: "Description", value: entryDetails, wide: true },
  { key: "work", label: "Work", value: (l) => (l.opening || l.type !== "DEBIT" ? "" : l.workName || "—") },
  { key: "debit", label: "Debit", value: (l) => Number(l.debit) || 0, money: true, blankZero: true },
  { key: "credit", label: "Credit", value: (l) => Number(l.credit) || 0, money: true, blankZero: true },
  { key: "balance", label: "Balance", value: (l) => Number(l.balance) || 0, money: true },
];

const ALL_COLUMNS = [
  { key: "vendor", label: "Vendor", value: (v) => v.vendorName || "—" },
  { key: "phone", label: "Phone", value: (v) => v.phone || "—" },
  { key: "payable", label: "Payable", value: (v) => Number(v.totalPayable) || 0, money: true },
  { key: "paid", label: "Paid", value: (v) => Number(v.totalPaid) || 0, money: true },
  { key: "outstanding", label: "Outstanding", value: (v) => Number(v.outstandingBalance) || 0, money: true },
  { key: "credit", label: "Advance", value: (v) => Number(v.availableCredit) || 0, money: true },
];

/** Column labels for the screen's Columns menu (same as the exports). */
export const LEDGER_COLUMN_LABELS = {
  single: Object.fromEntries(SINGLE_COLUMNS.map((c) => [c.key, c.label])),
  all: Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.label])),
};

const SCOPE_LABELS = { filtered: "Filtered rows", page: "Current page", entire: "Entire ledger" };

function ledgerReport(entries, filters = {}, { isAllVendors, visibleColumns = {}, groupBy = "none", openingBalance = 0, scope = "filtered" } = {}) {
  const base = isAllVendors ? ALL_COLUMNS : SINGLE_COLUMNS;
  let columns = base.filter((c) => visibleColumns[c.key] !== false);
  if (!columns.length) columns = base;

  const s = calculateLedgerSummary(entries, isAllVendors, openingBalance);
  const showOpening = !isAllVendors && !!filters.fromDate;
  const typeLabel = { DEBIT: "Debits", CREDIT: "Payments" }[filters.entryType] || "All";

  const spec = {
    title: "Vendor ledger",
    subtitle: filters.vendorName || "",
    fileBase: `Vendor_Ledger_${isAllVendors ? "All_vendors" : filters.vendorName || "Vendor"}`,
    dateRange: filters,
    filters: [
      ["Vendor", filters.vendorName || "All vendors"],
      ...(isAllVendors
        ? []
        : [
            ["From", filters.fromDate || "Any"],
            ["To", filters.toDate || "Any"],
            ["Entries", typeLabel],
          ]),
      ...(filters.searchText ? [["Search", `"${filters.searchText}"`]] : []),
      ...(scope !== "filtered" ? [["Exported", SCOPE_LABELS[scope] || scope]] : []),
    ],
    stats: [
      ...(showOpening ? [{ label: "Opening balance", value: s.openingBalance, money: true }] : []),
      { label: isAllVendors ? "Total payable" : "Debits", value: s.totalPayable, money: true },
      { label: isAllVendors ? "Total paid" : "Payments", value: s.totalPaid, money: true },
      { label: "Outstanding", value: s.outstandingBalance, money: true },
      { label: "Advance", value: s.availableCredit, money: true },
    ],
    columns,
    rows: entries,
    totals: columns.filter((c) => c.money && c.key !== "balance").map((c) => c.key),
  };

  if (!isAllVendors) {
    if (columns.some((c) => c.key === "balance")) spec.footValues = { balance: s.netBalance };
    if (showOpening) spec.leadRows = [{ opening: true, date: filters.fromDate, debit: 0, credit: 0, balance: s.openingBalance }];
    const groups = groupLedger(entries, groupBy, false);
    if (groups) spec.groups = groups.map((g) => ({ title: g.name, rows: g.entries }));
  }
  return spec;
}

/** Excel/CSV only: reference and receipt numbers as their own columns. */
const extraColumns = (isAllVendors) =>
  isAllVendors
    ? []
    : [
        { key: "reference", label: "Reference", value: (l) => l.reference || "" },
        { key: "receipt", label: "Receipt no.", value: (l) => l.receiptNo || "" },
      ];

export const exportLedgerPDF = (entries, filters, options = {}) => {
  if (!entries?.length) return;
  exportReportPDF(ledgerReport(entries, filters, options));
};

export const exportLedgerExcel = (entries, filters, options = {}) => {
  if (!entries?.length) return;
  exportReportExcel(ledgerReport(entries, filters, { ...options, groupBy: "none" }), { extraColumns: extraColumns(options.isAllVendors) });
};

export const exportLedgerCSV = (entries, filters, options = {}) => {
  if (!entries?.length) return;
  exportReportCSV(ledgerReport(entries, filters, { ...options, groupBy: "none" }), { extraColumns: extraColumns(options.isAllVendors) });
};

/** Returns false when the browser blocked the print window. */
export const printLedger = (entries, filters, options = {}) => printReport(ledgerReport(entries, filters, options));
