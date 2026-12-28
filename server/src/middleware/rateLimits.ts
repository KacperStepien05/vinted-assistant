import { rateLimit } from "express-rate-limit";

export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many login attepts, try again in 15 minutes" }
})

export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many account created, try again later" }
})

export const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 4,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => String(req.session.userId),
    message: { error: "Too many analyses, wait a minute and try again" }
})

export const forgotPasswordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 2,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many requests, try again in 15 minutes" }
})