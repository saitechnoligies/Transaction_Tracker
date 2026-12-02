import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useEffect, useMemo } from "react";
import axiosInstance from "../apis/axiosInstance";
import toast from "react-hot-toast";

function MakePayment() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { register, handleSubmit, setValue } = useForm();

  // ✅ Memoized values (stable references)
  const vendorId = state?.vendorId;

  const allocations = useMemo(
    () => state?.allocations ?? [],
    [state?.allocations],
  );

  const totalPaidAmount = useMemo(
    () => state?.totalPaidAmount ?? 0,
    [state?.totalPaidAmount],
  );

  /* ---------------- Safety Guard ---------------- */

  useEffect(() => {
    if (!vendorId || allocations.length === 0) {
      navigate("/transactions/credit");
    }
  }, [vendorId, allocations, navigate]);

  /* ---------------- Default Date ---------------- */

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setValue("paymentDate", today);
  }, [setValue]);

  /* ---------------- Submit ---------------- */

  const onSubmit = async (data) => {
    try {
      const res = await axiosInstance.post("/transaction/credit", {
        vendorId,
        paymentDate: data.paymentDate,
        paymentMode: data.paymentMode,
        referenceNo: data.referenceNo,
        notes: data.notes,
        totalPaidAmount,
        allocations,
      });

      const creditId = res.data.creditTransactionId;

      toast.success("Payment recorded successfully");
      navigate(`/transactions/credit/${creditId}`);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Payment failed. Please try again.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-6">Confirm Vendor Payment</h1>

        <div className="bg-green-50 border border-green-200 p-4 rounded-lg mb-6">
          <p className="text-sm text-green-700">Payment Amount</p>
          <p className="text-3xl font-bold text-green-800">
            ₹ {Number(totalPaidAmount).toFixed(2)}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="text-sm text-gray-600">Payment Date</label>
              <input
                type="date"
                {...register("paymentDate", { required: true })}
                className="border-2 rounded-lg p-2 w-full mt-1"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Payment Mode</label>
              <select
                {...register("paymentMode", { required: true })}
                className="border-2 rounded-lg p-2 w-full mt-1"
              >
                <option value="">Select Payment Mode</option>
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK">Bank Transfer</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-600">
              Reference / Transaction No
            </label>
            <input
              {...register("referenceNo")}
              placeholder="Enter reference number"
              className="border-2 rounded-lg p-2 w-full mt-1"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Notes (optional)</label>
            <textarea
              {...register("notes")}
              placeholder="Enter any notes"
              className="border-2 rounded-lg p-3 w-full mt-1"
            />
          </div>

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
