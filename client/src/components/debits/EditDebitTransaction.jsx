import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { DetailSkeleton, PageHeader } from "../ui";
import { toInputDate } from "../../utils/format";
import DebitForm from "./DebitForm";

function EditDebitTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/debit/${id}`)
      .then(({ data }) => {
        setInitialValues({
          tenderId: data.tenderId?._id || data.tenderId,
          vendorId: data.vendorId?._id || data.vendorId,
          referenceNumber: data.referenceNumber || "",
          transactionDate: toInputDate(data.transactionDate),
          notes: data.notes || "",
          items: data.items.map((item) => ({
            itemId: item.itemId || "",
            isCustomItem: !item.itemId,
            itemName: item.itemName || "",
            unit: item.unit,
            price: item.price,
            quantity: item.quantity,
            taxPercentage: item.taxPercentage,
          })),
        });
      })
      .catch(() => toast.error("Failed to load transaction"));
  }, [id]);

  const handleSubmit = async (payload) => {
    try {
      await axiosInstance.put(`/transaction/debit/${id}`, payload);
      toast.success("Debit updated");
      navigate(`/transactions/debit/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update transaction");
    }
  };

  if (!initialValues) return <DetailSkeleton />;

  return (
    <div className="page">
      <PageHeader
        title="Edit debit"
        description="Payments already applied are re-matched automatically after saving"
        backTo={`/transactions/debit/${id}`}
      />
      <DebitForm
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitLabel="Update debit"
        cancelTo={`/transactions/debit/${id}`}
      />
    </div>
  );
}

export default EditDebitTransaction;
