import { useForm } from "react-hook-form";
import Input from "../Input";
import Select from "../Select";
import { Link, useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function AddItem() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();

  const navigate = useNavigate();

  function onSubmit(data) {
    axiosInstance
      .post("/item/newitem", data)
      .then(() => {
        alert("✅ Item added successfully");
        reset();
        navigate("/items");
      })
      .catch((error) => {
        console.error(error);
        alert("❌ Failed to add item");
      });
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl">
        

        {/* Header */}
        <div className="border-b px-8 py-6 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">Add Item</h1>
            <p className="text-sm text-gray-500 mt-1">
              Add inventory or billing items
            </p>
          </div>

          {/* ✅ Return to Items */}
          <Link to="/items" className="text-blue-600 text-sm hover:underline">
            ← Back to Items
          </Link>
        </div>

        <form
          className="px-8 py-6 space-y-8"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Basic Info */}
          <div>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Item Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Item Name"
                name="itemName"
                required
                register={register}
                errors={errors}
              />

              <Input
                label="Item Code"
                name="itemCode"
                required
                register={register}
                errors={errors}
              />

              <Input
                label="Price"
                name="price"
                type="number"
                required
                register={register}
                errors={errors}
              />

              <Select
                label="Unit"
                name="unit"
                options={["piece", "kg", "litre", "meter", "box"]}
                register={register}
                errors={errors}
              />
            </div>
          </div>

          {/* Stock & Tax */}
          <div>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Stock & Pricing
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Input
                label="Quantity"
                name="quantity"
                type="number"
                register={register}
                errors={errors}
              />

              <Input
                label="Tax Percentage"
                name="taxPercentage"
                type="number"
                register={register}
                errors={errors}
              />

              <Input
                label="Discount"
                name="discount"
                type="number"
                register={register}
                errors={errors}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4">
            <button
              type="reset"
              onClick={reset}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Clear
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow"
            >
              Save Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddItem;
