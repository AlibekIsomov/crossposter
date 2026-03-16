import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "DELETE") {
        return sendError(<any>res, "Method not allowed", 405);
    }

    const userId = checkAuth(req, res);
    if (!userId) return;

    const { id } = req.query;

    if (!id || typeof id !== "string") {
        return sendError(<any>res, "Invalid platform ID", 400);
    }

    try {
        const db = await getDb();
        const platformRepo = db.getRepository(Platform);

        const platform = await platformRepo.findOne({ where: { id, userId } });

        if (!platform) {
            return sendError(<any>res, "Platform not found", 404);
        }

        await platformRepo.remove(platform);

        return sendSuccess(<any>res, { message: "Platform deleted successfully" });
    } catch (error) {
        console.error(error);
        return sendError(<any>res, "Internal server error", 500);
    }
}
