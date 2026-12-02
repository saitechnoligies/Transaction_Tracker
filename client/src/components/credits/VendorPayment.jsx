import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

function VendorPayment({ editMode = false, initialData, onSubmit }) {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [vendorId, setVendorId] = useState("");

  const [outstanding, setOutstanding] = useState(0);
  const [advance, setAdvance] = useState(0);

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  /* ---------------- Load Vendors ---------------- */
  useEffect(() => {
    axiosInstance.get("/contact").then((res) => setVendors(res.data));

    const today = new Date().toISOString().split("T")[0];
    setPaymentDate(today);
  }, []);

  /* ---------------- Fetch Ledger ---------------- */

  const loadVendorData = useCallback(async () => {
    if (!vendorId) return;

    try {
      setLoading(true);

      const res = await axiosInstance.get(`/ledger/vendor/${vendorId}`);

      const outstandingBalance = res.data.summary.outstandingBalance;
      const availableCredit = res.data.summary.availableCredit;

      setOutstanding(outstandingBalance);
      setAdvance(availableCredit);

      if (outstandingBalance === 0 && availableCredit === 0) {
        toast.error("Nothing to pay for this vendor");
      }

      setLoaded(true);
    } catch {
      toast.error("Failed to load vendor data");
    } finally {
      setLoading(false);
    }
  }, [vendorId]); // ✅ dependency here
  /* ---------------- Submit ---------------- */
  //   const handleSubmit = async () => {
  //     const numericAmount = Number(amount);

  //     if (!numericAmount || numericAmount <= 0) {
  //       return toast.error("Enter valid amount");
  //     }

  //     // 🔴 ADD THIS BLOCK
  //     if (numericAmount > outstanding) {
  //       return toast.error("Amount exceeds outstanding");
  //     }

  //     try {
  //       await axiosInstance.post("/transaction/credit", {
  //         vendorId,
  //         paymentDate,
  //         paymentMode,
  //         referenceNo,
  //         notes,
  //         totalPaidAmount: Number(amount),
  //       });

  //       toast.success("Payment recorded");

  //       setAmount("");
  //       setReferenceNo("");
  //       setNotes("");
  //       setPaymentMode("");
  //       setVendorId("");
  //       setLoaded(false);
  //     } catch (err) {
  //       console.error(err);

  //       const message =
  //         err.response?.data?.message ||
  //         err.response?.data?.error ||
  //         "Payment failed";

  //       toast.error(message);
  //     }
  //   };

  const effectiveOutstanding = editMode
    ? outstanding + Number(initialData?.originalAmount || 0)
    : outstanding;
  const handleSubmit = async () => {
    const numericAmount = Number(amount);

    if (!numericAmount || numericAmount <= 0) {
      return toast.error("Enter valid amount");
    }

    // if (numericAmount > effectiveOutstanding) {
    //   return toast.error("Amount exceeds outstanding");
    // }

    const payload = {
      vendorId,
      paymentDate,
      paymentMode,
      referenceNo,
      notes,
      amount: numericAmount,
    };

    if (editMode && onSubmit) {
      return onSubmit(payload); // 🔥 use edit flow
    }

    // normal create
    try {
      await axiosInstance.post("/transaction/credit", {
        ...payload,
        totalPaidAmount: numericAmount,
      });

      toast.success("Payment recorded");
      navigate("/transactions/credit/list");
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
    }
  };

  useEffect(() => {
    if (vendorId) {
      loadVendorData();
    }
  }, [vendorId, loadVendorData]); // ✅ no warning

  useEffect(() => {
    if (initialData) {
      setVendorId(initialData.vendorId);
      setAmount(initialData.amount);
      setPaymentDate(initialData.paymentDate);
      setPaymentMode(initialData.paymentMode);
      setReferenceNo(initialData.referenceNo);
      setNotes(initialData.notes);
      setLoaded(true);

      loadVendorData();
    }
  }, [initialData, loadVendorData]);
  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 flex justify-center">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-xl">
        {/* HEADER */}
        <div className="border-b px-6 py-6 flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800">
              Vendor Payment
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Record and allocate payment automatically
            </p>
          </div>
        </div>

        <div className="px-6 py-6 space-y-8">
          {/* ---------------- Vendor Selection ---------------- */}
          <section>
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Vendor Selection
            </h2>

            {/* <div className="grid sm:grid-cols-3 gap-4 items-end"> */}
            <div className="w-full">
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500 uppercase">
                  Vendor
                </label>

                <select
                  value={vendorId}
                  onChange={(e) => {
                    if (!editMode) {
                      setVendorId(e.target.value);
                      setLoaded(false); // reset UI only in create mode
                    }
                  }}
                  disabled={editMode}
                  className={`w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 outline-none
    ${editMode ? "opacity-60 cursor-not-allowed" : "focus:ring-2 focus:ring-blue-500"}
  `}
                >
                  <option value="">Select vendor</option>
                  {vendors.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {loading && (
            <p className="text-sm text-blue-500 mt-2">
              Loading vendor details...
            </p>
          )}
          {/* ---------------- Summary ---------------- */}
          {/* {(outstanding > 0 || advance > 0) && ( */}
          {/* <section>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="bg-gray-50 p-6 rounded-xl">
                  <p className="text-xs uppercase text-gray-400">
                    Outstanding Amount
                  </p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">
                    ₹{outstanding.toFixed(2)}
                  </p>
                </div>

                <div className="bg-blue-50 p-6 rounded-xl">
                  <p className="text-xs uppercase text-blue-500">
                    Advance Credit
                  </p>
                  <p className="text-3xl font-bold text-blue-800 mt-2">
                    ₹{advance.toFixed(2)}
                  </p>
                </div>
              </div>
            </section> */}
          {/* )} */}

          {loaded && (
            <>
              {/* ---------------- Summary ---------------- */}
              <section>
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <p className="text-xs uppercase text-gray-400">
                      Outstanding Amount
                    </p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      ₹{outstanding.toFixed(2)}
                    </p>
                  </div>

                  <div className="bg-blue-50 p-6 rounded-xl">
                    <p className="text-xs uppercase text-blue-500">
                      Advance Credit
                    </p>
                    <p className="text-3xl font-bold text-blue-800 mt-2">
                      ₹{advance.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* 🟡 Optional message */}
                {outstanding === 0 && advance === 0 && (
                  <p className="text-center text-gray-500 mt-4 text-sm">
                    No outstanding or advance balance
                  </p>
                )}
              </section>

              {/* ---------------- Payment ---------------- */}
              <section>
                <h2 className="text-lg font-medium text-gray-700 mb-4">
                  Payment Details
                </h2>

                <div className="space-y-5">
                  {/* Amount */}
                  <div>
                    <label className="text-xs text-gray-500 uppercase">
                      Payment Amount
                    </label>

                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500 outline-none"
                    />

                    {editMode && (
                      <div className="mt-2 p-3 bg-gray-50 rounded-lg border text-sm">
                        <p className="text-gray-600">
                          Original payment:{" "}
                          <span className="font-medium">
                            ₹{initialData?.originalAmount}
                          </span>
                        </p>

                        <p className="text-gray-500 text-xs mt-1">
                          Max allowed: ₹{effectiveOutstanding.toFixed(2)}
                        </p>
                      </div>
                    )}

                    {/* 🔴 Warning */}
                    {/* {amount && Number(amount) > effectiveOutstanding && (
                      <p className="text-sm text-red-500 mt-1">
                        Amount exceeds outstanding
                      </p>
                    )} */}

                    {/* Show Advance Credit message */}
                    {!editMode &&
                      amount &&
                      Number(amount) > effectiveOutstanding && (
                        <p className="text-sm text-blue-600 mt-2">
                          ₹{(Number(amount) - effectiveOutstanding).toFixed(2)}{" "}
                          will be recorded as Advance Credit.
                        </p>
                      )}
                  </div>

                  {/* Date + Mode */}
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-xs text-gray-500 uppercase">
                        Payment Date
                      </label>

                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-gray-500 uppercase">
                        Payment Mode
                      </label>

                      <select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5"
                      >
                        <option value="">Select Mode</option>
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="BANK">Bank Transfer</option>
                        <option value="CHEQUE">Cheque</option>
                      </select>
                    </div>
                  </div>

                  {/* Reference */}
                  <div>
                    <label className="text-xs text-gray-500 uppercase">
                      Reference Number
                    </label>

                    <input
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5"
                    />
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="text-xs text-gray-500 uppercase">
                      Notes
                    </label>

                    <textarea
                      rows="3"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3"
                    />
                  </div>
                </div>
              </section>
              {/* ---------------- Actions ---------------- */}
              <div className="flex justify-end pt-4 border-t">
                <button
                  onClick={handleSubmit}
                  // disabled={!amount || Number(amount) > effectiveOutstanding}
                  disabled={!amount || Number(amount) <= 0}
                  className="px-8 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-40"
                >
                  Confirm Payment
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default VendorPayment;
