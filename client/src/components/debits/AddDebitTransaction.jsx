import { useEffect, useState } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function AddDebitTransaction() {
  const navigate = useNavigate();
  const [paymentType, setPaymentType] = useState("CREDIT");
  const [paymentMode, setPaymentMode] = useState("");
  const [showItemModal, setShowItemModal] = useState(false);
  const [newItemData, setNewItemData] = useState({
    itemName: "",
    unit: "",
    price: 0,
    taxPercentage: 0,
  });
  const [activeIndex, setActiveIndex] = useState(null);

  const { register, handleSubmit, control, setValue } = useForm({
    defaultValues: {
      tenderId: "",
      vendorId: "",
      referenceNumber: "",
      transactionDate: "",
      items: [
        {
          itemId: "",
          isCustomItem: false,
          itemName: "",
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
    try {
      if (paymentType === "INSTANT") {
        if (paymentType === "INSTANT") {
          if (!transactionDate || !paymentMode) {
            return alert("Please select transaction date and payment mode");
          }
        }
      }
      const payload = {
        tenderId: data.tenderId,
        vendorId: data.vendorId,
        referenceNumber: data.referenceNumber,
        transactionDate: data.transactionDate,
        items: data.items.map((i) => ({
          itemId: i.isCustomItem ? null : i.itemId,
          itemName: i.isCustomItem ? i.itemName : undefined,
          unit: i.unit,
          price: Number(i.price),
          quantity: Number(i.quantity),
          taxPercentage: Number(i.taxPercentage),
        })),
        notes: data.notes,

        // 🔥 ADD THIS
        paymentType,
      };

      // 🔥 Instant logic
      if (paymentType === "INSTANT") {
        payload.paidAmount = totals.grandTotal;
        payload.paymentStatus = "PAID";
        payload.paymentDate = transactionDate;
        payload.paymentMode = paymentMode;
      }

      await axiosInstance.post("/transaction/debit", payload);

      alert("✅ Transaction recorded");
      navigate("/transactions/debit");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save transaction");
    }
  };

  const handleCreateItem = async () => {
    const { itemName, unit } = newItemData;

    // 🔴 Prevent empty submission
    if (!itemName.trim() || !unit.trim()) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const res = await axiosInstance.post("/item/newitem", newItemData);

      setItems((prev) => [...prev, res.data]);

      if (activeIndex !== null) {
        setValue(`items.${activeIndex}`, {
          itemId: "",
          isCustomItem: false,
          itemName: "",
          unit: "",
          price: 0,
          quantity: 1,
          taxPercentage: 0,
        });
      }

      setShowItemModal(false);
      setActiveIndex(null);

      setNewItemData({
        itemName: "",
        unit: "",
        price: 0,
        taxPercentage: 0,
      });
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create item");
    }
  };

  const transactionDate = useWatch({
    control,
    name: "transactionDate",
  });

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
            {fields.map((field, index) => {
              const isCustom = !!watchedItems[index]?.isCustomItem;

              // Properly register checkbox outside JSX
              const checkboxRegister = register(`items.${index}.isCustomItem`);

              return (
                <div
                  key={field.id}
                  className="border p-4 rounded-xl bg-gray-50 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    {/* Custom Toggle */}
                    <div className="flex items-center mt-6">
                      <input
                        type="checkbox"
                        {...checkboxRegister}
                        onChange={(e) => {
                          checkboxRegister.onChange(e); // important

                          // Reset related fields when switching
                          setValue(`items.${index}.itemId`, "");
                          setValue(`items.${index}.itemName`, "");
                          setValue(`items.${index}.unit`, "");
                          setValue(`items.${index}.price`, 0);
                          setValue(`items.${index}.taxPercentage`, 0);
                        }}
                        className="mr-2"
                      />
                      <label className="text-sm">Custom</label>
                    </div>

                    {/* MASTER ITEM SELECT */}
                    {!isCustom && (
                      <Select
                        label="Item"
                        name={`items.${index}.itemId`}
                        options={[
                          ...items.map((i) => ({
                            label: `${i.itemName}`,
                            value: i._id,
                          })),
                          { label: "➕ Add New Item", value: "ADD_NEW" },
                        ]}
                        register={register}
                        required={!isCustom}
                        onChange={(e) => {
                          if (e.target.value === "ADD_NEW") {
                            setActiveIndex(index);

                            // IMPORTANT: reset select value immediately
                            setValue(`items.${index}.itemId`, "");

                            setShowItemModal(true);
                            return;
                          }

                          const selected = items.find(
                            (i) => i._id === e.target.value,
                          );

                          if (!selected) return;

                          setValue(
                            `items.${index}.itemName`,
                            selected.itemName,
                          );
                          setValue(`items.${index}.unit`, selected.unit);
                          setValue(
                            `items.${index}.taxPercentage`,
                            selected.taxPercentage ?? 0,
                          );
                          setValue(`items.${index}.price`, selected.price);
                        }}
                      />
                    )}

                    {/* CUSTOM ITEM NAME */}
                    {isCustom && (
                      <Input
                        label="Item Name"
                        name={`items.${index}.itemName`}
                        register={register}
                        required
                      />
                    )}

                    {/* UNIT */}
                    <Input
                      label="Unit"
                      name={`items.${index}.unit`}
                      readOnly={!isCustom}
                      register={register}
                      className={!isCustom ? "bg-gray-100" : ""}
                      required
                    />

                    <Input
                      label="Price"
                      step="0.01"
                      name={`items.${index}.price`}
                      type="number"
                      register={register}
                      required
                    />

                    <Input
                      label="Quantity"
                      step="0.01"
                      name={`items.${index}.quantity`}
                      type="number"
                      register={register}
                      required
                    />

                    <Input
                      label="Tax %"
                      name={`items.${index}.taxPercentage`}
                      register={register}
                      className={!isCustom ? "bg-gray-100" : ""}
                      required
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
              );
            })}
            {showItemModal && (
              <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center">
                <div className="bg-white p-6 rounded-xl w-96 space-y-4">
                  <h2 className="text-lg font-semibold">Add New Item</h2>

                  <Input
                    label="Item Name"
                    value={newItemData.itemName}
                    onChange={(e) =>
                      setNewItemData({
                        ...newItemData,
                        itemName: e.target.value,
                      })
                    }
                  />

                  <Input
                    label="Unit"
                    value={newItemData.unit}
                    onChange={(e) =>
                      setNewItemData({ ...newItemData, unit: e.target.value })
                    }
                  />

                  <Input
                    label="Price"
                    type="number"
                    value={newItemData.price}
                    onChange={(e) =>
                      setNewItemData({
                        ...newItemData,
                        price: Number(e.target.value),
                      })
                    }
                  />

                  <Input
                    label="Tax %"
                    type="number"
                    value={newItemData.taxPercentage}
                    onChange={(e) =>
                      setNewItemData({
                        ...newItemData,
                        taxPercentage: Number(e.target.value),
                      })
                    }
                  />

                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => setShowItemModal(false)}
                      className="px-4 py-2 border rounded"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={handleCreateItem}
                      disabled={
                        !newItemData.itemName.trim() || !newItemData.unit.trim()
                      }
                      className={`px-4 py-2 rounded ${
                        !newItemData.itemName.trim() || !newItemData.unit.trim()
                          ? "bg-gray-400"
                          : "bg-blue-600 text-white"
                      }`}
                    >
                      Save Item
                    </button>
                  </div>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                append({
                  itemId: "",
                  isCustomItem: false,
                  itemName: "",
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
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Payment Type
            </label>

            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="CREDIT"
                  checked={paymentType === "CREDIT"}
                  onChange={() => setPaymentType("CREDIT")}
                />
                Pay Later
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="INSTANT"
                  checked={paymentType === "INSTANT"}
                  onChange={() => setPaymentType("INSTANT")}
                />
                Instant Payment
              </label>
            </div>
          </div>
          {paymentType === "INSTANT" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Payment Date"
                type="date"
                value={transactionDate || ""}
                readOnly
              />

              <Select
                label="Payment Mode"
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                options={[
                  { label: "Cash", value: "CASH" },
                  { label: "UPI", value: "UPI" },
                  { label: "Bank Transfer", value: "BANK" },
                ]}
                required
              />
            </div>
          )}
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
