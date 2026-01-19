import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router-dom";
// import axiosInstance from "../../api/axiosInstance";
import Input from "../Input";
import Select from "../Select";
import axiosInstance from "../../apis/axiosInstance";

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { register, handleSubmit, setValue } = useForm();

  useEffect(() => {
    axiosInstance.get(`/item/${id}`).then((res) => {
      Object.entries(res.data).forEach(([k, v]) => setValue(k, v));
    });
  }, [id, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.put(`/item/${id}`, data);
    alert("✅ Item updated");
    navigate("/items");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-6">Edit Item</h1>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid md:grid-cols-2 gap-5"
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

          <div className="md:col-span-2 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate("/items")}
              className="border px-6 py-2 rounded-lg"
            >
              Cancel
            </button>
            <button className="bg-blue-600 text-white px-6 py-2 rounded-lg">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditItem;
