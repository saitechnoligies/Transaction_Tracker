import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import Input from "../Input";
import { Card, FormActions, FormSection } from "../ui";
import { formatAmount, round2 } from "../../utils/money";

/** Shared form body for Add Tender and Edit Tender. */
export default function TenderForm({
  register,
  errors,
  control,
  setValue,
  isSubmitting,
  onSubmit,
  submitLabel,
  cancelTo,
  stored, // edit only: the saved tender value, percentage and work value
}) {
  const tenderValue = useWatch({ control, name: "tenderValue" });
  const tenderPercentage = useWatch({ control, name: "tenderPercentage" });
  const chequeMeasureDate = useWatch({ control, name: "chequeMeasureDate" });

  // Same formula the server uses (server recalculates and rounds on save).
  const hasValues = tenderValue !== "" && tenderValue != null && tenderPercentage !== "" && tenderPercentage != null;
  // Unchanged value and percentage → show the saved work value as stored
  // (the server keeps it unless one of them changes).
  const unchanged =
    stored && Number(tenderValue) === Number(stored.tenderValue) && Number(tenderPercentage) === Number(stored.tenderPercentage);
  const workValue = !hasValues
    ? null
    : unchanged
      ? stored.workValue
      : round2((Number(tenderValue) * (100 - Number(tenderPercentage))) / 100);

  // Liability period ends 2 years after the cheque-measure date.
  useEffect(() => {
    if (!chequeMeasureDate) return;
    const d = new Date(chequeMeasureDate);
    if (Number.isNaN(d.getTime())) return;
    d.setFullYear(d.getFullYear() + 2);
    setValue("liabilityPeriodEnd", d.toISOString().slice(0, 10));
  }, [chequeMeasureDate, setValue]);

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <div className="space-y-8">
          <FormSection title="Tender information">
            <Input label="Department" name="department" required register={register} errors={errors} />
            <Input label="Tender notice no." name="tenderNoticeNo" required register={register} errors={errors} />
            <Input label="Name of work" name="workName" required register={register} errors={errors} />
            <Input label="Place of work" name="placeOfWork" required register={register} errors={errors} />
            <Input label="Tender date" name="tenderDate" type="date" required register={register} errors={errors} />
            <Input label="Tenderer name" name="tendererName" required register={register} errors={errors} />
          </FormSection>

          <FormSection title="Financials" columns={3}>
            <Input label="Tender value (₹)" name="tenderValue" type="number" required register={register} errors={errors} />
            <Input
              label="Tender percentage (%)"
              name="tenderPercentage"
              type="number"
              required
              register={register}
              errors={errors}
            />
            <div>
              <span className="label">Work value</span>
              <div className="input flex items-center justify-between bg-gray-50 font-semibold tabular-nums dark:bg-gray-900">
                <span>{workValue === null ? "—" : `₹${formatAmount(workValue)}`}</span>
                <span className="muted text-xs font-normal">auto</span>
              </div>
            </div>
          </FormSection>

          <FormSection title="Additional details" columns={3}>
            <Input label="EMD 1 (₹)" name="emd1" type="number" register={register} errors={errors} />
            <Input label="EMD 1.5 (₹)" name="emd1_5" type="number" register={register} errors={errors} />
            <Input label="FSD (₹)" name="fsd" type="number" register={register} errors={errors} />
            <Input label="MBook number" name="mbookNumber" register={register} errors={errors} />
            <Input label="Cheque measure date" name="chequeMeasureDate" type="date" register={register} errors={errors} />
            <Input
              label="Liability period end"
              name="liabilityPeriodEnd"
              type="date"
              hint="2 years after cheque measure"
              register={register}
              errors={errors}
            />
          </FormSection>

          <FormActions>
            <Link to={cancelTo} className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              {isSubmitting ? "Saving…" : submitLabel}
            </button>
          </FormActions>
        </div>
      </Card>
    </form>
  );
}
