import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../lib/auth";
import { sendError } from "../lib/response";

// Extend Express Request interface to include userId
declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}

export const authGuard = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return sendError(res, "Missing or invalid authorization header", 401);
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = verifyToken(token);
        req.userId = decoded.userId;
        next();
    } catch {
        return sendError(res, "Invalid or expired token", 401);
    }
};
