import React, { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import Input from "../Input";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function AddTender() {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  const navigate = useNavigate();

  // Watch fields
  const tenderValue = useWatch({
    control,
    name: "tenderValue",
  });

  const tenderPercentage = useWatch({
    control,
    name: "tenderPercentage",
  });

  const chequeMeasureDate = useWatch({
    control,
    name: "chequeMeasureDate",
  });

  // Auto calculate Work Value & Balance
  useEffect(() => {
    if (
      !isNaN(parseFloat(tenderValue)) &&
      !isNaN(parseFloat(tenderPercentage))
    ) {
      const calculatedWorkValue =
        (parseFloat(tenderValue) * (100 - parseFloat(tenderPercentage))) / 100;

      setValue("workValue", calculatedWorkValue.toFixed(2));
      setValue("balance", calculatedWorkValue.toFixed(2));
    } else {
      setValue("workValue", "");
      setValue("balance", "");
    }
  }, [tenderValue, tenderPercentage, setValue]);

  // Auto calculate Liability Period (Cheque Date + 2 Years)
  useEffect(() => {
    if (chequeMeasureDate) {
      const date = new Date(chequeMeasureDate);
      date.setFullYear(date.getFullYear() + 2);

      const formattedDate = date.toISOString().split("T")[0];
      setValue("liabilityPeriodEnd", formattedDate);
    } else {
      setValue("liabilityPeriodEnd", "");
    }
  }, [chequeMeasureDate, setValue]);

  const onSubmit = async (data) => {
    try {
      await axiosInstance.post("/tender/newtender", data);
      alert("✅ Tender added successfully");
      navigate("/tenders");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to add tender");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="border-b px-4 sm:px-8 py-4 sm:py-6 flex flex-col sm:flex-row justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Add Tender
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Enter tender and work-related details
            </p>
          </div>

          <Link
            to="/tenders"
            className="text-sm text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back to Tenders
          </Link>
        </div>

        <form
          className="px-4 sm:px-8 py-6 space-y-8"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Tender Information */}
          <section>
            <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
              Tender Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input
                label="Department"
                name="department"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tender Notice No"
                name="tenderNoticeNo"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Name of Work"
                name="workName"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Place of Work"
                name="placeOfWork"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tender Date"
                name="tenderDate"
                type="date"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tenderer Name"
                name="tendererName"
                required
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Financial Details */}
          <section>
            <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
              Financial Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              <Input
                label="Tender Value"
                name="tenderValue"
                type="number"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Tender Percentage (%)"
                name="tenderPercentage"
                type="number"
                required
                register={register}
                errors={errors}
              />
              <Input
                label="Work Value"
                name="workValue"
                type="number"
                readOnly
                register={register}
                errors={errors}
              />
              <Input
                label="Balance"
                name="balance"
                type="number"
                readOnly
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Additional Financial & Liability Details */}
          <section>
            <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
              Additional Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              <Input
                label="EMD 1"
                name="emd1"
                type="number"
                register={register}
                errors={errors}
              />
              <Input
                label="EMD 1.5"
                name="emd1_5"
                type="number"
                register={register}
                errors={errors}
              />
              <Input
                label="FSD"
                name="fsd"
                type="number"
                register={register}
                errors={errors}
              />
              <Input
                label="MBook Number"
                name="mbookNumber"
                register={register}
                errors={errors}
              />
              <Input
                label="Date of Cheque Measure"
                name="chequeMeasureDate"
                type="date"
                register={register}
                errors={errors}
              />
              <Input
                label="Liability Period (End Date)"
                name="liabilityPeriodEnd"
                type="date"
                // readOnly
                register={register}
                errors={errors}
              />
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
            <button
              type="button"
              onClick={() => navigate("/tenders")}
              className="w-full sm:w-auto px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save Tender"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddTender;
