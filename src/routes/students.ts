import express from "express";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "../db";
import { students } from "../db/schema";
import { AuthRequest, protect } from "../middleware/auth";

const router = express.Router();
const adminOnly = (
  req: AuthRequest,
  res: express.Response,
  next: express.NextFunction,
) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Admin only",
    });
  }
  next();
};
router.get("/", protect, async (req, res) => {
  try {
    const { search = "", page = "1", limit = "10" } = req.query;
    const currentPage = Number(page);
    const pageSize = Number(limit);
    const offset = (currentPage - 1) * pageSize;
    const filters = [];
    if (search) {
      filters.push(
        or(
          ilike(students.name, `%${search}%`),
          ilike(students.email, `%${search}%`),
          ilike(students.course, `%${search}%`),
        ),
      );
    }
    const whereClause = filters.length > 0 ? and(...filters) : undefined;
    const data = await db
      .select()
      .from(students)
      .where(whereClause)
      .orderBy(desc(students.createdAt))
      .limit(pageSize)
      .offset(offset);
    const totalResult = await db
      .select({
        count: count(),
      })
      .from(students)
      .where(whereClause);
    const total = totalResult[0].count;
    res.json({
      data,

      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to fetch students",
    });
  }
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { name, email, course, age } = req.body;
    const result = await db
      .insert(students)
      .values({ name, email, course, age })
      .returning();
    res.status(201).json(result[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to create student",
    });
  }
});
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, email, course, age } = req.body;
    const updated = await db
      .update(students)
      .set({
        name,
        email,
        course,
        age,
      })
      .where(eq(students.id, id))
      .returning();
    res.json(updated[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to update student",
    });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(students).where(eq(students.id, id));
    res.json({
      message: "Student deleted",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to delete student",
    });
  }
});

export default router;
