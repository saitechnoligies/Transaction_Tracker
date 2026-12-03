import { round2 } from "./money";
import { dateText, exportReportCSV, exportReportExcel, exportReportPDF, modeLabel, printReport, statusLabel } from "./reportKit";

/** Local calendar date as "YYYY-MM-DD" (payment dates are stored as that day, UTC midnight). */
const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// 1. Format Currency as ₹xx.xx with Indian numbering system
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

// 2. Format ISO Date to readable local Date
// Same format as the screens (utils/format.js): "05 Jan 2026"
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// 3. Filter Payments based on filters object
export const filterPayments = (credits, {
  fromDate,
  toDate,
  vendorIds = [],
  paymentModes = [],
  minAmount,
  maxAmount,
  status = "All",
  referenceNo,
  transactionId,
  receiptNo,
  searchText
}) => {
  if (!credits) return [];
  return credits.filter(c => {
    // A. Date Range (Compare dates in YYYY-MM-DD string representation)
    if (fromDate) {
      const paymentDateOnly = c.paymentDate.split("T")[0];
      if (paymentDateOnly < fromDate) return false;
    }
    if (toDate) {
      const paymentDateOnly = c.paymentDate.split("T")[0];
      if (paymentDateOnly > toDate) return false;
    }

    // B. Vendor Multi-select list
    if (vendorIds && vendorIds.length > 0) {
      if (!c.vendorId?._id || !vendorIds.includes(c.vendorId._id)) {
        return false;
      }
    }

    // C. Payment Mode Multi-select list
    if (paymentModes && paymentModes.length > 0) {
      const modeLower = (c.paymentMode || "").toLowerCase();
      const match = paymentModes.some(m => m.toLowerCase() === modeLower);
      if (!match) return false;
    }

    // D. Amount Range
    const amt = Number(c.totalPaidAmount || 0);
    if (minAmount && amt < Number(minAmount)) return false;
    if (maxAmount && amt > Number(maxAmount)) return false;

    // E. Payment Status
    if (status && status !== "All") {
      const s = (c.status || "COMPLETED").toUpperCase();
      if (s !== status.toUpperCase()) return false;
    }

    // F. Reference Number search
    if (referenceNo && !(c.referenceNo || "").toLowerCase().includes(referenceNo.toLowerCase())) {
      return false;
    }

    // G. Transaction ID search
    if (transactionId && !String(c._id).toLowerCase().includes(transactionId.toLowerCase())) {
      return false;
    }

    // H. Receipt Number search
    if (receiptNo && !String(c._id).toLowerCase().includes(receiptNo.toLowerCase())) {
      return false;
    }

    // I. Debounced text search (matches Vendor, Mode, Ref, Amount, Notes, Date)
    if (searchText) {
      const query = searchText.toLowerCase();
      const vendorName = (c.vendorId?.name || "").toLowerCase();
      const pMode = (c.paymentMode || "").toLowerCase();
      const ref = (c.referenceNo || "").toLowerCase();
      const notes = (c.notes || "").toLowerCase();
      const amtStr = String(amt);
      const dateStr = formatDate(c.paymentDate).toLowerCase();

      if (!vendorName.includes(query) &&
          !pMode.includes(query) &&
          !ref.includes(query) &&
          !notes.includes(query) &&
          !amtStr.includes(query) &&
          !dateStr.includes(query)) {
        return false;
      }
    }

    return true;
  });
};

