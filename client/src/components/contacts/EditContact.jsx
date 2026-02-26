import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function EditContact() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  // Load existing contact
  useEffect(() => {
    axiosInstance
      .get(`/contact/${id}`)
      .then((res) => {
        Object.entries(res.data).forEach(([key, value]) =>
          setValue(key, value),
        );
      })
      .finally(() => setLoading(false));
  }, [id, setValue]);

  const onSubmit = async (data) => {
    try {
      await axiosInstance.put(`/contact/${id}`, data);
      alert("✅ Contact updated successfully");
      navigate("/contacts");
    } catch (error) {
      alert("❌ Failed to update contact");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="border-b px-4 sm:px-8 py-4 sm:py-6 flex flex-col sm:flex-row justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Edit Contact
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Update vendor, client, or contractor details
            </p>
          </div>

          <Link
            to="/contacts"
            className="text-sm text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back to Contacts
          </Link>
        </div>

        {loading ? (
          <div className="p-6 text-center">Loading...</div>
        ) : (
          <form
            className="px-4 sm:px-8 py-6 space-y-8"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            {/* Basic Information */}
            <section>
              <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
                Basic Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  label="Contact Name"
                  name="name"
                  required
                  register={register}
                  errors={errors}
                />

                <Select
                  label="Contact Type"
                  name="contactType"
                  options={["Vendor", "Client", "Contractor"]}
                  register={register}
                  errors={errors}
                  required
                />

                <Input
                  label="Phone Number"
                  name="phone"
                  required
                  register={register}
                  errors={errors}
                />

                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  required
                  register={register}
                  errors={errors}
                />
              </div>
            </section>

            {/* Tax & Identity Details */}
            <section>
              <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
                Tax & Identity Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                <Input
                  label="GSTIN"
                  name="gstin"
                  register={register}
                  errors={errors}
                />

                <Input
                  label="PAN Card"
                  name="pan"
                  register={register}
                  errors={errors}
                />

                <Input
                  label="Aadhaar Number"
                  name="aadhaar"
                  register={register}
                  errors={errors}
                />
              </div>
            </section>

            {/* Address */}
            <section>
              <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
                Address
              </h2>

              <textarea
                rows="3"
                {...register("address", { required: "Address is required" })}
                className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
              />
              {errors.address && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.address.message}
                </p>
              )}
            </section>

            {/* Notes */}
            <section>
              <h2 className="text-base sm:text-lg font-medium text-gray-700 mb-4">
                Additional Notes
              </h2>

              <textarea
                rows="3"
                {...register("notes")}
                className="w-full rounded-lg border-2 border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-200 outline-none transition"
              />
            </section>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/contacts")}
                className="w-full sm:w-auto px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow disabled:opacity-60"
              >
                {isSubmitting ? "Updating..." : "Update Contact"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default EditContact;
