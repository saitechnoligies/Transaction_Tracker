import express from "express";
import mongoose from "mongoose";
import { requireAuth } from "@clerk/express";

import DebitTransaction from "../models/DebitTransactionSchema.js";
import Tender from "../models/TenderSchema.js";
import Item from "../models/ItemSchema.js";
import Contact from "../models/ContactSchema.js";
import PaymentAllocation from "../models/PaymentAllocationSchema.js";
import CreditTransaction from "../models/CreditTransactionSchema.js";

import { autoAllocatePayments } from "../utils/autoAllocatePayments.js";

const TransactionApp = express.Router();

//
// 🔹 CREATE DEBIT TRANSACTION
//
TransactionApp.post("/debit", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();

    const {
      tenderId,
      vendorId,
      items,
      notes,
      transactionDate,
      referenceNumber,
    } = req.body;

    if (!items || items.length === 0) {
      throw new Error("At least one item is required");
    }

    /* ---------------- VALIDATIONS ---------------- */

    const tender = await Tender.findOne({
      _id: tenderId,
      ownerId: userId,
      status: "ACTIVE",
      isArchived: false,
    }).session(session);

    if (!tender) {
      throw new Error("Tender not found or inactive");
    }

    const vendor = await Contact.findOne({
      _id: vendorId,
      ownerId: userId,
      contactType: "Vendor",
      isActive: true,
    }).session(session);

    if (!vendor) {
      throw new Error("Vendor not found");
    }

    /* ---------------- ITEM PROCESSING ---------------- */

    let totalTaxableAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let grandTotal = 0;

    const processedItems = [];

    for (const i of items) {
      let itemData;

      if (i.itemId) {
        const masterItem = await Item.findOne({
          _id: i.itemId,
          ownerId: userId,
          isActive: true,
        }).session(session);

        if (!masterItem) {
          throw new Error(`Item not found: ${i.itemId}`);
        }

        itemData = {
          itemId: masterItem._id,
          isCustomItem: false,
          itemName: masterItem.itemName,
          unit: masterItem.unit,
        };
      } else {
        if (!i.itemName || !i.unit) {
          throw new Error("Custom item must include itemName and unit");
        }

        itemData = {
          itemId: null,
          isCustomItem: true,
          itemName: i.itemName,
          unit: i.unit,
        };
      }

      const price = Number(i.price);
      const quantity = Number(i.quantity);
      const taxPercentage = Number(i.taxPercentage);

      const taxableAmount = price * quantity;
      const taxAmount = (taxableAmount * taxPercentage) / 100;

      const cgst = taxAmount / 2;
      const sgst = taxAmount / 2;

      const itemGrandTotal = taxableAmount + taxAmount;

      totalTaxableAmount += taxableAmount;
      totalCgst += cgst;
      totalSgst += sgst;
      grandTotal += itemGrandTotal;

      processedItems.push({
        ...itemData,
        price,
        quantity,
        taxPercentage,
        taxableAmount,
        cgst,
        sgst,
        grandTotal: itemGrandTotal,
      });
    }

    /* ---------------- TENDER LIMIT CHECK ---------------- */

    if (tender.amountUtilized + grandTotal > tender.workValue) {
      throw new Error("Insufficient tender balance");
    }

    /* ---------------- CREATE DEBIT ---------------- */

    const [transaction] = await DebitTransaction.create(
      [
        {
          ownerId: userId,
          tenderId,
          vendorId,
          items: processedItems,
          totalTaxableAmount,
          totalCgst,
          totalSgst,
          grandTotal,
          transactionDate,
          referenceNumber,
          notes,
        },
      ],
      { session },
    );

    /* ---------------- UPDATE TENDER ---------------- */

    tender.amountUtilized += grandTotal;
    await tender.save({ session });

    /* ---------------- AUTO ALLOCATION ---------------- */

    const credits = await CreditTransaction.find({
      vendorId,
      ownerId: userId,
      unallocatedAmount: { $gt: 0 },
    })
      .sort({ paymentDate: 1 })
      .session(session);

    for (const credit of credits) {
      await autoAllocatePayments(credit, session);
    }

    /* ---------------- COMMIT ---------------- */

    await session.commitTransaction();

    res.status(201).json({
      message: "Debit transaction created successfully",
      transaction,
    });
  } catch (err) {
    await session.abortTransaction();

    console.error("Debit transaction error:", err);

    res.status(500).json({
      message: err.message || "Failed to record debit transaction",
    });
  } finally {
    session.endSession();
  }
});

