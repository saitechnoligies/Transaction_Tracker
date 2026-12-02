/**
 * Shared UI building blocks. Every screen is built from these plus the
 * design-system classes in index.css (.card, .btn, .input, .table, .badge…),
 * so all screens look and behave the same.
 */
import { Link } from "react-router-dom";
import { ArrowLeft, Inbox } from "lucide-react";
import { formatAmount } from "../utils/money";

/* ---------------- Page header ---------------- */
export function PageHeader({ title, description, actions, backTo }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        {backTo && (
          <Link to={backTo} className="icon-btn mt-0.5 shrink-0" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-gray-50">
            {title}
          </h1>
          {description && <p className="muted mt-1 text-sm">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ---------------- Card ---------------- */
export function Card({ title, description, actions, children, className = "", padded = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {description && <p className="muted mt-0.5 text-xs">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={padded ? "card-body" : ""}>{children}</div>
    </section>
  );
}

/* ---------------- Form layout ---------------- */
export function FormSection({ title, children, columns = 2 }) {
  const cols = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  }[columns];
  return (
    <div>
      {title && <h3 className="section-title">{title}</h3>}
      <div className={`grid gap-4 ${cols}`}>{children}</div>
    </div>
  );
}

export function FormActions({ children }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end dark:border-gray-800">
      {children}
    </div>
  );
}

export function Textarea({ label, name, register, rules, errors, rows = 3, placeholder, required }) {
  const error = errors?.[name];
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={name} className="label">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      <textarea
        id={name}
        rows={rows}
        placeholder={placeholder}
        {...(register ? register(name, rules) : {})}
        className={`input resize-y ${error ? "input-error" : ""}`}
      />
      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}

/* ---------------- Detail view ---------------- */
export function InfoGrid({ children, columns = 2 }) {
  const cols = columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2";
  return <dl className={`grid grid-cols-1 gap-x-6 gap-y-5 ${cols}`}>{children}</dl>;
}

export function InfoItem({ label, value, wide = false }) {
  const empty = value === undefined || value === null || value === "";
  return (
    <div className={wide ? "sm:col-span-full" : ""}>
      <dt className="muted text-xs font-medium uppercase tracking-wider">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
        {empty ? <span className="muted">—</span> : value}
      </dd>
    </div>
  );
}

/* ---------------- Stats ---------------- */
export function StatCard({ label, value, hint, tone = "default", icon }) {
  const Icon = icon;
  const tones = {
    default: "text-gray-900 dark:text-gray-50",
    green: "text-emerald-600 dark:text-emerald-400",
    red: "text-red-600 dark:text-red-400",
    amber: "text-amber-600 dark:text-amber-400",
    blue: "text-blue-600 dark:text-blue-400",
  };
  return (
    <div className="card min-w-0 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <p className="muted text-xs font-medium uppercase tracking-wider">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-gray-400" />}
      </div>
      <p className={`mt-2 break-words text-lg font-semibold tabular-nums sm:text-2xl ${tones[tone]}`}>{value}</p>
      {hint && <p className="muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

/* ---------------- Money ---------------- */
export function Amount({ value, className = "" }) {
  return <span className={`tabular-nums ${className}`}>₹{formatAmount(value)}</span>;
}

/* ---------------- Badges ---------------- */
export function Badge({ tone = "gray", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

const STATUS_TONES = {
  PAID: ["green", "Paid"],
  PARTIALLY_PAID: ["amber", "Partially paid"],
  UNPAID: ["red", "Unpaid"],
  ACTIVE: ["green", "Active"],
  COMPLETED: ["gray", "Completed"],
  PENDING: ["amber", "Pending"],
  FAILED: ["red", "Failed"],
  REVERSED: ["purple", "Reversed"],
};

export function StatusBadge({ status }) {
  const [tone, label] = STATUS_TONES[status] || ["gray", status || "—"];
  return <Badge tone={tone}>{label}</Badge>;
}

/* ---------------- Empty / loading ---------------- */
export function EmptyState({ icon = Inbox, title, description, action }) {
  const Icon = icon;
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
        <Icon className="h-6 w-6 text-gray-400" />
      </div>
      <p className="font-medium text-gray-900 dark:text-gray-100">{title}</p>
      {description && <p className="muted mt-1 max-w-sm text-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded bg-gray-200 dark:bg-gray-800 ${className}`} />;
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="page-narrow">
      <Skeleton className="h-8 w-56" />
      <div className="card card-body space-y-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid grid-cols-2 gap-6">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
    </div>
  );
}