// 4. Calculate summary statistics
export const calculatePaymentSummary = (credits) => {
  const defaults = {
    totalPayments: 0,
    totalAmount: 0,
    uniqueVendors: 0,
    averagePayment: 0,
    highestPayment: 0,
    lowestPayment: 0,
    medianPayment: 0,
    todayPayments: 0,
    thisMonthPayments: 0,
    totalVendorsPaid: 0,
    mostFrequentlyPaidVendor: "—",
    mostUsedPaymentMode: "—"
  };

  if (!credits || credits.length === 0) return defaults;

  const totalPayments = credits.length;
  const amounts = credits.map(c => Number(c.totalPaidAmount || 0)).sort((a, b) => a - b);
  const totalAmount = amounts.reduce((sum, val) => sum + val, 0);

  // Unique vendors paid & count frequencies
  const vendorIdsSet = new Set();
  const vendorCounts = {};
  credits.forEach(c => {
    if (c.vendorId?._id) {
      vendorIdsSet.add(c.vendorId._id);
      const vName = c.vendorId.name || "Unknown";
      vendorCounts[vName] = (vendorCounts[vName] || 0) + 1;
    }
  });

  // Most frequently paid vendor
  let mostFreqVendor = "—";
  let maxFreqCount = 0;
  Object.entries(vendorCounts).forEach(([vName, count]) => {
    if (count > maxFreqCount) {
      maxFreqCount = count;
      mostFreqVendor = vName;
    }
  });

  // Most used payment mode
  const modeCounts = {};
  credits.forEach(c => {
    if (c.paymentMode) {
      const mode = c.paymentMode;
      modeCounts[mode] = (modeCounts[mode] || 0) + 1;
    }
  });
  let mostUsedMode = "—";
  let maxModeCount = 0;
  Object.entries(modeCounts).forEach(([mode, count]) => {
    if (count > maxModeCount) {
      maxModeCount = count;
      mostUsedMode = mode;
    }
  });

  // Today's Payments & This Month's Payments
  const todayStr = localDay();
  const thisMonthPrefix = todayStr.substring(0, 7); // YYYY-MM
  let todayPayments = 0;
  let thisMonthPayments = 0;

  credits.forEach(c => {
    if (c.paymentDate) {
      const dateOnly = c.paymentDate.split("T")[0];
      if (dateOnly === todayStr) {
        todayPayments += Number(c.totalPaidAmount || 0);
      }
      if (dateOnly.substring(0, 7) === thisMonthPrefix) {
        thisMonthPayments += Number(c.totalPaidAmount || 0);
      }
    }
  });

  // Median
  let medianPayment = 0;
  const mid = Math.floor(amounts.length / 2);
  if (amounts.length % 2 !== 0) {
    medianPayment = amounts[mid];
  } else {
    medianPayment = (amounts[mid - 1] + amounts[mid]) / 2;
  }

  return {
    totalPayments,
    totalAmount: round2(totalAmount),
    uniqueVendors: vendorIdsSet.size,
    averagePayment: round2(totalAmount / totalPayments),
    highestPayment: amounts[amounts.length - 1] || 0,
    lowestPayment: amounts[0] || 0,
    medianPayment,
    todayPayments: round2(todayPayments),
    thisMonthPayments: round2(thisMonthPayments),
    totalVendorsPaid: vendorIdsSet.size,
    mostFrequentlyPaidVendor: mostFreqVendor,
    mostUsedPaymentMode: mostUsedMode
  };
};

// 5. Calculate additional analytical insights
export const calculateAnalytics = (credits) => {
  const summary = calculatePaymentSummary(credits);

  // Group by day/month to calculate averages
  const dailySpend = {};
  const monthlySpend = {};

  credits.forEach(c => {
    if (!c.paymentDate) return;
    const day = c.paymentDate.split("T")[0];
    const month = day.substring(0, 7);
    const amt = Number(c.totalPaidAmount || 0);

    dailySpend[day] = (dailySpend[day] || 0) + amt;
    monthlySpend[month] = (monthlySpend[month] || 0) + amt;
  });

  const dailyValues = Object.values(dailySpend);
  const monthlyValues = Object.values(monthlySpend);

  const avgDailyPayment = dailyValues.length > 0 ? dailyValues.reduce((sum, v) => sum + v, 0) / dailyValues.length : 0;
  const avgMonthlyPayment = monthlyValues.length > 0 ? monthlyValues.reduce((sum, v) => sum + v, 0) / monthlyValues.length : 0;

  // Top vendor by amount
  const vendorSpend = {};
  credits.forEach(c => {
    if (c.vendorId?.name) {
      const vName = c.vendorId.name;
      vendorSpend[vName] = (vendorSpend[vName] || 0) + Number(c.totalPaidAmount || 0);
    }
  });
  let topVendor = "—";
  let maxVendorSpend = 0;
  Object.entries(vendorSpend).forEach(([name, spent]) => {
    if (spent > maxVendorSpend) {
      maxVendorSpend = spent;
      topVendor = `${name} (${formatCurrency(spent)})`;
    }
  });

  // Top payment mode by amount
  const modeSpend = {};
  credits.forEach(c => {
    if (c.paymentMode) {
      modeSpend[c.paymentMode] = (modeSpend[c.paymentMode] || 0) + Number(c.totalPaidAmount || 0);
    }
  });
  let topMode = "—";
  let maxModeSpend = 0;
  Object.entries(modeSpend).forEach(([mode, spent]) => {
    if (spent > maxModeSpend) {
      maxModeSpend = spent;
      topMode = `${mode} (${formatCurrency(spent)})`;
    }
  });

  // Today and this week values
  const now = new Date();
  const todayStr = localDay(now);
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday
  const startOfWeek = new Date(now.setDate(diff));
  startOfWeek.setHours(0, 0, 0, 0);

  let totalPaymentsToday = 0;
  let totalPaymentsThisWeek = 0;

  credits.forEach(c => {
    if (!c.paymentDate) return;
    const pDate = new Date(c.paymentDate);
    const dateStr = c.paymentDate.split("T")[0];
    const amt = Number(c.totalPaidAmount || 0);

    if (dateStr === todayStr) {
      totalPaymentsToday += amt;
    }
    if (pDate >= startOfWeek) {
      totalPaymentsThisWeek += amt;
    }
  });

  // Fastest growing vendor (vendor with highest average payment)
  let fastestGrowingVendor = "—";
  const vendorAverages = {};
  credits.forEach(c => {
    if (c.vendorId?.name) {
      const vName = c.vendorId.name;
      if (!vendorAverages[vName]) vendorAverages[vName] = { count: 0, sum: 0 };
      vendorAverages[vName].count += 1;
      vendorAverages[vName].sum += Number(c.totalPaidAmount || 0);
    }
  });
  let maxAvg = 0;
  Object.entries(vendorAverages).forEach(([name, data]) => {
    const avg = data.sum / data.count;
    if (avg > maxAvg) {
      maxAvg = avg;
      fastestGrowingVendor = `${name} (Avg: ${formatCurrency(avg)})`;
    }
  });

  return {
    largestPayment: summary.highestPayment,
    smallestPayment: summary.lowestPayment,
    avgDailyPayment,
    avgMonthlyPayment,
    topVendor,
    topPaymentMode: topMode,
    totalPaymentsToday,
    totalPaymentsThisWeek,
    fastestGrowingVendor,
    mostFrequentlyPaidVendor: summary.mostFrequentlyPaidVendor,
    mostUsedPaymentMode: summary.mostUsedPaymentMode
  };
};

