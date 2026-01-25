import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
import Input from "../Input";
import Select from "../Select";
import axiosInstance from "../../apis/axiosInstance";

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm();

  useEffect(() => {
    axiosInstance
      .get(`/item/${id}`)
      .then((res) => {
        Object.entries(res.data).forEach(([k, v]) =>
          setValue(k, v)
        );
      })
      .finally(() => setLoading(false));
  }, [id, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.put(`/item/${id}`, data);
    alert("✅ Item updated");
    navigate("/items");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl p-4 sm:p-6">

        <h1 className="text-xl sm:text-2xl font-semibold mb-6">
          Edit Item
        </h1>

        {loading ? (
          /* Skeleton */
          <div className="animate-pulse space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 bg-gray-300 rounded w-1/4"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            ))}
            <div className="flex gap-4 pt-4">
              <div className="h-10 w-24 bg-gray-300 rounded"></div>
              <div className="h-10 w-32 bg-gray-300 rounded"></div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 sm:grid-cols-2 gap-5"
          >
            <Input label="Item Name" name="itemName" register={register} />
            <Input label="Item Code" name="itemCode" register={register} />
            <Input label="Price" name="price" type="number" register={register} />

            <Select
              label="Unit"
              name="unit"
              options={["piece", "kg", "litre", "meter", "box"]}
              register={register}
            />

            <Input
              label="Tax %"
              name="taxPercentage"
              type="number"
              register={register}
            />

            <Input
              label="Discount"
              name="discount"
              type="number"
              register={register}
            />

            {/* Buttons */}
            <div className="sm:col-span-2 flex flex-col sm:flex-row justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate("/items")}
                className="w-full sm:w-auto border px-6 py-2 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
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

export default EditItem;
