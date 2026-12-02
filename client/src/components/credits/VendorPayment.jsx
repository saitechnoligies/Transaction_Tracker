import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Info } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Card, FormActions, PageHeader, Skeleton } from "../ui";
import { Field } from "../report";
import SearchableDropdown from "./SearchableDropdown";
import { formatAmount, round2 } from "../../utils/money";

const PAYMENT_MODES = [
  ["CASH", "Cash"],
  ["UPI", "UPI"],
  ["BANK", "Bank transfer"],
  ["CHEQUE", "Cheque"],
];

/**
 * Record a vendor payment (or edit one when editMode). The server applies it
 * to the vendor's oldest open debits; anything extra is kept as advance.
 */
function VendorPayment({ editMode = false, initialData, onSubmit }) {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState("");
  const [balances, setBalances] = useState(null); // { outstanding, advance }
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [saving, setSaving] = useState(false);

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    axiosInstance
      .get("/contact")
      .then((res) => setVendors(res.data))
      .catch(() => toast.error("Failed to load vendors"));
  }, []);

  useEffect(() => {
    if (!initialData) return;
    setVendorId(initialData.vendorId);
    setAmount(String(initialData.amount ?? ""));
    setPaymentDate(initialData.paymentDate);
    setPaymentMode(initialData.paymentMode);
    setReferenceNo(initialData.referenceNo || "");
    setNotes(initialData.notes || "");
  }, [initialData]);

  const loadBalances = useCallback(async (id) => {
    if (!id) {
      setBalances(null);
      return;
    }
    setLoadingBalances(true);
    try {
      const res = await axiosInstance.get(`/ledger/vendor/${id}`);
      setBalances({
        outstanding: res.data.summary.outstandingBalance,
        advance: res.data.summary.availableCredit,
      });
    } catch {
      toast.error("Failed to load vendor balance");
      setBalances(null);
    } finally {
      setLoadingBalances(false);
    }
  }, []);

  useEffect(() => {
    loadBalances(vendorId);
  }, [vendorId, loadBalances]);

  // When editing, this payment's own amount is already counted as paid.
  const originalAmount = editMode && vendorId === initialData?.vendorId ? Number(initialData?.originalAmount || 0) : 0;
  // Net position before this payment: + means we owe the vendor, - means advance.
  const net = balances ? round2(balances.outstanding - balances.advance + originalAmount) : 0;
  const owed = Math.max(net, 0);
  const advance = Math.max(-net, 0);
  const numericAmount = Number(amount) || 0;
  const extra = round2(numericAmount - owed);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!vendorId) return toast.error("Choose a vendor");
    if (numericAmount <= 0) return toast.error("Enter a valid amount");
    if (!paymentMode) return toast.error("Choose a payment mode");

    const payload = { vendorId, paymentDate, paymentMode, referenceNo, notes, amount: numericAmount };
    setSaving(true);
    try {
      if (editMode && onSubmit) {
        await onSubmit(payload);
        return;
      }
      await axiosInstance.post("/transaction/credit", { ...payload, totalPaidAmount: numericAmount });
      toast.success("Payment recorded");
      navigate("/transactions/credit/list");
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-narrow">
      <PageHeader
        title={editMode ? "Edit payment" : "Record payment"}
        description="Payments are applied to the vendor's oldest unpaid debits first"
        backTo="/transactions/credit/list"
      />

      <form onSubmit={handleSubmit} noValidate>
        <Card>
          <div className="space-y-6">
            <SearchableDropdown
              label="Vendor"
              options={vendors.map((v) => ({ value: v._id, label: v.name }))}
              value={vendorId}
              onChange={setVendorId}
              placeholder="Choose a vendor"
            />

            {vendorId && (
              <div className="grid grid-cols-2 gap-3">
                {loadingBalances || !balances ? (
                  <>
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                  </>
                ) : (
                  <>
                    <div className="rounded-lg border border-red-100 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
                      <p className="text-xs font-medium text-red-700 dark:text-red-300">Outstanding</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-red-700 dark:text-red-300">
                        ₹{formatAmount(owed)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Advance available</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                        ₹{formatAmount(advance)}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Amount (₹)">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="input text-base font-semibold tabular-nums"
                />
              </Field>
              <Field label="Payment date">
                <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="input" />
              </Field>
              <Field label="Payment mode">
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="input">
                  <option value="">Select</option>
                  {PAYMENT_MODES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Reference no.">
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder="UTR / cheque no. (optional)"
                  className="input"
                />
              </Field>
              <Field label="Notes" className="sm:col-span-2">
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input resize-y" />
              </Field>
            </div>

            {balances && numericAmount > 0 && extra > 0 && (
              <div className="flex gap-2.5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  ₹{formatAmount(extra)} more than what's owed. It will be kept as advance and used for this vendor's next debits.
                </p>
              </div>
            )}

            <FormActions>
              <Link to="/transactions/credit/list" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? "Saving…" : editMode ? "Update payment" : "Record payment"}
              </button>
            </FormActions>
          </div>
        </Card>
      </form>
    </div>
  );
}

export default VendorPayment;
