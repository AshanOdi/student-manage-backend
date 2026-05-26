import express from "express";

import authRoutes from "./auth";
import studentRoutes from "./students";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/students", studentRoutes);

export default router;
