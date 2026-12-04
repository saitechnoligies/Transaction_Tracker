import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import UserProvider from "./contexts/user/UserProvider";
import { ClerkProvider } from "./auth/clerk";
import axiosInstance from "./apis/axiosInstance";
import { isDemoSession, startDemo } from "./demo/session";

// The shareable demo link: /demo starts a fresh demo in this tab.
// (Read before ./auth/clerk decides between real Clerk and the demo user.)
if (/^\/demo\/?$/.test(window.location.pathname)) {
  startDemo();
  window.history.replaceState(null, "", "/dashboard");
  window.location.reload(); // reload so every module sees demo mode from the start
}

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

async function boot() {
  if (isDemoSession()) {
    // Loaded only for demo visitors: answers API calls in the browser.
    const { installDemoApi } = await import("./demo/demoApi");
    installDemoApi(axiosInstance);
  } else if (!PUBLISHABLE_KEY) {
    throw new Error("Add your Clerk Publishable Key to the .env file");
  }

  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <UserProvider>
          <App />
        </UserProvider>
      </ClerkProvider>
    </StrictMode>,
  );
}

if (!/^\/demo\/?$/.test(window.location.pathname)) boot();
