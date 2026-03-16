import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Post } from "../../src/entities/Post";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "GET") {
        return sendError(<any>res, "Method not allowed", 405);
    }

    const userId = checkAuth(req, res);
    if (!userId) return;

    const { id } = req.query;

    if (!id || typeof id !== "string") {
        return sendError(<any>res, "Invalid post ID", 400);
    }

    try {
        const db = await getDb();
        const postRepo = db.getRepository(Post);

        const post = await postRepo.findOne({ 
            where: { id, userId },
            relations: ["results"]
        });

        if (!post) {
            return sendError(<any>res, "Post not found", 404);
        }

        return sendSuccess(<any>res, { post });
    } catch (error) {
        console.error(error);
        return sendError(<any>res, "Internal server error", 500);
    }
}
