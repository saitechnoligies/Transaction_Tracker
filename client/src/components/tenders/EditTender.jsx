import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { DetailSkeleton, PageHeader } from "../ui";
import { toInputDate } from "../../utils/format";
import TenderForm from "./TenderForm";
import { TENDER_DATE_FIELDS, TENDER_FIELDS, tenderPayload } from "../../utils/forms";

function EditTender() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stored, setStored] = useState(null);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    axiosInstance
      .get(`/tender/${id}`)
      .then((res) => {
        const values = {};
        for (const f of TENDER_FIELDS) {
          const v = res.data[f];
          values[f] = TENDER_DATE_FIELDS.includes(f) ? toInputDate(v) : (v ?? "");
        }
        reset(values);
        setStored({ tenderValue: res.data.tenderValue, tenderPercentage: res.data.tenderPercentage, workValue: res.data.workValue });
      })
      .catch(() => toast.error("Failed to load tender"))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (data) => {
    try {
      await axiosInstance.put(`/tender/${id}`, tenderPayload(data, { clearBlanks: true }));
      toast.success("Tender updated");
      navigate(`/tenders/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update tender");
    }
  };

  if (loading) return <DetailSkeleton />;

  return (
    <div className="page-narrow">
      <PageHeader title="Edit tender" description="Update tender and work details" backTo={`/tenders/${id}`} />
      <TenderForm
        register={register}
        errors={errors}
        control={control}
        setValue={setValue}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit(onSubmit)}
        submitLabel="Update tender"
        cancelTo={`/tenders/${id}`}
        stored={stored}
      />
    </div>
  );
}

export default EditTender;
