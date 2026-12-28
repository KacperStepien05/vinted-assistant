import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { requireAuth } from "../middleware/requireAuth.js";
import { aiLimiter } from "../middleware/rateLimits.js";
import { CATEGORIES } from "../categories.js";

export const aiRouter = Router();

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024 },
});

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const aiResultSchema = z.object({
	title: z.string().min(1),
	brand: z.string().nullable(),
	category: z.enum(CATEGORIES),
	condition: z.enum(["new_with_tags", "new_without_tags", "very_good", "good", "satisfactory"]),
	description: z.string(),
	hashtags: z.array(z.string()),
	priceReasoning: z.string(),
	suggestedPrice: z.number().nonnegative(),
});

const systemPrompt = `You are helping a seller list a second-hand item on Vinted Poland.

Rules:
- Only describe what is visible in the photo. Never invent material, fabric feel, comfort, fit or wear history.
- Never mention gender. Do not use words like "damska", "męska", "damski", "męski", "dla kobiet", "dla mężczyzn", "women", "men" in the title, description or hashtags.
- Never mention size anywhere (not in the title, description or hashtags). The seller adds the size.
- Condition: use "new_with_tags" only if a price tag or label tag is clearly visible. Use "new_without_tags" only if the item clearly looks unworn. If you are not sure, use "very_good".

Return ONLY a JSON object, no other text, with these fields in this exact order:
- "title": listing title in Polish, max 100 characters, packed with search keywords in this order: brand + item type + key style words + color (e.g. "Hampton Republic 27 bluza crewneck varsity preppy vintage szara")
- "brand": brand name, or null if you can't see it
- "category": exactly one of: ${CATEGORIES.join(", ")}. Pick the closest match. Use "other" only if nothing fits.
- "color": main color in Polish
- "condition": one of "new_with_tags", "new_without_tags", "very_good", "good", "satisfactory"
- "description": listing description in Polish, 5-6 sentences, following the pattern below, WITHOUT hashtags. Naturally include search keywords buyers type on Vinted: brand, item type (Polish and English if common, e.g. "bluza / crewneck"), style words (e.g. varsity, preppy, y2k, vintage, oversize, streetwear) and color. Keep it readable, no keyword spam.
- "hashtags": array of 20-30 hashtags (strings starting with "#", lowercase, no spaces, no Polish diacritics)
- "priceReasoning": one short sentence in English: how well-known and desirable the brand is on the second-hand market, what kind of item it is, its visible condition, and what similar items usually sell for in Poland
- "suggestedPrice": a realistic selling price in PLN as a whole number, based on your priceReasoning. Do not default to round numbers like 50 or 100, end it with 0, 5 or 9

Description pattern (follow this sentence order):
1. Color + item type + brand.
2. Style and visible details (logo, print, embroidery, cut, collar, pockets).
3. Visible cut and fit details (e.g. oversize cut, ribbed cuffs, cropped length).
4. Visible condition only (e.g. no visible pilling, colors look fresh).
5. Styling suggestion (which styles or occasions it fits).
6. Defects: "Brak widocznych wad na zdjęciu." if none are visible, otherwise describe them honestly.

Example description (format only, describe the actual item):
"Szara bluza bez kaptura marki Hampton Republic 27. Klasyczny amerykański styl varsity / preppy z haftowanym logo i herbem na piersi. Lekko luźniejszy krój ze ściągaczami przy rękawach i na dole. Kolory wyglądają świeżo, brak widocznych zmechaceń. Idealna do codziennych stylizacji casual, retro oraz vintage. Brak widocznych wad na zdjęciu."

Hashtag rules, in this order:
- brand (e.g. #hamptonrepublic, #hamptonrepublic27)
- item type + color in Polish (e.g. #bluza, #szarabluza, #bluzabezkaptura)
- English item type (e.g. #crewneck, #hoodie, #jeans)
- style tags matching the item (e.g. #varsity, #preppy, #y2k, #vintage, #retro, #streetwear, #casual)
- always end with: #vinted #vintedpoland #vintedpl #secondhand
- no repeated hashtags
Keywords used in the title and description must also appear in hashtags.`;

const genderWords =
	/(?<!\p{L})(damsk\p{L}*|męsk\p{L}*|mesk\p{L}*|dla kobiet|dla mężczyzn|dla mezczyzn|women|men|womens|mens)(?!\p{L})/giu;

function removeGenderWords(text: string) {
	return text.replace(genderWords, "").replace(/\s{2,}/g, " ").trim();
}

function cleanHashtags(hashtags: string[]) {
	const cleaned: string[] = [];
	for (const tag of hashtags) {
		let clean = tag
			.toLowerCase()
			.replace(/ł/g, "l")
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.replace(/[^a-z0-9#]/g, "");
		if (!clean.startsWith("#")) {
			clean = `#${clean}`;
		}
		clean = removeGenderWords(clean);
		if (clean.length > 1 && !cleaned.includes(clean)) {
			cleaned.push(clean);
		}
	}
	return cleaned.slice(0, 30);
}

aiRouter.post("/analyze", requireAuth, aiLimiter, upload.single("photo"), async (req, res) => {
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
				max_tokens: 1500,
				messages: [
					{ role: "system", content: systemPrompt },
					{
						role: "user",
						content: [
							{ type: "text", text: "Analyze this item and return the JSON." },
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

		const ai = result.data;

		if (process.env.NODE_ENV !== "production") {
			console.log("PRICE REASONING:", ai.priceReasoning, "->", ai.suggestedPrice, "PLN");
		}

		const hashtags = cleanHashtags(ai.hashtags);
		const description = `${removeGenderWords(ai.description)}${"\n".repeat(10)}${hashtags.join(" ")}`;

		res.status(200).json({
			title: removeGenderWords(ai.title),
			brand: ai.brand,
			category: ai.category,
			condition: ai.condition,
			description,
			suggestedPrice: Math.round(ai.suggestedPrice * 100),
		});
	} catch (err) {
		console.error(err);
		res.status(502).json({ error: "AI request failed" });
	}
});