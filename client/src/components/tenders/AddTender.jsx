import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { PageHeader } from "../ui";
import TenderForm from "./TenderForm";
import { tenderPayload } from "../../utils/forms";

function AddTender() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/tender/newtender", tenderPayload(data));
      toast.success("Tender added");
      navigate("/tenders");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add tender");
    }
  };

  return (
    <div className="page-narrow">
      <PageHeader title="Add tender" description="Tender and work details" backTo="/tenders" />
      <TenderForm
        register={register}
        errors={errors}
        control={control}
        setValue={setValue}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Save tender"
        cancelTo="/tenders"
      />
    </div>
  );
}

export default AddTender;
