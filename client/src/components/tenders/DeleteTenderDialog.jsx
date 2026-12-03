import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Archive, ArrowDownCircle, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import axiosInstance from "../../apis/axiosInstance";
import { Amount, Skeleton } from "../ui";

/**
 * Delete flow for a tender:
 *  1. Load what depends on it (debits, payments).
 *  2. Nothing depends on it → permanent delete, confirmed by typing the notice number.
 *  3. Debits depend on it → delete is blocked; offer Archive (keeps every record)
 *     or a jump to its debits.
 */
export default function DeleteTenderDialog({ tender, onClose, onArchived }) {
  const navigate = useNavigate();
  const [usage, setUsage] = useState(null);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axiosInstance
      .get(`/tender/${tender._id}/usage`)
      .then((res) => setUsage(res.data))
      .catch(() => {
        toast.error("Couldn't check what uses this tender");
        onClose();
      });
  }, [tender._id, onClose]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [busy, onClose]);

  const matches = confirmText.trim() === String(tender.tenderNoticeNo).trim();

  const deletePermanently = async () => {
    setBusy(true);
    try {
      const res = await axiosInstance.delete(`/tender/${tender._id}`, { data: { confirmNoticeNo: confirmText } });
      toast.success(res.data.message || "Tender deleted");
      navigate("/tenders");
    } catch (err) {
      // Someone added a debit meanwhile → show the blocked view with fresh numbers.
      if (err.response?.status === 409 && err.response.data?.usage) setUsage(err.response.data.usage);
      toast.error(err.response?.data?.message || "Failed to delete tender");
      setBusy(false);
    }
  };

  const archive = async () => {
    setBusy(true);
    try {
      const res = await axiosInstance.patch(`/tender/${tender._id}/archive`);
      toast.success("Tender archived");
      onArchived?.(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to archive tender");
      setBusy(false);
    }
  };

  const viewDebits = () => {
    // The Debits list restores its filters from here.
    try {
      const saved = JSON.parse(localStorage.getItem("debit_filters") || "{}");
      localStorage.setItem("debit_filters", JSON.stringify({ ...saved, tenderId: tender._id, vendorId: "", fromDate: "", toDate: "", paymentStatus: "All", searchText: "" }));
    } catch {
      /* ignore */
    }
    navigate("/transactions/debit");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm" onClick={() => !busy && onClose()}>
      <div className="card w-full max-w-lg" role="dialog" aria-modal="true" aria-labelledby="delete-tender-title" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h2 id="delete-tender-title" className="card-title">
            Delete tender
          </h2>
          <button type="button" onClick={onClose} disabled={busy} className="icon-btn" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="card-body space-y-5">
          <div>
            <p className="font-medium text-gray-900 dark:text-gray-100">{tender.workName}</p>
            <p className="muted mt-0.5 text-xs">Notice {tender.tenderNoticeNo}</p>
          </div>

          {!usage ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : usage.canDelete ? (
            /* ---------- Nothing depends on it: permanent delete ---------- */
            <>
              <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="font-medium">This permanently deletes the tender. It can't be undone.</p>
                  <p>
                    No debits use it.
                    {usage.paymentsTagged > 0 &&
                      ` ${usage.paymentsTagged} payment(s) mention it; they keep their amounts and are just unlinked from it.`}
                  </p>
                </div>
              </div>
              <label className="block">
                <span className="label">
                  Type <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">{tender.tenderNoticeNo}</span> to confirm
                </span>
                <input
                  autoFocus
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && matches && !busy && deletePermanently()}
                  className="input"
                  placeholder={tender.tenderNoticeNo}
                  aria-label="Tender notice number"
                />
              </label>
            </>
          ) : (
            /* ---------- Debits depend on it: blocked, offer archive ---------- */
            <>
              <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  This tender can't be deleted because debits are recorded against it. Deleting it would leave those debits
                  and their payments without a tender.
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  <dt className="muted text-xs">Debits</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-gray-900 dark:text-gray-100">{usage.debits}</dd>
                </div>
                <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  <dt className="muted text-xs">Debit total</dt>
                  <dd className="mt-1 font-semibold text-gray-900 dark:text-gray-100">
                    <Amount value={usage.debitTotal} />
                  </dd>
                </div>
                <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  <dt className="muted text-xs">Paid ({usage.paymentsApplied} payments)</dt>
                  <dd className="mt-1 font-semibold text-gray-900 dark:text-gray-100">
                    <Amount value={usage.paidOnDebits} />
                  </dd>
                </div>
              </dl>
              <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-900 dark:text-gray-300">
                {tender.isArchived ? (
                  <p>It's already archived, so it's hidden from lists, the debit form and the ledgers. To delete it, delete its debits first.</p>
                ) : (
                  <p>
                    <span className="font-medium">Archive it instead:</span> it disappears from lists, the debit form and the
                    ledgers, but every debit and payment is kept, and you can restore it any time.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end dark:border-gray-800">
          <button type="button" onClick={onClose} disabled={busy} className="btn btn-secondary">
            Cancel
          </button>
          {usage && !usage.canDelete && (
            <button type="button" onClick={viewDebits} disabled={busy} className="btn btn-secondary">
              <ArrowDownCircle className="h-4 w-4" /> View its debits
            </button>
          )}
          {usage && !usage.canDelete && !tender.isArchived && (
            <button type="button" onClick={archive} disabled={busy} className="btn btn-primary">
              <Archive className="h-4 w-4" /> {busy ? "Archiving…" : "Archive instead"}
            </button>
          )}
          {usage?.canDelete && (
            <button type="button" onClick={deletePermanently} disabled={!matches || busy} className="btn btn-danger">
              <Trash2 className="h-4 w-4" /> {busy ? "Deleting…" : "Delete permanently"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
