import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import { protect, AuthRequest } from "../middleware/auth";

const router = express.Router();

router.post("/seed", async (_, res) => {
  try {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await db.insert(users).values({
      name: "Admin User",
      email: "admin@test.com",
      password: hashedPassword,
      role: "admin",
    });
    res.json({
      message: "Admin user created",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to seed user",
    });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (!existingUser) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }
    const isPasswordValid = await bcrypt.compare(
      password,
      existingUser.password,
    );
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }
    const token = jwt.sign(
      { userId: existingUser.id, role: existingUser.role },
      process.env.JWT_SECRET!,
      { expiresIn: "1d" },
    );
    res.json({
      token,
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      },
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Login failed",
    });
  }
});

router.get(
  "/me",

  protect,

  async (
    req: AuthRequest,

    res,
  ) => {
    res.json({
      user: req.user,
    });
  },
);
export default router;
