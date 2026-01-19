import express from "express";
import dotenv from "dotenv";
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

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());

app.use("/user", UserApp);
app.use("/contact", ContactApp);
app.use("/tender", TenderApp);
app.use("/item", ItemApp);
app.use("/transaction", TransactionApp);
app.use("/transaction", CreditApp);
app.use("/ledger", LedgerApp);

// Global error handler
app.use((err, req, res, next) => {
  if (err.message === "Unauthenticated") {
    console.log("test");

    return res.status(401).json({
      error: "No active session found",
      code: "AUTH_INVALID",
      message: "Invalid session",
    });
  }
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

const PORT = process.env.PORT || 4000;

mongoose
  .connect(process.env.DBURL)
  .then(() => {
    console.log("DB connection success");
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  })
  .catch((err) => console.log("DB connection error", err));
