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
          metricName.includes('spend') ||
          metricName.includes('payment')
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
          headerName.includes('cost') ||
          headerName.includes('payment')
        ) {
          cell.z = '₹#,##0.00';
        } else {
          cell.z = '#,##0';
        }
      }
    }
  });
};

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
  const todayStr = new Date().toISOString().split("T")[0];
  const thisMonthPrefix = new Date().toISOString().substring(0, 7); // YYYY-MM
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
    totalAmount,
    uniqueVendors: vendorIdsSet.size,
    averagePayment: totalAmount / totalPayments,
    highestPayment: amounts[amounts.length - 1] || 0,
    lowestPayment: amounts[0] || 0,
    medianPayment,
    todayPayments,
    thisMonthPayments,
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
  const todayStr = now.toISOString().split("T")[0];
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

// Helper for generating report filename
export const getExportFilename = (filters, extension) => {
  const base = "Vendor_Payments";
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
  const timestamp = new Date().toTimeString().split(" ")[0].replace(/:/g, "-");
  return `${base}${rangeStr}_${timestamp}.${extension}`;
};

// 8. Generate and download landscape PDF
export const exportPaymentsToPDF = (credits, filters, options = {}) => {
  if (!credits) return;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  const pw = doc.internal.pageSize.width;
  const ph = doc.internal.pageSize.height;

  // Title
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235); // blue-600
  doc.text("Vendor Payment Management Report", 14, 20);

  // Metadata
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);
  doc.text("Company: TransactionTracker Inc.", 14, 26);
  doc.text(`Generated: ${new Date().toLocaleString()} | Prepared By: System Manager`, 14, 31);

  // Logo Placeholder
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.8);
  doc.rect(pw - 45, 14, 31, 14);
  doc.setFontSize(8);
  doc.setTextColor(37, 99, 235);
  doc.text("COMPANY LOGO", pw - 41, 22);

  // Divider
  doc.setDrawColor(229, 231, 235);
  doc.line(14, 35, pw - 14, 35);

  // Applied Filters
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.setFont("helvetica", "bold");
  doc.text("Applied Filter Conditions:", 14, 41);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);

  const filterList = [
    `From Date: ${filters.fromDate || "Any"}`,
    `To Date: ${filters.toDate || "Any"}`,
    `Vendors select: ${filters.vendorNames ? filters.vendorNames.join(", ") : "All"}`,
    `Payment Modes: ${filters.paymentModes ? filters.paymentModes.join(", ") : "All"}`,
    `Amount Min: ${filters.minAmount || "Any"}   |   Amount Max: ${filters.maxAmount || "Any"}`,
    `Status: ${filters.status || "All"}`,
    `Search query: ${filters.searchText || "None"}`
  ];

  doc.text(filterList.slice(0, 4).join("   |   "), 14, 46);
  doc.text(filterList.slice(4).join("   |   "), 14, 51);

  // Summary Metrics boxes
  const summary = calculatePaymentSummary(credits);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 24, 39);
  doc.text("Payments Summary Grid:", 14, 59);

  const metrics = [
    { label: "Total Payments", val: String(summary.totalPayments) },
    { label: "Total Paid", val: formatCurrency(summary.totalAmount) },
    { label: "Unique Vendors", val: String(summary.uniqueVendors) },
    { label: "Avg Payment", val: formatCurrency(summary.averagePayment) },
    { label: "Highest Payment", val: formatCurrency(summary.highestPayment) },
    { label: "Lowest Payment", val: formatCurrency(summary.lowestPayment) },
    { label: "Median Payment", val: formatCurrency(summary.medianPayment) }
  ];

  const colWidth = (pw - 28) / metrics.length;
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

  // Table mapping with column visibility
  const visible = options.visibleColumns || { date: true, vendor: true, paymentMode: true, referenceNo: true, status: true, total: true };

  const allCols = [
    { key: "date", label: "Payment Date" },
    { key: "vendor", label: "Vendor Name" },
    { key: "paymentMode", label: "Payment Mode" },
    { key: "referenceNo", label: "Reference No" },
    { key: "status", label: "Status" },
    { key: "total", label: "Amount Paid" }
  ];

  const activeCols = allCols.filter(col => visible[col.key] !== false);
  const headCols = activeCols.map(c => c.label);

  const rows = credits.map(c => {
    return activeCols.map(col => {
      switch (col.key) {
        case "date": return formatDate(c.paymentDate);
        case "vendor": return c.vendorId?.name || "—";
        case "paymentMode": return c.paymentMode || "—";
        case "referenceNo": return c.referenceNo || "—";
        case "status": return c.status || "COMPLETED";
        case "total": return formatCurrency(c.totalPaidAmount);
        default: return "—";
      }
    });
  });

  const currencyCols = [];
  activeCols.forEach((col, idx) => {
    if (col.key === "total") {
      currencyCols.push(idx);
    }
  });

  const footRow = activeCols.map(col => {
    if (col.key === "date") return "Total Sum";
    if (col.key === "total") return formatCurrency(summary.totalAmount);
    return "";
  });

  autoTable(doc, {
    startY: 84,
    head: [headCols],
    body: rows,
    foot: [footRow],
    theme: "striped",
    headStyles: { fillColor: [37, 99, 235] },
    footStyles: { fillColor: [243, 244, 246], textColor: [17, 24, 39], fontStyle: "bold" },
    styles: { fontSize: 7.5 },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (currencyCols.includes(data.column.index)) {
        data.cell.styles.halign = "right";
      }
    }
  });

  // Footer, prepared by, watermarks
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    // Watermark
    doc.saveGraphicsState();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(26);
    doc.setTextColor(245, 245, 245);
    doc.text("TRANSACTION TRACKER REPORT", pw / 2, ph / 2, {
      align: "center",
      angle: 45
    });
    doc.restoreGraphicsState();

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(`Page ${i} of ${totalPages}`, 14, ph - 10);
    doc.text("Prepared by: System Manager", pw - 14 - 45, ph - 10);
  }

  const pdfFilename = getExportFilename(filters, "pdf");
  doc.save(pdfFilename);
};