//
// 🔹 GET ALL DEBIT TRANSACTIONS
//
TransactionApp.get("/debit", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const transactions = await DebitTransaction.find({
      ownerId: userId,
    })
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .sort({ transactionDate: -1 });

    res.json(transactions);
  } catch (err) {
    console.error("Fetch debit transactions error:", err);
    res.status(500).json({
      message: "Failed to fetch transactions",
    });
  }
});

//
// 🔹 GET OPEN DEBITS
//
TransactionApp.get("/debit/open", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { vendorId, tenderId, itemId } = req.query;

    if (!vendorId && !tenderId && !itemId) {
      return res.status(400).json({
        message: "At least one filter is required",
      });
    }

    const query = { ownerId: userId };

    if (vendorId) query.vendorId = vendorId;
    if (tenderId) query.tenderId = tenderId;
    if (itemId) query["items.itemId"] = itemId;

    const transactions = await DebitTransaction.find(query)
      .populate("vendorId", "name")
      .populate("tenderId", "workName")
      .sort({ transactionDate: -1 });

    const openDebits = transactions.filter((tx) => {
      const paid = tx.paidAmount || 0;
      return tx.grandTotal - paid > 0;
    });

    res.json(openDebits);
  } catch (err) {
    console.error("Open debit fetch error:", err);
    res.status(500).json({
      message: "Failed to fetch open debit transactions",
    });
  }
});

//
// 🔹 GET SINGLE DEBIT
//
TransactionApp.get("/debit/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID",
      });
    }

    const tx = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    })
      .populate("vendorId", "name")
      .populate("tenderId", "workName");

    if (!tx) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json(tx);
  } catch (err) {
    console.error("Fetch debit transaction error:", err);
    res.status(500).json({
      message: "Failed to fetch transaction",
    });
  }
});
// 🔹 Get all credits related to a debit transaction
TransactionApp.get("/debit/:id/credits", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid debit ID" });
    }

    // 🔒 Verify debit belongs to user
    const debit = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!debit) {
      return res.status(404).json({ message: "Debit not found" });
    }

    // 1️⃣ Find allocations
    const allocations = await PaymentAllocation.find({
      debitTransactionId: id,
    }).populate({
      path: "creditTransactionId",
      match: { ownerId: userId }, // 🔒 important
      populate: [
        { path: "vendorId", select: "name" },
        { path: "tenderId", select: "workName" },
      ],
    });

    // Remove null credits (if owner mismatch)
    const credits = allocations
      .filter((a) => a.creditTransactionId)
      .map((a) => ({
        creditId: a.creditTransactionId._id,
        paymentDate: a.creditTransactionId.paymentDate,
        paymentMode: a.creditTransactionId.paymentMode,
        referenceNo: a.creditTransactionId.referenceNo,
        paidAmount: a.paidAmount,
        totalPaidAmount: a.creditTransactionId.totalPaidAmount,
      }));

    res.json(credits);
  } catch (err) {
    console.error("Fetch debit credits error:", err);
    res.status(500).json({
      message: "Failed to fetch related credit transactions",
    });
  }
});
// TransactionApp.put("/debit/:id", requireAuth(), async (req, res) => {
//   const session = await mongoose.startSession();
//   session.startTransaction();

//   try {
//     const { userId } = req.auth();
//     const { id } = req.params;
//     const { grandTotal } = req.body;

//     const debit = await DebitTransaction.findOne({
//       _id: id,
//       ownerId: userId,
//     }).session(session);

