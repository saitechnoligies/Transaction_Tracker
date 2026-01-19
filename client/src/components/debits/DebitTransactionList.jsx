
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function DebitTransactionList() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get("/transaction/debit")
      .then((res) => setTransactions(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Debit Transactions
            </h1>
            <p className="text-sm text-gray-500">
              All recorded debit purchases and expenses
            </p>
          </div>

          <Link
            to="/transactions/debit/new"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Debit
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12 text-gray-500">
            Loading debit transactions…
          </div>
        )}

        {/* Empty */}
        {!loading && transactions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No debit transactions found.
          </div>
        )}

        {/* Table */}
        {!loading && transactions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border rounded-xl overflow-hidden text-sm">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Item</th>
                  <th className="p-3 text-left">Vendor</th>
                  <th className="p-3 text-left">Work / Tender</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {transactions.map((t, idx) => {
                  const paid = t.paidAmount || 0;
                  const balance = Math.max(t.grandTotal - paid, 0);

                  return (
                    <tr
                      key={t._id}
                      className={`hover:bg-blue-50 transition ${
                        idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      {/* Date */}
                      <td className="p-3 whitespace-nowrap">
                        {new Date(t.transactionDate).toLocaleDateString()}
                      </td>

                      {/* Item */}
                      <td className="p-3 font-medium">
                        {t.itemName || t.itemId?.itemName || "Unnamed Item"}
                        <p className="text-xs text-gray-500">
                          Qty: {t.quantity} {t.unit || ""}
                        </p>
                      </td>

                      {/* Vendor */}
                      <td className="p-3">
                        {t.vendorId?.name || "Vendor not available"}
                      </td>

                      {/* Tender / Work */}
                      <td className="p-3">
                        {t.tenderId?.workName || "General Expense"}
                      </td>

                      {/* Total */}
                      <td className="p-3 text-right font-semibold">
                        ₹{t.grandTotal}
                      </td>

                      {/* Balance */}
                      <td
                        className={`p-3 text-right font-semibold ${
                          balance > 0 ? "text-red-600" : "text-green-600"
                        }`}
                      >
                        ₹{balance}
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center">
                        <StatusPill status={t.paymentStatus} />
                      </td>

                      {/* Actions */}
                      <td className="p-3 text-center">
                        <Link
                          to={`/transactions/debit/${t._id}`}
                          className="text-blue-600 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- UI Helpers ---------------- */

const StatusPill = ({ status }) => {
  const styles = {
    UNPAID: "bg-red-100 text-red-700",
    PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
    PAID: "bg-green-100 text-green-700",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "UNKNOWN"}
    </span>
  );
};

export default DebitTransactionList;
