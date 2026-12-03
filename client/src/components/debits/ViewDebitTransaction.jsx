import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Trash2, Wallet, Zap } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Badge, Card, DetailSkeleton, EmptyState, InfoGrid, InfoItem, PageHeader, StatusBadge } from "../ui";
import { formatDate } from "../../utils/format";
import { round2 } from "../../utils/money";
import { modeLabel } from "../../utils/format";

function ViewDebitTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tx, setTx] = useState(null);
  const [credits, setCredits] = useState([]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([axiosInstance.get(`/transaction/debit/${id}`), axiosInstance.get(`/transaction/debit/${id}/credits`)])
      .then(([txRes, creditRes]) => {
        setTx(txRes.data);
        setCredits(creditRes.data);
      })
      .catch(() => toast.error("Failed to load transaction"));
  }, [id]);

  const handleDelete = async () => {
    if (deleting) return;
    const ok = window.confirm(
      "Delete this debit?\n\nPayments applied to it will be released and re-matched to other open debits." +
        (tx.isInstant ? "\nThe instant payment recorded with it will also be deleted." : ""),
    );
    if (!ok) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/transaction/debit/${id}`);
      toast.success("Debit deleted");
      navigate("/transactions/debit");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
      setDeleting(false);
    }
  };

  if (!tx) return <DetailSkeleton />;

  const paid = Number(tx.paidAmount) || 0;
  const balance = Math.max(round2(tx.grandTotal - paid), 0);

  return (
    <div className="page">
      <PageHeader
        title={tx.referenceNumber ? `Debit ${tx.referenceNumber}` : "Debit"}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tx.paymentStatus} />
            {tx.isInstant && (
              <Badge tone="purple">
                <Zap className="mr-1 h-3 w-3" /> Instant
              </Badge>
            )}
            <span>{formatDate(tx.transactionDate)}</span>
          </span>
        }
        backTo="/transactions/debit"
        actions={
          <>
            {balance > 0 && (
              <Link to="/transactions/credit" className="btn btn-success">
                <Wallet className="h-4 w-4" /> Record payment
              </Link>
            )}
            {tx.isInstant ? (
              <span className="btn btn-secondary cursor-not-allowed opacity-60" title="Instant transactions cannot be edited">
                <Pencil className="h-4 w-4" /> Edit
              </span>
            ) : (
              <Link to={`/transactions/debit/edit/${tx._id}`} className="btn btn-secondary">
                <Pencil className="h-4 w-4" /> Edit
              </Link>
            )}
            <button onClick={handleDelete} disabled={deleting} className="btn btn-danger">
              <Trash2 className="h-4 w-4" /> {deleting ? "Deleting…" : "Delete"}
            </button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <InfoGrid columns={3}>
              <InfoItem label="Vendor" value={tx.vendorId?.name} />
              <InfoItem label="Tender / project" value={tx.tenderId?.workName} />
              <InfoItem label="Reference no." value={tx.referenceNumber} />
              {tx.notes && <InfoItem label="Notes" value={tx.notes} wide />}
            </InfoGrid>
          </Card>

          <Card title="Items" padded={false}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="num">Qty</th>
                    <th className="num">Price</th>
                    <th className="num">Taxable</th>
                    <th className="num">Tax</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {tx.items.map((item, i) => (
                    <tr key={i}>
                      <td>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{item.itemName}</p>
                        {item.isCustomItem && <p className="muted text-xs">Custom item</p>}
                      </td>
                      <td className="num">
                        {item.quantity} <span className="muted">{item.unit}</span>
                      </td>
                      <td className="num">
                        <Amount value={item.price} />
                      </td>
                      <td className="num">
                        <Amount value={item.taxableAmount} />
                      </td>
                      <td className="num">
                        <Amount value={(item.cgst || 0) + (item.sgst || 0)} />
                        <p className="muted text-xs">{item.taxPercentage}%</p>
                      </td>
                      <td className="num font-semibold">
                        <Amount value={item.grandTotal} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Payments applied" padded={false}>
            {credits.length === 0 ? (
              <EmptyState icon={Wallet} title="No payments yet" description="Payments to this vendor are applied to the oldest open debits first." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Mode</th>
                      <th>Reference</th>
                      <th className="num">Applied here</th>
                      <th className="num">Payment total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {credits.map((c, i) => (
                      <tr key={`${c.creditId}-${i}`}>
                        <td>
                          <Link to={`/transactions/credit/${c.creditId}`} className="link">
                            {formatDate(c.paymentDate)}
                          </Link>
                        </td>
                        <td>
                          <Badge>{modeLabel(c.paymentMode)}</Badge>
                        </td>
                        <td className="muted">{c.referenceNo || "—"}</td>
                        <td className="num font-semibold text-emerald-600 dark:text-emerald-400">
                          <Amount value={c.paidAmount} />
                        </td>
                        <td className="num">
                          <Amount value={c.totalPaidAmount} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <Card title="Summary" className="lg:self-start">
          <dl className="space-y-2.5 text-sm">
            <Row label="Taxable amount" value={tx.totalTaxableAmount} />
            <Row label="CGST" value={tx.totalCgst} />
            <Row label="SGST" value={tx.totalSgst} />
            <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
              <Row label="Grand total" value={tx.grandTotal} strong />
            </div>
            <Row label="Paid" value={paid} tone="text-emerald-600 dark:text-emerald-400" />
            <Row label="Balance due" value={balance} tone={balance > 0 ? "text-red-600 dark:text-red-400" : ""} strong />
          </dl>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, strong, tone = "" }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={strong ? "font-semibold text-gray-900 dark:text-gray-100" : "muted"}>{label}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""} ${tone || "text-gray-800 dark:text-gray-200"}`}>
        <Amount value={value} />
      </dd>
    </div>
  );
}

export default ViewDebitTransaction;
