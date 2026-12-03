import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { Plus, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import Input from "../Input";
import Select from "../Select";
import { Card, FormSection, Textarea } from "../ui";
import { calcDebitTotals, calcLine, formatAmount } from "../../utils/money";

const EMPTY_LINE = {
  itemId: "",
  isCustomItem: false,
  itemName: "",
  unit: "",
  price: "",
  quantity: 1,
  taxPercentage: 0,
};

const PAYMENT_MODES = [
  { label: "Cash", value: "CASH" },
  { label: "UPI", value: "UPI" },
  { label: "Bank transfer", value: "BANK" },
  { label: "Cheque", value: "CHEQUE" },
];

/**
 * Shared form for Add Debit and Edit Debit.
 * - allowInstant: show the "Pay later / Pay now" choice (add only)
 * - onSubmit(payload): receives the API body
 */
export default function DebitForm({ initialValues, allowInstant = false, onSubmit, submitLabel, cancelTo }) {
  const [tenders, setTenders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([]);
  const [paymentType, setPaymentType] = useState("CREDIT");
  const [paymentMode, setPaymentMode] = useState("");
  const [newItemFor, setNewItemFor] = useState(null); // row index waiting for a new item

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: initialValues || {
      tenderId: "",
      vendorId: "",
      referenceNumber: "",
      transactionDate: new Date().toISOString().slice(0, 10),
      items: [EMPTY_LINE],
      notes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = useWatch({ control, name: "items" }) || [];
  const transactionDate = useWatch({ control, name: "transactionDate" });
  const totals = calcDebitTotals(watchedItems);

  useEffect(() => {
    // archived=include so a debit on an archived tender still shows its tender when edited
    Promise.all([axiosInstance.get("/tender?archived=include"), axiosInstance.get("/contact"), axiosInstance.get("/item")])
      .then(([t, c, i]) => {
        setTenders(t.data);
        setVendors(c.data);
        setItems(i.data);
      })
      .catch(() => toast.error("Failed to load tenders, vendors or items"));
  }, []);

  // Only active tenders can take new spend; keep the current one when editing.
  const tenderOptions = useMemo(
    () =>
      tenders
        .filter((t) => (t.status === "ACTIVE" && !t.isArchived) || t._id === initialValues?.tenderId)
        .map((t) => ({ label: t.workName, value: t._id })),
    [tenders, initialValues?.tenderId],
  );
  const vendorOptions = vendors.map((v) => ({ label: v.name, value: v._id }));
  const itemOptions = [
    ...items.map((i) => ({ label: i.itemName, value: i._id })),
    { label: "+ Add new item…", value: "ADD_NEW" },
  ];

  const fillFromItem = (index, item) => {
    setValue(`items.${index}.itemId`, item._id);
    setValue(`items.${index}.itemName`, item.itemName);
    setValue(`items.${index}.unit`, item.unit);
    setValue(`items.${index}.price`, item.price);
    setValue(`items.${index}.taxPercentage`, item.taxPercentage ?? 0);
  };

  const submit = async (data) => {
    if (allowInstant && paymentType === "INSTANT" && !paymentMode) {
      toast.error("Choose a payment mode for the instant payment");
      return;
    }

    const payload = {
      tenderId: data.tenderId,
      vendorId: data.vendorId,
      referenceNumber: data.referenceNumber,
      transactionDate: data.transactionDate,
      notes: data.notes,
      items: data.items.map((i) => ({
        itemId: i.isCustomItem ? null : i.itemId,
        itemName: i.isCustomItem ? i.itemName : undefined,
        unit: i.unit,
        price: Number(i.price),
        quantity: Number(i.quantity),
        taxPercentage: Number(i.taxPercentage) || 0,
      })),
    };

    if (allowInstant) {
      payload.paymentType = paymentType;
      if (paymentType === "INSTANT") {
        payload.paidAmount = totals.grandTotal;
        payload.paymentDate = data.transactionDate;
        payload.paymentMode = paymentMode;
      }
    }

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="grid gap-6 lg:grid-cols-3">
      {/* Left: details + items */}
      <div className="space-y-6 lg:col-span-2">
        <Card title="Details">
          <FormSection>
            <Select label="Tender / project" name="tenderId" options={tenderOptions} register={register} errors={errors} required />
            <Select label="Vendor" name="vendorId" options={vendorOptions} register={register} errors={errors} required />
            <Input label="Bill / reference no." name="referenceNumber" placeholder="Optional" register={register} errors={errors} />
            <Input label="Transaction date" name="transactionDate" type="date" required register={register} errors={errors} />
          </FormSection>
        </Card>

        <Card
          title="Items"
          description={`${fields.length} line${fields.length === 1 ? "" : "s"}`}
          actions={
            <button type="button" onClick={() => append(EMPTY_LINE)} className="btn btn-secondary btn-sm">
              <Plus className="h-3.5 w-3.5" /> Add line
            </button>
          }
        >
          <div className="space-y-4">
            {fields.map((field, index) => {
              const line = watchedItems[index] || {};
              const isCustom = !!line.isCustomItem;
              const amount = calcLine(line).grandTotal;
              const customReg = register(`items.${index}.isCustomItem`);

              return (
                <div key={field.id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="muted text-xs font-medium uppercase tracking-wider">Line {index + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                        <input
                          type="checkbox"
                          {...customReg}
                          onChange={(e) => {
                            customReg.onChange(e);
                            setValue(`items.${index}.itemId`, "");
                            setValue(`items.${index}.itemName`, "");
                            setValue(`items.${index}.unit`, "");
                            setValue(`items.${index}.price`, "");
                            setValue(`items.${index}.taxPercentage`, 0);
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        Custom item
                      </label>
                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="icon-btn icon-btn-danger"
                          aria-label={`Remove line ${index + 1}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                    <div className="col-span-2 sm:col-span-3">
                      {isCustom ? (
                        <Input label="Item name" name={`items.${index}.itemName`} register={register} required />
                      ) : (
                        <Select
                          label="Item"
                          name={`items.${index}.itemId`}
                          options={itemOptions}
                          register={register}
                          required
                          onChange={(e) => {
                            if (e.target.value === "ADD_NEW") {
                              setValue(`items.${index}.itemId`, "");
                              setNewItemFor(index);
                              return;
                            }
                            const selected = items.find((i) => i._id === e.target.value);
                            if (selected) fillFromItem(index, selected);
                          }}
                        />
                      )}
                    </div>
                    <div className="sm:col-span-1">
                      <Input label="Unit" name={`items.${index}.unit`} readOnly={!isCustom} register={register} required />
                    </div>
                    <div className="sm:col-span-2">
                      <Input label="Quantity" name={`items.${index}.quantity`} type="number" register={register} required />
                    </div>
                    <div className="sm:col-span-2">
                      <Input label="Price (₹)" name={`items.${index}.price`} type="number" register={register} required />
                    </div>
                    <div className="sm:col-span-2">
                      <Input label="Tax (%)" name={`items.${index}.taxPercentage`} type="number" register={register} required />
                    </div>
                    <div className="col-span-2 sm:col-span-2">
                      <span className="label">Amount</span>
                      <div className="input flex items-center justify-end bg-gray-50 font-semibold tabular-nums dark:bg-gray-900">
                        ₹{formatAmount(amount)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Notes">
          <Textarea name="notes" placeholder="Additional notes (optional)" register={register} />
        </Card>
      </div>

      {/* Right: summary + payment + actions */}
      <div className="space-y-6 lg:sticky lg:top-0 lg:self-start">
        <Card title="Summary">
          <dl className="space-y-2.5 text-sm">
            <SummaryRow label="Taxable amount" value={totals.taxableAmount} />
            <SummaryRow label="CGST" value={totals.cgst} />
            <SummaryRow label="SGST" value={totals.sgst} />
            <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
              <SummaryRow label="Grand total" value={totals.grandTotal} strong />
            </div>
          </dl>
        </Card>

        {allowInstant && (
          <Card title="Payment">
            <div className="grid grid-cols-2 gap-2">
              {[
                ["CREDIT", "Pay later"],
                ["INSTANT", "Paid now"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPaymentType(value)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    paymentType === value
                      ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {paymentType === "INSTANT" && (
              <div className="mt-4 space-y-4">
                <Select
                  label="Payment mode"
                  name="paymentMode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  options={PAYMENT_MODES}
                  required
                />
                <p className="muted text-xs">
                  ₹{formatAmount(totals.grandTotal)} will be recorded as paid on {transactionDate || "the transaction date"}.
                </p>
              </div>
            )}
          </Card>
        )}

        <div className="flex flex-col gap-2">
          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
            {isSubmitting ? "Saving…" : submitLabel}
          </button>
          <Link to={cancelTo} className="btn btn-secondary w-full">
            Cancel
          </Link>
        </div>
      </div>

      {newItemFor !== null && (
        <NewItemDialog
          onClose={() => setNewItemFor(null)}
          onCreated={(item) => {
            setItems((prev) => [...prev, item]);
            fillFromItem(newItemFor, item);
            setNewItemFor(null);
          }}
        />
      )}
    </form>
  );
}

function SummaryRow({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={strong ? "font-semibold text-gray-900 dark:text-gray-100" : "muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-lg font-semibold text-gray-900 dark:text-gray-50" : "text-gray-700 dark:text-gray-300"}`}>
        ₹{formatAmount(value)}
      </dd>
    </div>
  );
}

/** Small dialog to create a master item without leaving the form. */
function NewItemDialog({ onClose, onCreated }) {
  const [data, setData] = useState({ itemName: "", unit: "", price: "", taxPercentage: "" });
  const [saving, setSaving] = useState(false);
  const valid = data.itemName.trim() && data.unit.trim();
  const set = (k) => (e) => setData((d) => ({ ...d, [k]: e.target.value }));

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    try {
      const res = await axiosInstance.post("/item/newitem", {
        itemName: data.itemName.trim(),
        unit: data.unit.trim(),
        price: Number(data.price) || 0,
        taxPercentage: Number(data.taxPercentage) || 0,
      });
      toast.success("Item created");
      onCreated(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create item");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="card-header">
          <h2 className="card-title">New item</h2>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="card-body grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Input label="Item name" value={data.itemName} onChange={set("itemName")} required />
          </div>
          <Input label="Unit" value={data.unit} onChange={set("unit")} placeholder="bag, kg, nos" required />
          <Input label="Price (₹)" type="number" value={data.price} onChange={set("price")} />
          <Input label="Tax (%)" type="number" value={data.taxPercentage} onChange={set("taxPercentage")} />
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4 dark:border-gray-800">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="button" onClick={save} disabled={!valid || saving} className="btn btn-primary">
            {saving ? "Saving…" : "Create item"}
          </button>
        </div>
      </div>
    </div>
  );
}