//     if (!debit) {
//       await session.abortTransaction();
//       return res.status(404).json({ message: "Debit not found" });
//     }

//     const oldTotal = debit.grandTotal;

//     // CASE: invoice reduced below paid
//     if (grandTotal < debit.paidAmount) {
//       const excess = debit.paidAmount - grandTotal;

//       const allocations = await PaymentAllocation.find({
//         debitTransactionId: debit._id,
//       })
//         .sort({ createdAt: -1 })
//         .session(session);

//       let remaining = excess;

//       for (const alloc of allocations) {
//         if (remaining <= 0) break;

//         const reduce = Math.min(alloc.paidAmount, remaining);

//         const credit = await CreditTransaction.findById(
//           alloc.creditTransactionId,
//         ).session(session);

//         credit.allocatedAmount -= reduce;
//         credit.unallocatedAmount += reduce;

//         await credit.save({ session });

//         alloc.paidAmount -= reduce;

//         if (alloc.paidAmount === 0) {
//           await alloc.deleteOne({ session });
//         } else {
//           await alloc.save({ session });
//         }

//         remaining -= reduce;
//         debit.paidAmount -= reduce;

//         await autoAllocatePayments(credit, session);
//       }
//     }

//     debit.grandTotal = grandTotal;

//     await debit.save({ session });

//     await session.commitTransaction();

//     res.json({
//       message: "Debit updated successfully",
//       debit,
//     });
//   } catch (err) {
//     await session.abortTransaction();

//     console.error("Edit debit error:", err);

//     res.status(500).json({
//       message: "Failed to update debit",
//     });
//   } finally {
//     session.endSession();
//   }
// });

//
// 🔹 DELETE DEBIT
//

