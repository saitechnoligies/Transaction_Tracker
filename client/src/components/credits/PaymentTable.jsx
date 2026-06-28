import { useMemo } from "react";
import { formatCurrency, formatDate } from "../../utils/exportPayments";

export default function PaymentTable({
  credits = [],
  summary,
  sortKey,
  sortDirection,
  onSort,
  visibleColumns,
  selectedRows,
  setSelectedRows,
  onView,
  onEdit,
  onReceipt,
  onDelete,
  isInstantCheck
}) {
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Row selection helpers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedRows(credits.map(c => c._id));
    } else {
      setSelectedRows([]);
    }
  };

  const handleSelectRow = (id, checked) => {
    if (checked) {
      setSelectedRows(prev => [...prev, id]);
    } else {
      setSelectedRows(prev => prev.filter(rowId => rowId !== id));
    }
  };

  const isAllSelected = credits.length > 0 && selectedRows.length === credits.length;

  const renderSortIcon = (key) => {
    if (sortKey !== key) return " ↕";
    return sortDirection === "asc" ? " ▲" : " ▼";
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
      <table className="w-full text-sm text-left border-collapse min-w-[700px]">
        {/* Sticky Header */}
        <thead className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold sticky top-0 z-10 border-b dark:border-gray-700 shadow-[0_1px_0_0_rgba(0,0,0,0.1)]">
          <tr>
            <th className="p-3.5 text-center w-12 select-none">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={handleSelectAll}
                className="rounded text-blue-600 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-700"
                aria-label="Select all rows"
              />
            </th>
            {visibleColumns.date && (
              <th
                onClick={() => onSort("paymentDate")}
                className="p-3.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none"
              >
                Date{renderSortIcon("paymentDate")}
              </th>
            )}
            {visibleColumns.vendor && (
              <th
                onClick={() => onSort("vendor")}
                className="p-3.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none"
              >
                Vendor Name{renderSortIcon("vendor")}
              </th>
            )}
            {visibleColumns.paymentMode && (
              <th
                onClick={() => onSort("paymentMode")}
                className="p-3.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none"
              >
                Payment Mode{renderSortIcon("paymentMode")}
              </th>
            )}
            {visibleColumns.referenceNo && (
              <th
                onClick={() => onSort("referenceNo")}
                className="p-3.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none"
              >
                Reference No{renderSortIcon("referenceNo")}
              </th>
            )}
            {visibleColumns.status && (
              <th
                onClick={() => onSort("status")}
                className="p-3.5 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none"
              >
                Status{renderSortIcon("status")}
              </th>
            )}
            {visibleColumns.total && (
              <th
                onClick={() => onSort("totalPaidAmount")}
                className="p-3.5 text-right cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition select-none min-w-[140px]"
              >
                Amount Paid{renderSortIcon("totalPaidAmount")}
              </th>
            )}
            <th className="p-3.5 text-center">Actions</th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-gray-250 dark:divide-gray-800 bg-white dark:bg-gray-900">
          {credits.map((c) => {
            const isHighest = summary.highestPayment > 0 && Number(c.totalPaidAmount || 0) === summary.highestPayment;
            const isToday = c.paymentDate && c.paymentDate.split("T")[0] === todayStr;
            const isSelected = selectedRows.includes(c._id);

            // Row style highlight
            let rowClass = "hover:bg-blue-50/40 dark:hover:bg-gray-700/30 transition-colors ";
            if (isSelected) {
              rowClass += "bg-blue-50/60 dark:bg-gray-800/80 ";
            } else if (isHighest) {
              rowClass += "bg-amber-50/50 dark:bg-amber-950/20 border-l-4 border-amber-500 ";
            } else if (isToday) {
              rowClass += "bg-green-50/50 dark:bg-green-950/20 border-l-4 border-green-500 ";
            }

            return (
              <tr key={c._id} className={rowClass}>
                <td className="p-3 text-center">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => handleSelectRow(c._id, e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-700"
                    aria-label={`Select row for vendor ${c.vendorId?.name}`}
                  />
                </td>
                {visibleColumns.date && (
                  <td className="p-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {formatDate(c.paymentDate)}
                    {isToday && (
                      <span className="text-[10px] font-bold text-green-600 bg-green-50 dark:bg-green-950/40 px-1.5 py-0.5 rounded-full ml-2">Today</span>
                    )}
                  </td>
                )}
                {visibleColumns.vendor && (
                  <td className="p-3 font-semibold text-gray-900 dark:text-gray-100 wrap-break-word">
                    {c.vendorId?.name || "—"}
                  </td>
                )}
                {visibleColumns.paymentMode && (
                  <td className="p-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {c.paymentMode}
                  </td>
                )}
                {visibleColumns.referenceNo && (
                  <td className="p-3 text-gray-600 dark:text-gray-400 font-mono text-xs truncate max-w-[130px]" title={c.referenceNo}>
                    {c.referenceNo || "—"}
                  </td>
                )}
                {visibleColumns.status && (
                  <td className="p-3 whitespace-nowrap text-xs">
                    <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      String(c.status || "COMPLETED").toUpperCase() === "FAILED" ? "bg-red-100 text-red-600 dark:bg-red-950/20 dark:text-red-400" :
                      String(c.status || "COMPLETED").toUpperCase() === "PENDING" ? "bg-yellow-100 text-yellow-600 dark:bg-yellow-950/20 dark:text-yellow-400" :
                      String(c.status || "COMPLETED").toUpperCase() === "REVERSED" ? "bg-purple-100 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400" :
                      "bg-green-100 text-green-600 dark:bg-green-950/20 dark:text-green-400"
                    }`}>
                      {c.status || "COMPLETED"}
                    </span>
                  </td>
                )}
                {visibleColumns.total && (
                  <td className="p-3 text-right font-bold text-green-700 dark:text-green-400 font-mono tabular-nums whitespace-nowrap min-w-[140px]">
                    {formatCurrency(c.totalPaidAmount)}
                    {isHighest && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-full ml-2 select-none">Highest</span>
                    )}
                  </td>
                )}
                <td className="p-3 text-center space-x-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onView(c._id)}
                    className="px-2.5 py-1 text-xs border rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-gray-800 transition cursor-pointer font-bold"
                  >
                    View
                  </button>

                  <button
                    type="button"
                    onClick={() => onEdit(c)}
                    disabled={isInstantCheck(c)}
                    className={`px-2.5 py-1 text-xs border rounded-lg transition font-bold ${
                      isInstantCheck(c)
                        ? "text-gray-400 border-gray-300 dark:border-gray-800 cursor-not-allowed"
                        : "text-yellow-600 border-yellow-300 hover:bg-yellow-50 dark:text-yellow-500 dark:hover:bg-gray-800 cursor-pointer"
                    }`}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => onReceipt(c._id)}
                    className="px-2.5 py-1 text-xs border rounded-lg text-green-600 border-green-300 hover:bg-green-50 dark:text-green-400 dark:hover:bg-gray-800 transition cursor-pointer font-bold"
                  >
                    Receipt
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(c)}
                    disabled={isInstantCheck(c)}
                    className={`px-2.5 py-1 text-xs border rounded-lg transition font-bold ${
                      isInstantCheck(c)
                        ? "text-gray-400 border-gray-300 dark:border-gray-800 cursor-not-allowed"
                        : "text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:hover:bg-gray-800 cursor-pointer"
                    }`}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>

        {/* Sticky Footer */}
        <tfoot className="bg-gray-50 dark:bg-gray-800 border-t font-semibold sticky bottom-0 z-10 shadow-[0_-1px_0_0_rgba(0,0,0,0.1)]">
          <tr>
            <td className="p-3.5 text-center"></td>
            {visibleColumns.date && <td className="p-3.5 text-gray-500 dark:text-gray-400">Total Sum</td>}
            {visibleColumns.vendor && <td className="p-3.5"></td>}
            {visibleColumns.paymentMode && <td className="p-3.5"></td>}
            {visibleColumns.referenceNo && <td className="p-3.5"></td>}
            {visibleColumns.status && <td className="p-3.5 text-gray-400 font-mono text-xs">{credits.length} record(s)</td>}
            {visibleColumns.total && (
              <td className="p-3.5 text-right text-green-700 dark:text-green-400 font-mono text-base font-bold tabular-nums whitespace-nowrap min-w-[140px]">
                {formatCurrency(summary.totalAmount)}
              </td>
            )}
            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
