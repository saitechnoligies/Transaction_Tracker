import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Pencil, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Card, DetailSkeleton, InfoGrid, InfoItem, PageHeader, StatusBadge } from "../ui";
import { formatDate } from "../../utils/format";

const money = (v) => (v === undefined || v === null || v === "" ? null : <Amount value={v} />);

function ViewTender() {
  const { id } = useParams();
  const [tender, setTender] = useState(null);

  useEffect(() => {
    axiosInstance
      .get(`/tender/${id}`)
      .then((res) => setTender(res.data))
      .catch(() => toast.error("Failed to load tender"));
  }, [id]);

  const changeStatus = async (action) => {
    const ask = action === "complete" ? "Mark this tender as completed?" : "Reopen this tender?";
    if (!window.confirm(ask)) return;
    try {
      const res = await axiosInstance.patch(`/tender/${id}/${action}`);
      setTender(res.data);
      toast.success(action === "complete" ? "Tender completed" : "Tender reopened");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update tender");
    }
  };

  if (!tender) return <DetailSkeleton />;

  const used = Number(tender.amountUtilized) || 0;
  const pct = tender.workValue > 0 ? Math.min((used / tender.workValue) * 100, 100) : 0;

  return (
    <div className="page-narrow">
      <PageHeader
        title={tender.workName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tender.status} />
            <span>Notice {tender.tenderNoticeNo}</span>
            {tender.completedAt && <span>· Completed {formatDate(tender.completedAt)}</span>}
          </span>
        }
        backTo="/tenders"
        actions={
          tender.status === "ACTIVE" ? (
            <>
              <Link to={`/tenders/${id}/edit`} className="btn btn-secondary">
                <Pencil className="h-4 w-4" /> Edit
              </Link>
              <button onClick={() => changeStatus("complete")} className="btn btn-success">
                <CheckCircle2 className="h-4 w-4" /> Complete
              </button>
            </>
          ) : (
            <button onClick={() => changeStatus("reopen")} className="btn btn-secondary">
              <RotateCcw className="h-4 w-4" /> Reopen
            </button>
          )
        }
      />

      {/* Budget */}
      <Card title="Budget">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <InfoItem label="Work value" value={<Amount value={tender.workValue} />} />
          <InfoItem label="Utilized" value={<Amount value={used} />} />
          <InfoItem
            label="Balance"
            value={<Amount value={tender.balance} className={tender.balance < 0 ? "text-red-600" : "text-emerald-600 dark:text-emerald-400"} />}
          />
        </div>
        <div className="mt-5">
          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-blue-600"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="muted mt-1.5 text-xs">{pct.toFixed(1)}% of work value used</p>
        </div>
      </Card>

      <Card title="Tender information">
        <InfoGrid>
          <InfoItem label="Department" value={tender.department} />
          <InfoItem label="Place of work" value={tender.placeOfWork} />
          <InfoItem label="Tender date" value={formatDate(tender.tenderDate)} />
          <InfoItem label="Tenderer" value={tender.tendererName} />
          <InfoItem label="Tender value" value={money(tender.tenderValue)} />
          <InfoItem label="Tender percentage" value={`${tender.tenderPercentage}%`} />
        </InfoGrid>
      </Card>

      <Card title="Additional details">
        <InfoGrid columns={3}>
          <InfoItem label="EMD 1" value={money(tender.emd1)} />
          <InfoItem label="EMD 1.5" value={money(tender.emd1_5)} />
          <InfoItem label="FSD" value={money(tender.fsd)} />
          <InfoItem label="MBook no." value={tender.mbookNumber} />
          <InfoItem label="Cheque measure date" value={formatDate(tender.chequeMeasureDate)} />
          <InfoItem label="Liability period end" value={formatDate(tender.liabilityPeriodEnd)} />
        </InfoGrid>
      </Card>
    </div>
  );
}

export default ViewTender;
