import { useState } from "react";
import { FlaskConical, LogOut, RotateCcw, X } from "lucide-react";
import { exitDemo, resetDemo } from "./session";

/** Top strip shown on every screen in demo mode. */
export default function DemoBanner() {
  const [welcome, setWelcome] = useState(() => {
    try {
      return sessionStorage.getItem("tt_demo_welcomed") !== "1";
    } catch {
      return false;
    }
  });

  const closeWelcome = () => {
    try {
      sessionStorage.setItem("tt_demo_welcomed", "1");
    } catch {
      /* ignore */
    }
    setWelcome(false);
  };

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-purple-200 bg-purple-50 px-4 py-2 text-sm text-purple-900 sm:px-6 dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-200">
        <p className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 shrink-0" />
          <span>
            <span className="font-semibold">Demo mode</span>
            <span className="hidden sm:inline"> · Sample data. Your changes stay in this tab only and are never saved.</span>
          </span>
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.confirm("Reset the demo? Your changes will be cleared and the sample data restored.") && resetDemo()}
            className="btn btn-secondary btn-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button type="button" onClick={() => exitDemo()} className="btn btn-primary btn-sm">
            <LogOut className="h-3.5 w-3.5" /> Exit demo
          </button>
        </div>
      </div>

      {welcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm" onClick={closeWelcome}>
          <div className="card w-full max-w-md" role="dialog" aria-modal="true" aria-labelledby="demo-welcome-title" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 id="demo-welcome-title" className="card-title">
                Welcome to the demo
              </h2>
              <button type="button" onClick={closeWelcome} className="icon-btn" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="card-body space-y-3 text-sm text-gray-700 dark:text-gray-300">
              <p>
                You're looking at <span className="font-medium">Demo Constructions</span>, a sample contractor with three works,
                five suppliers and five months of purchases and payments.
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Open the dashboard, ledgers and reports, and download exports and receipts.</li>
                <li>Add or edit tenders, debits and payments: payments are matched to the oldest bills automatically.</li>
                <li>Everything you enter stays in this browser tab only. Nothing is saved; closing the tab clears it.</li>
              </ul>
            </div>
            <div className="flex justify-end border-t border-gray-100 px-5 py-4 dark:border-gray-800">
              <button type="button" onClick={closeWelcome} className="btn btn-primary">
                Start exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
