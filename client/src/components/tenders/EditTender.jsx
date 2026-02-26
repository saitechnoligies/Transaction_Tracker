import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";

function EditTender() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { isSubmitting },
  } = useForm();

  // Watch fields for auto calculations
  const tenderValue = useWatch({ control, name: "tenderValue" });
  const tenderPercentage = useWatch({ control, name: "tenderPercentage" });
  const chequeMeasureDate = useWatch({ control, name: "chequeMeasureDate" });

  // Load existing tender data
  useEffect(() => {
    axiosInstance
      .get(`/tender/${id}`)
      .then((res) => {
        Object.entries(res.data).forEach(([key, value]) => {
          setValue(key, value);
        });
      })
      .finally(() => setLoading(false));
  }, [id, setValue]);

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
    }
  }, [tenderValue, tenderPercentage, setValue]);

  // Auto calculate Liability Period (Cheque Date + 2 Years)
  useEffect(() => {
    if (chequeMeasureDate) {
      const date = new Date(chequeMeasureDate);
      date.setFullYear(date.getFullYear() + 2);

      const formattedDate = date.toISOString().split("T")[0];
      setValue("liabilityPeriodEnd", formattedDate);
    }
  }, [chequeMeasureDate, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.put(`/tender/${id}`, data);
    alert("✅ Tender updated");
    navigate("/tenders");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl p-6">
        <h1 className="text-xl font-semibold mb-6">Edit Tender</h1>

        {loading ? (
          <div className="text-center py-10">Loading...</div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Tender Information */}
            <section>
              <h2 className="text-lg font-medium mb-4">Tender Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  label="Department"
                  name="department"
                  register={register}
                />
                <Input
                  label="Tender Notice No"
                  name="tenderNoticeNo"
                  register={register}
                />
                <Input
                  label="Name of Work"
                  name="workName"
                  register={register}
                />
                <Input
                  label="Place of Work"
                  name="placeOfWork"
                  register={register}
                />
                <Input
                  label="Tender Date"
                  name="tenderDate"
                  type="date"
                  register={register}
                />
                <Input
                  label="Tenderer Name"
                  name="tendererName"
                  register={register}
                />
              </div>
            </section>

            {/* Financial Details */}
            <section>
              <h2 className="text-lg font-medium mb-4">Financial Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                <Input
                  label="Tender Value"
                  name="tenderValue"
                  type="number"
                  register={register}
                />
                <Input
                  label="Tender Percentage (%)"
                  name="tenderPercentage"
                  type="number"
                  register={register}
                />
                <Input
                  label="Work Value"
                  name="workValue"
                  type="number"
                  readOnly
                  register={register}
                />
                <Input
                  label="Balance"
                  name="balance"
                  type="number"
                  readOnly
                  register={register}
                />
              </div>
            </section>

            {/* Additional Details */}
            <section>
              <h2 className="text-lg font-medium mb-4">Additional Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                <Input
                  label="EMD 1"
                  name="emd1"
                  type="number"
                  register={register}
                />
                <Input
                  label="EMD 1.5"
                  name="emd1_5"
                  type="number"
                  register={register}
                />
                <Input
                  label="FSD"
                  name="fsd"
                  type="number"
                  register={register}
                />
                <Input
                  label="MBook Number"
                  name="mbookNumber"
                  register={register}
                />
                <Input
                  label="Date of Cheque Measure"
                  name="chequeMeasureDate"
                  type="date"
                  register={register}
                />
                <Input
                  label="Liability Period (End Date)"
                  name="liabilityPeriodEnd"
                  type="date"
                  register={register}
                />
              </div>
            </section>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/tenders")}
                className="w-full sm:w-auto border px-5 py-2 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default EditTender;
