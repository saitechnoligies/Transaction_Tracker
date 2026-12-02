import { useSyncExternalStore } from "react";

/**
 * App-wide light/dark theme. The `dark` class on <html> drives every
 * `dark:` style (see index.css). The choice is saved per browser.
 */
const listeners = new Set();

const isDarkNow = () => document.documentElement.classList.contains("dark");

export function setTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    /* storage unavailable – theme still applies for this visit */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export default function useTheme() {
  const isDark = useSyncExternalStore(subscribe, isDarkNow, () => false);
  return { isDark, toggleTheme: () => setTheme(!isDarkNow()), setTheme };
}
