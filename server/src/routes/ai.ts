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
- "title": listing title in Polish, max 100 characters, packed with search keywords in this order: brand + item type + gender + key style words + color + size (e.g. "Hampton Republic 27 bluza damska crewneck varsity preppy vintage szara M")
- "brand": brand name, or null if you can't see it
- "category": e.g. "Shoes", "Hoodie", "Jeans", "Jacket"
- "gender": one of "women", "men", "unisex", "kids"
- "size": size from the label, or null if you can't see it
- "color": main color in Polish
- "condition": one of "new_with_tags", "new_without_tags", "very_good", "good", "satisfactory"
- "description": listing description in Polish, 5-7 sentences, following the pattern below. Naturally include search keywords buyers type on Vinted: brand, item type (Polish and English if common, e.g. "bluza / crewneck"), style words (e.g. varsity, preppy, y2k, vintage, oversize, streetwear), color and size. Keep it readable, no keyword spam.
- "hashtags": array of +- 50 hashtags (strings starting with "#", lowercase, no spaces, no Polish diacritics)
- "suggestedPrice": suggested price in PLN as a whole number, for the Polish second-hand market

Description pattern (follow this sentence order):
1. Color + gender + item type + brand + size.
2. Style and visible details (logo, print, embroidery, cut, collar, pockets).
3. Fit and comfort (e.g. loose, oversize, slim, ribbed cuffs).
4. Condition and material feel.
5. Styling suggestion (which styles or occasions it fits).
6. Defects: "Bez wad." if none visible, otherwise describe them honestly.
7. 10 lines of blank space.
8. Hashtags.

Example description:
"Szara bluza bez kaptura marki Hampton Republic 27 w rozmiarze M. Klasyczny amerykański styl varsity / preppy z haftowanym logo i herbem na piersi. Bardzo wygodny, lekko luźniejszy krój ze ściągaczami. Stan bardzo dobry, materiał miękki i przyjemny w noszeniu. Idealna do codziennych stylizacji casual, retro oraz vintage. Bez wad."

Hashtag rules, in this order:
- brand (e.g. #hamptonrepublic, #hamptonrepublic27)
- item type + gender + color in Polish (e.g. #bluzadamska, #szarabluza, #bluzabezkaptura)
- English item type (e.g. #crewneck, #hoodie, #jeans)
- style tags matching the item (e.g. #varsity, #preppy, #y2k, #vintage, #retro, #streetwear, #casual)
- size (e.g. #rozmiarm, #sizem)
- always end with: #vinted #vintedpoland #vintedpl #secondhand
- hashtags cannot be repetitive
Keywords used in the title and description must also appear in hashtags.`;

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