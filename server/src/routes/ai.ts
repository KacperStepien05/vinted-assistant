import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/requireAuth.js";

export const aiRouter = Router();

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024 },
});

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

aiRouter.post("/analyze", requireAuth, upload.single("photo"), async (req, res) => {
	if (!req.file) {
		res.status(400).json({ error: "Photo is required" });
		return;
	}

	if (!allowedTypes.includes(req.file.mimetype)) {
		res.status(400).json({ error: "Only JPG, PNG or WEBP" });
		return;
	}

	res.status(200).json({ name: req.file.originalname, size: req.file.size });
});