import { useEffect, useState } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function AddDebitTransaction() {
  const navigate = useNavigate();

  const { register, handleSubmit, control, setValue } = useForm({
    defaultValues: {
      tenderId: "",
      vendorId: "",
      referenceNumber: "",
      transactionDate: "",
      items: [
        {
          itemId: "",
          unit: "",
          price: 0,
          quantity: 1,
          taxPercentage: 0,
        },
      ],
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const watchedItems =
    useWatch({
      control,
      name: "items",
    }) || [];
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);

  /* ---------------- FETCH DATA ---------------- */
  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data));

    axiosInstance.get("/contact").then((res) => setVendors(res.data));

    axiosInstance.get("/item").then((res) => setItems(res.data));
  }, []);

  /* ---------------- CALCULATIONS ---------------- */
  const totals = watchedItems.reduce(
    (acc, item) => {
      const price = Number(item.price) || 0;
      const quantity = Number(item.quantity) || 0;
      const tax = Number(item.taxPercentage) || 0;

      const taxable = price * quantity;
      const taxAmount = (taxable * tax) / 100;

      acc.taxableAmount += taxable;
      acc.cgst += taxAmount / 2;
      acc.sgst += taxAmount / 2;
      acc.grandTotal += taxable + taxAmount;

      return acc;
    },
    { taxableAmount: 0, cgst: 0, sgst: 0, grandTotal: 0 },
  );

  /* ---------------- SUBMIT ---------------- */
  const onSubmit = async (data) => {
    await axiosInstance.post("/transaction/debit", {
      tenderId: data.tenderId,
      vendorId: data.vendorId,
      referenceNumber: data.referenceNumber,
      transactionDate: data.transactionDate,
      items: data.items.map((i) => ({
        itemId: i.itemId,
        price: Number(i.price),
        quantity: Number(i.quantity),
        taxPercentage: Number(i.taxPercentage),
      })),
      notes: data.notes,
    });

    alert("✅ Debit transaction recorded successfully");
    navigate("/transactions/debit");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="border-b px-6 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Add Debit Transaction
            </h1>
            <p className="text-sm text-gray-500">
              Record a purchase or expense
            </p>
          </div>

          <Link
            to="/transactions/debit"
            className="text-blue-600 hover:underline"
          >
            ← Back
          </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-6 space-y-8">
          {/* Project & Vendor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
          </div>

          {/* Reference & Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Reference / Transaction Number"
              name="referenceNumber"
              register={register}
            />

            <Input
              label="Transaction Date"
              name="transactionDate"
              type="date"
              register={register}
              required
            />
          </div>

          {/* Items */}
          <div className="space-y-6">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="border p-4 rounded-xl bg-gray-50 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <Select
                    label="Item"
                    name={`items.${index}.itemId`}
                    options={items.map((i) => ({
                      label: `${i.itemName} (${i.itemCode})`,
                      value: i._id,
                    }))}
                    register={register}
                    required
                    onChange={(e) => {
                      const selected = items.find(
                        (i) => i._id === e.target.value,
                      );
                      if (!selected) return;

                      setValue(`items.${index}.unit`, selected.unit);
                      setValue(
                        `items.${index}.taxPercentage`,
                        selected.taxPercentage ?? 0,
                      );
                      setValue(`items.${index}.price`, selected.price);
                    }}
                  />

                  <Input
                    label="Unit"
                    name={`items.${index}.unit`}
                    readOnly
                    register={register}
                    className="bg-gray-100"
                  />

                  <Input
                    label="Price"
                    name={`items.${index}.price`}
                    type="number"
                    register={register}
                  />

                  <Input
                    label="Quantity"
                    name={`items.${index}.quantity`}
                    type="number"
                    register={register}
                  />

                  <Input
                    label="Tax %"
                    name={`items.${index}.taxPercentage`}
                    readOnly
                    register={register}
                    className="bg-gray-100"
                  />
                </div>

                {fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="text-red-600 text-sm"
                  >
                    Remove Item
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                append({
                  itemId: "",
                  unit: "",
                  price: 0,
                  quantity: 1,
                  taxPercentage: 0,
                })
              }
              className="text-blue-600 font-medium"
            >
              + Add Another Item
            </button>
          </div>

          {/* Totals */}
          <div className="grid grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <CalcRow label="Taxable Amount" value={totals.taxableAmount} />
            <CalcRow label="CGST" value={totals.cgst} />
            <CalcRow label="SGST" value={totals.sgst} />
            <CalcRow label="Grand Total" value={totals.grandTotal} highlight />
          </div>

          {/* Notes */}
          <textarea
            {...register("notes")}
            placeholder="Additional notes (optional)"
            className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500"
          />

          {/* Submit */}
          <div className="flex justify-end">
            <button className="px-8 py-2 bg-blue-600 text-white rounded-xl">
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
    <p
      className={`font-medium ${highlight ? "text-gray-800" : "text-gray-600"}`}
    >
      {label}
    </p>
    <p className={`text-right ${highlight ? "font-bold text-green-700" : ""}`}>
      ₹ {Number(value).toFixed(2)}
    </p>
  </>
);

export default AddDebitTransaction;
