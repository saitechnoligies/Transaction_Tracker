import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { DetailSkeleton, PageHeader } from "../ui";
import ItemForm from "./ItemForm";
import { ITEM_FIELDS, itemPayload } from "../../utils/forms";

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    axiosInstance
      .get(`/item/${id}`)
      .then((res) => reset(Object.fromEntries(ITEM_FIELDS.map((f) => [f, res.data[f] ?? ""]))))
      .catch(() => toast.error("Failed to load item"))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (data) => {
    try {
      await axiosInstance.put(`/item/${id}`, itemPayload(data));
      toast.success("Item updated");
      navigate(`/items/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update item");
    }
  };

  if (loading) return <DetailSkeleton />;

  return (
    <div className="page-narrow">
      <PageHeader title="Edit item" description="Update item details" backTo={`/items/${id}`} />
      <ItemForm
        register={register}
        errors={errors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Update item"
        cancelTo={`/items/${id}`}
      />
    </div>
  );
}

export default EditItem;
