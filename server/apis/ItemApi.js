import express from "express";
import { requireAuth } from "@clerk/express";
import Item from "../models/ItemSchema.js";

const ItemApp = express.Router();

/**
 * ➕ Create new item
 */
ItemApp.post("/newitem", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const { ownerId, ...safeBody } = req.body;

    const item = await Item.create({
      ...safeBody,
      ownerId: userId,
    });

    res.status(201).json(item);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "Item with same code already exists",
      });
    }

    console.error("Create item error:", err);
    res.status(500).json({ message: "Failed to create item" });
  }
});

/**
 * 📄 Get all items
 */
ItemApp.get("/", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const items = await Item.find({
      ownerId: userId,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.json(items);
  } catch (err) {
    console.error("Fetch items error:", err);
    res.status(500).json({ message: "Failed to fetch items" });
  }
});

/**
 * 📄 Get single item
 */
ItemApp.get("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const item = await Item.findOne({
      _id: req.params.id,
      ownerId: userId,
    });

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(item);
  } catch (err) {
    console.error("Fetch item error:", err);
    res.status(500).json({ message: "Failed to fetch item" });
  }
});

/**
 * ✏️ Update item
 */
ItemApp.put("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const { ownerId, ...safeBody } = req.body;

    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      safeBody,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json(item);
  } catch (err) {
    console.error("Update item error:", err);
    res.status(500).json({ message: "Failed to update item" });
  }
});

/**
 * ❌ Soft delete item
 */
ItemApp.delete("/:id", requireAuth(), async (req, res) => {
  try {
    const { userId } = req.auth();

    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, ownerId: userId },
      { isActive: false },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.json({ message: "Item removed successfully" });
  } catch (err) {
    console.error("Delete item error:", err);
    res.status(500).json({ message: "Failed to delete item" });
  }
});

export default ItemApp;
