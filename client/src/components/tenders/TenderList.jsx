import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArchiveRestore, CheckCircle2, FileText, Plus, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Badge, EmptyState, PageHeader, StatusBadge, TableSkeleton } from "../ui";
import ListToolbar from "../ListToolbar";
import RowActions from "../RowActions";

const FILTERS = [
  ["ALL", "All"],
  ["ACTIVE", "Active"],
  ["COMPLETED", "Completed"],
  ["ARCHIVED", "Archived"],
];

function UsageBar({ tender }) {
  const used = Number(tender.amountUtilized) || 0;
  const pct = tender.workValue > 0 ? Math.min((used / tender.workValue) * 100, 100) : 0;
  return (
    <div className="w-28">
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-blue-600"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="muted mt-1 text-xs tabular-nums">{pct.toFixed(0)}% used</p>
    </div>
  );
}

function TenderList() {
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  useEffect(() => {
    axiosInstance
      .get("/tender?archived=include") // archived ones show under the Archived filter
      .then((res) => setTenders(res.data))
      .catch(() => toast.error("Failed to load tenders"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenders.filter(
      (t) =>
        (status === "ARCHIVED" ? t.isArchived : !t.isArchived && (status === "ALL" || t.status === status)) &&
        (!q || [t.workName, t.department, t.tenderNoticeNo].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [tenders, search, status]);

  const archivedCount = tenders.filter((t) => t.isArchived).length;
  const onlyArchivedLeft = status !== "ARCHIVED" && !search.trim() && archivedCount > 0 && archivedCount === tenders.length;

  const changeStatus = async (id, action) => {
    const ask = action === "complete" ? "Mark this tender as completed?" : "Reopen this tender?";
    if (!window.confirm(ask)) return;
    try {
      const res = await axiosInstance.patch(`/tender/${id}/${action}`);
      setTenders((prev) => prev.map((t) => (t._id === id ? { ...t, ...res.data } : t)));
      toast.success(action === "complete" ? "Tender completed" : "Tender reopened");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update tender");
    }
  };

  const restore = async (id) => {
    try {
      const res = await axiosInstance.patch(`/tender/${id}/unarchive`);
      setTenders((prev) => prev.map((t) => (t._id === id ? { ...t, ...res.data } : t)));
      toast.success("Tender restored");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to restore tender");
    }
  };

  const statusAction = (t) =>
    t.isArchived ? (
      <button onClick={() => restore(t._id)} className="icon-btn" title="Restore" aria-label="Restore">
        <ArchiveRestore className="h-4 w-4" />
      </button>
    ) : t.status === "ACTIVE" ? (
      <button onClick={() => changeStatus(t._id, "complete")} className="icon-btn" title="Mark completed" aria-label="Mark completed">
        <CheckCircle2 className="h-4 w-4" />
      </button>
    ) : (
      <button onClick={() => changeStatus(t._id, "reopen")} className="icon-btn" title="Reopen" aria-label="Reopen">
        <RotateCcw className="h-4 w-4" />
      </button>
    );

  const addButton = (
    <Link to="/tenders/new" className="btn btn-primary">
      <Plus className="h-4 w-4" /> Add tender
    </Link>
  );

  return (
    <div className="page">
      <PageHeader title="Tenders" description="Works, budgets and their usage" actions={addButton} />

      <div className="card overflow-hidden">
        <ListToolbar
          search={search}
          onSearch={setSearch}
          placeholder="Search work, department, notice no…"
          count={loading ? undefined : filtered.length}
        >
          <div className="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-gray-700">
            {FILTERS.map(([value, label]) => (
              <button
                key={value}
                onClick={() => setStatus(value)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  status === value
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </ListToolbar>

        {loading ? (
          <TableSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={tenders.length ? (onlyArchivedLeft ? "No open tenders" : "No matching tenders") : "No tenders yet"}
            description={
              !tenders.length
                ? "Add a tender to start recording debits."
                : onlyArchivedLeft
                  ? `${archivedCount} archived tender${archivedCount === 1 ? "" : "s"} — see the Archived filter.`
                  : "Try a different search or filter."
            }
            action={
              !tenders.length ? addButton : onlyArchivedLeft ? (
                <button onClick={() => setStatus("ARCHIVED")} className="btn btn-secondary">
                  Show archived
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {/* Phone */}
            <ul className="divide-y divide-gray-100 sm:hidden dark:divide-gray-800">
              {filtered.map((t) => (
                <li key={t._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={`/tenders/${t._id}`} className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-gray-100">{t.workName}</p>
                      <p className="muted mt-0.5 text-xs">{t.department}</p>
                    </Link>
                    {t.isArchived ? <Badge tone="amber">Archived</Badge> : <StatusBadge status={t.status} />}
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <Amount value={t.workValue} className="font-semibold" />
                      <div className="mt-2">
                        <UsageBar tender={t} />
                      </div>
                    </div>
                    <RowActions editTo={t.status === "ACTIVE" && !t.isArchived ? `/tenders/${t._id}/edit` : null}>
                      {statusAction(t)}
                    </RowActions>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop */}
            <div className="table-wrap hidden sm:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Work</th>
                    <th className="num">Work value</th>
                    <th className="num">Balance</th>
                    <th>Usage</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t._id}>
                      <td className="max-w-xs">
                        <Link to={`/tenders/${t._id}`} className="font-medium text-gray-900 hover:text-blue-600 dark:text-gray-100">
                          {t.workName}
                        </Link>
                        <p className="muted mt-0.5 truncate text-xs">
                          {t.department} · {t.tenderNoticeNo}
                        </p>
                      </td>
                      <td className="num font-medium">
                        <Amount value={t.workValue} />
                      </td>
                      <td className="num">
                        <Amount value={t.balance} />
                      </td>
                      <td>
                        <UsageBar tender={t} />
                      </td>
                      <td>
                        {t.isArchived ? <Badge tone="amber">Archived</Badge> : <StatusBadge status={t.status} />}
                      </td>
                      <td>
                        <RowActions
                          viewTo={`/tenders/${t._id}`}
                          editTo={t.status === "ACTIVE" && !t.isArchived ? `/tenders/${t._id}/edit` : null}
                        >
                          {statusAction(t)}
                        </RowActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default TenderList;
