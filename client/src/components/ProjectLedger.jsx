import { useEffect, useMemo, useState, useCallback } from "react";
import axiosInstance from "../apis/axiosInstance";
import { RefreshCw } from "lucide-react";
import useTheme from "../hooks/useTheme";
import { Amount, EmptyState, PageHeader, StatCard as UiStatCard, TableSkeleton } from "./ui";
import { ColumnsMenu, DateShortcuts, ExportMenu, Field, FilterChips } from "./report";
import SharedDropdown from "./credits/SearchableDropdown";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
} from "recharts";
import {
  formatCurrency,
  formatDate,
  getDateShortcutRange,
  calculateVendorSummary,
  calculateItemSummary,
  calculateProjectSummary,
  sortTransactions,
  exportProjectPDF,
  exportProjectExcel,
  exportProjectCSV,
} from "../utils/exportProject";

/* ---------------- Recharts Tooltip ---------------- */

const CustomTooltip = ({ active, payload, label, darkMode }) => {
  if (active && payload && payload.length) {
    return (
      <div
        className={`p-3 rounded-lg border shadow-md ${
          darkMode
            ? "bg-gray-800 border-gray-700 text-white"
            : "bg-white border-gray-200 text-gray-900"
        }`}
      >
        <p className="text-xs font-semibold mb-1">{label}</p>
        {payload.map((item, idx) => {
          const isQty = String(item.name || "").toLowerCase().includes("qty") || 
                        String(item.name || "").toLowerCase().includes("quantity") ||
                        String(item.name || "").toLowerCase().includes("count") ||
                        String(item.name || "").toLowerCase().includes("vendors") ||
                        String(item.name || "").toLowerCase().includes("items");
          return (
            <p key={idx} className="text-xs" style={{ color: item.color }}>
              {item.name}:{" "}
              {typeof item.value === "number"
                ? (isQty ? item.value.toLocaleString("en-IN") : formatCurrency(item.value))
                : item.value}
            </p>
          );
        })}
      </div>
    );
  }
  return null;
};

/* ---------------- MAIN COMPONENT ---------------- */

