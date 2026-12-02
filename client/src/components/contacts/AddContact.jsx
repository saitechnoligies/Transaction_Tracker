import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { PageHeader } from "../ui";
import ContactForm from "./ContactForm";

function AddContact() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/contact/newcontact", data);
      toast.success("Contact added");
      navigate("/contacts");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add contact");
    }
  };

  return (
    <div className="page-narrow">
      <PageHeader
        title="Add contact"
        description="Store vendor, client or contractor details"
        backTo="/contacts"
      />
      <ContactForm
        register={register}
        errors={errors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Save contact"
      />
    </div>
  );
}

export default AddContact;
