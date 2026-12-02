import { Link } from "react-router-dom";
import { Eye, Pencil, Trash2 } from "lucide-react";

/** View / Edit / Delete icon buttons used in every table row and mobile card. */
export default function RowActions({ viewTo, editTo, onDelete, children }) {
  return (
    <div className="flex items-center justify-end gap-1">
      {children}
      {viewTo && (
        <Link to={viewTo} className="icon-btn" title="View" aria-label="View">
          <Eye className="h-4 w-4" />
        </Link>
      )}
      {editTo && (
        <Link to={editTo} className="icon-btn" title="Edit" aria-label="Edit">
          <Pencil className="h-4 w-4" />
        </Link>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="icon-btn icon-btn-danger"
          title="Delete"
          aria-label="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