// 6. Sort Payments array by field
export const sortPayments = (credits, sortKey, sortDirection) => {
  if (!sortKey || !credits) return credits || [];
  const sorted = [...credits];
  sorted.sort((a, b) => {
    let valA = "";
    let valB = "";

    if (sortKey === "paymentDate") {
      valA = new Date(a.paymentDate).getTime();
      valB = new Date(b.paymentDate).getTime();
    } else if (sortKey === "totalPaidAmount") {
      valA = Number(a.totalPaidAmount || 0);
      valB = Number(b.totalPaidAmount || 0);
    } else if (sortKey === "vendor") {
      valA = (a.vendorId?.name || "").toLowerCase();
      valB = (b.vendorId?.name || "").toLowerCase();
    } else if (sortKey === "paymentMode") {
      valA = (a.paymentMode || "").toLowerCase();
      valB = (b.paymentMode || "").toLowerCase();
    } else if (sortKey === "referenceNo") {
      valA = (a.referenceNo || "").toLowerCase();
      valB = (b.referenceNo || "").toLowerCase();
    } else if (sortKey === "status") {
      valA = (a.status || "COMPLETED").toLowerCase();
      valB = (b.status || "COMPLETED").toLowerCase();
    }

    if (valA < valB) return sortDirection === "asc" ? -1 : 1;
    if (valA > valB) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });
  return sorted;
};

