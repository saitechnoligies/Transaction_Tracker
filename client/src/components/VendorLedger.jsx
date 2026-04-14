import { useEffect, useState } from "react";
import axiosInstance from "../apis/axiosInstance";

/* ---------------- Summary Cards ---------------- */

function LedgerSummaryCards({
  totalPayable = 0,
  totalPaid = 0,
  outstandingBalance = 0,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <p className="text-sm text-red-700">Total Payable</p>
        <p className="text-2xl font-bold text-red-800">
          ₹{Number(totalPayable).toFixed(2)}
        </p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <p className="text-sm text-green-700">Total Paid</p>
        <p className="text-2xl font-bold text-green-800">
          ₹{Number(totalPaid).toFixed(2)}
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-sm text-yellow-700">Outstanding Balance</p>
        <p className="text-2xl font-bold text-yellow-800">
          ₹{Number(outstandingBalance).toFixed(2)}
        </p>
      </div>
    </div>
  );
}

/* ---------------- MAIN PAGE ---------------- */

function VendorLedger() {
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState("");
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [summary, setSummary] = useState({
    totalPayable: 0,
    totalPaid: 0,
    outstandingBalance: 0,
  });

  const [entryFilter, setEntryFilter] = useState("ALL");

  /* ---------------- Load Vendors ---------------- */

  useEffect(() => {
    axiosInstance.get("/contact").then((res) => setVendors(res.data));
  }, []);

  /* ---------------- Load Ledger ---------------- */

  const loadLedger = async () => {
    if (!vendorId) return;

    try {
      setLoading(true);

      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`, {
        params,
      });

      setLedger(res.data.ledger || []);
      setSummary({
        totalPayable: Number(res.data.summary.totalPayable || 0),
        totalPaid: Number(res.data.summary.totalPaid || 0),
        outstandingBalance: Number(res.data.summary.outstandingBalance || 0),
      });
    } finally {
      setLoading(false);
    }
  };

  const visibleLedger = ledger.filter((l) => {
    if (entryFilter === "DEBIT") return l.type === "DEBIT";
    if (entryFilter === "CREDIT") return l.type === "CREDIT";
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white max-w-7xl mx-auto rounded-2xl shadow-xl p-4 sm:p-6">
        <h1 className="text-2xl font-semibold mb-6">Vendor Ledger</h1>

        {/* ---------------- Filters ---------------- */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <select
            className="border rounded-lg px-3 py-2 w-full"
            value={vendorId}
            onChange={(e) => setVendorId(e.target.value)}
          >
            <option value="">Select Vendor</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border rounded-lg px-3 py-2 w-full"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border rounded-lg px-3 py-2 w-full"
          />

          <button
            onClick={loadLedger}
            className="bg-blue-600 text-white rounded-lg px-4 py-2 w-full"
          >
            Apply Filter
          </button>
        </div>

        {/* ---------------- Summary ---------------- */}

        {vendorId && (
          <LedgerSummaryCards
            totalPayable={summary.totalPayable}
            totalPaid={summary.totalPaid}
            outstandingBalance={summary.outstandingBalance}
          />
        )}

        {/* ---------------- Entry Toggle ---------------- */}

        {vendorId && (
          <div className="flex flex-wrap gap-3 mb-4">
            {[
              { key: "ALL", label: "All Entries" },
              { key: "DEBIT", label: "Expenses (Debits)" },
              { key: "CREDIT", label: "Payments (Credits)" },
            ].map((btn) => (
              <button
                key={btn.key}
                onClick={() => setEntryFilter(btn.key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition
                  ${
                    entryFilter === btn.key
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 hover:bg-gray-100"
                  }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}

        {/* ---------------- Ledger ---------------- */}

        {loading && (
          <p className="text-center text-gray-500 py-6">Loading ledger…</p>
        )}

        {!loading && visibleLedger.length > 0 && (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <table className="w-full border rounded-xl text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Details</th>
                    <th className="p-3 text-right">Debit</th>
                    <th className="p-3 text-right">Credit</th>
                    <th className="p-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {visibleLedger.map((l, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 align-top">
                      <td className="p-3">
                        {new Date(l.date).toLocaleDateString()}
                      </td>

                      <td className="p-3 relative group">
                        {l.type === "DEBIT" ? (
                          <div className="space-y-1">
                            {l.items?.length > 0 && (
                              <>
                                <p className="font-semibold">
                                  {l.items[0].name}

                                  {l.items.length === 1 && (
                                    <span className="text-xs text-gray-500 ml-1">
                                      — {l.items[0].quantity} {l.items[0].unit}
                                    </span>
                                  )}

                                  {l.items.length > 1 && (
                                    <span className="text-xs text-gray-400 ml-1">
                                      + {l.items.length - 1} more
                                    </span>
                                  )}
                                </p>

                                {/* Hover Tooltip */}
                                {l.items.length > 1 && (
                                  <div className="absolute left-0 mt-2 hidden group-hover:block bg-white border shadow-lg rounded-lg p-3 z-20 w-64">
                                    <p className="text-xs font-semibold mb-2 text-gray-600">
                                      All Items
                                    </p>
                                    <div className="space-y-1 text-xs text-gray-700">
                                      {l.items.map((item, i) => (
                                        <div key={i}>
                                          {item.name} — {item.quantity}{" "}
                                          {item.unit}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </>
                            )}

                            <p className="text-xs text-gray-500">
                              Work: {l.workName || "General"}
                            </p>
                          </div>
                        ) : (
                          <span className="font-medium text-green-700">
                            {l.description}
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right text-red-600">
                        {l.debit ? `₹${Number(l.debit).toFixed(2)}` : "—"}
                      </td>

                      <td className="p-3 text-right text-green-600">
                        {l.credit ? `₹${Number(l.credit).toFixed(2)}` : "—"}
                      </td>

                      <td className="p-3 text-right font-semibold">
                        ₹{Number(l.balance || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4">
              {visibleLedger.map((l, idx) => (
                <div
                  key={idx}
                  className="bg-white border rounded-2xl p-4 shadow-sm space-y-3"
                >
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>{new Date(l.date).toLocaleDateString()}</span>
                    <span className="font-semibold">
                      ₹{Number(l.balance || 0).toFixed(2)}
                    </span>
                  </div>

                  {l.type === "DEBIT" ? (
                    <div>
                      {l.items?.length > 0 && (
                        <p className="font-semibold">
                          {l.items[0].name}

                          {l.items.length === 1 && (
                            <span className="text-xs text-gray-500 ml-1">
                              — {l.items[0].quantity} {l.items[0].unit}
                            </span>
                          )}

                          {l.items.length > 1 && (
                            <span className="text-xs text-gray-400 ml-1">
                              + {l.items.length - 1} more
                            </span>
                          )}
                        </p>
                      )}

                      <p className="text-xs text-gray-500">
                        Work: {l.workName || "General"}
                      </p>
                    </div>
                  ) : (
                    <p className="font-medium text-green-700">
                      {l.description}
                    </p>
                  )}

                  <div className="flex justify-between text-sm pt-2 border-t">
                    <span className="text-red-600">
                      {l.debit ? `Debit: ₹${l.debit}` : ""}
                    </span>
                    <span className="text-green-600">
                      {l.credit ? `Credit: ₹${l.credit}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!loading && vendorId && visibleLedger.length === 0 && (
          <p className="text-gray-400 py-4">
            No entries found for selected filters.
          </p>
        )}
      </div>
    </div>
  );
}

export default VendorLedger;
