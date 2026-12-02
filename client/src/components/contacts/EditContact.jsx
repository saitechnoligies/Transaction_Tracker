import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { DetailSkeleton, PageHeader } from "../ui";
import ContactForm from "./ContactForm";

const FIELDS = ["name", "contactType", "phone", "email", "gstin", "pan", "aadhaar", "address", "notes"];

function EditContact() {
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
      .get(`/contact/${id}`)
      .then((res) => reset(Object.fromEntries(FIELDS.map((f) => [f, res.data[f] ?? ""]))))
      .catch(() => toast.error("Failed to load contact"))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (data) => {
    try {
      await axiosInstance.put(`/contact/${id}`, data);
      toast.success("Contact updated");
      navigate(`/contacts/${id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update contact");
    }
  };

  if (loading) return <DetailSkeleton />;

  return (
    <div className="page-narrow">
      <PageHeader title="Edit contact" description="Update contact details" backTo={`/contacts/${id}`} />
      <ContactForm
        register={register}
        errors={errors}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Update contact"
      />
    </div>
  );
}

export default EditContact;
