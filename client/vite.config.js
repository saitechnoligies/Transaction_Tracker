import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Big report libraries get their own files: downloaded only when a
        // report/export screen opens, and cached separately from app code.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("/xlsx/")) return "vendor-excel";
          if (id.includes("/html2canvas/")) return "vendor-html2canvas"; // used only by jsPDF's HTML mode
          if (id.includes("/jspdf") || id.includes("/dompurify/")) return "vendor-pdf";
          if (id.includes("/recharts/") || id.includes("/d3-") || id.includes("/victory-vendor/")) return "vendor-charts";
          return undefined;
        },
      },
    },
  },
});
