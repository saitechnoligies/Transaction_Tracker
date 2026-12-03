import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownCircle, ArrowUpCircle, FileText, Plus, Users } from "lucide-react";
import { useUser } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import axiosInstance from "../apis/axiosInstance";
import { Amount, Card, EmptyState, PageHeader, Skeleton, StatCard, StatusBadge } from "./ui";
import { formatDate } from "../utils/format";
import { round2 } from "../utils/money";
import { modeLabel } from "../utils/format";

function DashBoard() {
  const { user } = useUser();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([
      axiosInstance.get("/transaction/debit"),
      axiosInstance.get("/transaction/credit"),
      axiosInstance.get("/tender"),
    ])
      .then(([d, c, t]) => setData({ debits: d.data || [], credits: c.data || [], tenders: t.data || [] }))
      .catch(() => {
        toast.error("Failed to load dashboard");
        setData({ debits: [], credits: [], tenders: [] });
      });
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const { debits, credits, tenders } = data;
    const totalDebits = round2(debits.reduce((s, d) => s + (d.grandTotal || 0), 0));
    const totalPaid = round2(credits.reduce((s, c) => s + (c.totalPaidAmount || 0), 0));
    const outstanding = round2(debits.reduce((s, d) => s + Math.max((d.grandTotal || 0) - (d.paidAmount || 0), 0), 0));
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const paidThisMonth = round2(
      credits.filter((c) => new Date(c.paymentDate) >= monthStart).reduce((s, c) => s + (c.totalPaidAmount || 0), 0),
    );
    const active = tenders.filter((t) => t.status === "ACTIVE" && !t.isArchived);
    const unpaidCount = debits.filter((d) => d.paymentStatus !== "PAID").length;
    return {
      totalDebits,
      totalPaid,
      outstanding,
      paidThisMonth,
      unpaidCount,
      activeTenders: active
        .map((t) => ({ ...t, pct: t.workValue > 0 ? Math.min(((t.amountUtilized || 0) / t.workValue) * 100, 100) : 0 }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 5),
      activeCount: active.length,
      recentDebits: [...debits].sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate)).slice(0, 5),
      recentCredits: [...credits].sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate)).slice(0, 5),
    };
  }, [data]);

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  })();

  return (
    <div className="page">
      <PageHeader
        title={`${greeting}${user?.firstName ? `, ${user.firstName}` : ""}`}
        description="Here's where your tenders, debits and payments stand"
        actions={
          <>
            <Link to="/transactions/credit" className="btn btn-secondary">
              <ArrowUpCircle className="h-4 w-4" /> Record payment
            </Link>
            <Link to="/transactions/debit/new" className="btn btn-primary">
              <Plus className="h-4 w-4" /> New debit
            </Link>
          </>
        }
      />

      {!stats ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Outstanding" value={<Amount value={stats.outstanding} />} tone="red" hint={`${stats.unpaidCount} unpaid debits`} icon={ArrowDownCircle} />
            <StatCard label="Paid this month" value={<Amount value={stats.paidThisMonth} />} tone="green" icon={ArrowUpCircle} />
            <StatCard label="Total debits" value={<Amount value={stats.totalDebits} />} hint={`${data.debits.length} entries`} />
            <StatCard label="Active tenders" value={stats.activeCount} hint={`${data.tenders.length} in total`} icon={FileText} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Tender usage */}
            <Card
              title="Tender budget usage"
              actions={
                <Link to="/tenders" className="link text-xs">
                  View all
                </Link>
              }
              className="lg:col-span-1"
            >
              {stats.activeTenders.length === 0 ? (
                <EmptyState icon={FileText} title="No active tenders" action={<Link to="/tenders/new" className="btn btn-secondary btn-sm">Add tender</Link>} />
              ) : (
                <ul className="space-y-4">
                  {stats.activeTenders.map((t) => (
                    <li key={t._id}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <Link to={`/tenders/${t._id}`} className="truncate text-sm font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100">
                          {t.workName}
                        </Link>
                        <span className="muted shrink-0 text-xs tabular-nums">{t.pct.toFixed(0)}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          className={`h-full rounded-full ${t.pct >= 90 ? "bg-red-500" : t.pct >= 70 ? "bg-amber-500" : "bg-blue-600"}`}
                          style={{ width: `${t.pct}%` }}
                        />
                      </div>
                      <p className="muted mt-1 text-xs">
                        <Amount value={t.amountUtilized || 0} /> of <Amount value={t.workValue} />
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Recent debits */}
            <Card
              title="Recent debits"
              padded={false}
              actions={
                <Link to="/transactions/debit" className="link text-xs">
                  View all
                </Link>
              }
            >
              {stats.recentDebits.length === 0 ? (
                <EmptyState icon={ArrowDownCircle} title="No debits yet" />
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                  {stats.recentDebits.map((d) => (
                    <li key={d._id}>
                      <Link to={`/transactions/debit/${d._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{d.vendorId?.name || "—"}</p>
                          <p className="muted text-xs">{formatDate(d.transactionDate)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <Amount value={d.grandTotal} className="text-sm font-semibold" />
                          <div className="mt-0.5">
                            <StatusBadge status={d.paymentStatus} />
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Recent payments */}
            <Card
              title="Recent payments"
              padded={false}
              actions={
                <Link to="/transactions/credit/list" className="link text-xs">
                  View all
                </Link>
              }
            >
              {stats.recentCredits.length === 0 ? (
                <EmptyState icon={Users} title="No payments yet" />
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                  {stats.recentCredits.map((c) => (
                    <li key={c._id}>
                      <Link to={`/transactions/credit/${c._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/40">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{c.vendorId?.name || "—"}</p>
                          <p className="muted text-xs">
                            {formatDate(c.paymentDate)} · {modeLabel(c.paymentMode)}
                          </p>
                        </div>
                        <Amount value={c.totalPaidAmount} className="shrink-0 text-sm font-semibold text-emerald-600 dark:text-emerald-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export default DashBoard;
