import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../apis/axiosInstance";

function CreditSelection() {
  const navigate = useNavigate();

  /* ---------------- Vendor ---------------- */
  const [vendorId, setVendorId] = useState("");
  const [vendors, setVendors] = useState([]);

  /* ---------------- Data ---------------- */
  const [debits, setDebits] = useState([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- Payment ---------------- */
  const [payAmount, setPayAmount] = useState("");
  const [allocations, setAllocations] = useState([]);

  /* ---------------- Derived ---------------- */
  const outstandingAmount = debits.reduce(
    (sum, d) => sum + (d.grandTotal - (d.paidAmount || 0)),
    0,
  );

  /* ---------------- Load Vendors ---------------- */
  useEffect(() => {
    axiosInstance
      .get("/contact")
      .then((res) =>
        setVendors(res.data.filter((c) => c.contactType === "Vendor")),
      );
  }, []);

  /* ---------------- Fetch Vendor Outstanding ---------------- */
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

      const res = await axiosInstance.get("/transaction/debit/open", {
        params: { vendorId },
      });

      setDebits(res.data);
    } catch {
      alert("Unable to fetch outstanding amount");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FIFO Allocation (Hidden) ---------------- */
  const applyPayment = () => {
    let remaining = Number(payAmount);
    if (remaining <= 0) {
      alert("Enter a valid payment amount");
      return;
    }

    if (outstandingAmount <= 0) {
      alert("No outstanding amount to settle");
      return;
    }

    if (remaining > outstandingAmount) {
      alert("Payment amount exceeds outstanding balance");
      return;
    }

    const result = [];

    for (const tx of debits) {
      if (remaining <= 0) break;

      const paid = tx.paidAmount || 0;
      const balance = tx.grandTotal - paid;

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
    if (allocations.length === 0) {
      alert("Please apply a payment before proceeding");
      return;
    }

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
    <div className="min-h-screen bg-gray-100 p-6 flex justify-center">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center border-b pb-4">
          <div>
            <h1 className="text-2xl font-semibold">Vendor Payment</h1>
            <p className="text-sm text-gray-500">
              Settle outstanding vendor dues
            </p>
          </div>
          <button
            onClick={() => navigate("/transactions/credit/list")}
            className="text-blue-600 hover:underline"
          >
            ← Back
          </button>
        </div>

        {/* Vendor */}
        <div className="space-y-2">
          <label className="text-sm text-gray-600">Vendor</label>
          <select
            className="border rounded-lg p-2 w-full"
            value={vendorId}
            onChange={(e) => setVendorId(e.target.value)}
          >
            <option value="">Select Vendor</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        {/* Fetch */}
        <button
          onClick={fetchOutstanding}
          className="w-full bg-blue-600 text-white py-2 rounded-lg"
        >
          View Outstanding Amount
        </button>

        {/* Outstanding Display */}
        {debits.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-sm text-red-600">Outstanding Amount</p>
            <p className="text-3xl font-bold text-red-700">
              ₹{outstandingAmount.toFixed(2)}
            </p>
          </div>
        )}

        {/* Payment Input */}
        {debits.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm text-gray-600">Payment Amount</label>
            <input
              type="number"
              placeholder="Enter amount to pay"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="border rounded-lg px-4 py-2 w-full"
            />

            <button
              onClick={applyPayment}
              disabled={outstandingAmount <= 0}
              className="w-full bg-green-600 text-white py-2 rounded-lg disabled:opacity-50"
            >
              Apply Payment
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t">
          <button
            disabled={allocations.length === 0}
            onClick={proceedToPayment}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg disabled:opacity-50"
          >
            Proceed to Payment
          </button>
        </div>

        {loading && (
          <p className="text-center text-sm text-gray-500">Loading…</p>
        )}
      </div>
    </div>
  );
}

export default CreditSelection;
