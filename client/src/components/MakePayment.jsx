import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import axiosInstance from "../apis/axiosInstance";
import toast from "react-hot-toast";

function MakePayment() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm();

  const vendorId = state?.vendorId;
  const allocations = state?.allocations || [];
  const totalPaidAmount = state?.totalPaidAmount || 0;

  // 🔐 Safety guard
  if (!vendorId || allocations.length === 0) {
    navigate("/transactions/credit");
    return null;
  }

  const onSubmit = async (data) => {
    try {
      const res = await axiosInstance.post("/transaction/credit", {
        vendorId,
        paymentMode: data.paymentMode,
        referenceNo: data.referenceNo,
        notes: data.notes,
        totalPaidAmount,
        allocations,
      });

      const creditId = res.data.creditTransactionId;

navigate(`/transactions/credit/${creditId}`);
      toast.success("Payment recorded successfully");

    } catch (err) {
      alert("Payment failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-6">

        {/* Header */}
        <h1 className="text-2xl font-semibold mb-6">
          Confirm Vendor Payment
        </h1>

        {/* Summary */}
        <div className="bg-green-50 border border-green-200 p-4 rounded-lg mb-6">
          <p className="text-sm text-green-700">Payment Amount</p>
          <p className="text-3xl font-bold text-green-800">
            ₹ {Number(totalPaidAmount).toFixed(2)}
          </p>
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

          <div className="grid md:grid-cols-2 gap-5">
            <select
              {...register("paymentMode", { required: true })}
              className="border-2 rounded-lg p-2"
            >
              <option value="">Select Payment Mode</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>

            <input
              {...register("referenceNo")}
              placeholder="Reference / Transaction No"
              className="border-2 rounded-lg p-2"
            />
          </div>

          <textarea
            {...register("notes")}
            placeholder="Notes (optional)"
            className="border-2 rounded-lg p-3 w-full"
          />

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="border px-6 py-2 rounded-lg hover:bg-gray-100"
            >
              ← Back
            </button>

            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg"
            >
              Confirm Payment
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

export default MakePayment;
