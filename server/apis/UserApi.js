import express from "express";
import { requireAuth } from "@clerk/express";
import User from "../models/UserSchema.js";

const UserApp = express.Router();

UserApp.get("/getUser", requireAuth(), async (req, res) => {
  try {
    // ✅ Clerk injects auth here
    const { userId, sessionClaims } = req.auth();

    let user = await User.findOne({ clerkUserId: userId });

    if (!user) {
      user = await User.create({
        clerkUserId: userId,
        email: sessionClaims?.email,
        name: sessionClaims?.name,
      });
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Get User Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

export default UserApp;
