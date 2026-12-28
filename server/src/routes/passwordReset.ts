import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, passwordResetTokens } from "../db/schema.js";
import { sendEmail } from "../lib/email.js";
import { forgotPasswordLimiter } from "../middleware/rateLimits.js";

export const passwordResetRouter = Router();

function hashToken(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

const forgotPasswordSchema = z.object({
	email: z.string().trim().toLowerCase().pipe(z.email("Invalid email")),
});

const resetPasswordSchema = z.object({
	token: z.string().min(1, "Token is required"),
	password: z
		.string()
		.min(8, "Password must be at least 8 characters")
		.max(64, "Password cannot exceed 64 characters"),
});

const FORGOT_MESSAGE = "If an account with this email exists, we've sent a reset link.";

passwordResetRouter.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
	const result = forgotPasswordSchema.safeParse(req.body);
	if (!result.success) {
		res.status(400).json({ error: result.error.issues[0]?.message ?? "Invalid input" });
		return;
	}

	const { email } = result.data;

	const [user] = await db
		.select({ id: users.id, email: users.email })
		.from(users)
		.where(eq(users.email, email));

	if (!user) {
		res.status(200).json({ message: FORGOT_MESSAGE });
		return;
	}

	await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));

	const token = randomBytes(32).toString("hex");
	const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

	await db.insert(passwordResetTokens).values({
		userId: user.id,
		tokenHash: hashToken(token),
		expiresAt,
	});

	const link = `${process.env.APP_URL}/reset-password?token=${token}`;

	if (process.env.NODE_ENV !== "production") {
		console.log("RESET LINK:", link);
	}

	try {
		await sendEmail({
			to: user.email,
			subject: "Reset your Vinted Assistant password",
			html: `<p>Someone asked to reset your password.</p>
<p><a href="${link}">Click here to set a new password</a></p>
<p>The link expires in 30 minutes. If it wasn't you, just ignore this email.</p>`,
			text: `Reset your password: ${link}\n\nThe link expires in 30 minutes. If it wasn't you, ignore this email.`,
		});
	} catch (err) {
		console.error("Reset email failed:", err);
	}

	res.status(200).json({ message: FORGOT_MESSAGE });
});

passwordResetRouter.post("/reset-password", forgotPasswordLimiter, async (req, res) => {
	const result = resetPasswordSchema.safeParse(req.body);
	if (!result.success) {
		res.status(400).json({ error: result.error.issues[0]?.message ?? "Invalid input" });
		return;
	}

	const { token, password } = result.data;

	const [resetToken] = await db
		.select()
		.from(passwordResetTokens)
		.where(
			and(
				eq(passwordResetTokens.tokenHash, hashToken(token)),
				gt(passwordResetTokens.expiresAt, new Date()),
			),
		);

	if (!resetToken) {
		res.status(400).json({ error: "This link is invalid or has expired" });
		return;
	}

	const passwordHash = await bcrypt.hash(password, 12);

	await db.transaction(async (tx) => {
		await tx
			.update(users)
			.set({ passwordHash })
			.where(eq(users.id, resetToken.userId));

		await tx
			.delete(passwordResetTokens)
			.where(eq(passwordResetTokens.userId, resetToken.userId));

		await tx.execute(
			sql`DELETE FROM "session" WHERE sess->>'userId' = ${String(resetToken.userId)}`,
		);
	});

	res.status(200).json({ message: "Password changed. You can log in now." });
});