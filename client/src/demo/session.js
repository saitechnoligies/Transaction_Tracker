/**
 * Demo mode switch.
 *
 * Demo mode lives in sessionStorage: it belongs to one browser tab, survives
 * a refresh and ends when the tab is closed. Nothing is sent to the server.
 * Open /demo to start it.
 */
export const DEMO_FLAG = "tt_demo";
export const DEMO_DB_KEY = "tt_demo_db";

// Screens remember filters in localStorage; ids from a demo must not leak
// into a real account's saved filters (or the other way round).
const SAVED_FILTER_KEYS = ["debit_filters", "credit_filters", "ledger_vendorId", "ledger_filters", "project_filters"];

export function isDemoSession() {
  try {
    return sessionStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    return false;
  }
}

function clearSavedFilters() {
  try {
    SAVED_FILTER_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

/** Turns demo mode on with fresh sample data. */
export function startDemo() {
  try {
    sessionStorage.setItem(DEMO_FLAG, "1");
    sessionStorage.removeItem(DEMO_DB_KEY);
  } catch {
    /* storage blocked: demo still runs, just without surviving a refresh */
  }
  clearSavedFilters();
}

/** Throws away the visitor's changes and reloads the sample data. */
export function resetDemo() {
  try {
    sessionStorage.removeItem(DEMO_DB_KEY);
  } catch {
    /* ignore */
  }
  clearSavedFilters();
  window.location.assign("/dashboard");
}

/** Leaves demo mode and goes to the real sign-in. */
export function exitDemo(to = "/sign-in") {
  try {
    sessionStorage.removeItem(DEMO_FLAG);
    sessionStorage.removeItem(DEMO_DB_KEY);
  } catch {
    /* ignore */
  }
  clearSavedFilters();
  window.location.assign(to);
}
