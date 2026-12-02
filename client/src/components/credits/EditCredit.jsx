import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { DetailSkeleton } from "../ui";
import { toInputDate } from "../../utils/format";
import VendorPayment from "./VendorPayment";

function EditCredit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/credit/${id}`)
      .then((res) => {
        const credit = res.data.credit;
        setInitialData({
          vendorId: credit.vendorId?._id || credit.vendorId,
          amount: credit.totalPaidAmount,
          originalAmount: credit.totalPaidAmount,
          paymentDate: toInputDate(credit.paymentDate),
          paymentMode: credit.paymentMode,
          referenceNo: credit.referenceNo || "",
          notes: credit.notes || "",
        });
      })
      .catch(() => toast.error("Failed to load payment"));
  }, [id]);

  const handleUpdate = async (data) => {
    if (!window.confirm("Update this payment? Its allocations will be re-matched.")) return;
    try {
      await axiosInstance.put(`/transaction/credit/${id}`, {
        vendorId: data.vendorId,
        paymentDate: data.paymentDate,
        paymentMode: data.paymentMode,
        referenceNo: data.referenceNo,
        notes: data.notes,
        totalPaidAmount: Number(data.amount),
      });
      toast.success("Payment updated");
      navigate(`/transactions/credit/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update payment");
    }
  };

  if (!initialData) return <DetailSkeleton />;

  return <VendorPayment editMode initialData={initialData} onSubmit={handleUpdate} />;
}

export default EditCredit;
