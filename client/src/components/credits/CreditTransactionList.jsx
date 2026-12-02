import { useEffect, useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { BarChart3, FileText, Plus, Printer, Search, Table2, Trash2, Wallet, X } from "lucide-react";
import toast from "react-hot-toast";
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

import PaymentFilters from "./PaymentFilters";
import PaymentSummaryCards from "./PaymentSummaryCards";
import PaymentAnalytics from "./PaymentAnalytics";
import PaymentTable from "./PaymentTable";
import Pagination from "./Pagination";
import useTheme from "../../hooks/useTheme";
import { esc } from "../../utils/format";
import { EmptyState, PageHeader, TableSkeleton } from "../ui";
import { ColumnsMenu, DateShortcuts, ExportMenu, FilterChips } from "../report";

function CreditTransactionList() {
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);

  const { isDark } = useTheme();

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
      } catch {
        /* ignore bad saved filters */
      }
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
    status: false, // every payment is COMPLETED today; available under Columns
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
    localStorage.setItem("credit_filters", JSON.stringify(filters));
  }, [filters]);

  /* ---------------- Debounce Search Text ---------------- */

  useEffect(() => {
    const timer = setTimeout(() => {
      // Search applies immediately (no Apply click needed)
      setTempFilters((prev) => ({ ...prev, searchText: searchVal }));
      setFilters((prev) => (prev.searchText === searchVal ? prev : { ...prev, searchText: searchVal }));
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
      toast.error("Failed to delete payment");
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
        toast.error("Please allow pop-ups to view the receipt.");
      }
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
    } catch (err) {
      console.error(err);
      toast.error("Unable to open receipt.");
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
    setTempFilters((prev) => ({ ...prev, fromDate: range.from, toDate: range.to }));
    setFilters((prev) => ({ ...prev, fromDate: range.from, toDate: range.to }));
  };

  const handleClearDates = () => {
    setTempFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }));
    setFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }));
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

  // `scope` lets the bulk-action bar force "SELECTED" regardless of the dropdown.
  const getExportData = (scope = exportScope) => {
    if (scope === "SELECTED") {
      return credits.filter((c) => selectedRows.includes(c._id));
    }
    if (scope === "ALL") {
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

  const handleExportPDF = (scope) => {
    const data = getExportData(typeof scope === "string" ? scope : undefined);
    if (data.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    exportPaymentsToPDF(data, activeFiltersForExport, { visibleColumns });
  };

  const handleExportExcel = () => {
    const data = getExportData();
    if (data.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    exportPaymentsToExcel(data, activeFiltersForExport);
  };

  const handleExportCSV = () => {
    const data = getExportData();
    if (data.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    exportPaymentsCSV(data, { visibleColumns });
  };

  /* ---------------- Printing Report ---------------- */

  const handlePrint = (scope) => {
    const data = getExportData(typeof scope === "string" ? scope : undefined);
    if (data.length === 0) {
      toast.error("No data available to print.");
      return;
    }
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printStyles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #111827; }
      h1 { font-size: 18px; margin: 0 0 4px; }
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
        <td><strong>${esc(c.vendorId?.name || "—")}</strong></td>
        <td>${esc(c.paymentMode || "—")}</td>
        <td>${esc(c.referenceNo || "—")}</td>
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
          <h1>Vendor payments</h1>
          <h2>Transaction Tracker · Generated ${new Date().toLocaleString("en-IN")} · ${data.length} records</h2>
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
      toast.error(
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
      toast.success("Selected payments deleted");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete some selected payments");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkPrint = () => {
    handlePrint("SELECTED");
  };

  const handleBulkPDF = () => {
    handleExportPDF("SELECTED");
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

  const COLUMN_LABELS = {
    date: "Date",
    vendor: "Vendor",
    paymentMode: "Mode",
    referenceNo: "Reference",
    status: "Status",
    total: "Amount",
  };

  const hasAnyPayments = credits.length > 0;

  return (
    <div className="page">
      <PageHeader
        title="Payments"
        description="Money paid to vendors, matched to their oldest unpaid debits"
        actions={
          <>
            <ExportMenu
              disabled={loading || !hasAnyPayments}
              onPDF={handleExportPDF}
              onExcel={handleExportExcel}
              onCSV={handleExportCSV}
              onPrint={handlePrint}
            >
              <label className="block text-xs text-gray-500 dark:text-gray-400">
                Export
                <select value={exportScope} onChange={(e) => setExportScope(e.target.value)} className="input mt-1 py-1 text-xs">
                  <option value="FILTERED">Filtered payments</option>
                  {selectedRows.length > 0 && <option value="SELECTED">Selected rows ({selectedRows.length})</option>}
                  <option value="ALL">All payments</option>
                </select>
              </label>
            </ExportMenu>
            <Link to="/transactions/credit" className="btn btn-primary">
              <Plus className="h-4 w-4" /> Record payment
            </Link>
          </>
        }
      />

      <PaymentSummaryCards summary={summary} />

      {/* Quick filters */}
      <div className="card card-body space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              className="input pl-9"
              placeholder="Search vendor, mode, reference, notes…"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
            />
          </div>
          <DateShortcuts
            onSelect={handleDateShortcut}
            onClear={handleClearDates}
            hasDates={!!(filters.fromDate || filters.toDate)}
            shortcuts={[
              ["today", "Today"],
              ["last7Days", "Last 7 days"],
              ["thisMonth", "This month"],
              ["lastMonth", "Last month"],
              ["thisQuarter", "This quarter"],
              ["thisFinancialYear", "This FY"],
            ]}
          />
        </div>
        <FilterChips chips={activeChips} onRemove={handleRemoveChip} onClearAll={handleResetFilters} />
      </div>

      <PaymentFilters
        tempFilters={tempFilters}
        setTempFilters={setTempFilters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        vendorOptions={vendorOptions}
        paymentModeOptions={paymentModeOptions}
      />

      {/* Results */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
          <div className="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-gray-700">
            {[
              ["TABLE", "Table", Table2],
              ["ANALYTICS", "Analytics", BarChart3],
            ].map(([key, label, icon]) => {
              const Icon = icon;
              return (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === key
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
              );
            })}
          </div>
          {view === "TABLE" && (
            <div className="hidden md:block">
              <ColumnsMenu columns={COLUMN_LABELS} visible={visibleColumns} onToggle={toggleColumnVisibility} />
            </div>
          )}
        </div>

        {loading ? (
          <TableSkeleton />
        ) : filteredCredits.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={hasAnyPayments ? "No payments match these filters" : "No payments yet"}
            description={hasAnyPayments ? "Change or clear the filters." : "Record a payment to a vendor to see it here."}
            action={
              hasAnyPayments ? (
                <button onClick={handleResetFilters} className="btn btn-secondary">
                  Clear filters
                </button>
              ) : (
                <Link to="/transactions/credit" className="btn btn-primary">
                  <Plus className="h-4 w-4" /> Record payment
                </Link>
              )
            }
          />
        ) : view === "TABLE" ? (
          <>
            <PaymentTable
              credits={paginatedCredits}
              summary={summary}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={toggleSort}
              visibleColumns={visibleColumns}
              selectedRows={selectedRows}
              setSelectedRows={setSelectedRows}
              onReceipt={handleReceipt}
              onDelete={handleDelete}
              isInstantCheck={isInstantCheck}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={sortedCredits.length}
              onPageChange={setPage}
              limit={limit}
              onLimitChange={setLimit}
            />
          </>
        ) : (
          <div className="bg-gray-50 p-4 sm:p-5 dark:bg-gray-950/40">
            <PaymentAnalytics credits={filteredCredits} insights={analyticsInsights} darkMode={isDark} />
          </div>
        )}
      </div>

      {/* Bulk actions */}
      {selectedRows.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex w-[92%] max-w-xl -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-xl dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{selectedRows.length} selected</p>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleBulkPDF} className="btn btn-secondary btn-sm" title="Export selected as one PDF">
              <FileText className="h-3.5 w-3.5" /> PDF
            </button>
            <button type="button" onClick={handleBulkPrint} className="btn btn-secondary btn-sm">
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button type="button" onClick={handleBulkDelete} className="btn btn-danger btn-sm">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
            <button type="button" onClick={() => setSelectedRows([])} className="icon-btn" aria-label="Clear selection">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CreditTransactionList;
