









// LedgerApp.get("/vendor/:vendorId", requireAuth(), async (req, res) => {
//   try {
//     const { userId } = req.auth();
//     const { vendorId } = req.params;
//     const { from, to } = req.query;

//     const dateFilter = {};
//     if (from) dateFilter.$gte = new Date(from);
//     if (to) {
//       const end = new Date(to);
//       end.setHours(23, 59, 59, 999);
//       dateFilter.$lte = end;
//     }

//     /* ---------------- DEBITS ---------------- */
//     const debitQuery = { ownerId: userId, vendorId };
//     if (from || to) debitQuery.transactionDate = dateFilter;

//     const debits = await DebitTransaction.find(debitQuery)
//       .populate("tenderId", "workName")
//       .populate("vendorId", "name")
//       .select("transactionDate items grandTotal tenderId vendorId");

//     /* ---------------- CREDITS ---------------- */
//     const creditQuery = { ownerId: userId, vendorId };
//     if (from || to) creditQuery.paymentDate = dateFilter;

//     const credits = await CreditTransaction.find(creditQuery).select(
//       "paymentDate totalPaidAmount paymentMode",
//     );

//     /* ---------------- TOTALS ---------------- */
//     const totalPayable = debits.reduce(
//       (sum, d) => sum + Number(d.grandTotal || 0),
//       0,
//     );

//     const totalPaid = credits.reduce(
//       (sum, c) => sum + Number(c.totalPaidAmount || 0),
//       0,
//     );

//     const outstandingBalance = totalPayable - totalPaid;

//     /* ---------------- LEDGER ENTRIES ---------------- */
//     const entries = [
//       ...debits.map((d) => ({
//         date: d.transactionDate,
//         type: "DEBIT",
//         items: d.items.map((i) => ({
//           name: i.itemName,
//           quantity: `${i.quantity} ${i.unit}`,
//         })),
//         vendorName: d.vendorId?.name,
//         workName: d.tenderId?.workName,
//         debit: d.grandTotal,
//         credit: 0,
//       })),
//       ...credits.map((c) => ({
//         date: c.paymentDate,
//         type: "CREDIT",
//         description: `Payment (${c.paymentMode})`,
//         debit: 0,
//         credit: c.totalPaidAmount,
//       })),
//     ];

//     entries.sort((a, b) => new Date(a.date) - new Date(b.date));

//     let balance = 0;
//     const ledger = entries.map((e) => {
//       balance += (e.debit || 0) - (e.credit || 0);
//       return { ...e, balance };
//     });

//     res.json({
//       vendorId,
//       from,
//       to,
//       totalPayable,
//       totalPaid,
//       outstandingBalance,
//       ledger,
//     });
//   } catch (err) {
//     console.error("Vendor ledger error:", err);
//     res.status(500).json({ message: "Failed to fetch vendor ledger" });
//   }
// });




import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import { useAuth } from "@clerk/clerk-react";
import useAxiosAuth from "../../hooks/useAxiosAuth";

function DebitTransactionList() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isLoaded, isSignedIn } = useAuth();
  const axiosReady = useAxiosAuth(); // import this

  useEffect(() => {
    if (!axiosReady) return;

    if (!isLoaded || !isSignedIn) return;

    axiosInstance
      .get("/transaction/debit")
      .then((res) => setTransactions(res.data))
      .finally(() => setLoading(false));
  }, [isLoaded, isSignedIn, axiosReady]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Debit Transactions
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              All recorded debit purchases and expenses
            </p>
          </div>

          <Link
            to="/transactions/debit/new"
            className="w-full sm:w-auto text-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Add Debit
          </Link>
        </div>

        {/* Skeleton */}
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

        {/* Empty */}
        {!loading && transactions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No debit transactions found.
          </div>
        )}

        {/* Data */}
        {!loading && transactions.length > 0 && (
          <>
            {/* 📱 Mobile Card View */}
            <div className="space-y-4 sm:hidden">
              {transactions.map((t) => {
                const paid = t.paidAmount || 0;
                const balance = Math.max(t.grandTotal - paid, 0);

                return (
                  <div
                    key={t._id}
                    className="border rounded-xl p-4 bg-gray-50 shadow-sm"
                  >
                    <div className="flex justify-between items-start">
                      <h2 className="font-semibold wrap-break-word">
                        {t.itemName || t.itemId?.itemName || "Unnamed Item"}
                      </h2>
                      <StatusPill status={t.paymentStatus} />
                    </div>

                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(t.transactionDate).toLocaleDateString()}
                    </p>

                    <p className="text-sm mt-2">
                      Vendor: {t.vendorId?.name || "N/A"}
                    </p>

                    <p className="text-sm">
                      Work: {t.tenderId?.workName || "General Expense"}
                    </p>

                    <div className="flex justify-between mt-3 text-sm font-semibold">
                      <span>₹{t.grandTotal}</span>
                      <span
                        className={
                          balance > 0
                            ? "text-red-600"
                            : "text-green-600"
                        }
                      >
                        ₹{balance}
                      </span>
                    </div>

                    <div className="mt-3 text-right">
                      <Link
                        to={`/transactions/debit/${t._id}`}
                        className="text-blue-600 text-sm"
                      >
                        View
                      </Link>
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
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left">Item</th>
                    <th className="p-3 text-left">Vendor</th>
                    <th className="p-3 text-left">Work</th>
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
                        <td className="p-3 whitespace-nowrap">
                          {new Date(t.transactionDate).toLocaleDateString()}
                        </td>

                        <td className="p-3 font-medium wrap-break-word">
                          {t.itemName || t.itemId?.itemName || "Unnamed Item"}
                        </td>

                        <td className="p-3 wrap-break-word">
                          {t.vendorId?.name || "Vendor not available"}
                        </td>

                        <td className="p-3 wrap-break-word">
                          {t.tenderId?.workName || "General Expense"}
                        </td>

                        <td className="p-3 text-right font-semibold">
                          ₹{t.grandTotal}
                        </td>

                        <td
                          className={`p-3 text-right font-semibold ${
                            balance > 0
                              ? "text-red-600"
                              : "text-green-600"
                          }`}
                        >
                          ₹{balance}
                        </td>

                        <td className="p-3 text-center">
                          <StatusPill status={t.paymentStatus} />
                        </td>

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
          </>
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