// 9. Generate and download Excel Workbook with multiple sheets
export const exportPaymentsToExcel = (credits, filters) => {
  if (!credits) return;

  const summary = calculatePaymentSummary(credits);

  // Sheet 1: Summary Sheet
  const summaryData = [
    { Metric: "Total Payments Count", Value: toNumber(summary.totalPayments) },
    { Metric: "Total Amount Paid", Value: toNumber(summary.totalAmount) },
    { Metric: "Average Payment", Value: toNumber(summary.averagePayment) },
    { Metric: "Median Payment", Value: toNumber(summary.medianPayment) },
    { Metric: "Highest Payment Amount", Value: toNumber(summary.highestPayment) },
    { Metric: "Lowest Payment Amount", Value: toNumber(summary.lowestPayment) },
    { Metric: "Total Unique Vendors Paid", Value: toNumber(summary.uniqueVendors) },
    { Metric: "Most Frequently Paid Vendor", Value: summary.mostFrequentlyPaidVendor },
    { Metric: "Most Used Payment Mode", Value: summary.mostUsedPaymentMode },
    { Metric: "Today's Payments Sum", Value: toNumber(summary.todayPayments) },
    { Metric: "This Month's Payments Sum", Value: toNumber(summary.thisMonthPayments) }
  ];

  // Sheet 2: Payments Sheet
  const paymentsData = credits.map(c => ({
    "Payment Date": formatDate(c.paymentDate),
    "Vendor Name": c.vendorId?.name || "—",
    "Payment Mode": c.paymentMode || "—",
    "Reference Number": c.referenceNo || "—",
    "Status": c.status || "COMPLETED",
    "Amount Paid": toNumber(c.totalPaidAmount)
  }));

  // Sheet 3: Applied Filters Sheet
  const filtersData = [
    { Filter: "From Date", Value: filters.fromDate || "Any" },
    { Filter: "To Date", Value: filters.toDate || "Any" },
    { Filter: "Selected Vendors", Value: filters.vendorNames ? filters.vendorNames.join(", ") : "All" },
    { Filter: "Payment Modes", Value: filters.paymentModes ? filters.paymentModes.join(", ") : "All" },
    { Filter: "Minimum Amount", Value: filters.minAmount || "Any" },
    { Filter: "Maximum Amount", Value: filters.maxAmount || "Any" },
    { Filter: "Payment Status", Value: filters.status || "All" },
    { Filter: "Search Text Query", Value: filters.searchText || "None" }
  ];

  // Sheet 4: Charts Summary Sheet
  const monthlyMap = {};
  credits.forEach(c => {
    if (!c.paymentDate) return;
    const month = c.paymentDate.split("T")[0].substring(0, 7);
    monthlyMap[month] = (monthlyMap[month] || 0) + Number(c.totalPaidAmount || 0);
  });
  const monthlyChartData = Object.entries(monthlyMap).map(([m, sum]) => ({
    "Interval / Month": m,
    "Payment Amount": toNumber(sum)
  }));

  const vendorMap = {};
  credits.forEach(c => {
    if (c.vendorId?.name) {
      vendorMap[c.vendorId.name] = (vendorMap[c.vendorId.name] || 0) + Number(c.totalPaidAmount || 0);
    }
  });
  const vendorChartData = Object.entries(vendorMap).map(([v, sum]) => ({
    "Vendor Name": v,
    "Payment Amount": toNumber(sum)
  }));

  const ws1 = XLSX.utils.json_to_sheet(summaryData);
  const ws2 = XLSX.utils.json_to_sheet(paymentsData);
  const ws3 = XLSX.utils.json_to_sheet(filtersData);
  const ws4 = XLSX.utils.json_to_sheet(monthlyChartData);
  XLSX.utils.sheet_add_json(ws4, vendorChartData, { origin: "D1" });

  // Format cells
  formatExcelCells(ws1, true);
  formatExcelCells(ws2, false);
  formatExcelCells(ws3, true);
  formatExcelCells(ws4, false);

  // Auto-size columns ws1-ws3
  const autoWidth = (ws, data, keys) => {
    ws["!cols"] = keys.map(key => {
      let maxLength = String(key).length;
      data.forEach(row => {
        const rawVal = row[key];
        const valStr = rawVal !== undefined && rawVal !== null ? String(rawVal) : "";
        let valLength = valStr.length;
        if (typeof rawVal === "number") {
          const isCurrency = 
            key.toLowerCase().includes("total") ||
            key.toLowerCase().includes("paid") ||
            key.toLowerCase().includes("amount") ||
            key.toLowerCase().includes("average") ||
            key.toLowerCase().includes("median") ||
            key.toLowerCase().includes("highest") ||
            key.toLowerCase().includes("lowest") ||
            (row.Metric && (
              row.Metric.toLowerCase().includes("total") ||
              row.Metric.toLowerCase().includes("paid") ||
              row.Metric.toLowerCase().includes("amount") ||
              row.Metric.toLowerCase().includes("average") ||
              row.Metric.toLowerCase().includes("median") ||
              row.Metric.toLowerCase().includes("highest") ||
              row.Metric.toLowerCase().includes("lowest") ||
              row.Metric.toLowerCase().includes("sum")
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
  autoWidth(ws2, paymentsData, ["Payment Date", "Vendor Name", "Payment Mode", "Reference Number", "Status", "Amount Paid"]);
  autoWidth(ws3, filtersData, ["Filter", "Value"]);

  const ws4Cols = [
    { wch: 15 },
    { wch: 22 },
    { wch: 5 },
    { wch: 25 },
    { wch: 22 }
  ];
  ws4["!cols"] = ws4Cols;

  ws1["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws2["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws3["!views"] = [{ state: "frozen", ySplit: 1 }];
  ws4["!views"] = [{ state: "frozen", ySplit: 1 }];

  const bold = { font: { bold: true } };
  ["A1", "B1"].forEach(c => {
    if (ws1[c]) ws1[c].s = bold;
    if (ws3[c]) ws3[c].s = bold;
  });
  ["A1", "B1", "C1", "D1", "E1", "F1"].forEach(c => {
    if (ws2[c]) ws2[c].s = bold;
  });
  ["A1", "B1", "D1", "E1"].forEach(c => {
    if (ws4[c]) ws4[c].s = bold;
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ws1, "Summary Sheet");
  XLSX.utils.book_append_sheet(workbook, ws2, "Payments Sheet");
  XLSX.utils.book_append_sheet(workbook, ws3, "Applied Filters Sheet");
  XLSX.utils.book_append_sheet(workbook, ws4, "Charts Summary Sheet");

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });

  const excelFilename = getExportFilename(filters, "xlsx");
  saveAs(dataBlob, excelFilename);
};

// 10. CSV Export
export const exportPaymentsCSV = (credits, options = {}) => {
  if (!credits) return;

  const visible = options.visibleColumns || { date: true, vendor: true, paymentMode: true, referenceNo: true, status: true, total: true };

  const allCols = [
    { key: "date", label: "Payment Date" },
    { key: "vendor", label: "Vendor Name" },
    { key: "paymentMode", label: "Payment Mode" },
    { key: "referenceNo", label: "Reference Number" },
    { key: "status", label: "Status" },
    { key: "total", label: "Amount Paid" }
  ];

  const activeCols = allCols.filter(col => visible[col.key] !== false);
  const headers = activeCols.map(c => `"${c.label.replace(/"/g, '""')}"`).join(",");

  const rows = credits.map(c => {
    return activeCols.map(col => {
      let val = "";
      switch (col.key) {
        case "date": val = formatDate(c.paymentDate); break;
        case "vendor": val = c.vendorId?.name || "—"; break;
        case "paymentMode": val = c.paymentMode || "—"; break;
        case "referenceNo": val = c.referenceNo || "—"; break;
        case "status": val = c.status || "COMPLETED"; break;
        case "total": val = toNumber(c.totalPaidAmount); break;
      }
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(",");
  });

  const csvContent = [headers, ...rows].join("\n");
  const dataBlob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });

  const dateStr = new Date().toISOString().split("T")[0];
  saveAs(dataBlob, `Payments_Export_${dateStr}.csv`);
};
