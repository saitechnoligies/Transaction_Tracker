import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import {
  exportTransactionsToPDF,
  exportTransactionsToExcel,
  exportTransactionsToCSV,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  filterTransactions,
  calculateTransactionSummary,
  sortTransactions,
  getDateShortcutRange,
} from "../../utils/exportDebits";

function DebitTransactionList() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // 1. Initialize filters from localStorage if present
  const [filters, setFilters] = useState(() => {
    const saved = localStorage.getItem("debit_filters");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return {
      fromDate: "",
      toDate: "",
      vendorId: "",
      tenderId: "",
      paymentStatus: "All",
      searchText: "",
    };
  });

  // Save filters to localStorage
  useEffect(() => {
    localStorage.setItem("debit_filters", JSON.stringify(filters));
  }, [filters]);

  // Sorting state
  const [sortKey, setSortKey] = useState("transactionDate");
  const [sortDirection, setSortDirection] = useState("desc");

  // Searchable Vendor & Work dropdown state
  const [vendorDropdownOpen, setVendorDropdownOpen] = useState(false);
  const [vendorSearchText, setVendorSearchText] = useState("");

  const [workDropdownOpen, setWorkDropdownOpen] = useState(false);
  const [workSearchText, setWorkSearchText] = useState("");

  // Column Visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    items: true,
    vendor: true,
    work: true,
    status: false,
    grandTotal: true,
    paidAmount: false,
    balance: false,
  });
  const [colDropdownOpen, setColDropdownOpen] = useState(false);

  // Grouping by vendor option
  const [groupByVendor, setGroupByVendor] = useState(false);

  useEffect(() => {
    axiosInstance
      .get("/transaction/debit")
      .then((res) => setTransactions(res.data || []))
      .finally(() => setLoading(false));
  }, []);

  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (id) => {
    if (deletingId) return;

    const confirmDelete = window.confirm(
      "Delete this invoice?\n\nThis will reverse all payments.",
    );

    if (!confirmDelete) return;

    setDeletingId(id);

    try {
      await axiosInstance.delete(`/transaction/debit/${id}`);
      setTransactions((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  // Memoized unique vendors & works lists
  const uniqueVendors = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => {
      if (t.vendorId && t.vendorId._id) {
        map.set(t.vendorId._id, t.vendorId.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [transactions]);

  const uniqueWorks = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => {
      if (t.tenderId && t.tenderId._id) {
        map.set(t.tenderId._id, t.tenderId.workName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [transactions]);

  // Dropdown list filters matching search inputs
  const filteredDropdownVendors = useMemo(() => {
    return uniqueVendors.filter((v) =>
      v.name.toLowerCase().includes(vendorSearchText.toLowerCase()),
    );
  }, [uniqueVendors, vendorSearchText]);

  const filteredDropdownWorks = useMemo(() => {
    return uniqueWorks.filter((w) =>
      w.name.toLowerCase().includes(workSearchText.toLowerCase()),
    );
  }, [uniqueWorks, workSearchText]);

  // Memoized transactions matching filter conditions
  const filteredTransactions = useMemo(() => {
    return filterTransactions(transactions, filters);
  }, [transactions, filters]);

  // Memoized summaries and metrics
  const summary = useMemo(() => {
    return calculateTransactionSummary(filteredTransactions);
  }, [filteredTransactions]);

  // Memoized sorted transactions
  const sortedTransactions = useMemo(() => {
    return sortTransactions(filteredTransactions, sortKey, sortDirection);
  }, [filteredTransactions, sortKey, sortDirection]);

  // Export properties containing details of selected items
  const activeFiltersForExport = useMemo(() => {
    return {
      ...filters,
      vendorName: filters.vendorId
        ? uniqueVendors.find((v) => v.id === filters.vendorId)?.name || ""
        : "All",
      workName: filters.tenderId
        ? uniqueWorks.find((w) => w.id === filters.tenderId)?.name || ""
        : "All",
    };
  }, [filters, uniqueVendors, uniqueWorks]);

  // Date Shortcut click handler
  const handleDateShortcut = (shortcut) => {
    const range = getDateShortcutRange(shortcut);
    setFilters((prev) => ({
      ...prev,
      fromDate: range.from,
      toDate: range.to,
    }));
  };

  // Clear filters handler
  const handleClearFilters = () => {
    setFilters({
      fromDate: "",
      toDate: "",
      vendorId: "",
      tenderId: "",
      paymentStatus: "All",
      searchText: "",
    });
  };

  // Dynamic Column visibility toggler
  const toggleColumnVisibility = (key) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Sort state modifier
  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const renderSortIcon = (key) => {
    if (sortKey !== key) return " ↕";
    return sortDirection === "asc" ? " ▲" : " ▼";
  };

  // Active filter chips computation
  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.fromDate) {
      chips.push({ key: "fromDate", label: `From: ${filters.fromDate}` });
    }
    if (filters.toDate) {
      chips.push({ key: "toDate", label: `To: ${filters.toDate}` });
    }
    if (filters.vendorId) {
      const name =
        uniqueVendors.find((v) => v.id === filters.vendorId)?.name || "Vendor";
      chips.push({ key: "vendorId", label: `Vendor: ${name}` });
    }
    if (filters.tenderId) {
      const name =
        uniqueWorks.find((w) => w.id === filters.tenderId)?.name || "Work";
      chips.push({ key: "tenderId", label: `Work: ${name}` });
    }
    if (filters.paymentStatus && filters.paymentStatus !== "All") {
      chips.push({
        key: "paymentStatus",
        label: `Status: ${filters.paymentStatus}`,
      });
    }
    if (filters.searchText) {
      chips.push({ key: "searchText", label: `Search: ${filters.searchText}` });
    }
    return chips;
  }, [filters, uniqueVendors, uniqueWorks]);

  const handleRemoveChip = (key) => {
    setFilters((prev) => ({
      ...prev,
      [key]: key === "paymentStatus" ? "All" : "",
    }));
  };

  // Print function
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow pop-ups to print the report.");
      return;
    }

    const html = `
      <html>
        <head>
          <title>Debit Transactions Report</title>
          <style>
            body { font-family: sans-serif; color: #1f2937; padding: 20px; }
            h1 { color: #2563eb; margin-bottom: 5px; }
            .meta { color: #4b5563; font-size: 12px; margin-bottom: 20px; }
            .filters { font-size: 11px; background: #f3f4f6; padding: 10px; border-radius: 8px; margin-bottom: 20px; }
            .metrics { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 20px; }
            .metric-card { flex: 1; min-width: 120px; border: 1px solid #e5e7eb; padding: 10px; border-radius: 8px; background: #fafafa; }
            .metric-card p { font-size: 10px; color: #6b7280; margin: 0; text-transform: uppercase; }
            .metric-card h3 { font-size: 15px; margin: 5px 0 0 0; color: #111827; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
            th { background-color: #f3f4f6; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .status { font-weight: bold; }
            .status-PAID { color: #15803d; }
            .status-PARTIALLY_PAID { color: #a16207; }
            .status-UNPAID { color: #b91c1c; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <h1>Debit Transactions Report</h1>
              <div class="meta">
                Company: TransactionTracker Inc. | Generated: ${new Date().toLocaleString()}
              </div>
            </div>
            <div style="border: 2px solid #2563eb; padding: 5px 10px; font-size: 10px; color: #2563eb; font-weight: bold;">
              LOGO PLACEHOLDER
            </div>
          </div>

          <div class="filters">
            <strong>Applied Filters:</strong><br/>
            From Date: ${activeFiltersForExport.fromDate || "Any"} | 
            To Date: ${activeFiltersForExport.toDate || "Any"} | 
            Vendor: ${activeFiltersForExport.vendorName} | 
            Work: ${activeFiltersForExport.workName} | 
            Status: ${activeFiltersForExport.paymentStatus} | 
            Search: ${activeFiltersForExport.searchText || "None"}
          </div>

          <div class="metrics">
            <div class="metric-card">
              <p>Total Trans</p>
              <h3>${summary.totalTransactions}</h3>
            </div>
            <div class="metric-card">
              <p>Total Purchase</p>
              <h3>${formatCurrency(summary.totalPurchaseAmount)}</h3>
            </div>
            <div class="metric-card">
              <p>Total Paid</p>
              <h3>${formatCurrency(summary.paidAmount)}</h3>
            </div>
            <div class="metric-card">
              <p>Outstanding</p>
              <h3>${formatCurrency(summary.outstandingBalance)}</h3>
            </div>
            <div class="metric-card">
              <p>Avg Value</p>
              <h3>${formatCurrency(summary.averageValue)}</h3>
            </div>
            <div class="metric-card">
              <p>Highest</p>
              <h3>${formatCurrency(summary.highestValue)}</h3>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                ${visibleColumns.date ? "<th>Date</th>" : ""}
                ${visibleColumns.items ? "<th>Item(s)</th>" : ""}
                ${visibleColumns.vendor ? "<th>Vendor</th>" : ""}
                ${visibleColumns.work ? "<th>Work</th>" : ""}
                ${visibleColumns.status ? '<th class="text-center">Status</th>' : ""}
                ${visibleColumns.grandTotal ? '<th class="text-right">Total</th>' : ""}
                ${visibleColumns.paidAmount ? '<th class="text-right">Paid</th>' : ""}
                ${visibleColumns.balance ? '<th class="text-right">Balance</th>' : ""}
              </tr>
            </thead>
            <tbody>
              ${sortedTransactions
                .map(
                  (t) => `
                <tr>
                  ${visibleColumns.date ? `<td>${formatDate(t.transactionDate)}</td>` : ""}
                  ${visibleColumns.items ? `<td>${t.items?.map((it) => it.itemName).join(", ") || "—"}</td>` : ""}
                  ${visibleColumns.vendor ? `<td>${t.vendorId?.name || "—"}</td>` : ""}
                  ${visibleColumns.work ? `<td>${t.tenderId?.workName || "General Expense"}</td>` : ""}
                  ${visibleColumns.status ? `<td class="text-center"><span class="status status-${t.paymentStatus}">${t.paymentStatus || "—"}</span></td>` : ""}
                  ${visibleColumns.grandTotal ? `<td class="text-right">${formatCurrency(t.grandTotal)}</td>` : ""}
                  ${visibleColumns.paidAmount ? `<td class="text-right">${formatCurrency(t.paidAmount)}</td>` : ""}
                  ${visibleColumns.balance ? `<td class="text-right">${formatCurrency(Math.max(t.grandTotal - (t.paidAmount || 0), 0))}</td>` : ""}
                </tr>
              `,
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr style="font-weight: bold; background: #fafafa;">
                <td colspan="${(visibleColumns.date ? 1 : 0) + (visibleColumns.items ? 1 : 0) + (visibleColumns.vendor ? 1 : 0) + (visibleColumns.work ? 1 : 0) + (visibleColumns.status ? 1 : 0) - 1}">Totals</td>
                ${visibleColumns.grandTotal ? `<td class="text-right">${formatCurrency(summary.totalPurchaseAmount)}</td>` : ""}
                ${visibleColumns.paidAmount ? `<td class="text-right">${formatCurrency(summary.paidAmount)}</td>` : ""}
                ${visibleColumns.balance ? `<td class="text-right">${formatCurrency(summary.outstandingBalance)}</td>` : ""}
              </tr>
            </tfoot>
          </table>

          <div style="margin-top: 30px; font-size: 10px; color: #6b7280; display: flex; justify-content: space-between;">
            <span>Prepared By: System</span>
            <span>Watermark: Generated by Inventory Management System</span>
          </div>

          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              }
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Debit Transactions
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              All recorded debit purchases and expenses
            </p>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap gap-2 items-center w-full md:w-auto">
            {/* Column Visibility Selector dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                onClick={() => setColDropdownOpen(!colDropdownOpen)}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-sm font-medium cursor-pointer"
              >
                Columns ⚙
              </button>
              {colDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setColDropdownOpen(false)}
                  ></div>
                  <div className="absolute z-50 right-0 mt-1 w-52 bg-white border border-gray-300 rounded-lg shadow-lg p-3 space-y-2">
                    <p className="text-xs font-semibold text-gray-500 border-b pb-1">
                      Show/Hide Columns
                    </p>
                    {Object.keys(visibleColumns).map((colKey) => (
                      <label
                        key={colKey}
                        className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[colKey]}
                          onChange={() => toggleColumnVisibility(colKey)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="capitalize">
                          {colKey
                            .replace("grandTotal", "total")
                            .replace("paidAmount", "paid")}
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Group By Vendor Option Toggle */}
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={groupByVendor}
                onChange={(e) => setGroupByVendor(e.target.checked)}
                className="rounded text-blue-600"
              />
              <span>Group PDF by Vendor</span>
            </label>

            {/* Print button */}
            <button
              onClick={handlePrint}
              disabled={sortedTransactions.length === 0}
              title={
                sortedTransactions.length === 0
                  ? "No transaction data available to print."
                  : "Print Report"
              }
              className="w-full sm:w-auto px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Print 🖨
            </button>

            {/* CSV export */}
            <button
              onClick={() =>
                exportTransactionsToCSV(sortedTransactions, {
                  visibleColumns,
                  filters: activeFiltersForExport,
                })
              }
              disabled={sortedTransactions.length === 0}
              title={
                sortedTransactions.length === 0
                  ? "No transaction data available to export."
                  : "Download CSV"
              }
              className="w-full sm:w-auto px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              CSV 📄
            </button>

            {/* PDF export */}
            <button
              onClick={() =>
                exportTransactionsToPDF(
                  sortedTransactions,
                  activeFiltersForExport,
                  { visibleColumns, groupByVendor },
                )
              }
              disabled={sortedTransactions.length === 0}
              title={
                sortedTransactions.length === 0
                  ? "No transaction data available to export."
                  : "Download PDF Report"
              }
              className="w-full sm:w-auto px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              PDF 📥
            </button>

            {/* Excel export */}
            <button
              onClick={() =>
                exportTransactionsToExcel(
                  sortedTransactions,
                  activeFiltersForExport,
                  { visibleColumns },
                )
              }
              disabled={sortedTransactions.length === 0}
              title={
                sortedTransactions.length === 0
                  ? "No transaction data available to export."
                  : "Download Excel Report"
              }
              className="w-full sm:w-auto px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Excel 📊
            </button>

            <Link
              to="/transactions/debit/new"
              className="w-full sm:w-auto text-center px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm transition"
            >
              + Add Debit
            </Link>
          </div>
        </div>

        {/* Date Shortcuts */}
        <div className="flex flex-wrap gap-2 text-xs py-1.5 border-b border-gray-100 items-center">
          <span className="text-gray-500 font-semibold mr-1">Quick Dates:</span>
          {[
            { key: "today", label: "Today" },
            { key: "yesterday", label: "Yesterday" },
            { key: "thisWeek", label: "This Week" },
            { key: "lastWeek", label: "Last Week" },
            { key: "thisMonth", label: "This Month" },
            { key: "lastMonth", label: "Last Month" },
            { key: "last3Months", label: "Last 3 Months" },
            { key: "thisFinancialYear", label: "This Financial Year" },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => handleDateShortcut(item.key)}
              className="px-2.5 py-1 bg-gray-100 hover:bg-blue-50 hover:text-blue-600 rounded-full border border-gray-200 transition font-medium cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() =>
              setFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }))
            }
            className="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-full border border-red-100 transition font-medium cursor-pointer"
          >
            Clear Dates
          </button>
        </div>

        {/* Filters Form Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
          {/* From Date */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, fromDate: e.target.value }))
              }
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, toDate: e.target.value }))
              }
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Searchable Vendor Dropdown */}
          <div className="relative">
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Vendor
            </label>
            <div
              onClick={() => setVendorDropdownOpen(!vendorDropdownOpen)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs cursor-pointer flex justify-between items-center select-none"
            >
              <span className="truncate">
                {filters.vendorId
                  ? uniqueVendors.find((v) => v.id === filters.vendorId)
                      ?.name || "Select Vendor"
                  : "All Vendors"}
              </span>
              <span className="text-gray-400 text-xs">▼</span>
            </div>

            {vendorDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setVendorDropdownOpen(false)}
                ></div>
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg p-2 space-y-2 max-w-xs">
                  <input
                    type="text"
                    placeholder="Search vendor..."
                    value={vendorSearchText}
                    onChange={(e) => setVendorSearchText(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <div className="max-h-40 overflow-y-auto divide-y">
                    <div
                      onClick={() => {
                        setFilters((prev) => ({ ...prev, vendorId: "" }));
                        setVendorDropdownOpen(false);
                        setVendorSearchText("");
                      }}
                      className="px-2 py-1.5 text-xs hover:bg-blue-50 cursor-pointer"
                    >
                      All Vendors
                    </div>
                    {filteredDropdownVendors.map((v) => (
                      <div
                        key={v.id}
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, vendorId: v.id }));
                          setVendorDropdownOpen(false);
                          setVendorSearchText("");
                        }}
                        className="px-2 py-1.5 text-xs hover:bg-blue-50 cursor-pointer truncate"
                      >
                        {v.name}
                      </div>
                    ))}
                    {filteredDropdownVendors.length === 0 && (
                      <div className="px-2 py-1.5 text-xs text-gray-400">
                        No vendors found
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Searchable Work Dropdown */}
          <div className="relative">
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Work / Tender
            </label>
            <div
              onClick={() => setWorkDropdownOpen(!workDropdownOpen)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs cursor-pointer flex justify-between items-center select-none"
            >
              <span className="truncate">
                {filters.tenderId
                  ? uniqueWorks.find((w) => w.id === filters.tenderId)?.name ||
                    "Select Work"
                  : "All Works"}
              </span>
              <span className="text-gray-400 text-xs">▼</span>
            </div>

            {workDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setWorkDropdownOpen(false)}
                ></div>
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg p-2 space-y-2 max-w-xs">
                  <input
                    type="text"
                    placeholder="Search work..."
                    value={workSearchText}
                    onChange={(e) => setWorkSearchText(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <div className="max-h-40 overflow-y-auto divide-y">
                    <div
                      onClick={() => {
                        setFilters((prev) => ({ ...prev, tenderId: "" }));
                        setWorkDropdownOpen(false);
                        setWorkSearchText("");
                      }}
                      className="px-2 py-1.5 text-xs hover:bg-blue-50 cursor-pointer"
                    >
                      All Works
                    </div>
                    {filteredDropdownWorks.map((w) => (
                      <div
                        key={w.id}
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, tenderId: w.id }));
                          setWorkDropdownOpen(false);
                          setWorkSearchText("");
                        }}
                        className="px-2 py-1.5 text-xs hover:bg-blue-50 cursor-pointer truncate"
                      >
                        {w.name}
                      </div>
                    ))}
                    {filteredDropdownWorks.length === 0 && (
                      <div className="px-2 py-1.5 text-xs text-gray-400">
                        No works found
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Payment Status dropdown */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Status
            </label>
            <select
              value={filters.paymentStatus}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  paymentStatus: e.target.value,
                }))
              }
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="PAID">Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>

          {/* Search Box / Reset */}
          <div className="flex flex-col justify-end">
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Search text
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search name/item/tender..."
                value={filters.searchText}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    searchText: e.target.value,
                  }))
                }
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleClearFilters}
                className="bg-gray-200 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-300 transition text-xs font-medium cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Active Chips Row */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap gap-2 text-xs py-1 items-center">
            <span className="text-gray-500 font-semibold">Active Filters:</span>
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100 font-medium"
              >
                {chip.label}
                <button
                  onClick={() => handleRemoveChip(chip.key)}
                  className="hover:text-red-500 font-bold ml-1 cursor-pointer focus:outline-none"
                >
                  ×
                </button>
              </span>
            ))}
            <button
              onClick={handleClearFilters}
              className="text-blue-600 hover:text-blue-800 hover:underline font-semibold ml-1 cursor-pointer"
            >
              Reset All
            </button>
          </div>
        )}

        {/* Summary Dashboard Grid */}
        <div className="flex overflow-x-auto pb-3 gap-4 snap-x md:grid md:grid-cols-4 lg:grid-cols-8 md:gap-4">
          {/* Card 1: Total Transactions */}
          <div className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2">
            <p className="text-[10px] text-blue-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Total Transactions
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-blue-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {summary.totalTransactions}
            </h3>
          </div>
          {/* Card 2: Purchase Amount */}
          <div 
            className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2"
            title={formatCurrency(summary.totalPurchaseAmount)}
          >
            <p className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Purchase Amount
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-emerald-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {formatCompactCurrency(summary.totalPurchaseAmount)}
            </h3>
          </div>
          {/* Card 3: Paid Amount */}
          <div 
            className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2"
            title={formatCurrency(summary.paidAmount)}
          >
            <p className="text-[10px] text-green-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Paid Amount
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-green-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {formatCompactCurrency(summary.paidAmount)}
            </h3>
          </div>
          {/* Card 4: Outstanding Balance */}
          <div 
            className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-rose-50 to-red-50 border border-rose-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2"
            title={formatCurrency(summary.outstandingBalance)}
          >
            <p className="text-[10px] text-rose-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Outstanding Bal
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-rose-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {formatCompactCurrency(summary.outstandingBalance)}
            </h3>
          </div>
          {/* Card 5: Average Value */}
          <div 
            className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2"
            title={formatCurrency(summary.averageValue)}
          >
            <p className="text-[10px] text-amber-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Avg Trans Value
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-amber-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {formatCompactCurrency(summary.averageValue)}
            </h3>
          </div>
          {/* Card 6: Highest Transaction */}
          <div 
            className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-orange-50 to-red-50 border border-orange-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2"
            title={formatCurrency(summary.highestValue)}
          >
            <p className="text-[10px] text-orange-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Highest Trans
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-orange-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {formatCompactCurrency(summary.highestValue)}
            </h3>
          </div>
          {/* Card 7: Unique Vendors */}
          <div className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2">
            <p className="text-[10px] text-purple-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Unique Vendors
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-purple-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {summary.uniqueVendors}
            </h3>
          </div>
          {/* Card 8: Unique Works */}
          <div className="min-w-[140px] min-h-[90px] flex-shrink-0 bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-100 rounded-xl p-3.5 shadow-sm snap-start flex flex-col justify-between gap-2">
            <p className="text-[10px] text-teal-600 font-semibold uppercase tracking-wider whitespace-normal break-words">
              Unique Works
            </p>
            <h3 className="text-base sm:text-lg md:text-xl font-extrabold text-teal-900 font-mono overflow-wrap-anywhere whitespace-normal break-words leading-none text-right w-full">
              {summary.uniqueWorks}
            </h3>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-50 p-4 rounded-xl border">
                <div className="h-4 bg-gray-300 rounded w-1/3 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && sortedTransactions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No debit transactions found matching filters.
          </div>
        )}

        {/* Data list view */}
        {!loading && sortedTransactions.length > 0 && (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {sortedTransactions.map((t) => {
                const paid = t.paidAmount || 0;
                const balance = Math.max(t.grandTotal - paid, 0);

                return (
                  <div
                    key={t._id}
                    className="border rounded-xl p-4 bg-gray-50 shadow-sm"
                  >
                    <div className="flex justify-between items-start">
                      <h2 className="font-semibold wrap-break-word">
                        {t.items?.length > 0 ? (
                          <>
                            {t.items[0].itemName}
                            {t.items.length > 1 && (
                              <span className="text-xs text-gray-400">
                                {" "}
                                + {t.items.length - 1} more
                              </span>
                            )}
                          </>
                        ) : (
                          "No Items"
                        )}
                      </h2>

                      <StatusPill status={t.paymentStatus} />
                    </div>

                    <p className="text-xs text-gray-500 mt-1">
                      {formatDate(t.transactionDate)}
                    </p>

                    <p className="text-sm mt-2">
                      Vendor: {t.vendorId?.name || "N/A"}
                    </p>

                    <p className="text-sm">
                      Work: {t.tenderId?.workName || "General Expense"}
                    </p>

                    <p className="mt-3 text-sm font-semibold text-gray-800">
                      Total: {formatCurrency(t.grandTotal)}
                    </p>
                    <p className="text-xs text-gray-500">
                      Paid: {formatCurrency(t.paidAmount)} | Bal:{" "}
                      {formatCurrency(balance)}
                    </p>

                    <div className="mt-3 flex gap-3 justify-end">
                      <Link
                        to={`/transactions/debit/${t._id}`}
                        className="text-blue-600 text-sm font-medium cursor-pointer"
                      >
                        View
                      </Link>

                      <button
                        onClick={() => {
                          if (t.isInstant) {
                            alert("Instant transactions cannot be edited");
                            return;
                          }
                          navigate(`/transactions/debit/edit/${t._id}`);
                        }}
                        disabled={t.isInstant}
                        className={`text-sm font-medium ${
                          t.isInstant
                            ? "text-gray-400 cursor-not-allowed"
                            : "text-yellow-600 cursor-pointer"
                        }`}
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(t._id)}
                        className="text-red-600 text-sm font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 🖥 Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border rounded-xl overflow-hidden text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    {visibleColumns.date && (
                      <th
                        className="p-3 text-left cursor-pointer hover:bg-gray-200 transition select-none font-semibold"
                        onClick={() => handleSort("transactionDate")}
                      >
                        Date{renderSortIcon("transactionDate")}
                      </th>
                    )}
                    {visibleColumns.items && (
                      <th className="p-3 text-left font-semibold">Items</th>
                    )}
                    {visibleColumns.vendor && (
                      <th
                        className="p-3 text-left cursor-pointer hover:bg-gray-200 transition select-none font-semibold"
                        onClick={() => handleSort("vendor")}
                      >
                        Vendor{renderSortIcon("vendor")}
                      </th>
                    )}
                    {visibleColumns.work && (
                      <th
                        className="p-3 text-left cursor-pointer hover:bg-gray-200 transition select-none font-semibold"
                        onClick={() => handleSort("work")}
                      >
                        Work{renderSortIcon("work")}
                      </th>
                    )}
                    {visibleColumns.status && (
                      <th
                        className="p-3 text-center cursor-pointer hover:bg-gray-200 transition select-none font-semibold"
                        onClick={() => handleSort("paymentStatus")}
                      >
                        Status{renderSortIcon("paymentStatus")}
                      </th>
                    )}
                    {visibleColumns.grandTotal && (
                      <th
                        className="p-3 text-right cursor-pointer hover:bg-gray-200 transition select-none font-semibold min-w-[140px]"
                        onClick={() => handleSort("grandTotal")}
                      >
                        Total{renderSortIcon("grandTotal")}
                      </th>
                    )}
                    {visibleColumns.paidAmount && (
                      <th className="p-3 text-right font-semibold min-w-[140px]">Paid</th>
                    )}
                    {visibleColumns.balance && (
                      <th className="p-3 text-right font-semibold min-w-[140px]">Balance</th>
                    )}
                    <th className="p-3 text-center font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {sortedTransactions.map((t, idx) => {
                    const paid = t.paidAmount || 0;
                    const balance = Math.max(t.grandTotal - paid, 0);

                    return (
                      <tr
                        key={t._id}
                        className={`hover:bg-blue-50/50 transition ${
                          idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                        }`}
                      >
                        {visibleColumns.date && (
                          <td className="p-3 whitespace-nowrap text-gray-600">
                            {formatDate(t.transactionDate)}
                          </td>
                        )}

                        {visibleColumns.items && (
                          <td className="p-3 font-medium text-gray-800 wrap-break-word">
                            {t.items?.length > 0 ? (
                              <>
                                {t.items[0].itemName}
                                {t.items.length > 1 && (
                                  <span className="text-xs text-gray-400">
                                    {" "}
                                    + {t.items.length - 1} more
                                  </span>
                                )}
                              </>
                            ) : (
                              "No Items"
                            )}
                          </td>
                        )}

                        {visibleColumns.vendor && (
                          <td className="p-3 text-gray-600 wrap-break-word">
                            {t.vendorId?.name || "Vendor not available"}
                          </td>
                        )}

                        {visibleColumns.work && (
                          <td className="p-3 text-gray-600 wrap-break-word">
                            {t.tenderId?.workName || "General Expense"}
                          </td>
                        )}

                        {visibleColumns.status && (
                          <td className="p-3 text-center">
                            <StatusPill status={t.paymentStatus} />
                          </td>
                        )}

                        {visibleColumns.grandTotal && (
                          <td className="p-3 text-right font-semibold text-gray-800 font-mono tabular-nums whitespace-nowrap min-w-[140px]">
                            {formatCurrency(t.grandTotal)}
                          </td>
                        )}

                        {visibleColumns.paidAmount && (
                          <td className="p-3 text-right text-gray-600 font-mono tabular-nums whitespace-nowrap min-w-[140px]">
                            {formatCurrency(t.paidAmount)}
                          </td>
                        )}

                        {visibleColumns.balance && (
                          <td
                            className={`p-3 text-right font-semibold font-mono tabular-nums whitespace-nowrap min-w-[140px] ${
                              balance > 0 ? "text-red-600" : "text-green-600"
                            }`}
                          >
                            {formatCurrency(balance)}
                          </td>
                        )}

                        <td className="p-3 text-center space-x-2 whitespace-nowrap">
                          <Link
                            to={`/transactions/debit/${t._id}`}
                            className="text-blue-600 hover:underline cursor-pointer font-medium"
                          >
                            View
                          </Link>

                          <button
                            onClick={() => {
                              if (t.isInstant) {
                                alert("Instant transactions cannot be edited");
                                return;
                              }
                              navigate(`/transactions/debit/edit/${t._id}`);
                            }}
                            disabled={t.isInstant}
                            className={`transition font-medium ${
                              t.isInstant
                                ? "text-gray-400 cursor-not-allowed"
                                : "text-yellow-600 hover:underline cursor-pointer"
                            }`}
                            title={
                              t.isInstant
                                ? "Instant transactions cannot be edited"
                                : "Edit"
                            }
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(t._id)}
                            className="text-red-600 hover:underline cursor-pointer font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                <tfoot className="bg-gray-50 border-t font-semibold">
                  <tr>
                    <td
                      className="p-3 text-gray-500"
                      colSpan={
                        (visibleColumns.date ? 1 : 0) +
                        (visibleColumns.items ? 1 : 0) +
                        (visibleColumns.vendor ? 1 : 0) +
                        (visibleColumns.work ? 1 : 0) +
                        (visibleColumns.status ? 1 : 0) -
                        1
                      }
                    >
                      Totals
                    </td>
                    {visibleColumns.grandTotal && (
                      <td className="p-3 text-right text-gray-800 text-base">
                        {formatCurrency(summary.totalPurchaseAmount)}
                      </td>
                    )}
                    {visibleColumns.paidAmount && (
                      <td className="p-3 text-right text-emerald-800 text-base">
                        {formatCurrency(summary.paidAmount)}
                      </td>
                    )}
                    {visibleColumns.balance && (
                      <td className="p-3 text-right text-red-800 text-base">
                        {formatCurrency(summary.outstandingBalance)}
                      </td>
                    )}
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- UI Helpers ---------------- */

const StatusPill = ({ status }) => {
  const styles = {
    UNPAID: "bg-red-100 text-red-700 border border-red-200",
    PARTIALLY_PAID: "bg-yellow-100 text-yellow-700 border border-yellow-200",
    PAID: "bg-green-100 text-green-700 border border-green-200",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold text-center whitespace-nowrap ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "UNKNOWN"}
    </span>
  );
};

export default DebitTransactionList;
