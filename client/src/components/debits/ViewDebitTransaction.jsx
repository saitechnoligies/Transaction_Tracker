import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewDebitTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tx, setTx] = useState(null);
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payAmount, setPayAmount] = useState(0);

  useEffect(() => {
    Promise.all([
      axiosInstance.get(`/transaction/debit/${id}`),
      axiosInstance.get(`/transaction/debit/${id}/credits`),
    ])
      .then(([txRes, creditRes]) => {
        const txData = txRes.data;
        setTx(txData);
        setCredits(creditRes.data);

        const paid = txData.paidAmount || 0;
        const balance = Math.max(txData.grandTotal - paid, 0);
        setPayAmount(balance);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const paid = tx?.paidAmount || 0;
  const balance = tx ? Math.max(tx.grandTotal - paid, 0) : 0;

  const handleSettle = () => {
    if (payAmount <= 0 || payAmount > balance) {
      alert("Invalid payment amount");
      return;
    }

    navigate("/transactions/credit/pay", {
      state: {
        selected: [{ ...tx, payNow: payAmount }],
        filters: {
          vendorId: tx.vendorId?._id,
          tenderId: tx.tenderId?._id,
          itemId: tx.itemId?._id,
        },
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading transaction details…
      </div>
    );
  }

  if (!tx) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Transaction not found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white max-w-5xl w-full rounded-2xl shadow-xl space-y-6">

        {/* Header */}
        <div className="border-b px-4 sm:px-8 py-4 sm:py-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Debit Transaction Details
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Complete view of debit and its settlements
            </p>
          </div>

          <Link
            to="/transactions/debit"
            className="text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back
          </Link>
        </div>

        {/* Core Details */}
        <div className="px-4 sm:px-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <Detail label="Item">
            {tx.itemName || tx.itemId?.itemName || "Unnamed Item"}
          </Detail>

          <Detail label="Vendor">
            {tx.vendorId?.name || "Vendor not available"}
          </Detail>

          <Detail label="Work / Tender">
            {tx.tenderId?.workName || "General Expense"}
          </Detail>

          <Detail label="Transaction Date">
            {new Date(tx.transactionDate).toDateString()}
          </Detail>

          <Detail label="Quantity">
            {tx.quantity} {tx.unit}
          </Detail>

          <Detail label="Unit Price">₹ {tx.price}</Detail>

          <Detail label="Tax Percentage">{tx.taxPercentage} %</Detail>

          <Detail label="Payment Status">
            <StatusPill status={tx.paymentStatus} />
          </Detail>
        </div>

        {/* Financial Summary */}
        <div className="px-4 sm:px-8">
          <h3 className="font-semibold text-gray-700 mb-3">
            Financial Summary
          </h3>

          <div className="grid grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow label="Taxable Amount" value={tx.taxableAmount} />
            <CalcRow label="CGST" value={tx.cgst} />
            <CalcRow label="SGST" value={tx.sgst} />
            <CalcRow label="Grand Total" value={tx.grandTotal} highlight />
            <CalcRow label="Paid Amount" value={paid} />
            <CalcRow
              label="Outstanding Balance"
              value={balance}
              danger={balance > 0}
            />
          </div>
        </div>

        {/* Settle Payment */}
        {balance > 0 && (
          <div className="px-4 sm:px-8 space-y-3">
            <label className="block text-sm text-gray-600">
              Amount to Pay
            </label>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                min={1}
                max={balance}
                value={payAmount}
                onChange={(e) =>
                  setPayAmount(Math.min(Number(e.target.value), balance))
                }
                className="border rounded-lg px-3 py-2 w-full sm:w-48"
              />

              <button
                onClick={handleSettle}
                disabled={payAmount <= 0}
                className="w-full sm:w-auto px-6 py-2 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl disabled:opacity-50"
              >
                Settle Payment
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Outstanding balance: ₹{balance}
            </p>
          </div>
        )}

        {/* Payment History */}
        <div className="px-4 sm:px-8 pb-6">
          <h3 className="font-semibold text-gray-700 mb-3">
            Payment History
          </h3>

          {credits.length === 0 ? (
            <p className="text-sm text-gray-500">
              No payments recorded for this debit yet.
            </p>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-4 sm:hidden">
                {credits.map((c) => (
                  <div
                    key={c.creditId}
                    className="border rounded-xl p-4 bg-gray-50"
                  >
                    <p className="text-xs text-gray-500">
                      {new Date(c.paymentDate).toLocaleDateString()}
                    </p>
                    <p className="text-sm mt-1">
                      Mode: {c.paymentMode}
                    </p>
                    <p className="text-sm">
                      Ref: {c.referenceNo || "—"}
                    </p>
                    <p className="text-green-700 font-semibold mt-2">
                      ₹{c.paidAmount}
                    </p>

                    <Link
                      to={`/transactions/credit/${c.creditId}`}
                      className="text-blue-600 text-sm mt-2 inline-block"
                    >
                      View Receipt
                    </Link>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full border rounded-lg text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="p-3 text-left">Date</th>
                      <th className="p-3 text-left">Mode</th>
                      <th className="p-3 text-left">Reference</th>
                      <th className="p-3 text-right">Paid</th>
                      <th className="p-3 text-center">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {credits.map((c) => (
                      <tr key={c.creditId}>
                        <td className="p-3">
                          {new Date(c.paymentDate).toLocaleDateString()}
                        </td>
                        <td className="p-3">{c.paymentMode}</td>
                        <td className="p-3">{c.referenceNo || "—"}</td>
                        <td className="p-3 text-right text-green-700 font-semibold">
                          ₹{c.paidAmount}
                        </td>
                        <td className="p-3 text-center">
                          <Link
                            to={`/transactions/credit/${c.creditId}`}
                            className="text-blue-600 hover:underline"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- UI Helpers ---------------- */

const Detail = ({ label, children }) => (
  <div>
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className="font-medium text-gray-800 wrap-break-word">{children}</p>
  </div>
);

const CalcRow = ({ label, value, highlight, danger }) => (
  <>
    <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
      {label}
    </p>
    <p
      className={`text-right ${
        highlight
          ? "font-bold text-green-700"
          : danger
          ? "font-semibold text-red-600"
          : ""
      }`}
    >
      ₹ {Number(value).toFixed(2)}
    </p>
  </>
);

const StatusPill = ({ status }) => {
  const styles = {
    UNPAID: "bg-red-100 text-red-700",
    PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
    PAID: "bg-green-100 text-green-700",
  };

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status?.replace("_", " ") || "UNKNOWN"}
    </span>
  );
};

export default ViewDebitTransaction;
