import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { db } from "../db/index.js";
import { items } from "../db/schema.js";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";
import { CATEGORIES } from "../categories.js";
import { upload, allowedTypes } from "../lib/upload.js";
import { uploadPhoto, deletePhoto } from "../lib/cloudinary.js";

export const itemsRouter = Router();

const statusQuerySchema = z.object({
  status: z.enum(["draft", "listed", "sold"]).optional(),
});

itemsRouter.get("/", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const result = statusQuerySchema.safeParse(req.query);
  if (!result.success) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }

  const status = result.data.status;

  let userItems;

  if (status) {
    userItems = await db
      .select()
      .from(items)
      .where(and(eq(items.userId, userId), eq(items.status, status)))
      .orderBy(desc(items.createdAt));
  } else {
    userItems = await db
      .select()
      .from(items)
      .where(eq(items.userId, userId))
      .orderBy(desc(items.createdAt));
  }

  res.status(200).json(userItems);
});

const createItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().optional(),
  brand: z.string().optional(),
  category: z.enum(CATEGORIES).optional(),
  size: z.string().optional(),
  condition: z.string().optional(),
  buyPrice: z.number().int().nonnegative().optional(),
  listPrice: z.number().int().nonnegative().optional(),
});

itemsRouter.post("/", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const result = createItemSchema.safeParse(req.body);
  if (!result.success) {
    res
      .status(400)
      .json({ error: result.error.issues[0]?.message ?? "Invalid input" });
    return;
  }

  const [item] = await db
    .insert(items)
    .values({ ...result.data, userId })
    .returning();

  res.status(201).json(item);
});


itemsRouter.get("/stats", requireAuth, async (req, res) => {
	const userId = req.session.userId;
	if (!userId) {
		res.status(401).json({ error: "Not authenticated" });
		return;
	}

	const userItems = await db.select().from(items).where(eq(items.userId, userId));

	let draftCount = 0;
	let listedCount = 0;
	let soldCount = 0;
	let revenue = 0;
	let profit = 0;
	let stockValue = 0;

	for (const item of userItems) {
		if (item.status === "draft") {
			draftCount++;
		}
		if (item.status === "listed") {
			listedCount++;
			stockValue += item.listPrice ?? 0;
		}
		if (item.status === "sold") {
			soldCount++;
      revenue += item.soldPrice ?? 0
      profit += ((item.soldPrice ?? 0) - (item.buyPrice ?? 0))

		}
	}

	res.status(200).json({ draftCount, listedCount, soldCount, revenue, profit, stockValue });
});


itemsRouter.get("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid item id" });
    return;
  }

  const [item] = await db
    .select()
    .from(items)
    .where(and(eq(items.id, id), eq(items.userId, userId)));

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  res.status(200).json(item);
});

const updateItemSchema = createItemSchema.partial().extend({
  status: z.enum(["draft", "listed", "sold"]).optional(),
  soldPrice: z.number().int().nonnegative().optional(),
});

itemsRouter.patch("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid item id" });
    return;
  }

  const result = updateItemSchema.safeParse(req.body);

  if (!result.success) {
    res
      .status(400)
      .json({ error: result.error.issues[0]?.message ?? "Invalid input" });
    return;
  }

  if (Object.keys(result.data).length === 0) {
    res.status(400).json({ error: "Nothing to update" });
    return;
  }

  const updates = {
    ...result.data,
    ...(result.data.status === "listed" && { listedAt: new Date() }),
    ...(result.data.status === "sold" && { soldAt: new Date() }),
  };

  const [item] = await db
    .update(items)
    .set(updates)
    .where(and(eq(items.id, id), eq(items.userId, userId)))
    .returning();

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  res.status(200).json(item);
});

itemsRouter.post("/:id/photo", requireAuth, upload.single("photo"), async (req, res) => {
  const id = Number(req.params.id);
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid item id" });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: "Photo is required" })
    return
  }

  if (!allowedTypes.includes(req.file.mimetype)) {
    res.status(400).json({ error: "Only JPG, PNG or WEBP" })
    return
  }

  const [item] = await db
    .select()
    .from(items)
    .where(and(eq(items.id, id), eq(items.userId, userId)))

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  const photo = await uploadPhoto(req.file.buffer)

  const [updatedItem] = await db
    .update(items)
    .set({ photoUrl: photo.url, photoPublicId: photo.publicId })
    .where(and(eq(items.id, id), eq(items.userId, userId)))
    .returning()

  if (item.photoPublicId) {
    await deletePhoto(item.photoPublicId)
  }

  res.status(200).json(updatedItem)
});

itemsRouter.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid item id" });
    return;
  }

  const [item] = await db
    .delete(items)
    .where(and(eq(items.id, id), eq(items.userId, userId)))
    .returning({ id: items.id, photoPublicId: items.photoPublicId });

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  if (item.photoPublicId) {
    await deletePhoto(item.photoPublicId)
  }

  res.status(204).end();
});