function ProjectLedger() {
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  // Active Applied Filters (used for UI metrics / sorting)
  const [filters, setFilters] = useState(() => {
    const saved = localStorage.getItem("project_filters");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          tenderId: parsed.tenderId || "",
          vendorId: parsed.vendorId || "",
          itemId: parsed.itemId || "",
          fromDate: parsed.fromDate || "",
          toDate: parsed.toDate || "",
          searchText: parsed.searchText || "",
        };
      } catch {
        /* ignore */
      }
    }
    return {
      tenderId: "",
      vendorId: "",
      itemId: "",
      fromDate: "",
      toDate: "",
      searchText: "",
    };
  });

  // Temporary Filters State for the form inputs
  const [tempFilters, setTempFilters] = useState({ ...filters });

  const [view, setView] = useState("VENDOR");
  const [loading, setLoading] = useState(false);

  // Project details from server
  const [project, setProject] = useState({
    id: null,
    name: "All Projects",
    budget: 0,
    totalSpent: 0,
    remainingBudget: 0,
  });

  const [ledger, setLedger] = useState([]);

  // Dark Mode toggles
  const { isDark: darkMode } = useTheme();

  // Visible Columns state
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    transactionId: true,
    vendor: true,
    items: true,
    total: true,
  });

  // Pagination states
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  // Sort states
  const [sortKey, setSortKey] = useState("date");
  const [sortDirection, setSortDirection] = useState("desc");

  /* ---------------- Load Options on Mount ---------------- */

  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data || []));
    axiosInstance.get("/contact").then((res) => setVendors(res.data || []));
    axiosInstance.get("/item").then((res) => setItems(res.data || []));
  }, []);

  /* ---------------- Fetch Ledger from Server ---------------- */

  const loadLedger = useCallback(
    async (tenderIdVal = tempFilters.tenderId) => {
      try {
        setLoading(true);
        const params = {};
        if (tenderIdVal) params.tenderId = tenderIdVal;

        const res = await axiosInstance.get("/ledger/project", { params });

        setProject(res.data.project);
        setLedger(res.data.ledger || []);
      } catch (err) {
        console.error("Failed to load project ledger data:", err);
      } finally {
        setLoading(false);
      }
    },
    [tempFilters.tenderId],
  );

  useEffect(() => {
    const saved = localStorage.getItem("project_filters");
    let initialTenderId = "";
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.tenderId) {
          initialTenderId = parsed.tenderId;
        }
      } catch {
        /* ignore */
      }
    }
    loadLedger(initialTenderId);
  }, [loadLedger]);

  /* ---------------- Dark Mode & Filter Caching ---------------- */


  useEffect(() => {
    localStorage.setItem("project_filters", JSON.stringify(filters));
  }, [filters]);

  /* ---------------- Map ID selections to Object names ---------------- */

  const selectedTender = useMemo(
    () => tenders.find((t) => t._id === filters.tenderId),
    [tenders, filters.tenderId],
  );
  const selectedVendor = useMemo(
    () => vendors.find((v) => v._id === filters.vendorId),
    [vendors, filters.vendorId],
  );
  const selectedItem = useMemo(
    () => items.find((i) => i._id === filters.itemId),
    [items, filters.itemId],
  );

  /* ---------------- Filtered Dataset (Client side) ---------------- */

  const filteredLedger = useMemo(() => {
    let result = ledger || [];

    // 1. Date range filters
    if (filters.fromDate) {
      result = result.filter(
        (l) => l.date && l.date.split("T")[0] >= filters.fromDate,
      );
    }
    if (filters.toDate) {
      result = result.filter(
        (l) => l.date && l.date.split("T")[0] <= filters.toDate,
      );
    }

    // 2. Vendor selection
    if (selectedVendor) {
      const vName = selectedVendor.name.toLowerCase();
      result = result.filter((l) => (l.vendor || "").toLowerCase() === vName);
    }

    // 3. Item selection
    if (selectedItem) {
      const iName = selectedItem.itemName.toLowerCase();
      result = result.filter((l) => (l.item || "").toLowerCase() === iName);
    }

    // 4. Search query text matching
    if (filters.searchText) {
      const query = filters.searchText.toLowerCase();
      result = result.filter((l) => {
        const itemMatch = (l.item || "").toLowerCase().includes(query);
        const vendorMatch = (l.vendor || "").toLowerCase().includes(query);
        const projectMatch = (l.project || "").toLowerCase().includes(query);
        const txIdMatch = (l.transactionId || "").toLowerCase().includes(query);
        return itemMatch || vendorMatch || projectMatch || txIdMatch;
      });
    }

    return result;
  }, [ledger, filters, selectedVendor, selectedItem]);

  /* ---------------- Reset Page on Views/Filters change ---------------- */

  useEffect(() => {
    setPage(1);
  }, [filters, view]);

  /* ---------------- Calculated Summaries & Metrics ---------------- */

  const summaryMetrics = useMemo(() => {
    return calculateProjectSummary(filteredLedger, project.budget);
  }, [filteredLedger, project.budget]);

  const vendorSummary = useMemo(() => {
    const map = {};
    filteredLedger.forEach((l) => {
      if (!l.vendor || !l.item) return;

      const qty = Number(l.quantity || 0);
      const unit = l.unit || "";

      if (!map[l.vendor]) map[l.vendor] = {};
      if (!map[l.vendor][l.item]) {
        map[l.vendor][l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.vendor][l.item].qty += qty;
      map[l.vendor][l.item].spent += Number(l.spent || 0);
    });
    return map;
  }, [filteredLedger]);

  const itemSummary = useMemo(() => {
    const map = {};
    filteredLedger.forEach((l) => {
      if (!l.item) return;

      const qty = Number(l.quantity || 0);
      const unit = l.unit || "";

      if (!map[l.item]) {
        map[l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.item].qty += qty;
      map[l.item].spent += Number(l.spent || 0);
    });
    return map;
  }, [filteredLedger]);

  const groupedLedger = useMemo(() => {
    const map = {};
    filteredLedger.forEach((l) => {
      if (!map[l.transactionId]) {
        map[l.transactionId] = {
          date: l.date,
          vendor: l.vendor,
          project: l.project,
          items: [],
          total: 0,
          transactionId: l.transactionId,
        };
      }
      map[l.transactionId].items.push({
        name: l.item,
        quantity: l.quantity,
        unit: l.unit,
        spent: l.spent,
      });
      map[l.transactionId].total += Number(l.spent || 0);
    });
    return Object.values(map);
  }, [filteredLedger]);

  const sortedGroupedLedger = useMemo(() => {
    return sortTransactions(groupedLedger, sortKey, sortDirection);
  }, [groupedLedger, sortKey, sortDirection]);

  // Total sums of transactions in details grid
  const totalAmountSum = useMemo(() => {
    return sortedGroupedLedger.reduce((sum, tx) => sum + tx.total, 0);
  }, [sortedGroupedLedger]);

  // Paginated details grid rows
  const paginatedLedger = useMemo(() => {
    if (limit === "All") return sortedGroupedLedger;
    const startIndex = (page - 1) * limit;
    return sortedGroupedLedger.slice(startIndex, startIndex + Number(limit));
  }, [sortedGroupedLedger, page, limit]);

  const totalPages = useMemo(() => {
    if (limit === "All" || !limit) return 1;
    return Math.ceil(sortedGroupedLedger.length / limit);
  }, [sortedGroupedLedger.length, limit]);

  /* ---------------- Advanced Forecasting and Insights ---------------- */

  const utilization =
    project.budget > 0 ? (project.totalSpent / project.budget) * 100 : 0;
  const isBudgetExceeded =
    project.totalSpent > project.budget && project.budget > 0;

  let progressColor = "bg-green-500";
  if (utilization > 90) progressColor = "bg-red-500";
  else if (utilization > 75) progressColor = "bg-yellow-500";

  const advancedInsights = useMemo(() => {
    if (!filteredLedger || filteredLedger.length === 0) return null;

    const dates = filteredLedger
      .map((l) => new Date(l.date).getTime())
      .filter(Boolean);
    const minDate = dates.length > 0 ? Math.min(...dates) : null;
    const maxDate = dates.length > 0 ? Math.max(...dates) : null;

    let dailySpendRate = 0;
    if (minDate && maxDate && maxDate !== minDate) {
      const days = (maxDate - minDate) / (1000 * 60 * 60 * 24);
      dailySpendRate = summaryMetrics.filteredSpent / (days || 1);
    } else {
      dailySpendRate = summaryMetrics.filteredSpent / filteredLedger.length;
    }

    const remaining = project.remainingBudget;
    let exhaustionDateStr = "N/A (Exceeded)";
    if (remaining > 0 && dailySpendRate > 0) {
      const daysRemaining = remaining / dailySpendRate;
      if (daysRemaining < 3650) {
        const estDate = new Date();
        estDate.setDate(estDate.getDate() + Math.ceil(daysRemaining));
        exhaustionDateStr = estDate.toLocaleDateString("en-IN", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
      } else {
        exhaustionDateStr = "Stable (> 10 Years)";
      }
    } else if (remaining <= 0 && project.budget > 0) {
      exhaustionDateStr = "Exhausted";
    } else if (dailySpendRate === 0) {
      exhaustionDateStr = "No Spend Trend";
    }

    const vendorsSumList = calculateVendorSummary(
      filteredLedger,
      summaryMetrics.filteredSpent,
    );
    const topVendor = vendorsSumList[0]
      ? `${vendorsSumList[0].vendorName} (${formatCurrency(vendorsSumList[0].totalSpent)})`
      : "N/A";

    const itemsSumList = calculateItemSummary(filteredLedger, project.budget);
    const sortedItems = [...itemsSumList].sort(
      (a, b) => b.totalSpent - a.totalSpent,
    );
    const topDrivers =
      sortedItems
        .slice(0, 3)
        .map((it) => `${it.itemName} (${formatCurrency(it.totalSpent)})`)
        .join(", ") || "N/A";

    return {
      dailySpendRate,
      exhaustionDateStr,
      topVendor,
      topDrivers,
    };
  }, [filteredLedger, project, summaryMetrics.filteredSpent]);

  /* ---------------- Recharts Prepared Datasets ---------------- */

  const monthlyData = useMemo(() => {
    const map = {};
    filteredLedger.forEach((l) => {
      if (!l.date) return;
      const date = new Date(l.date);
      const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!map[yearMonth]) {
        map[yearMonth] = { name: yearMonth, spend: 0, qty: 0 };
      }
      map[yearMonth].spend += Number(l.spent || 0);
      map[yearMonth].qty += Number(l.quantity || 0);
    });
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredLedger]);

  const vendorSpendData = useMemo(() => {
    const sum = calculateVendorSummary(
      filteredLedger,
      summaryMetrics.filteredSpent,
    );
    return sum.slice(0, 10).map((v) => ({
      name: v.vendorName,
      value: v.totalSpent,
    }));
  }, [filteredLedger, summaryMetrics.filteredSpent]);

  const itemSpendData = useMemo(() => {
    const sum = calculateItemSummary(filteredLedger, project.budget);
    return sum
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10)
      .map((it) => ({
        name: it.itemName,
        value: it.totalSpent,
      }));
  }, [filteredLedger, project.budget]);

  const budgetVsActualData = useMemo(() => {
    return [
      { name: "Budget", Amount: project.budget },
      { name: "Total Spend", Amount: project.totalSpent },
      { name: "Remaining", Amount: Math.max(0, project.remainingBudget) },
    ];
  }, [project]);

  const CHART_COLORS = [
    "#3b82f6",
    "#10b981",
    "#8b5cf6",
    "#f59e0b",
    "#ec4899",
    "#14b8a6",
    "#f43f5e",
    "#6366f1",
  ];

  /* ---------------- Dropdown options builders ---------------- */

  const projectOptions = useMemo(() => {
    return [
      { value: "", label: "All Projects" },
      ...tenders.map((t) => ({ value: t._id, label: t.workName })),
    ];
  }, [tenders]);

  const vendorOptions = useMemo(() => {
    return [
      { value: "", label: "All Vendors" },
      ...vendors.map((v) => ({ value: v._id, label: v.name })),
    ];
  }, [vendors]);

  const itemOptions = useMemo(() => {
    return [
      { value: "", label: "All Items" },
      ...items.map((i) => ({ value: i._id, label: i.itemName })),
    ];
  }, [items]);

  /* ---------------- Active Chips builder ---------------- */

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.tenderId) {
      const p = tenders.find((t) => t._id === filters.tenderId);
      chips.push({
        key: "tenderId",
        label: `Project: ${p ? p.workName : "Selected"}`,
      });
    }
    if (filters.vendorId) {
      const v = vendors.find((v) => v._id === filters.vendorId);
      chips.push({
        key: "vendorId",
        label: `Vendor: ${v ? v.name : "Selected"}`,
      });
    }
    if (filters.itemId) {
      const i = items.find((i) => i._id === filters.itemId);
      chips.push({
        key: "itemId",
        label: `Item: ${i ? i.itemName : "Selected"}`,
      });
    }
    if (filters.fromDate) {
      chips.push({
        key: "fromDate",
        label: `From: ${formatDate(filters.fromDate)}`,
      });
    }
    if (filters.toDate) {
      chips.push({ key: "toDate", label: `To: ${formatDate(filters.toDate)}` });
    }
    if (filters.searchText) {
      chips.push({
        key: "searchText",
        label: `Search: "${filters.searchText}"`,
      });
    }
    return chips;
  }, [filters, tenders, vendors, items]);

  /* ---------------- Event Handlers ---------------- */

  const handleApplyFilters = () => {
    setFilters(tempFilters);
    if (tempFilters.tenderId !== project.id) {
      loadLedger(tempFilters.tenderId);
    }
  };

  const handleResetFilters = () => {
    const defaults = {
      tenderId: "",
      vendorId: "",
      itemId: "",
      fromDate: "",
      toDate: "",
      searchText: "",
    };
    setFilters(defaults);
    setTempFilters(defaults);
    loadLedger("");
  };

  const handleRefresh = () => {
    loadLedger(filters.tenderId);
  };

  const handleRemoveChip = (key) => {
    const updated = { ...filters, [key]: "" };
    setFilters(updated);
    setTempFilters((prev) => ({ ...prev, [key]: "" }));
    if (key === "tenderId") {
      loadLedger("");
    }
  };

  const handleDateShortcut = (shortcut) => {
    if (shortcut === "clear") {
      setTempFilters((prev) => ({ ...prev, fromDate: "", toDate: "" }));
    } else {
      const range = getDateShortcutRange(shortcut);
      setTempFilters((prev) => ({
        ...prev,
        fromDate: range.from,
        toDate: range.to,
      }));
    }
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

  /* ---------------- Exports triggers ---------------- */

  const handleExportPDF = () => {
    const activeProjectMeta = {
      name: project.name,
      budget: project.budget,
      totalSpent: project.totalSpent,
      remainingBudget: project.remainingBudget,
    };
    const activeFiltersMeta = {
      projectName: selectedTender?.workName,
      vendorName: selectedVendor?.name,
      itemName: selectedItem?.itemName,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      searchText: filters.searchText,
    };
    exportProjectPDF(filteredLedger, activeProjectMeta, activeFiltersMeta, {
      visibleColumns,
    });
  };

  const handleExportExcel = () => {
    const activeProjectMeta = {
      name: project.name,
      budget: project.budget,
      totalSpent: project.totalSpent,
      remainingBudget: project.remainingBudget,
    };
    const activeFiltersMeta = {
      projectName: selectedTender?.workName,
      vendorName: selectedVendor?.name,
      itemName: selectedItem?.itemName,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      searchText: filters.searchText,
    };
    exportProjectExcel(filteredLedger, activeProjectMeta, activeFiltersMeta, {
      visibleColumns,
    });
  };

  const handleExportCSV = () => {
    const activeFiltersMeta = {
      projectName: selectedTender?.workName,
      vendorName: selectedVendor?.name,
      itemName: selectedItem?.itemName,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      searchText: filters.searchText,
    };
    exportProjectCSV(filteredLedger, {
      visibleColumns,
      filters: activeFiltersMeta,
    });
  };

  /* ---------------- Print Handler ---------------- */

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printStyles = `
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #111827; }
      h1 { font-size: 24px; color: #2563eb; margin-bottom: 5px; }
      h2 { font-size: 16px; color: #4b5563; margin-bottom: 20px; }
      table { border-collapse: collapse; width: 100%; margin-top: 15px; }
      th, td { border: 1px solid #e5e7eb; padding: 10px; text-align: left; font-size: 12px; }
      th { background-color: #f9fafb; font-weight: 600; }
      .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 25px; }
      .card { border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; }
      .card-title { font-size: 12px; color: #6b7280; }
      .card-value { font-size: 18px; font-weight: bold; margin-top: 5px; font-family: monospace; font-variant-numeric: tabular-nums; white-space: normal; overflow-wrap: anywhere; word-break: break-word; }
      .text-right { text-align: right; font-family: monospace; font-variant-numeric: tabular-nums; white-space: normal; overflow-wrap: anywhere; word-break: break-word; }
      .text-red { color: #dc2626; font-weight: 600; }
    `;

    const summaryHtml = `
      <div class="summary-grid">
        <div class="card">
          <div class="card-title">Project Budget</div>
          <div class="card-value">${formatCurrency(project.budget)}</div>
        </div>
        <div class="card">
          <div class="card-title">Total Spend</div>
          <div class="card-value">${formatCurrency(project.totalSpent)}</div>
        </div>
        <div class="card">
          <div class="card-title">Remaining Budget</div>
          <div class="card-value">${formatCurrency(project.remainingBudget)}</div>
        </div>
      </div>
    `;

    let tableHtml = "";

    if (view === "VENDOR") {
      tableHtml = `
        <h2>Vendor Summary</h2>
        <table>
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Items Supplied</th>
              <th class="text-right">Total Spend</th>
            </tr>
          </thead>
          <tbody>
            ${Object.entries(vendorSummary)
              .map(
                ([vendor, items]) => `
              <tr>
                <td><strong>${vendor}</strong></td>
                <td>
                  ${Object.entries(items)
                    .map(([item, d]) => `${item} (${d.qty} ${d.unit})`)
                    .join(", ")}
                </td>
                <td class="text-right text-red">${formatCurrency(Object.values(items).reduce((sum, d) => sum + d.spent, 0))}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
      `;
    } else if (view === "ITEM") {
      tableHtml = `
        <h2>Item Summary</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Total Quantity</th>
              <th class="text-right">Total Spend</th>
            </tr>
          </thead>
          <tbody>
            ${Object.entries(itemSummary)
              .map(
                ([item, d]) => `
              <tr>
                <td>${item}</td>
                <td>${d.qty} ${d.unit}</td>
                <td class="text-right text-red">${formatCurrency(d.spent)}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
      `;
    } else {
      tableHtml = `
        <h2>Ledger Details</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Vendor</th>
              <th>Items</th>
              <th class="text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody>
            ${groupedLedger
              .map(
                (tx) => `
              <tr>
                <td>${formatDate(tx.date)}</td>
                <td>${tx.vendor}</td>
                <td>${tx.items.map((it) => `${it.name} (${it.quantity} ${it.unit})`).join(", ")}</td>
                <td class="text-right text-red">${formatCurrency(tx.total)}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
      `;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Project Cost Ledger Print</title>
          <style>${printStyles}</style>
        </head>
        <body>
          <h1>Project Cost Ledger Report</h1>
          <h2>Project: ${project.name}</h2>
          ${summaryHtml}
          ${tableHtml}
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

  /* ---------------- 12 KPIs metrics configuration ---------------- */


  const columnLabels = Object.fromEntries(
    Object.keys(visibleColumns).map((k) => [k, k === "transactionId" ? "Tx ID" : k.charAt(0).toUpperCase() + k.slice(1)]),
  );
  const setTemp = (key) => (val) => setTempFilters((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="page">
      <PageHeader
        title="Project ledger"
        description="Spend, vendors and materials per tender, with budget tracking"
        actions={
          <>
            <button onClick={handleRefresh} className="btn btn-secondary" title="Reload data">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            {view === "LEDGER" && <ColumnsMenu columns={columnLabels} visible={visibleColumns} onToggle={toggleColumnVisibility} />}
            <ExportMenu
              disabled={filteredLedger.length === 0}
              onPDF={handleExportPDF}
              onExcel={handleExportExcel}
              onCSV={handleExportCSV}
              onPrint={handlePrint}
            />
          </>
        }
      />

      <div className="card card-body space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <SharedDropdown label="Project (tender)" options={projectOptions} value={tempFilters.tenderId} onChange={setTemp("tenderId")} placeholder="All projects" />
          <SharedDropdown label="Vendor" options={vendorOptions} value={tempFilters.vendorId} onChange={setTemp("vendorId")} placeholder="All vendors" />
          <SharedDropdown label="Material / item" options={itemOptions} value={tempFilters.itemId} onChange={setTemp("itemId")} placeholder="All items" />
          <Field label="From">
            <input type="date" value={tempFilters.fromDate} onChange={(e) => setTemp("fromDate")(e.target.value)} className="input" />
          </Field>
          <Field label="To">
            <input type="date" value={tempFilters.toDate} onChange={(e) => setTemp("toDate")(e.target.value)} className="input" />
          </Field>
          <Field label="Search">
            <input
              type="search"
              value={tempFilters.searchText}
              onChange={(e) => setTemp("searchText")(e.target.value)}
              placeholder="Items, vendors…"
              className="input"
            />
          </Field>
        </div>
        <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
          <DateShortcuts
            onSelect={handleDateShortcut}
            onClear={() => handleDateShortcut("clear")}
            hasDates={!!(tempFilters.fromDate || tempFilters.toDate)}
            shortcuts={[
              ["thisMonth", "This month"],
              ["lastMonth", "Last month"],
              ["last3Months", "3 months"],
              ["last6Months", "6 months"],
              ["thisFinancialYear", "This FY"],
              ["previousFinancialYear", "Previous FY"],
            ]}
          />
          <div className="flex shrink-0 gap-2">
            <button onClick={handleResetFilters} className="btn btn-secondary">
              Reset
            </button>
            <button onClick={handleApplyFilters} className="btn btn-primary">
              Apply filters
            </button>
          </div>
        </div>
        <FilterChips chips={activeChips} onRemove={handleRemoveChip} onClearAll={handleResetFilters} />
      </div>

        {/* Budget Status progress bar */}
        {project.budget > 0 && (
          <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 w-full">
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-gray-800 dark:text-gray-200">
                  Budget Limit Progress
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 whitespace-normal">
                  Budget status calculations reflect the total work value vs
                  utilized spend
                </p>
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold uppercase px-3 py-1 rounded-full shrink-0 ${
                  utilization > 90
                    ? "bg-red-100 dark:bg-red-950/30 text-red-600"
                    : utilization > 75
                      ? "bg-yellow-100 dark:bg-yellow-950/30 text-yellow-600"
                      : "bg-green-100 dark:bg-green-950/30 text-green-600"
                }`}
              >
                {utilization.toFixed(1)}% Used
              </span>
            </div>

            <div className="space-y-2">
              <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3.5 overflow-hidden">
                <div
                  className={`h-full ${progressColor} transition-all duration-500`}
                  style={{ width: `${Math.min(100, utilization)}%` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 w-full">
                <span className="whitespace-normal break-all animate-none" style={{ overflowWrap: "anywhere" }}>
                  Spent: <strong className="tabular-nums">{formatCurrency(project.totalSpent)}</strong>
                </span>
                <span className="whitespace-normal break-all text-left sm:text-right" style={{ overflowWrap: "anywhere" }}>
                  Remaining: <strong className="tabular-nums">{formatCurrency(project.remainingBudget)}</strong> / Budget: <strong className="tabular-nums">{formatCurrency(project.budget)}</strong>
                </span>
              </div>
            </div>

            {isBudgetExceeded && (
              <div 
                className="text-red-600 dark:text-red-400 font-bold text-xs sm:text-sm bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl p-4 flex items-start sm:items-center gap-3 whitespace-normal break-all"
                style={{ overflowWrap: "anywhere" }}
              >
                <span className="w-3 h-3 rounded-full bg-red-650 animate-ping shrink-0 mt-1 sm:mt-0" />
                <span>
                  Budget exceeded by{" "}
                  <strong className="tabular-nums">{formatCurrency(project.totalSpent - project.budget)}</strong>!
                </span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <UiStatCard label="Filtered spend" value={<Amount value={summaryMetrics.filteredSpent} />} hint={`${summaryMetrics.totalTransactions} transactions`} />
          <UiStatCard label="Vendors" value={summaryMetrics.uniqueVendors} hint={`${summaryMetrics.uniqueItems} items`} />
          <UiStatCard label="Average transaction" value={<Amount value={summaryMetrics.averageValue} />} />
          <UiStatCard label="Largest transaction" value={<Amount value={summaryMetrics.largestValue} />} />
        </div>

        {/* View Switches Tabs */}
        <div className="flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
          {[
            { key: "VENDOR", label: "Vendor Summary" },
            { key: "ITEM", label: "Item Summary" },
            { key: "LEDGER", label: "Ledger Details" },
            { key: "ANALYTICS", label: "Analytics" },
            { key: "BUDGET_REPORT", label: "Budget Forecast" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setView(tab.key)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                view === tab.key
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body Renderings */}
        {loading ? (
          <div className="card">
            <TableSkeleton rows={6} />
          </div>
        ) : filteredLedger.length === 0 ? (
          <div className="card">
            <EmptyState title="No records match these filters" description="Reset or change the filters to see project transactions." />
          </div>
        ) : (
          <>
            {/* Vendor Summary Tab */}
            {view === "VENDOR" &&
              Object.entries(vendorSummary).map(([vendor, items]) => (
                <div
                  key={vendor}
                  className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-5 transition-colors duration-300"
                >
                  <div className="border-b dark:border-gray-800 pb-3 flex justify-between items-center">
                    <div>
                      <h2 className="font-bold text-lg text-gray-800 dark:text-gray-100">
                        {vendor}
                      </h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {Object.keys(items).length} unique items supplied
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 px-3 py-1 rounded-full border border-gray-100 dark:border-gray-880">
                      Total:{" "}
                      {formatCurrency(
                        Object.values(items).reduce(
                          (sum, d) => sum + d.spent,
                          0,
                        ),
                      )}
                    </span>
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                        <tr>
                          <th className="p-3 text-left">Item Name</th>
                          <th className="p-3 text-left">Total Qty Supplied</th>
                          <th className="p-3 text-right min-w-[160px]">Total Spent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-150 dark:divide-gray-800 bg-white dark:bg-gray-855">
                        {Object.entries(items).map(([item, d]) => (
                          <tr
                            key={item}
                            className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                          >
                            <td className="p-3 font-medium text-gray-950 dark:text-gray-100">
                              {item}
                            </td>
                            <td className="p-3 text-gray-600 dark:text-gray-400">
                              {d.qty} {d.unit}
                            </td>
                            <td className="p-3 text-right text-red-600 dark:text-red-400 font-bold tabular-nums whitespace-nowrap min-w-[160px]">
                              {formatCurrency(d.spent)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Clean List */}
                  <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-800">
                    {Object.entries(items).map(([item, d]) => (
                      <div
                        key={item}
                        className="py-4 flex justify-between items-center"
                      >
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-gray-200">
                            {item}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {d.qty} {d.unit}
                          </p>
                        </div>
                        <p className="text-lg font-bold text-red-600 dark:text-red-400 font-mono">
                          {formatCurrency(d.spent)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

            {/* Item Summary Tab */}
            {view === "ITEM" && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-4">
                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 border-b dark:border-gray-800 pb-3">
                  Item Breakdown Summary
                </h3>

                {/* Desktop view */}
                <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800 text-gray-655 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-855">
                      <tr>
                        <th className="p-3 text-left">Item Name</th>
                        <th className="p-3 text-left">Aggregated Quantity</th>
                        <th className="p-3 text-right min-w-[160px]">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150 dark:divide-gray-800 bg-white dark:bg-gray-900">
                      {Object.entries(itemSummary).map(([item, d]) => (
                        <tr
                          key={item}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          <td className="p-3 font-semibold text-gray-900 dark:text-gray-100">
                            {item}
                          </td>
                          <td className="p-3 text-gray-600 dark:text-gray-400">
                            {d.qty} {d.unit}
                          </td>
                          <td className="p-3 text-right text-red-600 dark:text-red-400 font-bold tabular-nums whitespace-nowrap min-w-[160px]">
                            {formatCurrency(d.spent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view */}
                <div className="md:hidden divide-y divide-gray-150 dark:divide-gray-800">
                  {Object.entries(itemSummary).map(([item, d]) => (
                    <div
                      key={item}
                      className="py-4 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                          {item}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {d.qty} {d.unit}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-red-655 dark:text-red-400 font-mono">
                        {formatCurrency(d.spent)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ledger Details Grid Tab */}
            {view === "LEDGER" && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 sm:p-6 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b dark:border-gray-800 pb-3 gap-3">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    Transaction Details Ledger
                  </h3>

                  {/* Rows selector per page */}
                  <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 self-end sm:self-auto">
                    <span>Rows per page:</span>
                    <select
                      value={limit}
                      onChange={(e) => {
                        setLimit(
                          e.target.value === "All"
                            ? "All"
                            : Number(e.target.value),
                        );
                        setPage(1);
                      }}
                      className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 rounded px-2 py-1 text-xs focus:outline-none"
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                      <option value="All">All</option>
                    </select>
                  </div>
                </div>

                {/* Desktop Grid View */}
                <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-gray-800">
                      <tr>
                        {visibleColumns.date && (
                          <th
                            className="p-3 text-left cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-750"
                            onClick={() => toggleSort("date")}
                          >
                            Date{" "}
                            {sortKey === "date"
                              ? sortDirection === "asc"
                                ? "▲"
                                : "▼"
                              : ""}
                          </th>
                        )}
                        {visibleColumns.transactionId && (
                          <th
                            className="p-3 text-left cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-750"
                            onClick={() => toggleSort("transactionId")}
                          >
                            Transaction ID{" "}
                            {sortKey === "transactionId"
                              ? sortDirection === "asc"
                                ? "▲"
                                : "▼"
                              : ""}
                          </th>
                        )}
                        {visibleColumns.vendor && (
                          <th
                            className="p-3 text-left cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-750"
                            onClick={() => toggleSort("vendor")}
                          >
                            Vendor{" "}
                            {sortKey === "vendor"
                              ? sortDirection === "asc"
                                ? "▲"
                                : "▼"
                              : ""}
                          </th>
                        )}
                        {visibleColumns.items && (
                          <th className="p-3 text-left">Items Details</th>
                        )}
                        {visibleColumns.total && (
                          <th
                            className="p-3 text-right cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-750 font-semibold min-w-[160px]"
                            onClick={() => toggleSort("total")}
                          >
                            Total Amount{" "}
                            {sortKey === "total"
                              ? sortDirection === "asc"
                                ? "▲"
                                : "▼"
                              : ""}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150 dark:divide-gray-800 bg-white dark:bg-gray-900">
                      {paginatedLedger.map((tx, i) => (
                        <tr
                          key={i}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          {visibleColumns.date && (
                            <td className="p-3 text-gray-900 dark:text-gray-100 whitespace-nowrap">
                              {formatDate(tx.date)}
                            </td>
                          )}
                          {visibleColumns.transactionId && (
                            <td
                              className="p-3 text-gray-600 dark:text-gray-400 text-xs truncate max-w-[120px]"
                              title={tx.transactionId}
                            >
                              {tx.transactionId}
                            </td>
                          )}
                          {visibleColumns.vendor && (
                            <td className="p-3 font-semibold text-gray-900 dark:text-gray-100">
                              {tx.vendor}
                            </td>
                          )}
                          {visibleColumns.items && (
                            <td className="p-3 text-gray-900 dark:text-gray-100 relative group">
                              {tx.items.length > 0 && (
                                <>
                                  <span className="font-medium">
                                    {tx.items[0].name}
                                  </span>
                                  {tx.items.length === 1 && (
                                    <span className="text-xs text-gray-500 ml-1 select-none">
                                      — {tx.items[0].quantity}{" "}
                                      {tx.items[0].unit}
                                    </span>
                                  )}
                                  {tx.items.length > 1 && (
                                    <span className="text-xs text-blue-500 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded-full ml-2 font-semibold select-none">
                                      + {tx.items.length - 1} more
                                    </span>
                                  )}

                                  {/* Hover Tooltip Overlay */}
                                  {tx.items.length > 1 && (
                                    <div className="absolute left-0 mt-2 hidden group-hover:block bg-white dark:bg-gray-800 border border-gray-250 dark:border-gray-700 shadow-xl rounded-xl p-4 z-40 w-72 text-gray-900 dark:text-gray-100">
                                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 select-none border-b dark:border-gray-700 pb-1">
                                        All Transaction Items
                                      </p>
                                      <div className="space-y-2 text-xs">
                                        {tx.items.map((item, idx) => (
                                          <div
                                            key={idx}
                                            className="flex justify-between items-center"
                                          >
                                            <span className="font-semibold">
                                              {item.name}
                                            </span>
                                            <span className="text-gray-500">
                                              {item.quantity} {item.unit} —{" "}
                                              {formatCurrency(item.spent)}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}
                            </td>
                          )}
                          {visibleColumns.total && (
                            <td className="p-3 text-right font-bold text-red-655 dark:text-red-400 tabular-nums whitespace-nowrap min-w-[160px]">
                              {formatCurrency(tx.total)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>

                    {/* Footers for Totals summary */}
                    <tfoot className="bg-gray-50 dark:bg-gray-800 font-bold border-t border-gray-250 dark:border-gray-750">
                      <tr>
                        {visibleColumns.date && (
                          <td className="p-3 text-gray-500">Total Sum</td>
                        )}
                        {visibleColumns.transactionId && (
                          <td className="p-3"></td>
                        )}
                        {visibleColumns.vendor && <td className="p-3"></td>}
                        {visibleColumns.items && (
                          <td className="p-3 text-gray-555 dark:text-gray-400 select-none">
                            {sortedGroupedLedger.length} Record(s)
                          </td>
                        )}
                        {visibleColumns.total && (
                          <td className="p-3 text-right text-red-600 dark:text-red-400 text-base tabular-nums whitespace-nowrap min-w-[160px] border-l border-gray-200 dark:border-gray-755">
                            {formatCurrency(totalAmountSum)}
                          </td>
                        )}
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile Cards Details List */}
                <div className="md:hidden space-y-4">
                  {paginatedLedger.map((tx, i) => (
                    <div
                      key={i}
                      className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-750 rounded-xl p-4 shadow-sm space-y-3 transition-all"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-gray-900 dark:text-gray-100">
                            {tx.vendor}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatDate(tx.date)}
                          </p>
                        </div>
                        <span className="text-xs text-gray-400 truncate max-w-[100px] bg-gray-50 dark:bg-gray-900 px-2 py-0.5 rounded border dark:border-gray-800">
                          {tx.transactionId}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">
                          Items List
                        </p>
                        <div className="text-sm text-gray-700 dark:text-gray-300">
                          {tx.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-xs py-0.5 border-b border-gray-100 dark:border-gray-750/30"
                            >
                              <span>
                                {item.name} ({item.quantity} {item.unit})
                              </span>
                              <span className="font-semibold text-gray-900 dark:text-gray-200">
                                {formatCurrency(item.spent)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t dark:border-gray-700 flex justify-between items-center">
                        <span className="text-xs text-gray-400 font-bold uppercase">
                          Total Transaction
                        </span>
                        <span className="text-lg font-semibold text-red-600 dark:text-red-400 font-mono">
                          {formatCurrency(tx.total)}
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="p-3 bg-red-50/50 dark:bg-red-950/10 border border-red-100 dark:border-red-900/30 rounded-xl flex justify-between items-center text-sm font-semibold">
                    <span className="text-gray-500">Totals Summary:</span>
                    <span className="text-red-600 dark:text-red-400 text-base font-bold">
                      {formatCurrency(totalAmountSum)}
                    </span>
                  </div>
                </div>

                {/* Pagination Toolbar */}
                {limit !== "All" && totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t dark:border-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-405">
                      Showing page {page} of {totalPages} (Total{" "}
                      {sortedGroupedLedger.length} items)
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed select-none"
                      >
                        ◄ Previous
                      </button>

                      {Array.from(
                        { length: totalPages },
                        (_, idx) => idx + 1,
                      ).map((pNum) => {
                        // pagination collapse if too many pages
                        if (
                          totalPages > 6 &&
                          Math.abs(pNum - page) > 1 &&
                          pNum !== 1 &&
                          pNum !== totalPages
                        ) {
                          if (pNum === 2 || pNum === totalPages - 1) {
                            return (
                              <span
                                key={pNum}
                                className="text-gray-400 text-xs select-none px-1"
                              >
                                ...
                              </span>
                            );
                          }
                          return null;
                        }
                        return (
                          <button
                            key={pNum}
                            onClick={() => setPage(pNum)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all select-none ${
                              page === pNum
                                ? "bg-blue-600 text-white shadow-md"
                                : "border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-805 text-gray-700 dark:text-gray-300 hover:bg-gray-55"
                            }`}
                          >
                            {pNum}
                          </button>
                        );
                      })}

                      <button
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={page === totalPages}
                        className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-55 dark:hover:bg-gray-750 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed select-none"
                      >
                        Next ►
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Recharts Analytics Dashboard Tab */}
            {view === "ANALYTICS" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1. Monthly Spend Trend */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Monthly Spend Trend
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Aggregated material spent over monthly intervals
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {monthlyData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={monthlyData}
                          margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={darkMode ? "#374151" : "#e5e7eb"}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                          />
                          <YAxis
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                            tickFormatter={(val) => `₹${val}`}
                          />
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="spend"
                            name="Spend Amount"
                            stroke="#3b82f6"
                            strokeWidth={3}
                            activeDot={{ r: 8 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No monthly spend data available
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Quantity Purchased Trend */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Quantity Purchased Trend
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Total volume of material purchased over monthly intervals
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {monthlyData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={monthlyData}
                          margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={darkMode ? "#374151" : "#e5e7eb"}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                          />
                          <YAxis stroke={darkMode ? "#9ca3af" : "#4b5563"} />
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="qty"
                            name="Items Quantity"
                            stroke="#10b981"
                            strokeWidth={3}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No monthly quantity data available
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Top Spending Vendors */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Top Vendors Spending
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Top 10 vendors by total spend on active items
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {vendorSpendData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={vendorSpendData}
                          layout="vertical"
                          margin={{ top: 10, right: 10, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={darkMode ? "#374151" : "#e5e7eb"}
                          />
                          <XAxis
                            type="number"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                            tickFormatter={(val) => `₹${val}`}
                          />
                          <YAxis
                            dataKey="name"
                            type="category"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                            width={80}
                          />
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                          <Legend />
                          <Bar
                            dataKey="value"
                            name="Total Spend"
                            fill="#8b5cf6"
                          >
                            {vendorSpendData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No vendor spend data available
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Top Spending Items */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Top 10 Purchased Items
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Primary cost driver items and materials
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {itemSpendData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={itemSpendData}
                          margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={darkMode ? "#374151" : "#e5e7eb"}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                          />
                          <YAxis
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                            tickFormatter={(val) => `₹${val}`}
                          />
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                          <Legend />
                          <Bar dataKey="value" name="Spent" fill="#ec4899">
                            {itemSpendData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No item spend data available
                      </div>
                    )}
                  </div>
                </div>

                {/* 5. Item Spending Distribution (Pie Chart) */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Item Cost Distribution
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Share percentage of different cost items
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {itemSpendData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={itemSpendData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={85}
                            paddingAngle={4}
                            dataKey="value"
                            label={({ name, percent }) =>
                              `${name.substring(0, 10)} (${(percent * 100).toFixed(0)}%)`
                            }
                          >
                            {itemSpendData.map((entry, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No item cost data available
                      </div>
                    )}
                  </div>
                </div>

                {/* 6. Budget vs Actual Spend */}
                <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-250">
                      Budget vs Actual Spend
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Project budget comparison values
                    </p>
                  </div>
                  <div className="h-72 w-full">
                    {project.budget > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={budgetVsActualData}
                          margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={darkMode ? "#374151" : "#e5e7eb"}
                          />
                          <XAxis
                            dataKey="name"
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                          />
                          <YAxis
                            stroke={darkMode ? "#9ca3af" : "#4b5563"}
                            tickFormatter={(val) => `₹${val}`}
                          />
                          <Tooltip
                            content={<CustomTooltip darkMode={darkMode} />}
                          />
                          <Legend />
                          <Bar dataKey="Amount" fill="#3b82f6">
                            <Cell fill="#3b82f6" />
                            <Cell fill="#ef4444" />
                            <Cell fill="#10b981" />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
                        No budget data available (select a project)
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Budget Forecast & Exhaustion report Tab */}
            {view === "BUDGET_REPORT" && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-gray-900 p-5 sm:p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-6 transition-colors duration-300">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 border-b dark:border-gray-800 pb-3">
                    Budget Utilization & Forecasting
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 select-none">
                          Burn Progress Indicator
                        </p>
                        <div className="flex justify-between items-center text-sm font-semibold mb-1.5">
                          <span
                            className={
                              isBudgetExceeded
                                ? "text-red-500 font-bold"
                                : "text-gray-700 dark:text-gray-300"
                            }
                          >
                            {utilization.toFixed(1)}% Used
                          </span>
                          <span className="text-gray-500">
                            {formatCurrency(project.totalSpent)} /{" "}
                            {formatCurrency(project.budget)}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-4 overflow-hidden">
                          <div
                            className={`h-full ${progressColor} transition-all duration-500`}
                            style={{ width: `${Math.min(100, utilization)}%` }}
                          />
                        </div>
                      </div>

                      {isBudgetExceeded && (
                        <div className="text-red-600 dark:text-red-400 font-bold text-sm bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl p-4 flex items-center space-x-3">
                          <span className="w-3 h-3 rounded-full bg-red-650 animate-ping flex-shrink-0" />
                          <span>
                            ⚠️ CRITICAL: Project budget limit exceeded by{" "}
                            {formatCurrency(
                              project.totalSpent - project.budget,
                            )}
                            ! Costs need optimization.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Daily Burn Rate
                          </p>
                          <p className="text-lg font-bold text-gray-850 dark:text-gray-100 mt-1">
                            {formatCurrency(
                              advancedInsights?.dailySpendRate || 0,
                            )}
                            /day
                          </p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
                          <p className="text-xs text-gray-500 font-semibold uppercase">
                            Exhaustion Forecast
                          </p>
                          <p
                            className={`text-lg font-bold mt-1 ${isBudgetExceeded ? "text-red-500" : "text-emerald-500"}`}
                          >
                            {advancedInsights?.exhaustionDateStr}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider select-none">
                        Advanced Metrics Dashboard
                      </h4>
                      <div className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                        <div className="py-2.5 flex justify-between">
                          <span className="text-gray-500">
                            Top Spending Vendor
                          </span>
                          <span className="font-semibold text-gray-850 dark:text-gray-100">
                            {advancedInsights?.topVendor}
                          </span>
                        </div>
                        <div className="py-2.5 flex justify-between">
                          <span className="text-gray-500">
                            Top Cost Categories
                          </span>
                          <span
                            className="font-semibold text-gray-850 dark:text-gray-100 truncate max-w-xs"
                            title={advancedInsights?.topDrivers}
                          >
                            {advancedInsights?.topDrivers}
                          </span>
                        </div>
                        <div className="py-2.5 flex justify-between">
                          <span className="text-gray-500">
                            Active Supply Burn Days
                          </span>
                          <span className="font-semibold text-gray-850 dark:text-gray-100">
                            {filteredLedger && filteredLedger.length > 0
                              ? `${new Set(filteredLedger.map((l) => l.date.split("T")[0])).size} supply days`
                              : "0 days"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
    </div>
  );
}

export default ProjectLedger;
