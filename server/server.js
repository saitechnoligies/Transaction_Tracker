// Must be the first import: @clerk/express reads its keys when imported.
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import UserApp from "./apis/UserApi.js";
import ContactApp from "./apis/ContactApi.js";
import TenderApp from "./apis/TenderApi.js";
import ItemApp from "./apis/ItemApi.js";
import TransactionApp from "./apis/TransactionApi.js";
import CreditApp from "./apis/CreditTransactionApi.js";
import LedgerApp from "./apis/LedgerApi.js";
import { fixContactEmailIndex } from "./utils/migrations.js";


const app = express();

/* ---------------- MIDDLEWARE ---------------- */
// CLIENT_ORIGINS: comma-separated list of allowed front-end origins,
// e.g. "https://your-app.vercel.app,http://localhost:5173"
const allowedOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (allowedOrigins.length) {
  app.use(cors({ origin: allowedOrigins }));
} else {
  console.warn(
    "CLIENT_ORIGINS is not set – CORS allows every origin. Set it in production.",
  );
  app.use(cors());
}
app.use(express.json());
app.use(clerkMiddleware());

/* ---------------- ROUTES ---------------- */
app.use("/user", UserApp);
app.use("/contact", ContactApp);
app.use("/tender", TenderApp);
app.use("/item", ItemApp);
app.use("/transaction", TransactionApp);
app.use("/transaction", CreditApp);
app.use("/ledger", LedgerApp);

/* ---------------- ERROR HANDLER ---------------- */
app.use((err, req, res, next) => {
  if (err.message === "Unauthenticated") {
    return res.status(401).json({
      error: "No active session found",
      code: "AUTH_INVALID",
      message: "Invalid session",
    });
  }

  console.error(err.stack);
  res.status(500).json({ message: "Something broke!" });
});

/* ---------------- SERVER + DB ---------------- */
const PORT = process.env.PORT || 4000;

mongoose
  .connect(process.env.DBURL)
  .then(async () => {
    console.log("MongoDB connected successfully");

    await fixContactEmailIndex();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
  });