// 7. Get Date Range strings for a Shortcut key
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
    case "last7Days":
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "last30Days":
      start.setDate(now.getDate() - 30);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "last90Days":
      start.setDate(now.getDate() - 90);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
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
    case "thisQuarter": {
      const q = Math.floor(now.getMonth() / 3);
      start.setMonth(q * 3, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(q * 3 + 3, 0);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case "lastQuarter": {
      const q = Math.floor(now.getMonth() / 3) - 1;
      start.setMonth(q * 3, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(q * 3 + 3, 0);
      end.setHours(23, 59, 59, 999);
      break;
    }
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

/* ---------------- Exports (PDF, Excel, CSV, Print) ----------------
 * One column list, same labels and order as the Payments screen; every format
 * follows the Columns menu. Excel and CSV add data-only fields (receipt no.,
 * notes, instant). How a payment was matched to debits (applied / advance)
 * is deliberately left out, as on the receipt.
 */

/** Receipt number as printed on the payment receipt ("#" + last 8 of the id). */
export const receiptNo = (c) => String(c._id || "").slice(-8).toUpperCase();

const PAYMENT_COLUMNS = [
  { key: "date", label: "Date", value: (c) => dateText(c.paymentDate) },
  { key: "vendor", label: "Vendor", value: (c) => c.vendorId?.name || "—", wide: true },
  { key: "paymentMode", label: "Mode", value: (c) => modeLabel(c.paymentMode) },
  { key: "referenceNo", label: "Reference", value: (c) => c.referenceNo || "—" },
  { key: "status", label: "Status", value: (c) => statusLabel(c.status || "COMPLETED") },
  { key: "total", label: "Amount", value: (c) => Number(c.totalPaidAmount) || 0, money: true },
];

const SCOPE_LABELS = { FILTERED: "Filtered payments", SELECTED: "Selected rows", ALL: "All payments" };

function paymentReport(credits, filters = {}, { visibleColumns = {}, detailed = false, scope = "FILTERED" } = {}) {
  let columns = PAYMENT_COLUMNS.filter((c) => visibleColumns[c.key] !== false);
  if (!columns.length) columns = PAYMENT_COLUMNS;
  if (detailed) {
    columns = columns.map((c) =>
      c.key === "vendor" ? { ...c, value: (p) => (p.vendorId?.name || "—") + (p.isInstant ? "\nInstant" : "") } : c,
    );
  }

  const list = (v) => (Array.isArray(v) && v.length && !(v.length === 1 && v[0] === "All") ? v.join(", ") : "All");
  const amountRange =
    filters.minAmount || filters.maxAmount ? `${filters.minAmount || "0"} – ${filters.maxAmount || "any"}` : "Any";
  // Selected/all exports ignore the filters, so say what was exported instead.
  const filterRows =
    scope === "FILTERED"
      ? [
          ["From", filters.fromDate || "Any"],
          ["To", filters.toDate || "Any"],
          ["Vendors", list(filters.vendorNames)],
          ["Modes", list(filters.paymentModes)],
          ["Amount", amountRange],
          ...(filters.status && filters.status !== "All" ? [["Status", statusLabel(filters.status)]] : []),
          ...(filters.searchText ? [["Search", `"${filters.searchText}"`]] : []),
        ]
      : [["Exported", `${SCOPE_LABELS[scope]} (${credits.length})`]];

  const s = calculatePaymentSummary(credits);
  return {
    title: "Payments",
    fileBase: "Payments",
    dateRange: scope === "FILTERED" ? filters : {},
    filters: filterRows,
    stats: [
      { label: "Payments", value: s.totalPayments },
      { label: "Vendors", value: s.uniqueVendors },
      { label: "Total paid", value: s.totalAmount, money: true },
      { label: "Average payment", value: s.averagePayment, money: true },
    ],
    columns,
    rows: credits,
    totals: columns.some((c) => c.key === "total") ? ["total"] : [],
  };
}

const EXTRA_PAYMENT_COLUMNS = [
  { key: "receipt", label: "Receipt no.", value: receiptNo },
  { key: "notes", label: "Notes", value: (c) => c.notes || "" },
  { key: "instant", label: "Instant", value: (c) => (c.isInstant ? "Yes" : "No") },
];

/** Totals by vendor and by month, for the Excel workbook. */
function breakdownSheets(credits) {
  const byVendor = new Map();
  const byMonth = new Map();
  credits.forEach((c) => {
    const amt = Number(c.totalPaidAmount) || 0;
    const v = c.vendorId?.name || "No vendor";
    const vv = byVendor.get(v) || [0, 0];
    byVendor.set(v, [vv[0] + 1, vv[1] + amt]);
    if (c.paymentDate) {
      const key = String(c.paymentDate).slice(0, 7);
      const mm = byMonth.get(key) || [0, 0];
      byMonth.set(key, [mm[0] + 1, mm[1] + amt]);
    }
  });
  const monthName = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
  return [
    {
      name: "By vendor",
      header: ["Vendor", "Payments", "Amount"],
      rows: [...byVendor].sort((a, b) => b[1][1] - a[1][1]).map(([v, [n, a]]) => [v, n, round2(a)]),
      money: [2],
    },
    {
      name: "By month",
      header: ["Month", "Payments", "Amount"],
      rows: [...byMonth].sort(([a], [b]) => a.localeCompare(b)).map(([m, [n, a]]) => [monthName(m), n, round2(a)]),
      money: [2],
    },
  ];
}

export const exportPaymentsToPDF = (credits, filters, options = {}) => {
  if (!credits?.length) return;
  exportReportPDF(paymentReport(credits, filters, { ...options, detailed: true }));
};

export const exportPaymentsToExcel = (credits, filters, options = {}) => {
  if (!credits?.length) return;
  exportReportExcel(paymentReport(credits, filters, options), { extraColumns: EXTRA_PAYMENT_COLUMNS, extraSheets: breakdownSheets(credits) });
};

export const exportPaymentsCSV = (credits, filters, options = {}) => {
  if (!credits?.length) return;
  exportReportCSV(paymentReport(credits, filters, options), { extraColumns: EXTRA_PAYMENT_COLUMNS });
};

/** Returns false when the browser blocked the print window. */
export const printPayments = (credits, filters, options = {}) =>
  printReport(paymentReport(credits, filters, { ...options, detailed: true }));
