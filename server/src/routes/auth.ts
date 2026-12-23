import { Router } from "express"
import { z } from "zod";
import bcrypt from "bcrypt";
import { users } from "../db/schema.js";
import { db } from "../db/index.js";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/requireAuth.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimits.js";

export const authRouter = Router() 

const registerSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email("Invalid email")),
    password: z.string()
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password cannot exceed 64 characters")
});

authRouter.post("/register", registerLimiter , async (req, res) => {
    const result = registerSchema.safeParse(req.body)

    if(!result.success) {
        res.status(400).json({ error: result.error.issues[0]?.message ?? "Invalid input" });
        return
    }

    const { email, password } = result.data
    
    const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email));

        if (existing.length > 0) {
        res.status(409).json({ error: "Email already registered" });
        return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
        .insert(users)
        .values({ email, passwordHash })
        .returning({     
            id: users.id,
            email: users.email,
            createdAt: users.createdAt, 
        });

    if (!user) {
        throw new Error("User insert returned no row");
    }

    res.status(201).json({ id: user.id, email: user.email, createdAt: user.createdAt})
})



const loginSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email("Invalid email")),
    password: z.string().min(1, "Password is required")
});


authRouter.post("/login", loginLimiter , async (req, res, next) => {
    const result = loginSchema.safeParse(req.body)

    if(!result.success) {
        res.status(400).json({ error: result.error.issues[0]?.message ?? "Invalid input" })
        return
    }

    const { email, password } = result.data
    
    const [user] = await db
        .select( { 
            id: users.id,
            email: users.email,
            passwordHash: users.passwordHash,
         } )
        .from(users)
        .where(eq(users.email, email))

    if (!user) {
        res.status(401).json({ error: "Invalid email or password" })
        return
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);

    if (!passwordOk) {
        res.status(401).json({ error: "Invalid email or password" })
        return
    }

    req.session.regenerate((err) => {
        if (err) {
            next(err);
            return;
        }
        req.session.userId = user.id;
        res.status(200).json({ id: user.id, email: user.email });
    });
})


authRouter.get("/me", requireAuth, async (req, res, next) => {

    const userId = req.session.userId;
    if (!userId) {
        res.status(401).json({ error: "Not authenticated" });
        return;
    }

    const [user] = await db
        .select( { 
            id: users.id,
            email: users.email,
            createdAt: users.createdAt
         } )
        .from(users)
        .where(eq(users.id, userId))

    if (!user) {
        req.session.destroy((err) => {
        if (err) {
            next(err);
            return;
        }
        res.clearCookie("connect.sid");
        res.status(401).json({ error: "Not authenticated" });
        });
        return;
    }
    res.status(200).json({ id: user.id, email: user.email, createdAt: user.createdAt })
})


authRouter.post("/logout", requireAuth, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) {
        next(err);
        return;
    }
    res.clearCookie("connect.sid");
    res.status(204).end();
  });
});