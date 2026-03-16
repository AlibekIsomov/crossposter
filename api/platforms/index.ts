import { VercelRequest, VercelResponse } from "@vercel/node";
import { z, ZodError } from "zod";
import { getDb } from "../../src/lib/db";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";

const connectPlatformSchema = z.object({
    type: z.enum(["telegram", "discord", "instagram"]),
    name: z.string().min(1, "Name is required"),
    credentials: z.any()
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const userId = checkAuth(req, res);
    if (!userId) return; // response already sent by checkAuth

    const db = await getDb();
    const platformRepo = db.getRepository(Platform);

    if (req.method === "GET") {
        try {
            const platforms = await platformRepo.find({
                where: { userId },
                select: ["id", "type", "name", "createdAt"] // omit credentials
            });
            return sendSuccess(<any>res, { platforms });
        } catch (error) {
            console.error(error);
            return sendError(<any>res, "Failed to fetch platforms", 500);
        }
    }

    if (req.method === "POST") {
        try {
            const { type, name, credentials } = connectPlatformSchema.parse(req.body);
            
            const platform = platformRepo.create({
                userId,
                type,
                name,
                credentials
            });
            
            await platformRepo.save(platform);
            
            return sendSuccess(<any>res, { platform: { id: platform.id, type, name } }, 201);
        } catch (error) {
            if (error instanceof ZodError) {
                return res.status(400).json({ success: false, error: "Validation failed", details: error.issues });
            }
            console.error(error);
            return sendError(<any>res, "Failed to connect platform", 500);
        }
    }

    return sendError(<any>res, "Method not allowed", 405);
}
