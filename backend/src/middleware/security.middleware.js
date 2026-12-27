import { rateLimit } from "express-rate-limit";

function cleanObject(obj) {
    if (!obj || typeof obj !== "object") return obj;

    if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; i++) {
            obj[i] = cleanObject(obj[i]);
        }
        return obj;
    }

    for (const key of Object.keys(obj)) {
        if (key.startsWith("$") || key.includes(".")) {
            delete obj[key];
        } else {
            obj[key] = cleanObject(obj[key]);
        }
    }
    return obj;
}

export function sanitizeInput(req, res, next) {
    if (req.body && typeof req.body === "object") cleanObject(req.body);
    if (req.query && typeof req.query === "object") cleanObject(req.query);
    if (req.params && typeof req.params === "object") cleanObject(req.params);
    next();
}

export function escapeRegex(value = "") {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many requests, please try again shortly.",
    },
});

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        statusCode: 429,
        message: "Too many authentication attempts, please wait 15 minutes.",
    },
});
