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
      .catch(() => {
        alert("Failed to load transaction");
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
        },
      },
    });
  };

  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;

    const confirmDelete = window.confirm(
      "Delete this transaction?\n\n⚠ This will:\n- Reverse all payments\n- Increase outstanding balance",
    );

    if (!confirmDelete) return;

    setDeleting(true);

    try {
      await axiosInstance.delete(`/transaction/debit/${id}`);

      alert("Deleted successfully");

      navigate("/transactions/debit");
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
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
    <div className="min-h-screen bg-gray-100 px-3 py-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-6xl rounded-xl sm:rounded-2xl shadow-lg space-y-6">
        {/* Header */}
        <div className="border-b px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-semibold text-gray-800">
              Debit Transaction
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Invoice details & settlements
            </p>
          </div>

          {/* <Link
            to="/transactions/debit"
            className="text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back
          </Link> */}
          <div className="flex gap-3 flex-wrap">
            <Link
              to="/transactions/debit"
              className="text-blue-600 hover:underline self-start sm:self-auto"
            >
              ← Back
            </Link>
            <button
              onClick={() => {
                if (tx.isInstant) {
                  alert("Instant transactions cannot be edited");
                  return;
                }
                navigate(`/transactions/debit/edit/${tx._id}`);
              }}
              disabled={tx.isInstant}
              className={`px-4 py-2 rounded-lg text-white ${
                tx.isInstant
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-yellow-500 hover:bg-yellow-600"
              }`}
              title={
                tx.isInstant ? "Instant transactions cannot be edited" : "Edit"
              }
            >
              Edit
            </button>

            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 bg-red-600 text-white rounded-lg disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>

        {/* Basic Info */}
        <div className="px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <Detail label="Vendor">
            {tx.vendorId?.name || "Vendor not available"}
          </Detail>

          <Detail label="Work / Tender">
            {tx.tenderId?.workName || "General Expense"}
          </Detail>

          <Detail label="Transaction Date">
            {new Date(tx.transactionDate).toDateString()}
          </Detail>

          {/* <Detail label="Payment Status">
            <StatusPill status={tx.paymentStatus} />
          </Detail> */}
        </div>

        {/* Items */}
        <div className="px-4 sm:px-6">
          <h3 className="font-semibold text-base sm:text-lg text-gray-700 mb-3">
            Items
          </h3>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border rounded-lg text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Item</th>
                  <th className="p-3 text-right">Qty</th>
                  <th className="p-3 text-right">Price</th>
                  <th className="p-3 text-right">Tax %</th>
                  <th className="p-3 text-right">Taxable</th>
                  <th className="p-3 text-right">CGST</th>
                  <th className="p-3 text-right">SGST</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tx.items.map((item, index) => (
                  <tr key={index}>
                    <td className="p-3">{item.itemName}</td>
                    <td className="p-3 text-right">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="p-3 text-right">₹{item.price.toFixed(2)}</td>
                    <td className="p-3 text-right">{item.taxPercentage}%</td>
                    <td className="p-3 text-right">
                      ₹{item.taxableAmount.toFixed(2)}
                    </td>
                    <td className="p-3 text-right">₹{item.cgst.toFixed(2)}</td>
                    <td className="p-3 text-right">₹{item.sgst.toFixed(2)}</td>
                    <td className="p-3 text-right font-semibold">
                      ₹{item.grandTotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="sm:hidden space-y-3">
            {tx.items.map((item, index) => (
              <div
                key={index}
                className="border rounded-xl p-3 bg-gray-50 space-y-2 text-sm"
              >
                <p className="font-semibold text-gray-800">{item.itemName}</p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <span>Qty:</span>
                  <span className="text-right">
                    {item.quantity} {item.unit}
                  </span>

                  <span>Price:</span>
                  <span className="text-right">₹{item.price.toFixed(2)}</span>

                  <span>Tax:</span>
                  <span className="text-right">{item.taxPercentage}%</span>

                  <span>Total:</span>
                  <span className="text-right font-semibold">
                    ₹{item.grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Summary */}
        <div className="px-4 sm:px-6">
          <h3 className="font-semibold text-base sm:text-lg text-gray-700 mb-3">
            Financial Summary
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow
              label="Total Taxable Amount"
              value={tx.totalTaxableAmount}
            />
            <CalcRow label="Total CGST" value={tx.totalCgst} />
            <CalcRow label="Total SGST" value={tx.totalSgst} />
            <CalcRow label="Grand Total" value={tx.grandTotal} highlight />
            {/* <CalcRow label="Paid Amount" value={paid} /> */}
            {/* <CalcRow
              label="Outstanding Balance"
              value={balance}
              danger={balance > 0}
            /> */}
          </div>
        </div>

        {/* Payment Section */}
        {/* {balance > 0 && (
          <div className="px-4 sm:px-6 pb-6 space-y-3">
            <label className="block text-sm text-gray-600">Amount to Pay</label>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                min={1}
                max={balance}
                value={payAmount}
                onChange={(e) => {
                  const val = e.target.value;

                  if (val === "") {
                    setPayAmount("");
                  } else {
                    const num = Number(val);
                    setPayAmount(isNaN(num) ? 0 : Math.min(num, balance));
                  }
                }}
                className="border rounded-lg px-3 py-2 w-full sm:w-48"
              />

              <button
                onClick={handleSettle}
                disabled={payAmount <= 0 || payAmount > balance}
                className="px-6 py-2 bg-blue-600 text-white rounded-xl w-full sm:w-auto disabled:opacity-50"
              >
                Settle Payment
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Outstanding balance: ₹{balance.toFixed(2)}
            </p>
          </div>
        )} */}

        {/* Payment History */}
        {/* below is the part  */}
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
    <p
      className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}
    >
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
      ₹{Number(value || 0).toFixed(2)}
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

// {/* Payment History */}
//         <div className="px-4 sm:px-6 pb-8">
//           <h3 className="font-semibold text-base sm:text-lg text-gray-700 mb-3">
//             Payment History
//           </h3>

//           {credits.length === 0 ? (
//             <p className="text-sm text-gray-500">No payments recorded.</p>
//           ) : (
//             <>
//               {/* Desktop */}
//               <div className="hidden sm:block overflow-x-auto">
//                 <table className="w-full border rounded-lg text-sm">
//                   <thead className="bg-gray-100">
//                     <tr>
//                       <th className="p-3 text-left">Date</th>
//                       <th className="p-3 text-left">Mode</th>
//                       <th className="p-3 text-left">Reference</th>
//                       <th className="p-3 text-right">Paid</th>
//                       <th className="p-3 text-center">Receipt</th>
//                     </tr>
//                   </thead>
//                   <tbody className="divide-y">
//                     {credits.map((c) => (
//                       <tr key={c.creditId}>
//                         <td className="p-3">
//                           {new Date(c.paymentDate).toLocaleDateString()}
//                         </td>
//                         <td className="p-3">{c.paymentMode}</td>
//                         <td className="p-3">{c.referenceNo || "—"}</td>
//                         <td className="p-3 text-right text-green-700 font-semibold">
//                           ₹{c.paidAmount.toFixed(2)}
//                         </td>
//                         <td className="p-3 text-center">
//                           <Link
//                             to={`/transactions/credit/${c.creditId}`}
//                             className="text-blue-600 hover:underline"
//                           >
//                             View
//                           </Link>
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>

//               {/* Mobile */}
//               <div className="sm:hidden space-y-3">
//                 {credits.map((c) => (
//                   <div
//                     key={c.creditId}
//                     className="border rounded-xl p-3 bg-gray-50 text-sm space-y-1"
//                   >
//                     <p className="font-semibold text-green-700">
//                       ₹{c.paidAmount.toFixed(2)}
//                     </p>
//                     <p className="text-xs text-gray-500">
//                       {new Date(c.paymentDate).toLocaleDateString()}
//                     </p>
//                     <p className="text-xs">Mode: {c.paymentMode}</p>
//                     <Link
//                       to={`/transactions/credit/${c.creditId}`}
//                       className="text-blue-600 text-xs"
//                     >
//                       View Receipt →
//                     </Link>
//                   </div>
//                 ))}
//               </div>
//             </>
//           )}
//         </div>
