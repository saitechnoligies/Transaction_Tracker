import React, { useEffect, useState, useMemo, useCallback } from "react";
import axiosInstance from "../apis/axiosInstance";
import { ArrowDown, ArrowUp, ArrowUpDown, BarChart3, BookOpen } from "lucide-react";
import { Amount, EmptyState, PageHeader, StatCard, TableSkeleton } from "./ui";
import { ColumnsMenu, DateShortcuts, ExportMenu, Field, FilterChips } from "./report";
import SearchableDropdown from "./credits/SearchableDropdown";
import {
  formatCurrency,
  formatDate,
  filterLedger,
  calculateLedgerSummary,
  sortLedger,
  groupLedger,
  getDateShortcutRange,
  exportLedgerPDF,
  exportLedgerExcel,
  exportLedgerCSV,
} from "../utils/exportLedger";

// Recharts imports
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";

function VendorLedger() {
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState(() => {
    return localStorage.getItem("ledger_vendorId") || "";
  });
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters State
  const [filters, setFilters] = useState(() => {
    const saved = localStorage.getItem("ledger_filters");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return {
      fromDate: "",
      toDate: "",
      entryType: "ALL",
      searchText: "",
    };
  });

  // Save filters & vendorId to localStorage
  useEffect(() => {
    localStorage.setItem("ledger_filters", JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    localStorage.setItem("ledger_vendorId", vendorId);
  }, [vendorId]);

  const [isAllVendors, setIsAllVendors] = useState(false);
  const [, setSummary] = useState({
    totalPayable: 0,
    totalPaid: 0,
    outstandingBalance: 0,
  });

  // UI state
  const [showCharts, setShowCharts] = useState(true);

  // Toggle dark mode persistence

  // Sorting
  const [sortKey, setSortKey] = useState("date");
  const [sortDirection, setSortDirection] = useState("desc");

  // Grouping
  const [groupBy, setGroupBy] = useState("none");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState("25");

  // Export scope selection
  const [exportScope, setExportScope] = useState("filtered");

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    type: true,
    details: true,
    work: true,
    debit: true,
    credit: true,
    balance: true,
    vendor: true,
    phone: true,
    payable: true,
    paid: true,
    outstanding: true,
  });

  /* ---------------- Load Contacts ---------------- */
  useEffect(() => {
    axiosInstance.get("/contact").then((res) => {
      setVendors(res.data || []);
    });
  }, []);

  /* ---------------- Load Ledger API ---------------- */
  const loadLedger = useCallback(async () => {
    if (!vendorId) return;

    try {
      setLoading(true);
      const params = {};
      if (filters.fromDate) params.from = filters.fromDate;
      if (filters.toDate) params.to = filters.toDate;

      if (vendorId === "ALL") {
        const res = await axiosInstance.get("/ledger/vendors");
        setIsAllVendors(true);
        setLedger(res.data.vendors || []);
        setSummary({
          totalPayable: Number(res.data.summary.totalPayable || 0),
          totalPaid: Number(res.data.summary.totalPaid || 0),
          outstandingBalance: Number(res.data.summary.outstandingBalance || 0),
        });
      } else {
        const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`, {
          params,
        });
        setIsAllVendors(false);
        setLedger(res.data.ledger || []);
        setSummary({
          totalPayable: Number(res.data.summary.totalPayable || 0),
          totalPaid: Number(res.data.summary.totalPaid || 0),
          outstandingBalance: Number(res.data.summary.outstandingBalance || 0),
        });
      }
      setPage(1); // Reset page on query reload
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [vendorId, filters.fromDate, filters.toDate]);

  // Fetch when vendor changes or initial load
  useEffect(() => {
    if (vendorId) {
      loadLedger();
    } else {
      setLedger([]);
    }
  }, [vendorId, loadLedger]);

  /* ---------------- Derived and Memoized lists ---------------- */

  // Filtered Ledger list
  const filteredLedger = useMemo(() => {
    return filterLedger(ledger, filters, isAllVendors);
  }, [ledger, filters, isAllVendors]);

  // Rich Ledger Summaries
  const richSummary = useMemo(() => {
    return calculateLedgerSummary(filteredLedger, isAllVendors);
  }, [filteredLedger, isAllVendors]);

  // Sorted Ledger list
  const sortedLedger = useMemo(() => {
    const activeSortKey =
      isAllVendors && sortKey === "date" ? "vendor" : sortKey;
    return sortLedger(
      filteredLedger,
      activeSortKey,
      sortDirection,
      isAllVendors,
    );
  }, [filteredLedger, sortKey, sortDirection, isAllVendors]);

  // Grouped Ledger entries
  const groupedLedgerList = useMemo(() => {
    return groupLedger(sortedLedger, groupBy, isAllVendors);
  }, [sortedLedger, groupBy, isAllVendors]);

  // Paginated visible ledger
  const paginatedLedger = useMemo(() => {
    if (limit === "All" || groupBy !== "none") return sortedLedger;
    const numLimit = Number(limit);
    const start = (page - 1) * numLimit;
    return sortedLedger.slice(start, start + numLimit);
  }, [sortedLedger, page, limit, groupBy]);

  const totalPages = useMemo(() => {
    if (limit === "All" || groupBy !== "none") return 1;
    return Math.ceil(sortedLedger.length / Number(limit)) || 1;
  }, [sortedLedger, limit, groupBy]);

  // Export scope mapper
  const getExportDataset = () => {
    if (exportScope === "page") return paginatedLedger;
    if (exportScope === "entire") return ledger;
    return sortedLedger;
  };

  // Header active filters description object
  const activeFiltersForExport = useMemo(() => {
    let name = "All Vendors";
    if (vendorId !== "ALL" && vendorId) {
      name = vendors.find((v) => v._id === vendorId)?.name || "Vendor";
    } else if (!vendorId) {
      name = "None Selected";
    }
    return {
      ...filters,
      vendorName: name,
    };
  }, [filters, vendorId, vendors]);

  /* ---------------- Charts Data Prep ---------------- */

  const pieChartData = useMemo(() => {
    return [
      {
        name: "Payable (Debit)",
        value: richSummary.totalPayable,
        color: "#ef4444",
      },
      { name: "Paid (Credit)", value: richSummary.totalPaid, color: "#10b981" },
    ];
  }, [richSummary]);

  const topVendorsData = useMemo(() => {
    if (!isAllVendors) return [];
    return [...filteredLedger]
      .sort((a, b) => Number(b.totalPayable || 0) - Number(a.totalPayable || 0))
      .slice(0, 10)
      .map((v) => ({
        name: v.vendorName,
        Payable: Number(v.totalPayable || 0),
        Paid: Number(v.totalPaid || 0),
      }));
  }, [filteredLedger, isAllVendors]);

  const monthlySpendData = useMemo(() => {
    if (isAllVendors) return [];
    const monthly = {};
    filteredLedger.forEach((l) => {
      const d = new Date(l.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!monthly[key]) {
        monthly[key] = { month: key, Debit: 0, Credit: 0 };
      }
      monthly[key].Debit += Number(l.debit || 0);
      monthly[key].Credit += Number(l.credit || 0);
    });
    return Object.values(monthly).sort((a, b) =>
      a.month.localeCompare(b.month),
    );
  }, [filteredLedger, isAllVendors]);

  const balanceTrendData = useMemo(() => {
    if (isAllVendors) return [];
    return [...filteredLedger]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((l) => ({
        date: formatDate(l.date),
        Balance: Number(l.balance || 0),
      }));
  }, [filteredLedger, isAllVendors]);

  /* ---------------- UI Interactions ---------------- */

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.fromDate) {
      chips.push({
        key: "fromDate",
        label: `From: ${formatDate(filters.fromDate)}`,
      });
    }
    if (filters.toDate) {
      chips.push({ key: "toDate", label: `To: ${formatDate(filters.toDate)}` });
    }
    if (filters.entryType && filters.entryType !== "ALL") {
      chips.push({ key: "entryType", label: `Type: ${filters.entryType}` });
    }
    if (filters.searchText) {
      chips.push({ key: "searchText", label: `Search: ${filters.searchText}` });
    }
    if (vendorId && vendorId !== "") {
      const vName =
        vendorId === "ALL"
          ? "All Vendors"
          : vendors.find((v) => v._id === vendorId)?.name || "Vendor";
      chips.push({ key: "vendorId", label: `Vendor: ${vName}` });
    }
    return chips;
  }, [filters, vendorId, vendors]);

  const handleRemoveChip = (key) => {
    if (key === "vendorId") {
      setVendorId("");
    } else {
      setFilters((prev) => ({
        ...prev,
        [key]: key === "entryType" ? "ALL" : "",
      }));
    }
  };

  const toggleColumnVisibility = (column) => {
    setVisibleColumns((prev) => {
      const next = { ...prev, [column]: !prev[column] };
      const activeKeys = isAllVendors
        ? ["vendor", "phone", "payable", "paid", "outstanding", "credit"]
        : ["date", "type", "details", "work", "debit", "credit", "balance"];
      const visibleCount = activeKeys.filter((k) => next[k]).length;
      if (visibleCount === 0) {
        return prev;
      }
      return next;
    });
  };

  const handleClearFilters = () => {
    setFilters({
      fromDate: "",
      toDate: "",
      entryType: "ALL",
      searchText: "",
    });
    setVendorId("");
    setGroupBy("none");
    setSortKey("date");
    setSortDirection("desc");
    setPage(1);
    localStorage.removeItem("ledger_filters");
    localStorage.removeItem("ledger_vendorId");
  };

  const handleDateShortcut = (shortcut) => {
    const range = getDateShortcutRange(shortcut);
    setFilters((prev) => ({
      ...prev,
      fromDate: range.from,
      toDate: range.to,
    }));
  };

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const renderSortIcon = (key) => {
    const Icon = sortKey !== key ? ArrowUpDown : sortDirection === "asc" ? ArrowUp : ArrowDown;
    return <Icon className={`ml-1 inline h-3 w-3 align-[-1px] ${sortKey === key ? "" : "opacity-40"}`} />;
  };

  // Print Function
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow pop-ups to print the report.");
      return;
    }

    const colSpanCount =
      Object.values(visibleColumns).filter((v) => v).length + 1;

    const html = `
      <html>
        <head>
          <title>Vendor Ledger Report</title>
          <style>
            body { font-family: sans-serif; color: #1f2937; padding: 20px; }
            h1 { color: #2563eb; margin: 0 0 5px 0; }
            .meta { color: #4b5563; font-size: 11px; margin-bottom: 20px; }
            .filters { font-size: 11px; background: #f3f4f6; padding: 10px; border-radius: 8px; margin-bottom: 20px; }
            .metrics { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
            .metric-card { flex: 1; min-width: 100px; border: 1px solid #e5e7eb; padding: 8px; border-radius: 8px; background: #fafafa; }
            .metric-card p { font-size: 9px; color: #6b7280; margin: 0; text-transform: uppercase; }
            .metric-card h3 { font-size: 14px; margin: 4px 0 0 0; color: #111827; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
            th, td { border: 1px solid #e5e7eb; padding: 6px 8px; text-align: left; }
            th { background-color: #f3f4f6; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <h1>Vendor Ledger Report</h1>
              <div class="meta">
                Company: TransactionTracker Inc. | Generated: ${new Date().toLocaleString()}
              </div>
            </div>
            <div style="border: 2px solid #2563eb; padding: 4px 8px; font-size: 9px; color: #2563eb; font-weight: bold;">
              LOGO PLACEHOLDER
            </div>
          </div>

          <div class="filters">
            <strong>Applied Filters:</strong><br/>
            Vendor: ${activeFiltersForExport.vendorName} | 
            From Date: ${activeFiltersForExport.fromDate || "Any"} | 
            To Date: ${activeFiltersForExport.toDate || "Any"} | 
            Entry Type: ${activeFiltersForExport.entryType} | 
            Search: ${activeFiltersForExport.searchText || "None"}
          </div>

          <div class="metrics">
            <div class="metric-card">
              <p>Total Payable</p>
              <h3>${formatCurrency(richSummary.totalPayable)}</h3>
            </div>
            <div class="metric-card">
              <p>Total Paid</p>
              <h3>${formatCurrency(richSummary.totalPaid)}</h3>
            </div>
            <div class="metric-card">
              <p>Outstanding</p>
              <h3>${formatCurrency(richSummary.outstandingBalance)}</h3>
            </div>
            <div class="metric-card">
              <p>Credit Avail</p>
              <h3>${formatCurrency(richSummary.availableCredit)}</h3>
            </div>
            <div class="metric-card">
              <p>Net Balance</p>
              <h3>${formatCurrency(richSummary.netBalance)}</h3>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                ${
                  isAllVendors
                    ? `
                  ${visibleColumns.vendor ? "<th>Vendor</th>" : ""}
                  ${visibleColumns.phone ? "<th>Phone</th>" : ""}
                  ${visibleColumns.payable ? '<th class="text-right">Payable</th>' : ""}
                  ${visibleColumns.paid ? '<th class="text-right">Paid</th>' : ""}
                  ${visibleColumns.outstanding ? '<th class="text-right">Outstanding</th>' : ""}
                  ${visibleColumns.credit ? '<th class="text-right">Credit</th>' : ""}
                `
                    : `
                  ${visibleColumns.date ? "<th>Date</th>" : ""}
                  ${visibleColumns.type ? "<th>Type</th>" : ""}
                  ${visibleColumns.details ? "<th>Description</th>" : ""}
                  ${visibleColumns.work ? "<th>Work</th>" : ""}
                  ${visibleColumns.debit ? '<th class="text-right">Debit</th>' : ""}
                  ${visibleColumns.credit ? '<th class="text-right">Credit</th>' : ""}
                  ${visibleColumns.balance ? '<th class="text-right">Balance</th>' : ""}
                `
                }
              </tr>
            </thead>
            <tbody>
              ${
                groupBy !== "none" && !isAllVendors
                  ? `
                ${groupedLedgerList
                  .map(
                    (group) => `
                  <tr style="font-weight: bold; background: #eff6ff;">
                    <td colspan="${colSpanCount}">Group: ${group.name}</td>
                  </tr>
                  ${group.entries
                    .map(
                      (l) => `
                    <tr>
                      ${visibleColumns.date ? `<td>${formatDate(l.date)}</td>` : ""}
                      ${visibleColumns.type ? `<td>${l.type}</td>` : ""}
                      ${visibleColumns.details ? `<td>${l.type === "DEBIT" ? l.items?.map((it) => it.name).join(", ") || "—" : l.description || "—"}</td>` : ""}
                      ${visibleColumns.work ? `<td>${l.workName || "General"}</td>` : ""}
                      ${visibleColumns.debit ? `<td class="text-right">${l.debit ? formatCurrency(l.debit) : "—"}</td>` : ""}
                      ${visibleColumns.credit ? `<td class="text-right">${l.credit ? formatCurrency(l.credit) : "—"}</td>` : ""}
                      ${visibleColumns.balance ? `<td class="text-right">${formatCurrency(l.balance)}</td>` : ""}
                    </tr>
                  `,
                    )
                    .join("")}
                  <tr style="font-weight: bold; background: #f3f4f6;">
                    <td colspan="${(visibleColumns.date ? 1 : 0) + (visibleColumns.type ? 1 : 0) + (visibleColumns.details ? 1 : 0) + (visibleColumns.work ? 1 : 0) - 1}">Subtotal</td>
                    ${visibleColumns.debit ? `<td class="text-right">${formatCurrency(group.debitSubtotal)}</td>` : ""}
                    ${visibleColumns.credit ? `<td class="text-right">${formatCurrency(group.creditSubtotal)}</td>` : ""}
                    ${visibleColumns.balance ? `<td></td>` : ""}
                  </tr>
                `,
                  )
                  .join("")}
              `
                  : `
                ${sortedTransactions
                  .map(
                    (item) => `
                  <tr>
                    ${
                      isAllVendors
                        ? `
                      ${visibleColumns.vendor ? `<td>${item.vendorName}</td>` : ""}
                      ${visibleColumns.phone ? `<td>${item.phone || "—"}</td>` : ""}
                      ${visibleColumns.payable ? `<td class="text-right text-red-600">${formatCurrency(item.totalPayable)}</td>` : ""}
                      ${visibleColumns.paid ? `<td class="text-right text-green-600">${formatCurrency(item.totalPaid)}</td>` : ""}
                      ${visibleColumns.outstanding ? `<td class="text-right font-semibold">${formatCurrency(item.outstandingBalance)}</td>` : ""}
                      ${visibleColumns.credit ? `<td class="text-right text-blue-600">${formatCurrency(item.availableCredit)}</td>` : ""}
                    `
                        : `
                      ${visibleColumns.date ? `<td>${formatDate(item.date)}</td>` : ""}
                      ${visibleColumns.type ? `<td>${item.type}</td>` : ""}
                      ${visibleColumns.details ? `<td>${item.type === "DEBIT" ? item.items?.map((it) => it.name).join(", ") || "—" : item.description || "—"}</td>` : ""}
                      ${visibleColumns.work ? `<td>${item.workName || "General"}</td>` : ""}
                      ${visibleColumns.debit ? `<td class="text-right text-red-600">${item.debit ? formatCurrency(item.debit) : "—"}</td>` : ""}
                      ${visibleColumns.credit ? `<td class="text-right text-green-600">${item.credit ? formatCurrency(item.credit) : "—"}</td>` : ""}
                      ${visibleColumns.balance ? `<td class="text-right font-semibold">${formatCurrency(item.balance)}</td>` : ""}
                    `
                    }
                  </tr>
                `,
                  )
                  .join("")}
              `
              }
            </tbody>
            <tfoot>
              <tr style="font-weight: bold; background: #fafafa;">
                ${
                  isAllVendors
                    ? `
                  <td colspan="${(visibleColumns.vendor ? 1 : 0) + (visibleColumns.phone ? 1 : 0) - 1}">Totals</td>
                  ${visibleColumns.payable ? `<td class="text-right">${formatCurrency(richSummary.totalPayable)}</td>` : ""}
                  ${visibleColumns.paid ? `<td class="text-right">${formatCurrency(richSummary.totalPaid)}</td>` : ""}
                  ${visibleColumns.outstanding ? `<td class="text-right">${formatCurrency(richSummary.outstandingBalance)}</td>` : ""}
                  ${visibleColumns.credit ? `<td class="text-right">${formatCurrency(richSummary.availableCredit)}</td>` : ""}
                `
                    : `
                  <td colspan="${(visibleColumns.date ? 1 : 0) + (visibleColumns.type ? 1 : 0) + (visibleColumns.details ? 1 : 0) + (visibleColumns.work ? 1 : 0) - 1}">Grand Totals</td>
                  ${visibleColumns.debit ? `<td class="text-right">${formatCurrency(richSummary.totalPayable)}</td>` : ""}
                  ${visibleColumns.credit ? `<td class="text-right">${formatCurrency(richSummary.totalPaid)}</td>` : ""}
                  ${visibleColumns.balance ? `<td class="text-right">${formatCurrency(richSummary.netBalance)}</td>` : ""}
                `
                }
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

  // Memoized lists used for prints / normal lookups
  const sortedTransactions = sortedLedger;

  const ALL_COLS = ["vendor", "phone", "payable", "paid", "outstanding"];
  const SINGLE_COLS = ["date", "type", "details", "work", "debit", "credit", "balance"];
  const columnLabels = Object.fromEntries(
    (isAllVendors ? ALL_COLS : SINGLE_COLS)
      .filter((k) => k in visibleColumns)
      .map((k) => [k, k.charAt(0).toUpperCase() + k.slice(1)]),
  );
  const noRows = sortedLedger.length === 0;

  return (
    <div className="page">
      <PageHeader
        title="Vendor ledger"
        description="Debits, payments and running balance per vendor"
        actions={
          <>
            <ColumnsMenu columns={columnLabels} visible={visibleColumns} onToggle={toggleColumnVisibility} />
            <ExportMenu
              disabled={noRows}
              onPDF={() => exportLedgerPDF(getExportDataset(), activeFiltersForExport, { visibleColumns, isAllVendors, groupBy })}
              onExcel={() => exportLedgerExcel(getExportDataset(), activeFiltersForExport, { visibleColumns, isAllVendors })}
              onCSV={() => exportLedgerCSV(getExportDataset(), { visibleColumns, filters: activeFiltersForExport, isAllVendors })}
              onPrint={handlePrint}
            >
              <label className="block text-xs text-gray-500 dark:text-gray-400">
                Export
                <select value={exportScope} onChange={(e) => setExportScope(e.target.value)} className="input mt-1 py-1 text-xs">
                  <option value="filtered">Filtered rows</option>
                  <option value="page">Current page</option>
                  <option value="entire">Entire ledger</option>
                </select>
              </label>
            </ExportMenu>
          </>
        }
      />

      <div className="card card-body space-y-4">
        <DateShortcuts
          onSelect={handleDateShortcut}
          onClear={() => setFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }))}
          hasDates={!!(filters.fromDate || filters.toDate)}
          shortcuts={[
            ["thisMonth", "This month"],
            ["lastMonth", "Last month"],
            ["last3Months", "Last 3 months"],
            ["last6Months", "Last 6 months"],
            ["thisFinancialYear", "This FY"],
            ["previousFinancialYear", "Previous FY"],
          ]}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <SearchableDropdown
            label="Vendor"
            options={[{ value: "ALL", label: "All vendors" }, ...vendors.map((v) => ({ value: v._id, label: v.name }))]}
            value={vendorId}
            onChange={setVendorId}
            placeholder="Choose a vendor"
          />
          <Field label="From">
            <input type="date" value={filters.fromDate} onChange={(e) => setFilters((p) => ({ ...p, fromDate: e.target.value }))} className="input" />
          </Field>
          <Field label="To">
            <input type="date" value={filters.toDate} onChange={(e) => setFilters((p) => ({ ...p, toDate: e.target.value }))} className="input" />
          </Field>
          <Field label="Entry type">
            <select
              value={filters.entryType}
              onChange={(e) => setFilters((p) => ({ ...p, entryType: e.target.value }))}
              disabled={isAllVendors}
              className="input"
            >
              <option value="ALL">All entries</option>
              <option value="DEBIT">Debits</option>
              <option value="CREDIT">Payments</option>
            </select>
          </Field>
          <Field label="Group by">
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} disabled={isAllVendors} className="input">
              <option value="none">No grouping</option>
              <option value="date">Date</option>
              <option value="work">Work / tender</option>
              <option value="type">Entry type</option>
            </select>
          </Field>
          <Field label="Search">
            <input
              type="search"
              placeholder="Details, work…"
              value={filters.searchText}
              onChange={(e) => setFilters((p) => ({ ...p, searchText: e.target.value }))}
              className="input"
            />
          </Field>
        </div>
        <FilterChips chips={activeChips} onRemove={handleRemoveChip} onClearAll={handleClearFilters} />
      </div>

      {vendorId && !loading && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total payable" value={<Amount value={richSummary.totalPayable} />} hint={`${richSummary.totalLedgerEntries} entries`} />
          <StatCard label="Total paid" value={<Amount value={richSummary.totalPaid} />} tone="green" />
          <StatCard label="Outstanding" value={<Amount value={richSummary.outstandingBalance} />} tone="red" />
          <StatCard
            label="Advance available"
            value={<Amount value={richSummary.availableCredit} />}
            tone="blue"
            hint={isAllVendors ? `${richSummary.uniqueVendors} vendors` : undefined}
          />
        </div>
      )}

      <div className="space-y-6">
          {/* Toggle show/hide charts */}
          {vendorId && (
            <div className="flex justify-between items-center border-t border-gray-100 dark:border-gray-800 pt-2 select-none">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Charts
              </span>
              <button
                onClick={() => setShowCharts(!showCharts)}
                className="text-blue-600 dark:text-blue-400 text-xs font-bold hover:underline"
              >
                {showCharts ? "Hide charts" : "Show charts"}
              </button>
            </div>
          )}

          {/* Recharts Graphical Dashboards */}
          {vendorId && showCharts && !loading && filteredLedger.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
              {/* Chart 1: Pie Debit vs Credit */}
              <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 h-64 flex flex-col justify-between">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                  Debit vs Credit Allocation
                </p>
                <div className="w-full h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip formatter={(val) => formatCurrency(val)} />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Top 10 Vendors (if All Vendors) OR Monthly Spend (if Single Vendor) */}
              <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 h-64 flex flex-col justify-between">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                  {isAllVendors
                    ? "Top 10 Vendors by Payable"
                    : "Monthly Spending Trend"}
                </p>
                <div className="w-full h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    {isAllVendors ? (
                      <BarChart
                        data={topVendorsData}
                        layout="vertical"
                        margin={{ left: -10, right: 5, top: 0, bottom: 0 }}
                      >
                        <XAxis
                          type="number"
                          tickFormatter={(val) => `₹${val}`}
                        />
                        <YAxis
                          dataKey="name"
                          type="category"
                          width={75}
                          tick={{ fontSize: 9 }}
                        />
                        <ChartTooltip
                          formatter={(val) => formatCurrency(val)}
                        />
                        <Bar
                          dataKey="Payable"
                          fill="#ef4444"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    ) : (
                      <BarChart data={monthlySpendData}>
                        <XAxis dataKey="month" tick={{ fontSize: 9 }} />
                        <YAxis
                          tickFormatter={(val) => `₹${val}`}
                          tick={{ fontSize: 9 }}
                        />
                        <ChartTooltip
                          formatter={(val) => formatCurrency(val)}
                        />
                        <Legend
                          verticalAlign="bottom"
                          height={24}
                          iconType="rect"
                        />
                        <Bar
                          dataKey="Debit"
                          fill="#ef4444"
                          name="Debit"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="Credit"
                          fill="#10b981"
                          name="Credit"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 3: Outstanding Trend (Single Vendor Only) */}
              {!isAllVendors && (
                <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 h-64 col-span-1 md:col-span-2 flex flex-col justify-between">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                    Running Balance Trend
                  </p>
                  <div className="w-full h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={balanceTrendData}>
                        <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                        <YAxis
                          tickFormatter={(val) => `₹${val}`}
                          tick={{ fontSize: 9 }}
                        />
                        <ChartTooltip
                          formatter={(val) => formatCurrency(val)}
                        />
                        <Area
                          type="monotone"
                          dataKey="Balance"
                          stroke="#2563eb"
                          fill="#3b82f6"
                          fillOpacity={0.1}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Empty placeholder space to balance layout if isAllVendors */}
              {isAllVendors && (
                <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-100 dark:border-gray-700 h-64 col-span-1 md:col-span-2 flex flex-col justify-center items-center text-gray-400">
                  <p className="text-sm font-semibold">
                    Overall Ledger Breakdown
                  </p>
                  <p className="text-xs mt-1 text-center max-w-xs">
                    Filter by contacting contact names or specify dates to view
                    custom trends graphs.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="card">
              <TableSkeleton rows={6} />
            </div>
          )}

          {/* No vendor selected */}
          {!loading && !vendorId && (
            <div className="card">
              <EmptyState icon={BookOpen} title="Choose a vendor" description="Pick a vendor above, or “All vendors” for a summary of everyone." />
            </div>
          )}

          {/* Nothing matches */}
          {!loading && vendorId && sortedTransactions.length === 0 && (
            <div className="card">
              <EmptyState icon={BarChart3} title="No entries match these filters" description="Change the dates or filters." />
            </div>
          )}

          {/* Ledger Table Section */}
          {!loading && vendorId && sortedTransactions.length > 0 && (
            <>
              {/* Desktop Table View */}
              {isAllVendors ? (
                <div className="card hidden overflow-x-auto sm:block">
                  <table className="table">
                    <thead>
                      <tr>
                        {visibleColumns.vendor && (
                          <th
                            className="cursor-pointer select-none"
                            onClick={() => handleSort("vendor")}
                          >
                            Vendor{renderSortIcon("vendor")}
                          </th>
                        )}
                        {visibleColumns.phone && (
                          <th>Phone</th>
                        )}
                        {visibleColumns.payable && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("payable")}
                          >
                            Payable{renderSortIcon("payable")}
                          </th>
                        )}
                        {visibleColumns.paid && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("paid")}
                          >
                            Paid{renderSortIcon("paid")}
                          </th>
                        )}
                        {visibleColumns.outstanding && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("outstanding")}
                          >
                            Outstanding{renderSortIcon("outstanding")}
                          </th>
                        )}
                        {visibleColumns.credit && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("credit")}
                          >
                            Credit{renderSortIcon("credit")}
                          </th>
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {paginatedLedger.map((v) => (
                        <tr
                          key={v.vendorId}
                          className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 bg-white dark:bg-gray-900 transition"
                        >
                          {visibleColumns.vendor && (
                            <td className="p-3 font-medium text-gray-900 dark:text-white truncate max-w-xs">
                              {v.vendorName}
                            </td>
                          )}
                          {visibleColumns.phone && (
                            <td className="p-3 text-gray-500 dark:text-gray-400">
                              {v.phone || "—"}
                            </td>
                          )}
                          {visibleColumns.payable && (
                            <td className="p-3 text-right text-red-600 font-medium">
                              {formatCurrency(v.totalPayable)}
                            </td>
                          )}
                          {visibleColumns.paid && (
                            <td className="p-3 text-right text-green-600 font-medium">
                              {formatCurrency(v.totalPaid)}
                            </td>
                          )}
                          {visibleColumns.outstanding && (
                            <td className="p-3 text-right font-semibold text-gray-900 dark:text-white">
                              {formatCurrency(v.outstandingBalance)}
                            </td>
                          )}
                          {visibleColumns.credit && (
                            <td className="p-3 text-right text-blue-600 font-medium">
                              {formatCurrency(v.availableCredit)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>

                    <tfoot className="bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800 font-bold sticky-footer">
                      <tr>
                        <td
                          className="p-3 text-gray-500 dark:text-gray-400"
                          colSpan={
                            (visibleColumns.vendor ? 1 : 0) +
                            (visibleColumns.phone ? 1 : 0) -
                            1
                          }
                        >
                          Totals
                        </td>
                        {visibleColumns.payable && (
                          <td className="p-3 text-right text-red-700 text-base">
                            {formatCurrency(richSummary.totalPayable)}
                          </td>
                        )}
                        {visibleColumns.paid && (
                          <td className="p-3 text-right text-green-700 text-base">
                            {formatCurrency(richSummary.totalPaid)}
                          </td>
                        )}
                        {visibleColumns.outstanding && (
                          <td className="p-3 text-right text-gray-800 dark:text-white text-base">
                            {formatCurrency(richSummary.outstandingBalance)}
                          </td>
                        )}
                        {visibleColumns.credit && (
                          <td className="p-3 text-right text-blue-700 text-base">
                            {formatCurrency(richSummary.availableCredit)}
                          </td>
                        )}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="card hidden overflow-x-auto md:block">
                  <table className="table">
                    <thead>
                      <tr>
                        {visibleColumns.date && (
                          <th
                            className="cursor-pointer select-none"
                            onClick={() => handleSort("date")}
                          >
                            Date{renderSortIcon("date")}
                          </th>
                        )}
                        {visibleColumns.type && (
                          <th>Type</th>
                        )}
                        {visibleColumns.details && (
                          <th>Description</th>
                        )}
                        {visibleColumns.work && (
                          <th
                            className="cursor-pointer select-none"
                            onClick={() => handleSort("workName")}
                          >
                            Work{renderSortIcon("workName")}
                          </th>
                        )}
                        {visibleColumns.debit && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("debit")}
                          >
                            Debit{renderSortIcon("debit")}
                          </th>
                        )}
                        {visibleColumns.credit && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("credit")}
                          >
                            Credit{renderSortIcon("credit")}
                          </th>
                        )}
                        {visibleColumns.balance && (
                          <th
                            className="cursor-pointer select-none text-right"
                            onClick={() => handleSort("balance")}
                          >
                            Balance{renderSortIcon("balance")}
                          </th>
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {groupBy !== "none"
                        ? groupedLedgerList.map((group, groupIdx) => (
                            <React.Fragment key={groupIdx}>
                              <tr className="bg-blue-50/70 dark:bg-blue-900/30 font-bold border-t dark:border-gray-800">
                                <td
                                  colSpan={
                                    Object.values(visibleColumns).filter(
                                      (v) => v,
                                    ).length
                                  }
                                  className="p-2.5 text-blue-700 dark:text-blue-300 text-xs"
                                >
                                  Group Scope: {group.name}
                                </td>
                              </tr>
                              {group.entries.map((l, idx) => (
                                <tr
                                  key={idx}
                                  className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 bg-white dark:bg-gray-900 transition align-top"
                                >
                                  {visibleColumns.date && (
                                    <td className="p-3 whitespace-nowrap text-gray-500 dark:text-gray-400">
                                      {formatDate(l.date)}
                                    </td>
                                  )}
                                  {visibleColumns.type && (
                                    <td className="p-3">
                                      <span
                                        className={`px-2 py-0.5 rounded text-xs font-semibold ${l.type === "DEBIT" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                                      >
                                        {l.type}
                                      </span>
                                    </td>
                                  )}
                                  {visibleColumns.details && (
                                    <td className="p-3 relative group text-gray-800 dark:text-gray-200 max-w-sm">
                                      {l.type === "DEBIT" ? (
                                        <div className="space-y-0.5">
                                          {l.items?.length > 0 && (
                                            <>
                                              <p className="font-semibold text-gray-900 dark:text-white">
                                                {l.items[0].name}
                                                {l.items.length === 1 && (
                                                  <span className="text-[11px] text-gray-400 ml-1">
                                                    — {l.items[0].quantity}{" "}
                                                    {l.items[0].unit}
                                                  </span>
                                                )}
                                                {l.items.length > 1 && (
                                                  <span className="text-[11px] text-gray-400 ml-1">
                                                    + {l.items.length - 1} more
                                                  </span>
                                                )}
                                              </p>
                                              {l.items.length > 1 && (
                                                <div className="absolute left-0 mt-2 hidden group-hover:block bg-white dark:bg-gray-800 border dark:border-gray-700 shadow-xl rounded-lg p-3 z-30 w-64 text-gray-800 dark:text-white">
                                                  <p className="text-[10px] font-bold text-gray-400 mb-1 border-b pb-0.5">
                                                    Visible Items
                                                  </p>
                                                  {l.items.map((item, i) => (
                                                    <div
                                                      key={i}
                                                      className="text-xs py-0.5"
                                                    >
                                                      {item.name} —{" "}
                                                      {item.quantity}{" "}
                                                      {item.unit}
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="font-medium text-green-700 dark:text-green-400">
                                          {l.description}
                                        </span>
                                      )}
                                    </td>
                                  )}
                                  {visibleColumns.work && (
                                    <td className="p-3 text-gray-600 dark:text-gray-400 truncate max-w-xs">
                                      {l.workName || "General"}
                                    </td>
                                  )}
                                  {visibleColumns.debit && (
                                    <td className="p-3 text-right text-red-600 font-medium">
                                      {l.debit ? formatCurrency(l.debit) : "—"}
                                    </td>
                                  )}
                                  {visibleColumns.credit && (
                                    <td className="p-3 text-right text-green-600 font-medium">
                                      {l.credit
                                        ? formatCurrency(l.credit)
                                        : "—"}
                                    </td>
                                  )}
                                  {visibleColumns.balance && (
                                    <td className="p-3 text-right font-semibold text-gray-900 dark:text-white">
                                      {formatCurrency(l.balance)}
                                    </td>
                                  )}
                                </tr>
                              ))}
                              <tr className="bg-gray-50 dark:bg-gray-800/30 font-semibold border-t dark:border-gray-800 text-xs">
                                <td
                                  className="p-2.5"
                                  colSpan={
                                    (visibleColumns.date ? 1 : 0) +
                                    (visibleColumns.type ? 1 : 0) +
                                    (visibleColumns.details ? 1 : 0) +
                                    (visibleColumns.work ? 1 : 0) -
                                    1
                                  }
                                >
                                  Subtotal
                                </td>
                                {visibleColumns.debit && (
                                  <td className="p-2.5 text-right text-red-700">
                                    {formatCurrency(group.debitSubtotal)}
                                  </td>
                                )}
                                {visibleColumns.credit && (
                                  <td className="p-2.5 text-right text-green-700">
                                    {formatCurrency(group.creditSubtotal)}
                                  </td>
                                )}
                                {visibleColumns.balance && <td></td>}
                              </tr>
                            </React.Fragment>
                          ))
                        : paginatedLedger.map((l, idx) => (
                            <tr
                              key={idx}
                              className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 bg-white dark:bg-gray-900 transition align-top"
                            >
                              {visibleColumns.date && (
                                <td className="p-3 whitespace-nowrap text-gray-500 dark:text-gray-400">
                                  {formatDate(l.date)}
                                </td>
                              )}
                              {visibleColumns.type && (
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded text-xs font-semibold ${l.type === "DEBIT" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                                  >
                                    {l.type}
                                  </span>
                                </td>
                              )}
                              {visibleColumns.details && (
                                <td className="p-3 relative group text-gray-800 dark:text-gray-200 max-w-sm">
                                  {l.type === "DEBIT" ? (
                                    <div className="space-y-0.5">
                                      {l.items?.length > 0 && (
                                        <>
                                          <p className="font-semibold text-gray-900 dark:text-white">
                                            {l.items[0].name}
                                            {l.items.length === 1 && (
                                              <span className="text-[11px] text-gray-400 ml-1">
                                                — {l.items[0].quantity}{" "}
                                                {l.items[0].unit}
                                              </span>
                                            )}
                                            {l.items.length > 1 && (
                                              <span className="text-[11px] text-gray-400 ml-1">
                                                + {l.items.length - 1} more
                                              </span>
                                            )}
                                          </p>
                                          {l.items.length > 1 && (
                                            <div className="absolute left-0 mt-2 hidden group-hover:block bg-white dark:bg-gray-800 border dark:border-gray-700 shadow-xl rounded-lg p-3 z-30 w-64 text-gray-800 dark:text-white">
                                              <p className="text-[10px] font-bold text-gray-400 mb-1 border-b pb-0.5">
                                                Visible Items
                                              </p>
                                              {l.items.map((item, i) => (
                                                <div
                                                  key={i}
                                                  className="text-xs py-0.5"
                                                >
                                                  {item.name} — {item.quantity}{" "}
                                                  {item.unit}
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="font-medium text-green-700 dark:text-green-400">
                                      {l.description}
                                    </span>
                                  )}
                                </td>
                              )}
                              {visibleColumns.work && (
                                <td className="p-3 text-gray-600 dark:text-gray-400 truncate max-w-xs">
                                  {l.workName || "General"}
                                </td>
                              )}
                              {visibleColumns.debit && (
                                <td className="p-3 text-right text-red-600 font-medium">
                                  {l.debit ? formatCurrency(l.debit) : "—"}
                                </td>
                              )}
                              {visibleColumns.credit && (
                                <td className="p-3 text-right text-green-600 font-medium">
                                  {l.credit ? formatCurrency(l.credit) : "—"}
                                </td>
                              )}
                              {visibleColumns.balance && (
                                <td className="p-3 text-right font-semibold text-gray-900 dark:text-white">
                                  {formatCurrency(l.balance)}
                                </td>
                              )}
                            </tr>
                          ))}
                    </tbody>

                    <tfoot className="bg-gray-50 dark:bg-gray-800/50 border-t dark:border-gray-800 font-bold sticky-footer">
                      <tr>
                        <td
                          className="p-3 text-gray-500 dark:text-gray-400"
                          colSpan={
                            (visibleColumns.date ? 1 : 0) +
                            (visibleColumns.type ? 1 : 0) +
                            (visibleColumns.details ? 1 : 0) +
                            (visibleColumns.work ? 1 : 0) -
                            1
                          }
                        >
                          Totals
                        </td>
                        {visibleColumns.debit && (
                          <td className="p-3 text-right text-red-700 text-base">
                            {formatCurrency(richSummary.totalPayable)}
                          </td>
                        )}
                        {visibleColumns.credit && (
                          <td className="p-3 text-right text-green-700 text-base">
                            {formatCurrency(richSummary.totalPaid)}
                          </td>
                        )}
                        {visibleColumns.balance && (
                          <td className="p-3 text-right text-gray-900 dark:text-white text-base">
                            {formatCurrency(richSummary.netBalance)}
                          </td>
                        )}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              {/* Mobile Cards View */}
              <div className="sm:hidden space-y-4">
                {isAllVendors
                  ? paginatedLedger.map((v) => (
                      <div
                        key={v.vendorId}
                        className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-xl p-4 shadow-sm space-y-2"
                      >
                        <div className="flex justify-between items-center border-b pb-2 dark:border-gray-800">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {v.vendorName}
                          </span>
                          <span className="text-xs text-gray-400">
                            {v.phone || "—"}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <span className="text-gray-500">
                            Payable:{" "}
                            <strong className="text-red-600">
                              {formatCurrency(v.totalPayable)}
                            </strong>
                          </span>
                          <span className="text-gray-500">
                            Paid:{" "}
                            <strong className="text-green-600">
                              {formatCurrency(v.totalPaid)}
                            </strong>
                          </span>
                          <span className="text-gray-500">
                            Outstanding:{" "}
                            <strong>
                              {formatCurrency(v.outstandingBalance)}
                            </strong>
                          </span>
                          <span className="text-gray-500">
                            Credit Avail:{" "}
                            <strong className="text-blue-600">
                              {formatCurrency(v.availableCredit)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    ))
                  : paginatedLedger.map((l, idx) => (
                      <div
                        key={idx}
                        className="bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-xl p-4 shadow-sm space-y-3"
                      >
                        <div className="flex justify-between text-xs text-gray-500 border-b pb-2 dark:border-gray-800">
                          <span>{formatDate(l.date)}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${l.type === "DEBIT" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                          >
                            {l.type}
                          </span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            Bal: {formatCurrency(l.balance)}
                          </span>
                        </div>

                        {l.type === "DEBIT" ? (
                          <div className="space-y-1">
                            {l.items?.length > 0 && (
                              <p className="font-semibold text-gray-900 dark:text-white text-sm">
                                {l.items[0].name}
                                {l.items.length > 1 && (
                                  <span className="text-xs text-gray-400 ml-1">
                                    +{l.items.length - 1} more
                                  </span>
                                )}
                              </p>
                            )}
                            <p className="text-xs text-gray-500">
                              Work: {l.workName || "General"}
                            </p>
                          </div>
                        ) : (
                          <p className="font-medium text-green-700 dark:text-green-400 text-sm">
                            {l.description}
                          </p>
                        )}

                        <div className="flex justify-between text-xs pt-2 border-t dark:border-gray-800">
                          <span className="text-red-600">
                            {l.debit ? `Debit: ${formatCurrency(l.debit)}` : ""}
                          </span>
                          <span className="text-green-600">
                            {l.credit
                              ? `Credit: ${formatCurrency(l.credit)}`
                              : ""}
                          </span>
                        </div>
                      </div>
                    ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-gray-100 dark:border-gray-800 select-none">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                    <span>Limit:</span>
                    <select
                      value={limit}
                      onChange={(e) => {
                        setLimit(e.target.value);
                        setPage(1);
                      }}
                      className="border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white px-2 py-1 rounded focus:outline-none"
                    >
                      <option value="25">25</option>
                      <option value="50">50</option>
                      <option value="100">100</option>
                      <option value="All">All Rows</option>
                    </select>
                    <span>
                      Showing Page {page} of {totalPages} ({sortedLedger.length}{" "}
                      entries)
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                      disabled={page === 1}
                      className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() =>
                        setPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={page === totalPages}
                      className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
      </div>
    </div>
  );
}

export default VendorLedger;
