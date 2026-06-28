import { useEffect, useState } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { useNavigate, useParams, Link } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";

function EditDebitTransaction() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);
  const [showItemModal, setShowItemModal] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);

  const [newItemData, setNewItemData] = useState({
    itemName: "",
    unit: "",
    price: 0,
    taxPercentage: 0,
  });

  const { register, handleSubmit, control, setValue, getValues } = useForm({
    defaultValues: {
      tenderId: "",
      vendorId: "",
      referenceNumber: "",
      transactionDate: "",
      items: [],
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

  const [backupItems, setBackupItems] = useState({});

  /* ---------------- FETCH MASTER DATA ---------------- */
  useEffect(() => {
    axiosInstance.get("/tender").then((res) => setTenders(res.data));
    axiosInstance.get("/contact").then((res) => setVendors(res.data));
    axiosInstance.get("/item").then((res) => setItems(res.data));
  }, []);

  /* ---------------- FETCH EXISTING TRANSACTION ---------------- */
  useEffect(() => {
    axiosInstance
      .get(`/transaction/debit/${id}`)
      .then((res) => {
        console.log("FULL DATA:", res.data);
        console.log("ITEMS FULL:", JSON.stringify(res.data.items, null, 2));
        const data = res.data;

        setValue("tenderId", data.tenderId?._id || data.tenderId);
        setValue("vendorId", data.vendorId?._id || data.vendorId);
        setValue("referenceNumber", data.referenceNumber || "");
        setValue("transactionDate", data.transactionDate?.split("T")[0] || "");
        setValue("notes", data.notes || "");

        setValue(
          "items",
          data.items.map((item) => ({
            itemId: item.itemId || "",
            isCustomItem: !item.itemId,
            itemName: item.itemName || "",
            unit: item.unit,
            price: item.price,
            quantity: item.quantity,
            taxPercentage: item.taxPercentage,
          })),
        );
      })
      .catch(() => alert("Failed to load transaction"))
      .finally(() => setLoading(false));
  }, [id, setValue]);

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
      await axiosInstance.put(`/transaction/debit/${id}`, {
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
      });

      alert("✅ Transaction updated successfully");
      navigate("/transactions/debit");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update transaction");
    }
  };
  const handleCreateItem = async () => {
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
    } catch {
      alert("Failed to create item");
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-xl">
        {/* Header */}
        <div className="border-b px-6 py-6 flex justify-between items-center">
          <h1 className="text-2xl font-semibold">Edit Debit Transaction</h1>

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
              label="Vendor"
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
              label="Reference Number"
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
              const checkboxRegister = register(`items.${index}.isCustomItem`);
              return (
                <div
                  key={field.id}
                  className="border p-4 rounded-xl bg-gray-50 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                    {/* {!isCustom && (
                      <Select
                        key={watchedItems[index]?.itemId || index}
                        label="Item"
                        name={`items.${index}.itemId`}
                        options={items.map((i) => ({
                          label: i.itemName,
                          value: i._id,
                        }))}
                        register={register}
                      />
                    )} */}

                    <div className="flex items-center mt-6">
                      <input
                        type="checkbox"
                        {...checkboxRegister}
                        // onChange={(e) => {
                        //   checkboxRegister.onChange(e);

                        //   setValue(`items.${index}.itemId`, "");
                        //   setValue(`items.${index}.itemName`, "");
                        //   setValue(`items.${index}.unit`, "");
                        //   setValue(`items.${index}.price`, 0);
                        //   setValue(`items.${index}.taxPercentage`, 0);
                        // }}

                        // onChange={(e) => {
                        //   const checked = e.target.checked;
                        //   checkboxRegister.onChange(e);

                        //   if (checked) {
                        //     // ✅ Save current values
                        //     setBackupItems((prev) => ({
                        //       ...prev,
                        //       [field.id]: watchedItems[index],
                        //     }));

                        //     // Clear for custom
                        //     setValue(`items.${index}.itemId`, "");
                        //     setValue(`items.${index}.itemName`, "");
                        //     setValue(`items.${index}.unit`, "");
                        //     setValue(`items.${index}.price`, 0);
                        //     setValue(`items.${index}.taxPercentage`, 0);
                        //   } else {
                        //     // ✅ Restore previous values
                        //     const backup = backupItems[field.id];
                        //     if (backup) {
                        //       setValue(`items.${index}`, backup);
                        //     }
                        //   }
                        // }}

                        // onChange={(e) => {
                        //   const checked = e.target.checked;
                        //   checkboxRegister.onChange(e);

                        //   if (checked) {
                        //     // ✅ PERFECT backup (full data)
                        //     setBackupItems((prev) => ({
                        //       ...prev,
                        //       [field.id]: getValues(`items.${index}`),
                        //     }));

                        //     // // Clear
                        //     // setValue(`items.${index}.itemId`, "");
                        //     // setValue(`items.${index}.itemName`, "");
                        //     // setValue(`items.${index}.unit`, "");
                        //     // setValue(`items.${index}.price`, 0);
                        //     // setValue(`items.${index}.taxPercentage`, 0);
                        //   } else {
                        //     const backup = backupItems[field.id];
                        //     if (backup) {
                        //       setValue(`items.${index}`, backup);
                        //     }
                        //   }
                        // }}
                        onChange={(e) => {
                          checkboxRegister.onChange(e);
                        }}
                        className="mr-2"
                      />
                      <label className="text-sm">Custom</label>
                    </div>
                    {/* MASTER SELECT */}
                    {!isCustom && (
                      <Select
                        key={watchedItems[index]?.itemId || index}
                        label="Item"
                        name={`items.${index}.itemId`}
                        options={[
                          ...items.map((i) => ({
                            label: i.itemName,
                            value: i._id,
                          })),
                          { label: "➕ Add New Item", value: "ADD_NEW" },
                        ]}
                        disabled={isCustom}
                        required={!isCustom}
                        register={register}
                        // onChange={(e) => {
                        //   if (e.target.value === "ADD_NEW") {
                        //     setActiveIndex(index);
                        //     setValue(`items.${index}.itemId`, "");
                        //     setShowItemModal(true);
                        //     return;
                        //   }

                        //   const selected = items.find(
                        //     (i) => i._id === e.target.value,
                        //   );

                        //   if (!selected) return;

                        //   setValue(
                        //     `items.${index}.itemName`,
                        //     selected.itemName,
                        //   );
                        //   setValue(`items.${index}.unit`, selected.unit);
                        //   setValue(
                        //     `items.${index}.taxPercentage`,
                        //     selected.taxPercentage ?? 0,
                        //   );
                        //   setValue(`items.${index}.price`, selected.price);
                        // }}

                        onChange={(e) => {
                          if (e.target.value === "ADD_NEW") {
                            setActiveIndex(index);
                            setValue(`items.${index}.itemId`, "");
                            setShowItemModal(true);
                            return;
                          }

                          const selected = items.find(
                            (i) => i._id === e.target.value,
                          );

                          if (!selected) return;

                          // ✅ IMPORTANT FIX
                          if (!watchedItems[index]?.isCustomItem) {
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
                          }
                        }}
                      />
                    )}

                    {isCustom && (
                      <Input
                        label="Item Name"
                        name={`items.${index}.itemName`}
                        register={register}
                        required
                      />
                    )}
                    <Input
                      label="Unit"
                      name={`items.${index}.unit`}
                      register={register}
                      readOnly={!isCustom}
                      className={!isCustom ? "bg-gray-100" : ""}
                      required
                    />
                    <Input
                      label="Price"
                      name={`items.${index}.price`}
                      type="number"
                      step="0.01"
                      register={register}
                      required
                    />
                    <Input
                      label="Quantity"
                      name={`items.${index}.quantity`}
                      type="number"
                      step="0.01"
                      register={register}
                      required
                    />
                    <Input
                      label="Tax %"
                      name={`items.${index}.taxPercentage`}
                      register={register}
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
              className="text-blue-600"
            >
              + Add Item
            </button>
          </div>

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
                    setNewItemData({
                      ...newItemData,
                      unit: e.target.value,
                    })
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
                    className="px-4 py-2 bg-blue-600 text-white rounded"
                  >
                    Save Item
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Totals */}
          <div className="grid grid-cols-2 gap-4 bg-gray-50 border rounded-xl p-4 text-sm">
            <p>Taxable</p>
            <p className="text-right">₹ {totals.taxableAmount}</p>

            <p>CGST</p>
            <p className="text-right">₹ {totals.cgst}</p>

            <p>SGST</p>
            <p className="text-right">₹ {totals.sgst}</p>

            <p className="font-bold">Grand Total</p>
            <p className="text-right font-bold">₹ {totals.grandTotal}</p>
          </div>

          {/* Notes */}
          <textarea
            {...register("notes")}
            className="w-full border p-3 rounded-lg"
          />

          {/* Submit */}
          <div className="flex justify-end">
            <button className="px-6 py-2 bg-blue-600 text-white rounded-xl">
              Update Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditDebitTransaction;
