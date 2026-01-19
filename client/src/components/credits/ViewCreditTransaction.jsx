import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function ViewCreditTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [credit, setCredit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/credit/${id}`)
      .then((res) => setCredit(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading payment details…
      </div>
    );
  }

  if (!credit) {
    return (
      <div className="p-6 text-center text-red-500">Payment not found</div>
    );
  }

  const c = credit.credit;

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold">Payment Details</h1>

          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="text-blue-600 hover:underline"
          >
            ← Back to Payments
          </button>
        </div>

        {/* Vendor & Date */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Vendor</p>
            <p className="font-semibold text-gray-800">
              {c.vendorId?.name || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Payment Date</p>
            <p className="font-semibold text-gray-800">
              {new Date(c.paymentDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Amount Card */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <p className="text-sm text-green-700">Total Amount Paid</p>
          <p className="text-3xl font-bold text-green-800">
            ₹{Number(c.totalPaidAmount).toFixed(2)}
          </p>
        </div>

        {/* Payment Meta */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Payment Mode</p>
            <p className="font-medium">{c.paymentMode}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Reference No</p>
            <p className="font-medium">{c.referenceNo || "—"}</p>
          </div>
        </div>

        {/* Notes */}
        {c.notes && (
          <div>
            <p className="text-xs text-gray-500">Notes</p>
            <p className="text-gray-700">{c.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
          <a
            href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
            target="_blank"
            rel="noreferrer"
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            Download Receipt
          </a>
        </div>
      </div>
    </div>
  );
}

export default ViewCreditTransaction;
