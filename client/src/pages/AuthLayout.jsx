import { Wallet } from "lucide-react";

/** Shared frame for the sign-in and sign-up screens. */
export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gray-50 px-4 py-10 dark:bg-gray-950">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
          <Wallet className="h-6 w-6" />
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-900 dark:text-gray-50">
            Transaction Tracker
          </p>
          <p className="muted text-xs">Tenders, vendors, debits & payments</p>
        </div>
      </div>
      {children}
    </div>
  );
}
