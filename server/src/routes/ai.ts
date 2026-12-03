import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";

export const aiRouter = Router();

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024 },
});

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const aiResultSchema = z.object({
	title: z.string().min(1),
	brand: z.string().nullable(),
	category: z.string(),
	condition: z.enum(["new_with_tags", "new_without_tags", "very_good", "good", "satisfactory"]),
	description: z.string(),
	suggestedPrice: z.number().nonnegative(),
});

const prompt = `You are helping a seller list a second-hand item on Vinted Poland.
Look at the photo and return ONLY a JSON object, no other text, with these fields:
- "title": short listing title in Polish (max 60 characters)
- "brand": brand name, or null if you can't see it
- "category": e.g. "Shoes", "Hoodie", "Jeans", "Jacket"
- "condition": one of "new_with_tags", "new_without_tags", "very_good", "good", "satisfactory"
- "description": 2-4 sentences in Polish for the listing
- "suggestedPrice": suggested price in PLN as a whole number, for the Polish second-hand market`;

aiRouter.post("/analyze", requireAuth, upload.single("photo"), async (req, res) => {
	if (!req.file) {
		res.status(400).json({ error: "Photo is required" });
		return;
	}

	if (!allowedTypes.includes(req.file.mimetype)) {
		res.status(400).json({ error: "Only JPG, PNG or WEBP" });
		return;
	}

	const apiKey = process.env.GROQ_API_KEY;
	const model = process.env.GROQ_VISION_MODEL;
	if (!apiKey || !model) {
		res.status(503).json({ error: "AI is not configured" });
		return;
	}

	// photo bytes -> base64 text -> data URL
	const base64 = req.file.buffer.toString("base64");
	const dataUrl = `data:${req.file.mimetype};base64,${base64}`;

	try {
		const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${apiKey}`,
			},
			body: JSON.stringify({
				model: model,
				temperature: 0.2,
				messages: [
					{
						role: "user",
						content: [
							{ type: "text", text: prompt },
							{ type: "image_url", image_url: { url: dataUrl } },
						],
					},
				],
			}),
			signal: AbortSignal.timeout(30000),
		});

		if (response.status === 429) {
			res.status(429).json({ error: "Too many requests, try again in a minute" });
			return;
		}

		const data = (await response.json()) as {
			choices: { message: { content: string } }[];
		};

		if (!response.ok) {
			console.log("GROQ ERROR:", response.status, JSON.stringify(data));
			res.status(502).json({ error: "AI request failed" });
			return;
		}

		const firstChoice = data.choices[0];
		if (!firstChoice) {
			res.status(502).json({ error: "AI returned an empty answer" });
			return;
		}

		const content = firstChoice.message.content;

		// cut out everything between the first { and the last }
		const start = content.indexOf("{");
		const end = content.lastIndexOf("}");
		if (start === -1 || end === -1) {
			console.log("AI ANSWER WITHOUT JSON:", content);
			res.status(502).json({ error: "AI returned invalid data" });
			return;
		}
		const jsonText = content.slice(start, end + 1);

		let parsed;
		try {
			parsed = JSON.parse(jsonText);
		} catch {
			console.log("AI BROKEN JSON:", jsonText);
			res.status(502).json({ error: "AI returned invalid data" });
			return;
		}

		const result = aiResultSchema.safeParse(parsed);
		if (!result.success) {
			console.log("AI WRONG SHAPE:", result.error.issues);
			res.status(502).json({ error: "AI returned invalid data" });
			return;
		}

		res.status(200).json({
			...result.data,
			suggestedPrice: Math.round(result.data.suggestedPrice * 100), // PLN -> grosze
		});
	} catch (err) {
		console.error(err);
		res.status(502).json({ error: "AI request failed" });
	}
});