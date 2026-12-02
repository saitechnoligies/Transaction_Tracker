import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import VendorPayment from "./VendorPayment";
import toast from "react-hot-toast";

function EditCredit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/credit/${id}`)
      .then((res) => {
        const credit = res.data.credit;

        setInitialData({
          vendorId: credit.vendorId._id,
          amount: credit.totalPaidAmount,
          originalAmount: credit.totalPaidAmount, // ✅ ADD THIS

          paymentDate: credit.paymentDate.split("T")[0],
          paymentMode: credit.paymentMode,
          referenceNo: credit.referenceNo || "",
          notes: credit.notes || "",
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpdate = async (data) => {
    const confirmEdit = window.confirm(
      "Are you sure you want to update this payment?",
    );

    if (!confirmEdit) return;

    try {
      await axiosInstance.put(`/transaction/credit/${id}`, {
        vendorId: data.vendorId,
        paymentDate: data.paymentDate,
        paymentMode: data.paymentMode,
        referenceNo: data.referenceNo,
        notes: data.notes,
        totalPaidAmount: Number(data.amount),
      });

      toast.success("Payment updated successfully");
      navigate("/transactions/credit/list");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update payment");
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <VendorPayment editMode initialData={initialData} onSubmit={handleUpdate} />
  );
}

export default EditCredit;
