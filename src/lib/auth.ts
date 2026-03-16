import jwt from "jsonwebtoken";
import { VercelRequest, VercelResponse } from "@vercel/node";
import { sendError } from "./response";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";

export const signToken = (userId: string): string => {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string): any => {
    return jwt.verify(token, JWT_SECRET);
};

export const checkAuth = (req: VercelRequest, res: VercelResponse): string | null => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        sendError(<any>res, "Missing or invalid authorization header", 401);
        return null;
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = verifyToken(token);
        return decoded.userId;
    } catch {
        res.status(401).json({ success: false, error: "Invalid token" });
        return null;
    }
};
