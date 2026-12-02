import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function CreditSelection() {
  const navigate = useNavigate();

  const [vendorId, setVendorId] = useState("");
  const [vendors, setVendors] = useState([]);
  const [debits, setDebits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [allocations, setAllocations] = useState([]);
  const [noDue, setNoDue] = useState(false);

  const [advanceCredit, setAdvanceCredit] = useState(0);

  const outstandingAmount = debits.reduce(
    (sum, d) => sum + (d.grandTotal - (d.paidAmount || 0)),
    0,
  );

  /* ---------------- Load Vendors ---------------- */

  useEffect(() => {
    axiosInstance.get("/contact").then((res) => setVendors(res.data));
  }, []);

  /* ---------------- Fetch Outstanding ---------------- */

  const fetchOutstanding = async () => {
    if (!vendorId) {
      alert("Please select a vendor");
      return;
    }

    try {
      setLoading(true);
      setDebits([]);
      setAllocations([]);
      setPayAmount("");
      setNoDue(false);

      /* Outstanding invoices */

      const debitRes = await axiosInstance.get("/transaction/debit/open", {
        params: { vendorId },
      });

      if (!debitRes.data || debitRes.data.length === 0) {
        setNoDue(true);
      } else {
        setDebits(debitRes.data);
      }

      /* Advance credit */

      const ledgerRes = await axiosInstance.get(`/ledger/vendor/${vendorId}`);

      setAdvanceCredit(Number(ledgerRes.data?.summary?.availableCredit || 0));
    } catch {
      alert("Unable to fetch outstanding amount");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FIFO Allocation ---------------- */

  const applyPayment = () => {
    let remaining = Number(payAmount);

    if (remaining <= 0) return alert("Enter a valid amount");

    /* Prevent advance payment */

    if (remaining > outstandingAmount) {
      return alert("Payment exceeds outstanding amount");
    }

    const result = [];

    for (const tx of debits) {
      if (remaining <= 0) break;

      const balance = tx.grandTotal - (tx.paidAmount || 0);

      if (balance <= 0) continue;

      const payNow = Math.min(balance, remaining);

      result.push({
        debitTransactionId: tx._id,
        paidAmount: payNow,
      });

      remaining -= payNow;
    }

    setAllocations(result);
  };

  /* ---------------- Proceed ---------------- */

  const proceedToPayment = () => {
    if (!allocations.length) return alert("Apply payment before proceeding");

    const totalPaidAmount = allocations.reduce(
      (sum, a) => sum + a.paidAmount,
      0,
    );

    navigate("/transactions/credit/pay", {
      state: {
        vendorId,
        totalPaidAmount,
        allocations,
      },
    });
  };

  /* ---------------- UI ---------------- */

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 py-10 flex justify-center">
      <div className="w-full max-w-2xl space-y-10">
        {/* Header */}

        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Vendor Payment
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Allocate payment against outstanding dues
            </p>
          </div>

          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition group"
          >
            <span className="text-lg group-hover:-translate-x-1 transition-transform">
              ←
            </span>

            <span>Back</span>
          </button>
        </div>

        {/* Card */}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-8">
          {/* Vendor */}

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Vendor
              </label>

              <select
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select vendor</option>

                {vendors.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={fetchOutstanding}
              disabled={!vendorId || loading}
              className="h-11 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-40"
            >
              {loading ? "Loading…" : "Load"}
            </button>
          </div>

          {/* Financial Summary */}

          {(debits.length > 0 || advanceCredit > 0) && (
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-gray-50 p-6 rounded-xl">
                <p className="text-xs uppercase text-gray-400">
                  Outstanding Amount
                </p>

                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ₹{outstandingAmount.toFixed(2)}
                </p>
              </div>

              <div className="bg-blue-50 p-6 rounded-xl">
                <p className="text-xs uppercase text-blue-500">
                  Advance Credit
                </p>

                <p className="text-3xl font-bold text-blue-800 mt-2">
                  ₹{advanceCredit.toFixed(2)}
                </p>
              </div>
            </div>
          )}

          {/* No Due */}

          {noDue && (
            <div className="text-center py-12 bg-green-50 rounded-2xl border border-green-100">
              <div className="text-5xl mb-3">🎉</div>

              <p className="text-lg font-semibold text-green-700">
                No Outstanding Dues
              </p>

              <p className="text-sm text-green-600 mt-1">
                This vendor has no pending payments.
              </p>
            </div>
          )}

          {/* Payment */}

          {debits.length > 0 && (
            <div className="grid sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Payment Amount
                </label>

                <input
                  type="number"
                  step="any"
                  min="0"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full mt-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <button
                onClick={applyPayment}
                disabled={!payAmount}
                className="h-11 bg-gray-900 text-white rounded-xl font-medium hover:bg-black transition disabled:opacity-40"
              >
                Apply
              </button>
            </div>
          )}

          {/* Allocation */}

          {allocations.length > 0 && (
            <div className="pt-6 border-t border-gray-100 space-y-4">
              <p className="text-xs uppercase tracking-wide text-gray-400">
                Allocation
              </p>

              <div className="space-y-3">
                {allocations.map((a, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-sm text-gray-600"
                  >
                    <span>Debit #{i + 1}</span>

                    <span className="font-semibold text-gray-900">
                      ₹{a.paidAmount}
                    </span>
                  </div>
                ))}
              </div>

              <button
                onClick={proceedToPayment}
                className="w-full mt-6 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition"
              >
                Continue to Payment
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CreditSelection;
