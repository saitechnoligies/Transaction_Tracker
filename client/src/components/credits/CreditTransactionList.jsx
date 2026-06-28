import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

import {
  exportPaymentsToPDF,
  exportPaymentsToExcel,
  exportPaymentsCSV,
  formatCurrency,
  formatDate,
  filterPayments,
  calculatePaymentSummary,
  calculateAnalytics,
  sortPayments,
  getDateShortcutRange,
} from "../../utils/exportPayments";

import DateShortcutBar from "./DateShortcutBar";
import PaymentFilters from "./PaymentFilters";
import PaymentSummaryCards from "./PaymentSummaryCards";
import PaymentAnalytics from "./PaymentAnalytics";
import PaymentTable from "./PaymentTable";
import Pagination from "./Pagination";
import ExportButtons from "./ExportButtons";

function CreditTransactionList() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Dark Mode
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("payment_darkMode") === "true";
  });

  // Views switch: 'TABLE' or 'ANALYTICS'
  const [view, setView] = useState("TABLE");

  // Active applied filters
  const [filters, setFilters] = useState(() => {
    const saved = localStorage.getItem("credit_filters");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          fromDate: parsed.fromDate || "",
          toDate: parsed.toDate || "",
          vendorIds: parsed.vendorIds || [],
          paymentModes: parsed.paymentModes || [],
          minAmount: parsed.minAmount || "",
          maxAmount: parsed.maxAmount || "",
          status: parsed.status || "All",
          referenceNo: parsed.referenceNo || "",
          transactionId: parsed.transactionId || "",
          receiptNo: parsed.receiptNo || "",
          searchText: parsed.searchText || "",
        };
      } catch (e) {}
    }
    return {
      fromDate: "",
      toDate: "",
      vendorIds: [],
      paymentModes: [],
      minAmount: "",
      maxAmount: "",
      status: "All",
      referenceNo: "",
      transactionId: "",
      receiptNo: "",
      searchText: "",
    };
  });

  // Temporary Filters State for Inputs
  const [tempFilters, setTempFilters] = useState({ ...filters });

  // Debounced search text state
  const [searchVal, setSearchVal] = useState(tempFilters.searchText || "");

  // Sorting
  const [sortKey, setSortKey] = useState("paymentDate");
  const [sortDirection, setSortDirection] = useState("desc");

  // Columns toggles
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    vendor: true,
    paymentMode: true,
    referenceNo: true,
    status: true,
    total: true,
  });

  // Row selections
  const [selectedRows, setSelectedRows] = useState([]);

  // Export scope: 'FILTERED' | 'SELECTED' | 'ALL'
  const [exportScope, setExportScope] = useState("FILTERED");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  /* ---------------- Fetch Credits ---------------- */

  const loadCredits = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/transaction/credit");
      setCredits(res.data || []);
    } catch (err) {
      console.error("Failed to load credit transactions:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCredits();
  }, [loadCredits]);

  /* ---------------- Cache Caching ---------------- */

  useEffect(() => {
    localStorage.setItem("payment_darkMode", darkMode ? "true" : "false");
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("credit_filters", JSON.stringify(filters));
  }, [filters]);

  /* ---------------- Debounce Search Text ---------------- */

  useEffect(() => {
    const timer = setTimeout(() => {
      setTempFilters((prev) => ({ ...prev, searchText: searchVal }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchVal]);

  /* ---------------- Dropdown Lists ---------------- */

  const uniqueVendors = useMemo(() => {
    const map = new Map();
    credits.forEach((c) => {
      if (c.vendorId && c.vendorId._id) {
        map.set(c.vendorId._id, c.vendorId.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [credits]);

  const vendorOptions = useMemo(() => {
    return uniqueVendors.map((v) => ({ value: v.id, label: v.name }));
  }, [uniqueVendors]);

  const paymentModeOptions = useMemo(
    () => [
      { value: "Cash", label: "Cash" },
      { value: "Bank", label: "Bank" },
      { value: "UPI", label: "UPI" },
      { value: "Cheque", label: "Cheque" },
      { value: "Other", label: "Other" },
    ],
    [],
  );

  /* ---------------- Filter & Sorting calculations ---------------- */

  const filteredCredits = useMemo(() => {
    return filterPayments(credits, filters);
  }, [credits, filters]);

  const summary = useMemo(() => {
    return calculatePaymentSummary(filteredCredits);
  }, [filteredCredits]);

  const sortedCredits = useMemo(() => {
    return sortPayments(filteredCredits, sortKey, sortDirection);
  }, [filteredCredits, sortKey, sortDirection]);

  // Insights analytics panel
  const analyticsInsights = useMemo(() => {
    return calculateAnalytics(filteredCredits);
  }, [filteredCredits]);

  // Paginated list
  const paginatedCredits = useMemo(() => {
    if (limit === "All") return sortedCredits;
    const startIndex = (page - 1) * limit;
    return sortedCredits.slice(startIndex, startIndex + Number(limit));
  }, [sortedCredits, page, limit]);

  const totalPages = useMemo(() => {
    if (limit === "All") return 1;
    return Math.ceil(sortedCredits.length / limit);
  }, [sortedCredits.length, limit]);

  // Reset page when limits or filters change
  useEffect(() => {
    setPage(1);
  }, [filters, limit, view]);

  /* ---------------- Handlers ---------------- */

  const handleDelete = useCallback(async (c) => {
    const confirmDelete = window.confirm(
      `Delete this payment for ${c.vendorId?.name || "vendor"}?`,
    );
    if (!confirmDelete) return;

    try {
      await axiosInstance.delete(`/transaction/credit/${c._id}`);
      setCredits((prev) => prev.filter((item) => item._id !== c._id));
      setSelectedRows((prev) => prev.filter((rowId) => rowId !== c._id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment");
    }
  }, []);

  const handleReceipt = useCallback(async (id) => {
    try {
      const { data } = await axiosInstance.get(
        `/transaction/credit/${id}/receipt`,
        { responseType: "blob" },
      );
      const pdfUrl = URL.createObjectURL(data);
      const newTab = window.open(pdfUrl, "_blank");
      if (!newTab) {
        alert("Please allow pop-ups to view the receipt.");
      }
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
    } catch (err) {
      console.error(err);
      alert("Unable to open receipt.");
    }
  }, []);

  const isInstantCheck = useCallback((c) => c.isInstant === true, []);

  const handleApplyFilters = () => {
    setFilters(tempFilters);
  };

  const handleResetFilters = () => {
    const defaults = {
      fromDate: "",
      toDate: "",
      vendorIds: [],
      paymentModes: [],
      minAmount: "",
      maxAmount: "",
      status: "All",
      referenceNo: "",
      transactionId: "",
      receiptNo: "",
      searchText: "",
    };
    setFilters(defaults);
    setTempFilters(defaults);
    setSearchVal("");
  };

  const handleRemoveChip = (key) => {
    let val = "";
    if (key === "vendorIds" || key === "paymentModes") {
      val = [];
    } else if (key === "status") {
      val = "All";
    }
    setFilters((prev) => ({ ...prev, [key]: val }));
    setTempFilters((prev) => ({ ...prev, [key]: val }));
    if (key === "searchText") setSearchVal("");
  };

  const handleDateShortcut = (shortcut) => {
    const range = getDateShortcutRange(shortcut);
    setTempFilters((prev) => ({
      ...prev,
      fromDate: range.from,
      toDate: range.to,
    }));
  };

  const handleClearDates = () => {
    setTempFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }));
  };

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const toggleColumnVisibility = (col) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [col]: !prev[col],
    }));
  };

  /* ---------------- Exports & Scope mappings ---------------- */

  const getExportData = () => {
    if (exportScope === "SELECTED") {
      return credits.filter((c) => selectedRows.includes(c._id));
    }
    if (exportScope === "ALL") {
      return credits;
    }
    return sortedCredits;
  };

  const activeFiltersForExport = useMemo(() => {
    return {
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      vendorNames:
        filters.vendorIds.length > 0
          ? filters.vendorIds
              .map((id) => uniqueVendors.find((v) => v.id === id)?.name)
              .filter(Boolean)
          : ["All"],
      paymentModes:
        filters.paymentModes.length > 0 ? filters.paymentModes : ["All"],
      minAmount: filters.minAmount,
      maxAmount: filters.maxAmount,
      status: filters.status,
      searchText: filters.searchText,
    };
  }, [filters, uniqueVendors]);

  const handleExportPDF = () => {
    const data = getExportData();
    if (data.length === 0) {
      alert("No data available to export.");
      return;
    }
    exportPaymentsToPDF(data, activeFiltersForExport, { visibleColumns });
  };

  const handleExportExcel = () => {
    const data = getExportData();
    if (data.length === 0) {
      alert("No data available to export.");
      return;
    }
    exportPaymentsToExcel(data, activeFiltersForExport);
  };

  const handleExportCSV = () => {
    const data = getExportData();
    if (data.length === 0) {
      alert("No data available to export.");
      return;
    }
    exportPaymentsCSV(data, { visibleColumns });
  };

  /* ---------------- Printing Report ---------------- */

  const handlePrint = () => {
    const data = getExportData();
    if (data.length === 0) {
      alert("No data available to print.");
      return;
    }
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printStyles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #111827; }
      h1 { font-size: 24px; color: #2563eb; margin-bottom: 5px; }
      h2 { font-size: 14px; color: #4b5563; margin-bottom: 20px; }
      table { border-collapse: collapse; width: 100%; margin-top: 15px; }
      th, td { border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-size: 11px; }
      th { background-color: #f9fafb; font-weight: 600; }
      .text-right { text-align: right; }
      .font-bold { font-weight: bold; }
    `;

    const tableRows = data
      .map(
        (c) => `
      <tr>
        <td>${formatDate(c.paymentDate)}</td>
        <td><strong>${c.vendorId?.name || "—"}</strong></td>
        <td>${c.paymentMode || "—"}</td>
        <td>${c.referenceNo || "—"}</td>
        <td>${c.status || "COMPLETED"}</td>
        <td class="text-right font-bold">${formatCurrency(c.totalPaidAmount)}</td>
      </tr>
    `,
      )
      .join("");

    const totalSum = data.reduce(
      (sum, c) => sum + Number(c.totalPaidAmount || 0),
      0,
    );

    printWindow.document.write(`
      <html>
        <head>
          <title>Payments Print Report</title>
          <style>${printStyles}</style>
        </head>
        <body>
          <h1>Vendor Payments Report</h1>
          <h2>Generated: ${new Date().toLocaleString()} | Total Records: ${data.length}</h2>
          <table>
            <thead>
              <tr>
                <th>Payment Date</th>
                <th>Vendor</th>
                <th>Payment Mode</th>
                <th>Reference No</th>
                <th>Status</th>
                <th class="text-right">Amount Paid</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
            <tfoot>
              <tr class="font-bold bg-gray-50">
                <td colspan="5">Total Sum</td>
                <td class="text-right">${formatCurrency(totalSum)}</td>
              </tr>
            </tfoot>
          </table>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  /* ---------------- Bulk Actions ---------------- */

  const handleBulkDelete = async () => {
    const selectedCredits = credits.filter((c) => selectedRows.includes(c._id));
    const instantRows = selectedCredits.filter((c) => c.isInstant);
    if (instantRows.length > 0) {
      alert(
        `Cannot bulk delete payments: ${instantRows.length} selected row(s) were created from instant transactions.`,
      );
      return;
    }
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${selectedRows.length} selected payments?`,
    );
    if (!confirmDelete) return;

    setLoading(true);
    try {
      await Promise.all(
        selectedRows.map((id) =>
          axiosInstance.delete(`/transaction/credit/${id}`),
        ),
      );
      setCredits((prev) => prev.filter((c) => !selectedRows.includes(c._id)));
      setSelectedRows([]);
      alert("Selected payments deleted successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to delete some selected payments");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkPrint = () => {
    handlePrint();
  };

  const handleBulkPDF = () => {
    handleExportPDF();
  };

  /* ---------------- Active Chips ---------------- */

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.fromDate)
      chips.push({
        key: "fromDate",
        label: `From: ${formatDate(filters.fromDate)}`,
      });
    if (filters.toDate)
      chips.push({ key: "toDate", label: `To: ${formatDate(filters.toDate)}` });
    if (filters.vendorIds.length > 0) {
      chips.push({
        key: "vendorIds",
        label: `Vendors: ${filters.vendorIds.length} selected`,
      });
    }
    if (filters.paymentModes.length > 0) {
      chips.push({
        key: "paymentModes",
        label: `Modes: ${filters.paymentModes.join(", ")}`,
      });
    }
    if (filters.minAmount)
      chips.push({
        key: "minAmount",
        label: `Min: ${formatCurrency(filters.minAmount)}`,
      });
    if (filters.maxAmount)
      chips.push({
        key: "maxAmount",
        label: `Max: ${formatCurrency(filters.maxAmount)}`,
      });
    if (filters.status && filters.status !== "All")
      chips.push({ key: "status", label: `Status: ${filters.status}` });
    if (filters.referenceNo)
      chips.push({ key: "referenceNo", label: `Ref: ${filters.referenceNo}` });
    if (filters.transactionId)
      chips.push({
        key: "transactionId",
        label: `Tx ID: ${filters.transactionId}`,
      });
    if (filters.searchText)
      chips.push({
        key: "searchText",
        label: `Search: "${filters.searchText}"`,
      });
    return chips;
  }, [filters]);

  return (
    <div
      className={`${darkMode ? "dark" : ""} min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-300 p-4 sm:p-6`}
    >
      <div className="bg-white dark:bg-gray-900 max-w-7xl mx-auto rounded-2xl shadow-xl border border-gray-150 dark:border-gray-800 p-4 sm:p-6 space-y-8 transition-colors">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 dark:border-gray-800 pb-5 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
              Vendor Payment Dashboard
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Analyze payment distributions, export invoices, and manage vendor
              payables
            </p>
          </div>

          <div className="flex items-center space-x-3 self-end sm:self-auto">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-xl border border-gray-305 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-sm font-semibold cursor-pointer"
              title="Toggle Dark Mode"
            >
              {darkMode ? "☀️ Light" : "🌙 Dark"}
            </button>
            <button
              onClick={() => navigate("/transactions/credit")}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition font-bold shadow-md cursor-pointer select-none"
            >
              + Add Payment
            </button>
          </div>
        </div>

        {/* Search input Box */}
        <div className="flex flex-col space-y-1.5 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border dark:border-gray-800">
          <label className="text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            Debounced search query
          </label>
          <input
            type="text"
            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg p-2.5 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm h-11 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search payments by name, mode, remarks, reference no, date..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>

        {/* Date Shortcut Chips */}
        <DateShortcutBar
          onShortcutSelect={handleDateShortcut}
          onClearDates={handleClearDates}
        />
        {/* Collapsible Filter Panel */}
        <PaymentFilters
          tempFilters={tempFilters}
          setTempFilters={setTempFilters}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
          vendorOptions={vendorOptions}
          paymentModeOptions={paymentModeOptions}
        />

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-blue-50/30 dark:bg-blue-950/10 border border-blue-100/50 dark:border-blue-900/30 p-3 rounded-xl">
            <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider mr-1">
              Active Filter Conditions:
            </span>
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="flex items-center space-x-1 px-3 py-1 text-xs rounded-full bg-blue-100 dark:bg-blue-950 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-300 font-semibold"
              >
                <span>{chip.label}</span>
                <button
                  onClick={() => handleRemoveChip(chip.key)}
                  className="hover:text-red-500 font-bold focus:outline-none transition-colors ml-1 w-4 h-4 rounded-full hover:bg-red-50 dark:hover:bg-red-950 flex items-center justify-center cursor-pointer"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Summary Metric Dashboard Grid */}
        <PaymentSummaryCards summary={summary} />

        {/* Tab switch navigation */}
        <div className="flex gap-2 border-b border-gray-200 dark:border-gray-800 pb-px">
          <button
            onClick={() => setView("TABLE")}
            className={`px-5 py-3 font-bold text-sm border-b-2 transition-all -mb-px select-none cursor-pointer ${
              view === "TABLE"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-extrabold"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            Payments Database Grid
          </button>
          <button
            onClick={() => setView("ANALYTICS")}
            className={`px-5 py-3 font-bold text-sm border-b-2 transition-all -mb-px select-none cursor-pointer ${
              view === "ANALYTICS"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-extrabold"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300"
            }`}
          >
            Visual Analytics Tab
          </button>
        </div>

        {/* Main Tab Render Body */}
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700"
              >
                <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/4 mb-3"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-1/3"></div>
              </div>
            ))}
          </div>
        ) : filteredCredits.length === 0 ? (
          <div className="text-center p-16 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl space-y-2">
            <span className="text-4xl block">🔍</span>
            <p className="font-bold text-gray-800 dark:text-gray-200 text-lg">
              No records found matching filters
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
              Try modifying date shortcuts, search keywords, or preset dropdowns
              to locate specific payments.
            </p>
          </div>
        ) : (
          <>
            {view === "TABLE" && (
              <div className="space-y-5 animate-fadeIn">
                {/* Export controls toolbar */}
                <ExportButtons
                  onExportPDF={handleExportPDF}
                  onExportExcel={handleExportExcel}
                  onExportCSV={handleExportCSV}
                  onPrint={handlePrint}
                  visibleColumns={visibleColumns}
                  onToggleColumn={toggleColumnVisibility}
                  hasSelected={selectedRows.length > 0}
                  exportScope={exportScope}
                  setExportScope={setExportScope}
                  disabled={sortedCredits.length === 0}
                />

                {/* Database Table layout */}
                <PaymentTable
                  credits={paginatedCredits}
                  summary={summary}
                  sortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                  visibleColumns={visibleColumns}
                  selectedRows={selectedRows}
                  setSelectedRows={setSelectedRows}
                  onView={(id) => navigate(`/transactions/credit/${id}`)}
                  onEdit={(c) => navigate(`/transactions/credit/edit/${c._id}`)}
                  onReceipt={handleReceipt}
                  onDelete={handleDelete}
                  isInstantCheck={isInstantCheck}
                />

                {/* Pagination */}
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={sortedCredits.length}
                  onPageChange={setPage}
                  limit={limit}
                  onLimitChange={setLimit}
                />
              </div>
            )}

            {view === "ANALYTICS" && (
              <div className="animate-fadeIn">
                <PaymentAnalytics
                  credits={filteredCredits}
                  insights={analyticsInsights}
                  darkMode={darkMode}
                />
              </div>
            )}
          </>
        )}

        {/* Floating/Sticky Bulk Actions Bar */}
        {selectedRows.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-blue-600 dark:bg-blue-800 text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center justify-between space-x-6 z-50 animate-slideUp border border-blue-400/30 dark:border-blue-900 w-[90%] max-w-xl">
            <div className="flex items-center space-x-2">
              <span className="flex h-3 w-3 rounded-full bg-green-400 animate-pulse" />
              <p className="text-xs sm:text-sm font-bold truncate">
                {selectedRows.length} payment(s) selected
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBulkPDF}
                className="bg-white/20 hover:bg-white/30 text-white font-bold rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer"
                title="Combine selected into single PDF report"
              >
                Combined PDF
              </button>
              <button
                type="button"
                onClick={handleBulkPrint}
                className="bg-white/20 hover:bg-white/30 text-white font-bold rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer"
                title="Print selected list"
              >
                Print Selected
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="bg-red-500 hover:bg-red-650 text-white font-bold rounded-lg px-2.5 py-1.5 text-xs transition cursor-pointer"
                title="Delete selected entries"
              >
                Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedRows([])}
                className="text-white hover:underline text-xs font-bold pl-1 cursor-pointer select-none"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CreditTransactionList;