TransactionApp.put("/debit/:id", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();
    const { id } = req.params;

    const {
      tenderId,
      vendorId,
      items,
      notes,
      transactionDate,
      referenceNumber,
    } = req.body;

    if (!items || items.length === 0) {
      throw new Error("At least one item is required");
    }

    /* ---------------- FETCH EXISTING ---------------- */

    const debit = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).session(session);

    if (!debit) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Debit not found" });
    }

    const oldTotal = debit.grandTotal;

    /* ---------------- VALIDATIONS ---------------- */

    const tender = await Tender.findOne({
      _id: tenderId,
      ownerId: userId,
      status: "ACTIVE",
      isArchived: false,
    }).session(session);

    if (!tender) {
      throw new Error("Tender not found");
    }

    const vendor = await Contact.findOne({
      _id: vendorId,
      ownerId: userId,
      contactType: "Vendor",
      isActive: true,
    }).session(session);

    if (!vendor) {
      throw new Error("Vendor not found");
    }

    /* ---------------- PROCESS ITEMS ---------------- */

    let totalTaxableAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;
    let grandTotal = 0;

    const processedItems = [];

    for (const i of items) {
      let itemData;

      if (i.itemId) {
        const masterItem = await Item.findOne({
          _id: i.itemId,
          ownerId: userId,
          isActive: true,
        }).session(session);

        if (!masterItem) {
          throw new Error(`Item not found: ${i.itemId}`);
        }

        itemData = {
          itemId: masterItem._id,
          isCustomItem: false,
          itemName: masterItem.itemName,
          unit: masterItem.unit,
        };
      } else {
        if (!i.itemName || !i.unit) {
          throw new Error("Custom item must include itemName and unit");
        }

        itemData = {
          itemId: null,
          isCustomItem: true,
          itemName: i.itemName,
          unit: i.unit,
        };
      }

      const price = Number(i.price);
      const quantity = Number(i.quantity);
      const taxPercentage = Number(i.taxPercentage);

      const taxableAmount = price * quantity;
      const taxAmount = (taxableAmount * taxPercentage) / 100;

      const cgst = taxAmount / 2;
      const sgst = taxAmount / 2;

      const itemGrandTotal = taxableAmount + taxAmount;

      totalTaxableAmount += taxableAmount;
      totalCgst += cgst;
      totalSgst += sgst;
      grandTotal += itemGrandTotal;

      processedItems.push({
        ...itemData,
        price,
        quantity,
        taxPercentage,
        taxableAmount,
        cgst,
        sgst,
        grandTotal: itemGrandTotal,
      });
    }

    /* ---------------- HANDLE PAYMENT OVERFLOW ---------------- */

    if (grandTotal < debit.paidAmount) {
      const excess = debit.paidAmount - grandTotal;

      const allocations = await PaymentAllocation.find({
        debitTransactionId: debit._id,
      })
        .sort({ createdAt: -1 })
        .session(session);

      let remaining = excess;

      for (const alloc of allocations) {
        if (remaining <= 0) break;

        const reduce = Math.min(alloc.paidAmount, remaining);

        const credit = await CreditTransaction.findById(
          alloc.creditTransactionId,
        ).session(session);

        credit.allocatedAmount -= reduce;
        credit.unallocatedAmount += reduce;

        await credit.save({ session });

        alloc.paidAmount -= reduce;

        if (alloc.paidAmount === 0) {
          await alloc.deleteOne({ session });
        } else {
          await alloc.save({ session });
        }

        remaining -= reduce;
        debit.paidAmount -= reduce;

        await autoAllocatePayments(credit, session);
      }
    }

    /* ---------------- UPDATE TENDER ---------------- */

    const difference = grandTotal - oldTotal;

    if (tender.amountUtilized + difference > tender.workValue) {
      throw new Error("Insufficient tender balance");
    }

    tender.amountUtilized += difference;
    await tender.save({ session });

    /* ---------------- UPDATE DEBIT ---------------- */

    debit.tenderId = tenderId;
    debit.vendorId = vendorId;
    debit.items = processedItems;

    debit.totalTaxableAmount = totalTaxableAmount;
    debit.totalCgst = totalCgst;
    debit.totalSgst = totalSgst;
    debit.grandTotal = grandTotal;

    debit.transactionDate = transactionDate;
    debit.referenceNumber = referenceNumber;
    debit.notes = notes;

    await debit.save({ session });

    /* ---------------- COMMIT ---------------- */

    await session.commitTransaction();

    res.json({
      message: "Debit updated successfully",
      debit,
    });
  } catch (err) {
    await session.abortTransaction();

    console.error("Edit debit error:", err);

    res.status(500).json({
      message: err.message || "Failed to update debit",
    });
  } finally {
    session.endSession();
  }
});

TransactionApp.delete("/debit/:id", requireAuth(), async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { userId } = req.auth();
    const { id } = req.params;

    const transaction = await DebitTransaction.findOne({
      _id: id,
      ownerId: userId,
    }).session(session);

    if (!transaction) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Transaction not found" });
    }

    const allocations = await PaymentAllocation.find({
      debitTransactionId: transaction._id,
    }).session(session);

    for (const alloc of allocations) {
      const credit = await CreditTransaction.findById(
        alloc.creditTransactionId,
      ).session(session);

      if (credit) {
        credit.allocatedAmount -= alloc.paidAmount;
        credit.unallocatedAmount += alloc.paidAmount;

        await credit.save({ session });

        await autoAllocatePayments(credit, session);
      }
    }

    await PaymentAllocation.deleteMany(
      { debitTransactionId: transaction._id },
      { session },
    );

    await Tender.findOneAndUpdate(
      { _id: transaction.tenderId, ownerId: userId },
      { $inc: { amountUtilized: -transaction.grandTotal } },
      { session },
    );

    await DebitTransaction.deleteOne({ _id: transaction._id }, { session });

    await session.commitTransaction();

    res.json({
      message: "Debit transaction deleted and allocations safely restored",
    });
  } catch (err) {
    await session.abortTransaction();

    console.error("Delete debit transaction error:", err);

    res.status(500).json({
      message: "Failed to delete transaction safely",
    });
  } finally {
    session.endSession();
  }
});

export default TransactionApp;
