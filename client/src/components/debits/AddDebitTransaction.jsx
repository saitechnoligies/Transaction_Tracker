import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { PageHeader } from "../ui";
import DebitForm from "./DebitForm";

function AddDebitTransaction() {
  const navigate = useNavigate();

  const handleSubmit = async (payload) => {
    try {
      const res = await axiosInstance.post("/transaction/debit", payload);
      toast.success("Debit recorded");
      navigate(`/transactions/debit/${res.data.debit._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save transaction");
    }
  };

  return (
    <div className="page">
      <PageHeader title="New debit" description="Record a purchase or expense against a tender" backTo="/transactions/debit" />
      <DebitForm allowInstant onSubmit={handleSubmit} submitLabel="Save debit" cancelTo="/transactions/debit" />
    </div>
  );
}

export default AddDebitTransaction;
