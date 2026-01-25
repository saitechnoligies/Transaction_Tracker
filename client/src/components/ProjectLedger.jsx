import { useEffect, useMemo, useState } from "react";
import axiosInstance from "../apis/axiosInstance";

/* ---------------- Stat Card ---------------- */

function StatCard({ label, value = 0, color = "gray" }) {
  const map = {
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    red: "bg-red-50 border-red-200 text-red-800",
    green: "bg-green-50 border-green-200 text-green-800",
    purple: "bg-purple-50 border-purple-200 text-purple-800",
    gray: "bg-gray-50 border-gray-200 text-gray-800",
  };

  return (
    <div className={`border rounded-xl p-4 ${map[color]}`}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="text-xl sm:text-2xl font-bold">
        ₹{Number(value || 0).toFixed(2)}
      </p>
    </div>
  );
}

/* ---------------- MAIN PAGE ---------------- */

function ProjectLedger() {
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  const [filters, setFilters] = useState({
    tenderId: "",
    vendorId: "",
    itemId: "",
  });

  const [view, setView] = useState("VENDOR");

  const [project, setProject] = useState({
    id: null,
    name: "All Projects",
    budget: 0,
    totalSpent: 0,
    remainingBudget: 0,
  });

  const [filtered, setFiltered] = useState({
    spent: 0,
    transactionCount: 0,
  });

  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- Load Dropdowns ---------------- */

  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data || []));
    axiosInstance
      .get("/contact")
      .then((res) =>
        setVendors((res.data || []).filter((v) => v.contactType === "Vendor")),
      );
    axiosInstance.get("/item").then((res) => setItems(res.data || []));
  }, []);

  /* ---------------- Load Ledger ---------------- */

  const loadLedger = async () => {
    try {
      setLoading(true);

      const params = {};
      if (filters.tenderId) params.tenderId = filters.tenderId;
      if (filters.vendorId) params.vendorId = filters.vendorId;
      if (filters.itemId) params.itemId = filters.itemId;

      const res = await axiosInstance.get("/ledger/project", { params });

      setProject(res.data.project);
      setFiltered(res.data.filtered);
      setLedger(res.data.ledger || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, []);

  /* ---------------- Vendor Summary ---------------- */

  const vendorSummary = useMemo(() => {
    const map = {};
    ledger.forEach((l) => {
      if (!l.vendor || !l.item || !l.quantity) return;

      const [qtyStr, unit] = l.quantity.split(" ");
      const qty = Number(qtyStr || 0);

      if (!map[l.vendor]) map[l.vendor] = {};
      if (!map[l.vendor][l.item]) {
        map[l.vendor][l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.vendor][l.item].qty += qty;
      map[l.vendor][l.item].spent += Number(l.spent || 0);
    });

    return map;
  }, [ledger]);

  /* ---------------- Item Summary ---------------- */

  const itemSummary = useMemo(() => {
    const map = {};
    ledger.forEach((l) => {
      if (!l.item || !l.quantity) return;

      const [qtyStr, unit] = l.quantity.split(" ");
      const qty = Number(qtyStr || 0);

      if (!map[l.item]) {
        map[l.item] = { qty: 0, unit, spent: 0 };
      }

      map[l.item].qty += qty;
      map[l.item].spent += Number(l.spent || 0);
    });

    return map;
  }, [ledger]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-4 sm:p-6 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold">
            Project Cost Ledger
          </h1>
          <p className="text-sm text-gray-500">
            Budget vs expenditure & material tracking
          </p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <select
            className="border rounded-lg p-2 w-full"
            value={filters.tenderId}
            onChange={(e) =>
              setFilters({ ...filters, tenderId: e.target.value })
            }
          >
            <option value="">All Projects</option>
            {tenders.map((t) => (
              <option key={t._id} value={t._id}>
                {t.workName}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg p-2 w-full"
            value={filters.vendorId}
            onChange={(e) =>
              setFilters({ ...filters, vendorId: e.target.value })
            }
          >
            <option value="">All Vendors</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>

          <select
            className="border rounded-lg p-2 w-full"
            value={filters.itemId}
            onChange={(e) => setFilters({ ...filters, itemId: e.target.value })}
          >
            <option value="">All Items</option>
            {items.map((i) => (
              <option key={i._id} value={i._id}>
                {i.itemName}
              </option>
            ))}
          </select>

          <button
            onClick={loadLedger}
            className="bg-blue-600 text-white rounded-lg px-4 py-2 w-full"
          >
            Apply Filters
          </button>
        </div>

        {/* Project Summary */}
        <div>
          <h2 className="font-semibold mb-3">
            Project Summary ({project.name})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              label="Project Budget"
              value={project.budget}
              color="blue"
            />
            <StatCard
              label="Total Project Spend"
              value={project.totalSpent}
              color="red"
            />
            <StatCard
              label="Remaining Budget"
              value={project.remainingBudget}
              color="green"
            />
          </div>
        </div>

        {/* Filtered Insights */}
        <div>
          <h2 className="font-semibold mb-3">Filtered Insights</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard
              label="Filtered Spend"
              value={filtered.spent}
              color="purple"
            />
            <div className="border rounded-xl p-4 bg-gray-50">
              <p className="text-sm text-gray-600">Transactions</p>
              <p className="text-xl sm:text-2xl font-bold">
                {filtered.transactionCount}
              </p>
            </div>
          </div>
        </div>

        {/* View Switch */}
        <div className="flex flex-wrap gap-3">
          {["VENDOR", "ITEM", "LEDGER"].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-2 rounded-lg border ${
                view === v ? "bg-blue-600 text-white" : "bg-white text-gray-700"
              }`}
            >
              {v === "VENDOR"
                ? "Vendor Summary"
                : v === "ITEM"
                  ? "Item Summary"
                  : "Ledger Details"}
            </button>
          ))}
        </div>

        {/* Vendor Summary */}
        {/* Vendor Summary */}
        {view === "VENDOR" &&
          Object.entries(vendorSummary).map(([vendor, items]) => (
            <div
              key={vendor}
              className="bg-white border rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
            >
              {/* Vendor Header */}
              <div className="border-b pb-3">
                <h2 className="font-semibold text-lg text-gray-800">
                  {vendor}
                </h2>
                <p className="text-xs text-gray-500">
                  {Object.keys(items).length} items supplied
                </p>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3 text-left">Item</th>
                      <th className="p-3 text-left">Total Qty</th>
                      <th className="p-3 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(items).map(([item, d]) => (
                      <tr key={item} className="border-t hover:bg-gray-50">
                        <td className="p-3">{item}</td>
                        <td className="p-3">
                          {d.qty} {d.unit}
                        </td>
                        <td className="p-3 text-right text-red-600 font-medium">
                          ₹{d.spent.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Clean List */}
              <div className="md:hidden divide-y">
                {Object.entries(items).map(([item, d]) => (
                  <div
                    key={item}
                    className="py-4 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium text-gray-800">{item}</p>
                      <p className="text-xs text-gray-500">
                        {d.qty} {d.unit}
                      </p>
                    </div>

                    <p className="text-lg font-semibold text-red-600">
                      ₹{d.spent.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}

        {/* Item Summary */}
        {view === "ITEM" && (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <table className="w-full border rounded-2xl text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 text-left">Item</th>
                    <th className="p-3 text-left">Total Quantity</th>
                    <th className="p-3 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(itemSummary).map(([item, d]) => (
                    <tr key={item} className="border-t hover:bg-gray-50">
                      <td className="p-3">{item}</td>
                      <td className="p-3">
                        {d.qty} {d.unit}
                      </td>
                      <td className="p-3 text-right text-red-600 font-medium">
                        ₹{d.spent.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            {/* Mobile Item Summary */}
            <div className="md:hidden bg-white border rounded-2xl shadow-sm divide-y">
              {Object.entries(itemSummary).map(([item, d]) => (
                <div
                  key={item}
                  className="py-4 px-4 flex justify-between items-center"
                >
                  <div>
                    <p className="font-medium text-gray-800">{item}</p>
                    <p className="text-xs text-gray-500">
                      {d.qty} {d.unit}
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-red-600">
                    ₹{d.spent.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Ledger Details */}
        {view === "LEDGER" && (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <table className="w-full border rounded-xl text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Vendor</th>
                    <th className="p-3 text-left">Item</th>
                    <th className="p-3 text-left">Qty</th>
                    <th className="p-3 text-right">Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((l, i) => (
                    <tr key={i} className="border-t hover:bg-gray-50">
                      <td className="p-3">
                        {new Date(l.date).toLocaleDateString()}
                      </td>
                      <td className="p-3">{l.vendor}</td>
                      <td className="p-3">{l.item}</td>
                      <td className="p-3">{l.quantity}</td>
                      <td className="p-3 text-right text-red-600 font-medium">
                        ₹{Number(l.spent).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4">
              {ledger.map((l, i) => (
                <div
                  key={i}
                  className="bg-white border rounded-2xl p-4 shadow-sm space-y-3"
                >
                  {/* Top Section */}
                  <div>
                    <p className="font-semibold text-gray-800">{l.vendor}</p>
                    <p className="text-sm text-gray-500">{l.item}</p>
                  </div>

                  {/* Meta Row */}
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{new Date(l.date).toLocaleDateString()}</span>
                    <span>Qty: {l.quantity}</span>
                  </div>

                  {/* Amount */}
                  <div className="pt-2 border-t flex justify-between items-center">
                    <span className="text-sm text-gray-500">Total Spent</span>
                    <span className="text-lg font-bold text-red-600">
                      ₹{Number(l.spent).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ProjectLedger;
