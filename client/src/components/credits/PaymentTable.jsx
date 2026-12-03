import { Link } from "react-router-dom";
import { FileDown, Zap } from "lucide-react";
import { formatDate } from "../../utils/format";
import { modeLabel } from "../../utils/format";
import { Amount, Badge, StatusBadge } from "../ui";
import { SortTh } from "../report";
import RowActions from "../RowActions";

/** Payments table (desktop) + cards (phone) with row selection. */
export default function PaymentTable({
  credits = [],
  summary,
  sortKey,
  sortDirection,
  onSort,
  visibleColumns: v,
  selectedRows,
  setSelectedRows,
  onReceipt,
  onDelete,
  isInstantCheck,
}) {
  const allSelected = credits.length > 0 && credits.every((c) => selectedRows.includes(c._id));
  const toggleAll = (checked) => setSelectedRows(checked ? credits.map((c) => c._id) : []);
  const toggleRow = (id, checked) =>
    setSelectedRows((prev) => (checked ? [...prev, id] : prev.filter((rowId) => rowId !== id)));
  const sortProps = { activeKey: sortKey, direction: sortDirection, onSort };

  const actions = (c) => (
    <RowActions
      viewTo={`/transactions/credit/${c._id}`}
      editTo={isInstantCheck(c) ? null : `/transactions/credit/edit/${c._id}`}
      onDelete={isInstantCheck(c) ? null : () => onDelete(c)}
    >
      <button type="button" onClick={() => onReceipt(c._id)} className="icon-btn" title="Receipt" aria-label="Receipt">
        <FileDown className="h-4 w-4" />
      </button>
    </RowActions>
  );

  const checkbox = (checked, onChange, label) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
    />
  );

  return (
    <>
      {/* Phone */}
      <ul className="divide-y divide-gray-100 md:hidden dark:divide-gray-800">
        {credits.map((c) => (
          <li key={c._id} className="flex gap-3 p-4">
            <div className="pt-0.5">{checkbox(selectedRows.includes(c._id), (ch) => toggleRow(c._id, ch), "Select payment")}</div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <Link to={`/transactions/credit/${c._id}`} className="min-w-0">
                  <p className="truncate font-medium text-gray-900 dark:text-gray-100">{c.vendorId?.name || "—"}</p>
                  <p className="muted mt-0.5 text-xs">
                    {formatDate(c.paymentDate)} · {modeLabel(c.paymentMode)}
                  </p>
                </Link>
                <Amount value={c.totalPaidAmount} className="shrink-0 font-semibold" />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.status || "COMPLETED"} />
                  {c.isInstant && <Badge tone="purple">Instant</Badge>}
                </div>
                {actions(c)}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop */}
      <div className="table-wrap hidden md:block">
        <table className="table">
          <thead>
            <tr>
              <th className="w-10">{checkbox(allSelected, toggleAll, "Select all")}</th>
              {v.date && <SortTh label="Date" sortKey="paymentDate" {...sortProps} />}
              {v.vendor && <SortTh label="Vendor" sortKey="vendor" {...sortProps} />}
              {v.paymentMode && <SortTh label="Mode" sortKey="paymentMode" {...sortProps} />}
              {v.referenceNo && <SortTh label="Reference" sortKey="referenceNo" {...sortProps} />}
              {v.status && <SortTh label="Status" sortKey="status" {...sortProps} />}
              {v.total && <SortTh label="Amount" sortKey="totalPaidAmount" className="num" {...sortProps} />}
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {credits.map((c) => {
              const selected = selectedRows.includes(c._id);
              return (
                <tr key={c._id} className={selected ? "bg-blue-50/60 dark:bg-blue-950/20" : ""}>
                  <td>{checkbox(selected, (ch) => toggleRow(c._id, ch), "Select payment")}</td>
                  {v.date && (
                    <td className="whitespace-nowrap">
                      <Link to={`/transactions/credit/${c._id}`} className="link">
                        {formatDate(c.paymentDate)}
                      </Link>
                    </td>
                  )}
                  {v.vendor && (
                    <td className="max-w-[16rem] truncate whitespace-nowrap" title={c.vendorId?.name}>
                      <span className="text-gray-900 dark:text-gray-100">{c.vendorId?.name || "—"}</span>
                      {c.isInstant && (
                        <span className="ml-2 align-middle">
                          <Badge tone="purple">
                            <Zap className="h-3 w-3" />
                          </Badge>
                        </span>
                      )}
                    </td>
                  )}
                  {v.paymentMode && (
                    <td>
                      <Badge>{modeLabel(c.paymentMode)}</Badge>
                    </td>
                  )}
                  {v.referenceNo && <td className="muted">{c.referenceNo || "—"}</td>}
                  {v.status && (
                    <td>
                      <StatusBadge status={c.status || "COMPLETED"} />
                    </td>
                  )}
                  {v.total && (
                    <td className="num font-semibold text-gray-900 dark:text-gray-100">
                      <Amount value={c.totalPaidAmount} />
                    </td>
                  )}
                  <td>{actions(c)}</td>
                </tr>
              );
            })}
          </tbody>
          {v.total && summary && (
            <tfoot>
              <tr className="bg-gray-50 font-semibold dark:bg-gray-900/60">
                <td className="px-4 py-3 text-gray-500" colSpan={1 + [v.date, v.vendor, v.paymentMode, v.referenceNo, v.status].filter(Boolean).length}>
                  Total ({summary.totalPayments} payments)
                </td>
                <td className="num px-4 py-3">
                  <Amount value={summary.totalAmount} />
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
