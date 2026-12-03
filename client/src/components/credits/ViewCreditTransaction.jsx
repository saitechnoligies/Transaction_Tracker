import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Download, Pencil, Trash2, Zap } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Badge, Card, DetailSkeleton, EmptyState, InfoGrid, InfoItem, PageHeader, StatCard } from "../ui";
import { formatDate } from "../../utils/format";
import { modeLabel } from "../../utils/format";

function ViewCreditTransaction() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    axiosInstance
      .get(`/transaction/credit/${id}`)
      .then((res) => setData(res.data))
      .catch(() => toast.error("Failed to load payment"));
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this payment?\n\nDebits it paid will become unpaid again (or be covered by other advance).")) return;
    try {
      await axiosInstance.delete(`/transaction/credit/${id}`);
      toast.success("Payment deleted");
      navigate("/transactions/credit/list");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete payment");
    }
  };

  // The receipt endpoint needs the auth header, so download it via axios.
  const downloadReceipt = async () => {
    setDownloading(true);
    try {
      const res = await axiosInstance.get(`/transaction/credit/${id}/receipt`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `payment-receipt-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download receipt");
    } finally {
      setDownloading(false);
    }
  };

  if (!data) return <DetailSkeleton />;

  const c = data.credit;
  const allocations = data.allocations || [];

  return (
    <div className="page-narrow">
      <PageHeader
        title={`Payment · ${c.vendorId?.name || "—"}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge>{modeLabel(c.paymentMode)}</Badge>
            {c.isInstant && (
              <Badge tone="purple">
                <Zap className="mr-1 h-3 w-3" /> Instant
              </Badge>
            )}
            <span>{formatDate(c.paymentDate)}</span>
          </span>
        }
        backTo="/transactions/credit/list"
        actions={
          <>
            <button onClick={downloadReceipt} disabled={downloading} className="btn btn-secondary">
              <Download className="h-4 w-4" /> {downloading ? "Preparing…" : "Receipt"}
            </button>
            {!c.isInstant && (
              <>
                <Link to={`/transactions/credit/edit/${id}`} className="btn btn-secondary">
                  <Pencil className="h-4 w-4" /> Edit
                </Link>
                <button onClick={handleDelete} className="btn btn-danger">
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </>
            )}
          </>
        }
      />

      {c.isInstant && (
        <p className="rounded-lg border border-purple-100 bg-purple-50 px-4 py-3 text-sm text-purple-800 dark:border-purple-900/50 dark:bg-purple-950/30 dark:text-purple-200">
          This payment was recorded together with a debit. To change or remove it, edit or delete that debit.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Amount paid" value={<Amount value={c.totalPaidAmount} />} />
        <StatCard label="Applied to debits" value={<Amount value={c.allocatedAmount} />} tone="green" />
        <StatCard label="Advance left" value={<Amount value={c.unallocatedAmount} />} tone={c.unallocatedAmount > 0 ? "blue" : "default"} />
      </div>

      <Card title="Details">
        <InfoGrid>
          <InfoItem label="Vendor" value={c.vendorId?.name} />
          <InfoItem label="Reference no." value={c.referenceNo} />
          {c.notes && <InfoItem label="Notes" value={c.notes} wide />}
        </InfoGrid>
      </Card>

      <Card title="Applied to" padded={false}>
        {allocations.length === 0 ? (
          <EmptyState title="Not applied yet" description="This vendor has no unpaid debits. The amount is kept as advance." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Debit date</th>
                  <th className="num">Debit total</th>
                  <th className="num">Applied</th>
                </tr>
              </thead>
              <tbody>
                {allocations.map((a) => {
                  const debit = a.debitTransactionId;
                  return (
                    <tr key={a._id}>
                      <td>
                        {debit?._id ? (
                          <Link to={`/transactions/debit/${debit._id}`} className="link">
                            {formatDate(debit.transactionDate || a.debitDate)}
                          </Link>
                        ) : (
                          <span className="muted">{formatDate(a.debitDate)} (deleted)</span>
                        )}
                      </td>
                      <td className="num">
                        <Amount value={debit?.grandTotal ?? a.debitGrandTotal} />
                      </td>
                      <td className="num font-semibold text-emerald-600 dark:text-emerald-400">
                        <Amount value={a.paidAmount} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default ViewCreditTransaction;
