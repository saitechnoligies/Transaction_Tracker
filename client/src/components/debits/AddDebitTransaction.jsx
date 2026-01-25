import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function AddDebitTransaction() {
  const navigate = useNavigate();

  const { register, handleSubmit, setValue, control } = useForm({
    defaultValues: {
      price: 0,
      quantity: 1,
      taxPercentage: 0,
      unit: "",
    },
  });

  const price = useWatch({ control, name: "price" }) || 0;
  const quantity = useWatch({ control, name: "quantity" }) || 0;
  const taxPercentage = useWatch({ control, name: "taxPercentage" }) || 0;
  const selectedItemId = useWatch({ control, name: "itemId" });

  const taxableAmount = price * quantity;
  const taxAmount = (taxableAmount * taxPercentage) / 100;
  const cgst = taxAmount / 2;
  const sgst = taxAmount / 2;
  const grandTotal = taxableAmount + taxAmount;

  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data));
    axiosInstance
      .get("/contact")
      .then((res) =>
        setVendors(res.data.filter((c) => c.contactType === "Vendor"))
      );
    axiosInstance.get("/item").then((res) => setItems(res.data));
  }, []);

  useEffect(() => {
    if (!selectedItemId || items.length === 0) return;
    const item = items.find((i) => i._id === selectedItemId);
    if (!item) return;

    setValue("price", item.price);
    setValue("taxPercentage", item.taxPercentage ?? 0);
    setValue("unit", item.unit);
  }, [selectedItemId, items, setValue]);

  const onSubmit = async (data) => {
    await axiosInstance.post("/transaction/debit", {
      tenderId: data.tenderId,
      vendorId: data.vendorId,
      itemId: data.itemId,
      price: Number(data.price),
      quantity: Number(data.quantity),
      taxPercentage: Number(data.taxPercentage),
      notes: data.notes,
    });

    alert("✅ Debit transaction recorded successfully");
    navigate("/transactions/debit");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">

        {/* Header */}
        <div className="border-b px-4 sm:px-8 py-4 sm:py-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
              Add Debit Transaction
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Record a purchase or expense made on credit
            </p>
          </div>

          <Link
            to="/transactions/debit"
            className="text-blue-600 hover:underline self-start sm:self-auto"
          >
            ← Back
          </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-4 sm:px-8 py-6 space-y-8">

          {/* Selections */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            <Select
              label="Project / Tender"
              name="tenderId"
              options={tenders.map((t) => ({
                label: t.workName,
                value: t._id,
              }))}
              register={register}
              required
            />

            <Select
              label="Vendor / Supplier"
              name="vendorId"
              options={vendors.map((v) => ({
                label: v.name,
                value: v._id,
              }))}
              register={register}
              required
            />

            <Select
              label="Item / Material"
              name="itemId"
              options={items.map((i) => ({
                label: `${i.itemName} (${i.itemCode})`,
                value: i._id,
              }))}
              register={register}
              required
            />
          </div>

          {/* Item Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
            <Input
              label="Unit"
              name="unit"
              readOnly
              register={register}
              className="bg-gray-100 cursor-not-allowed"
            />

            <Input
              label="Price per Unit"
              name="price"
              type="number"
              register={register}
              className="bg-gray-50"
            />

            <Input
              label="Quantity"
              name="quantity"
              type="number"
              register={register}
            />

            <Input
              label="Tax Percentage (%)"
              name="taxPercentage"
              readOnly
              register={register}
              className="bg-gray-50"
            />
          </div>

          {/* Calculations */}
          <div className="grid grid-cols-2 sm:grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow label="Taxable Amount" value={taxableAmount} />
            <CalcRow label="CGST" value={cgst} />
            <CalcRow label="SGST" value={sgst} />
            <CalcRow label="Grand Total" value={grandTotal} highlight />
          </div>

          {/* Notes */}
          <textarea
            {...register("notes")}
            placeholder="Additional notes or remarks (optional)"
            className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
          />

          {/* Submit */}
          <div className="flex justify-end">
            <button className="w-full sm:w-auto px-8 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl">
              Save Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const CalcRow = ({ label, value, highlight }) => (
  <>
    <p className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}>
      {label}
    </p>
    <p className={`text-right ${highlight ? "font-bold text-green-700" : ""}`}>
      ₹ {value.toFixed(2)}
    </p>
  </>
);

export default AddDebitTransaction;
