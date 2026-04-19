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
  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      // "Are you sure?\n\nThis will reverse all allocations.",
      "Are you sure?",

    );

    if (!confirmDelete) return;

    try {
      await axiosInstance.delete(`/transaction/credit/${id}`);

      alert("Payment deleted successfully");

      navigate("/transactions/credit/list");
    } catch (err) {
      console.error(err);
      alert("Failed to delete payment");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
        <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-gray-300 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-24 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  if (!credit) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        Payment not found
      </div>
    );
  }

  const c = credit.credit;

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <h1 className="text-xl sm:text-2xl font-semibold">Payment Details</h1>

          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back to Payments
          </button>
        </div>

        {/* Vendor & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Detail label="Vendor">{c.vendorId?.name || "—"}</Detail>

          <Detail label="Payment Date">
            {new Date(c.paymentDate).toLocaleDateString()}
          </Detail>
        </div>

        {/* Amount Card */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <p className="text-sm text-green-700">Total Amount Paid</p>
          <p className="text-2xl sm:text-3xl font-bold text-green-800">
            ₹{Number(c.totalPaidAmount).toFixed(2)}
          </p>
        </div>

        {/* Payment Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Detail label="Payment Mode">{c.paymentMode}</Detail>

          <Detail label="Reference No">{c.referenceNo || "—"}</Detail>
        </div>

        {/* Notes */}
        {c.notes && (
          <div>
            <p className="text-xs text-gray-500">Notes</p>
            <p className="text-gray-700 wrap-break-word">{c.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4 border-t">
          <a
            href={`${import.meta.env.VITE_API_URL}/transaction/credit/${id}/receipt`}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto text-center px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            Download Receipt
          </a>

          <button
            onClick={() => {
              if (c.isInstant) {
                alert(
                  "This payment cannot be deleted because it was created from an instant transaction.",
                );
                return;
              }
              handleDelete();
            }}
            disabled={c.isInstant}
            className={`w-full sm:w-auto px-6 py-2 rounded-lg text-white ${
              c.isInstant
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-red-600 hover:bg-red-700"
            }`}
            title={
              c.isInstant
                ? "Instant payments cannot be deleted"
                : "Delete Payment"
            }
          >
            Delete Payment
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- UI Helper ---------------- */

const Detail = ({ label, children }) => (
  <div>
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className="font-medium text-gray-800 wrap-break-word">{children}</p>
  </div>
);

export default ViewCreditTransaction;
