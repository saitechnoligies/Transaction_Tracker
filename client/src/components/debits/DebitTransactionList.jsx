import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownCircle, Plus, Zap } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import {
  exportTransactionsToPDF,
  exportTransactionsToExcel,
  exportTransactionsToCSV,
  formatCurrency,
  filterTransactions,
  calculateTransactionSummary,
  sortTransactions,
  getDateShortcutRange,
} from "../../utils/exportDebits";
import { esc, formatDate } from "../../utils/format";
import { Amount, Badge, EmptyState, PageHeader, StatCard, StatusBadge, TableSkeleton } from "../ui";
import { ColumnsMenu, DateShortcuts, ExportMenu, Field, FilterChips, SortTh } from "../report";
import RowActions from "../RowActions";
import SearchableDropdown from "../credits/SearchableDropdown";

const EMPTY_FILTERS = { fromDate: "", toDate: "", vendorId: "", tenderId: "", paymentStatus: "All", searchText: "" };

const COLUMNS = {
  date: "Date",
  items: "Items",
  vendor: "Vendor",
  work: "Work",
  status: "Status",
  grandTotal: "Total",
  paidAmount: "Paid",
  balance: "Balance",
};

const STATUS_OPTIONS = [
  { value: "All", label: "All statuses" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "PARTIALLY_PAID", label: "Partially paid" },
  { value: "PAID", label: "Paid" },
];

function loadFilters() {
  try {
    const saved = JSON.parse(localStorage.getItem("debit_filters"));
    return saved ? { ...EMPTY_FILTERS, ...saved } : EMPTY_FILTERS;
  } catch {
    return EMPTY_FILTERS;
  }
}

