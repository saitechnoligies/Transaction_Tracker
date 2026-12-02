import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { PageHeader } from "../ui";
import ItemForm from "./ItemForm";
import { itemPayload } from "../../utils/forms";

function AddItem() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/item/newitem", itemPayload(data));
      toast.success("Item added");
      navigate("/items");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add item");
    }
  };

  return (
    <div className="page-narrow">
      <PageHeader title="Add item" description="Materials and services you buy" backTo="/items" />
      <ItemForm
        register={register}
        errors={errors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Save item"
        cancelTo="/items"
      />
    </div>
  );
}

export default AddItem;