function DebitTransactionList() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(loadFilters);
  const [sortKey, setSortKey] = useState("transactionDate");
  const [sortDirection, setSortDirection] = useState("desc");
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    items: true,
    vendor: true,
    work: false, // shown under the vendor name unless turned on as its own column
    status: true,
    grandTotal: true,
    paidAmount: false,
    balance: true,
  });
  const [groupByVendor, setGroupByVendor] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("debit_filters", JSON.stringify(filters));
    } catch {
      /* ignore */
    }
  }, [filters]);

  useEffect(() => {
    axiosInstance
      .get("/transaction/debit")
      .then((res) => setTransactions(res.data || []))
      .catch(() => toast.error("Failed to load debits"))
      .finally(() => setLoading(false));
  }, []);

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const vendorOptions = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => t.vendorId?._id && map.set(t.vendorId._id, t.vendorId.name));
    return [...map].map(([value, label]) => ({ value, label }));
  }, [transactions]);

  const workOptions = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => t.tenderId?._id && map.set(t.tenderId._id, t.tenderId.workName));
    return [...map].map(([value, label]) => ({ value, label }));
  }, [transactions]);

  const filtered = useMemo(() => filterTransactions(transactions, filters), [transactions, filters]);
  const summary = useMemo(() => calculateTransactionSummary(filtered), [filtered]);
  const sorted = useMemo(() => sortTransactions(filtered, sortKey, sortDirection), [filtered, sortKey, sortDirection]);

  const nameOf = (options, id) => options.find((o) => o.value === id)?.label || "";
  const exportFilters = useMemo(
    () => ({
      ...filters,
      vendorName: filters.vendorId ? nameOf(vendorOptions, filters.vendorId) : "All",
      workName: filters.tenderId ? nameOf(workOptions, filters.tenderId) : "All",
    }),
    [filters, vendorOptions, workOptions],
  );

  const chips = useMemo(() => {
    const out = [];
    if (filters.fromDate) out.push({ key: "fromDate", label: `From ${filters.fromDate}` });
    if (filters.toDate) out.push({ key: "toDate", label: `To ${filters.toDate}` });
    if (filters.vendorId) out.push({ key: "vendorId", label: nameOf(vendorOptions, filters.vendorId) || "Vendor" });
    if (filters.tenderId) out.push({ key: "tenderId", label: nameOf(workOptions, filters.tenderId) || "Work" });
    if (filters.paymentStatus !== "All")
      out.push({ key: "paymentStatus", label: STATUS_OPTIONS.find((s) => s.value === filters.paymentStatus)?.label });
    if (filters.searchText) out.push({ key: "searchText", label: `“${filters.searchText}”` });
    return out;
  }, [filters, vendorOptions, workOptions]);

  const handleSort = (key) => {
    if (sortKey === key) setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const handleDelete = async (id) => {
    if (deletingId) return;
    if (!window.confirm("Delete this debit?\n\nPayments applied to it will be released and re-matched.")) return;
    setDeletingId(id);
    try {
      await axiosInstance.delete(`/transaction/debit/${id}`);
      setTransactions((prev) => prev.filter((t) => t._id !== id));
      toast.success("Debit deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  const noData = sorted.length === 0;
  const exportGuard = (fn) => () => (noData ? toast.error("No debits to export") : fn());

  const handlePrint = () => {
    const w = window.open("", "_blank");
    if (!w) {
      toast.error("Allow pop-ups to print the report");
      return;
    }
    const cols = Object.keys(COLUMNS).filter((k) => visibleColumns[k]);
    const right = ["grandTotal", "paidAmount", "balance"];
    const cell = (t, k) => {
      const bal = Math.max(t.grandTotal - (t.paidAmount || 0), 0);
      return {
        date: formatDate(t.transactionDate),
        items: t.items?.map((i) => i.itemName).join(", ") || "—",
        vendor: t.vendorId?.name || "—",
        work: t.tenderId?.workName || "—",
        status: (t.paymentStatus || "—").replace("_", " "),
        grandTotal: formatCurrency(t.grandTotal),
        paidAmount: formatCurrency(t.paidAmount),
        balance: formatCurrency(bal),
      }[k];
    };
    const labelCols = cols.filter((k) => !right.includes(k)).length;
    w.document.write(`<!doctype html><html><head><title>Debit transactions</title><style>
      body{font-family:Inter,system-ui,sans-serif;color:#111827;padding:24px;font-size:12px}
      h1{font-size:18px;margin:0 0 4px} .meta{color:#6b7280;margin-bottom:16px}
      .filters{background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px;margin-bottom:16px;color:#374151}
      .stats{display:flex;gap:8px;margin-bottom:16px} .stat{flex:1;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px}
      .stat p{margin:0;color:#6b7280;font-size:10px;text-transform:uppercase;letter-spacing:.05em} .stat b{font-size:14px}
      table{width:100%;border-collapse:collapse} th,td{border-bottom:1px solid #e5e7eb;padding:6px 8px;text-align:left}
      th{background:#f9fafb;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#6b7280}
      .r{text-align:right;font-variant-numeric:tabular-nums} tfoot td{font-weight:600;border-top:2px solid #d1d5db}
    </style></head><body>
      <h1>Debit transactions</h1>
      <div class="meta">Transaction Tracker · Generated ${esc(new Date().toLocaleString("en-IN"))}</div>
      <div class="filters">From ${esc(exportFilters.fromDate || "any")} · To ${esc(exportFilters.toDate || "any")} ·
        Vendor ${esc(exportFilters.vendorName)} · Work ${esc(exportFilters.workName)} · Status ${esc(exportFilters.paymentStatus)}</div>
      <div class="stats">
        <div class="stat"><p>Debits</p><b>${summary.totalTransactions}</b></div>
        <div class="stat"><p>Total</p><b>${esc(formatCurrency(summary.totalPurchaseAmount))}</b></div>
        <div class="stat"><p>Paid</p><b>${esc(formatCurrency(summary.paidAmount))}</b></div>
        <div class="stat"><p>Outstanding</p><b>${esc(formatCurrency(summary.outstandingBalance))}</b></div>
      </div>
      <table><thead><tr>${cols.map((k) => `<th class="${right.includes(k) ? "r" : ""}">${COLUMNS[k]}</th>`).join("")}</tr></thead>
      <tbody>${sorted
        .map((t) => `<tr>${cols.map((k) => `<td class="${right.includes(k) ? "r" : ""}">${esc(cell(t, k))}</td>`).join("")}</tr>`)
        .join("")}</tbody>
      <tfoot><tr>${labelCols ? `<td colspan="${labelCols}">Totals</td>` : ""}
        ${visibleColumns.grandTotal ? `<td class="r">${esc(formatCurrency(summary.totalPurchaseAmount))}</td>` : ""}
        ${visibleColumns.paidAmount ? `<td class="r">${esc(formatCurrency(summary.paidAmount))}</td>` : ""}
        ${visibleColumns.balance ? `<td class="r">${esc(formatCurrency(summary.outstandingBalance))}</td>` : ""}
      </tr></tfoot></table>
      <script>window.onload=function(){window.print();window.onafterprint=function(){window.close()}}</script>
    </body></html>`);
    w.document.close();
  };

  const v = visibleColumns;
  const sortProps = { activeKey: sortKey, direction: sortDirection, onSort: handleSort };

  return (
    <div className="page">
      <PageHeader
        title="Debits"
        description="Purchases and expenses recorded against tenders"
        actions={
          <>
            <ExportMenu
              disabled={loading}
              onPDF={exportGuard(() => exportTransactionsToPDF(sorted, exportFilters, { visibleColumns, groupByVendor }))}
              onExcel={exportGuard(() => exportTransactionsToExcel(sorted, exportFilters, { visibleColumns }))}
              onCSV={exportGuard(() => exportTransactionsToCSV(sorted, { visibleColumns, filters: exportFilters }))}
              onPrint={exportGuard(handlePrint)}
            >
              <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={groupByVendor}
                  onChange={(e) => setGroupByVendor(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600"
                />
                Group PDF by vendor
              </label>
            </ExportMenu>
            <Link to="/transactions/debit/new" className="btn btn-primary">
              <Plus className="h-4 w-4" /> New debit
            </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Debits" value={summary.totalTransactions} hint={`${vendorOptions.length} vendors`} />
        <StatCard label="Total amount" value={<Amount value={summary.totalPurchaseAmount} />} />
        <StatCard label="Paid" value={<Amount value={summary.paidAmount} />} tone="green" />
        <StatCard label="Outstanding" value={<Amount value={summary.outstandingBalance} />} tone="red" />
      </div>

      {/* Filters */}
      <div className="card card-body space-y-4">
        <DateShortcuts
          onSelect={(key) => {
            const r = getDateShortcutRange(key);
            setFilters((p) => ({ ...p, fromDate: r.from, toDate: r.to }));
          }}
          onClear={() => setFilters((p) => ({ ...p, fromDate: "", toDate: "" }))}
          hasDates={!!(filters.fromDate || filters.toDate)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field label="From">
            <input type="date" value={filters.fromDate} onChange={(e) => setFilter("fromDate", e.target.value)} className="input" />
          </Field>
          <Field label="To">
            <input type="date" value={filters.toDate} onChange={(e) => setFilter("toDate", e.target.value)} className="input" />
          </Field>
          <SearchableDropdown
            label="Vendor"
            options={[{ value: "", label: "All vendors" }, ...vendorOptions]}
            value={filters.vendorId}
            onChange={(val) => setFilter("vendorId", val)}
            placeholder="All vendors"
          />
          <SearchableDropdown
            label="Work"
            options={[{ value: "", label: "All works" }, ...workOptions]}
            value={filters.tenderId}
            onChange={(val) => setFilter("tenderId", val)}
            placeholder="All works"
          />
          <Field label="Status">
            <select value={filters.paymentStatus} onChange={(e) => setFilter("paymentStatus", e.target.value)} className="input">
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Search">
            <input
              type="search"
              value={filters.searchText}
              onChange={(e) => setFilter("searchText", e.target.value)}
              placeholder="Item, vendor, ref…"
              className="input"
            />
          </Field>
        </div>
        <FilterChips
          chips={chips}
          onRemove={(key) => setFilter(key, key === "paymentStatus" ? "All" : "")}
          onClearAll={() => setFilters(EMPTY_FILTERS)}
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <p className="muted text-xs">{loading ? "Loading…" : `${sorted.length} of ${transactions.length} debits`}</p>
          <div className="hidden md:block">
          <ColumnsMenu
            columns={COLUMNS}
            visible={visibleColumns}
            onToggle={(key) => setVisibleColumns((p) => ({ ...p, [key]: !p[key] }))}
          />
          </div>
        </div>

        {loading ? (
          <TableSkeleton />
        ) : noData ? (
          <EmptyState
            icon={ArrowDownCircle}
            title={transactions.length ? "No debits match these filters" : "No debits yet"}
            description={transactions.length ? "Change or clear the filters." : "Record your first purchase against a tender."}
            action={
              transactions.length ? (
                <button onClick={() => setFilters(EMPTY_FILTERS)} className="btn btn-secondary">
                  Clear filters
                </button>
              ) : (
                <Link to="/transactions/debit/new" className="btn btn-primary">
                  <Plus className="h-4 w-4" /> New debit
                </Link>
              )
            }
          />
        ) : (
          <>
            {/* Phone */}
            <ul className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
              {sorted.map((t) => {
                const bal = Math.max(t.grandTotal - (t.paidAmount || 0), 0);
                return (
                  <li key={t._id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/transactions/debit/${t._id}`} className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-gray-100">{t.vendorId?.name || "—"}</p>
                        <p className="muted mt-0.5 truncate text-xs">
                          {formatDate(t.transactionDate)} · {t.tenderId?.workName || "—"}
                        </p>
                      </Link>
                      <Amount value={t.grandTotal} className="shrink-0 font-semibold" />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={t.paymentStatus} />
                        {bal > 0 && (
                          <span className="muted text-xs">
                            Due <Amount value={bal} />
                          </span>
                        )}
                      </div>
                      <RowActions
                        editTo={t.isInstant ? null : `/transactions/debit/edit/${t._id}`}
                        onDelete={() => handleDelete(t._id)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop */}
            <div className="table-wrap hidden md:block">
              <table className="table">
                <thead>
                  <tr>
                    {v.date && <SortTh label="Date" sortKey="transactionDate" {...sortProps} />}
                    {v.items && <th>Items</th>}
                    {v.vendor && <SortTh label="Vendor" sortKey="vendor" {...sortProps} />}
                    {v.work && <SortTh label="Work" sortKey="work" {...sortProps} />}
                    {v.status && <SortTh label="Status" sortKey="paymentStatus" {...sortProps} />}
                    {v.grandTotal && <SortTh label="Total" sortKey="grandTotal" className="num" {...sortProps} />}
                    {v.paidAmount && <th className="num">Paid</th>}
                    {v.balance && <th className="num">Balance</th>}
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((t) => {
                    const bal = Math.max(t.grandTotal - (t.paidAmount || 0), 0);
                    return (
                      <tr key={t._id}>
                        {v.date && (
                          <td className="whitespace-nowrap">
                            <Link to={`/transactions/debit/${t._id}`} className="link">
                              {formatDate(t.transactionDate)}
                            </Link>
                            {t.referenceNumber && <p className="muted text-xs">{t.referenceNumber}</p>}
                          </td>
                        )}
                        {v.items && (
                          <td className="max-w-[13rem] truncate whitespace-nowrap" title={t.items?.map((i) => i.itemName).join(", ")}>
                            <span className="text-gray-900 dark:text-gray-100">{t.items?.[0]?.itemName || "—"}</span>
                            {t.items?.length > 1 && <span className="muted text-xs"> +{t.items.length - 1}</span>}
                            {t.isInstant && (
                              <span className="ml-2 align-middle">
                                <Badge tone="purple">
                                  <Zap className="h-3 w-3" />
                                </Badge>
                              </span>
                            )}
                          </td>
                        )}
                        {v.vendor && (
                          <td className="max-w-[14rem]">
                            <p className="truncate whitespace-nowrap text-gray-900 dark:text-gray-100">{t.vendorId?.name || "—"}</p>
                            {!v.work && t.tenderId?.workName && (
                              <p className="muted truncate whitespace-nowrap text-xs" title={t.tenderId.workName}>
                                {t.tenderId.workName}
                              </p>
                            )}
                          </td>
                        )}
                        {v.work && (
                          <td className="max-w-[12rem] truncate whitespace-nowrap" title={t.tenderId?.workName}>
                            {t.tenderId?.workName || "—"}
                          </td>
                        )}
                        {v.status && (
                          <td>
                            <StatusBadge status={t.paymentStatus} />
                          </td>
                        )}
                        {v.grandTotal && (
                          <td className="num font-semibold text-gray-900 dark:text-gray-100">
                            <Amount value={t.grandTotal} />
                          </td>
                        )}
                        {v.paidAmount && (
                          <td className="num">
                            <Amount value={t.paidAmount} />
                          </td>
                        )}
                        {v.balance && (
                          <td className={`num ${bal > 0 ? "text-red-600 dark:text-red-400" : "muted"}`}>
                            <Amount value={bal} />
                          </td>
                        )}
                        <td>
                          <RowActions
                            editTo={t.isInstant ? null : `/transactions/debit/edit/${t._id}`}
                            onDelete={() => handleDelete(t._id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold dark:bg-gray-900/60">
                    <td className="px-4 py-3 text-gray-500" colSpan={[v.date, v.items, v.vendor, v.work, v.status].filter(Boolean).length || 1}>
                      Totals
                    </td>
                    {v.grandTotal && (
                      <td className="num px-4 py-3">
                        <Amount value={summary.totalPurchaseAmount} />
                      </td>
                    )}
                    {v.paidAmount && (
                      <td className="num px-4 py-3 text-emerald-600 dark:text-emerald-400">
                        <Amount value={summary.paidAmount} />
                      </td>
                    )}
                    {v.balance && (
                      <td className="num px-4 py-3 text-red-600 dark:text-red-400">
                        <Amount value={summary.outstandingBalance} />
                      </td>
                    )}
                    <td />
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

export default DebitTransactionList;
