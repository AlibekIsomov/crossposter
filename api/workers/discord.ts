import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Post } from "../../src/entities/Post";
import { PostResult } from "../../src/entities/PostResult";
import { Platform } from "../../src/entities/Platform";
import { sendDiscord } from "../../src/services/discord";
import { sendSuccess, sendError } from "../../src/lib/response";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") return sendError(<any>res, "Method not allowed", 405);

    const { postId, platformId, postResultId } = req.body;

    if (!postId || !platformId) {
        return sendError(<any>res, "Missing postId or platformId", 400);
    }

    try {
        const db = await getDb();
        const postRepo = db.getRepository(Post);
        const postResultRepo = db.getRepository(PostResult);
        const platformRepo = db.getRepository(Platform);

        const post = await postRepo.findOne({ where: { id: postId } });
        const platform = await platformRepo.findOne({ where: { id: platformId } });
        
        const resultRow = postResultId 
            ? await postResultRepo.findOne({ where: { id: postResultId } })
            : await postResultRepo.findOne({ where: { postId, platformId } });

        if (!post || !platform || !resultRow) {
            return sendError(<any>res, "Record not found", 404);
        }

        try {
            await sendDiscord(platform.credentials, post.content, post.mediaUrls, resultRow.targetId);
            resultRow.status = "success";
            await postResultRepo.save(resultRow);
        } catch (err: any) {
            resultRow.status = "failed";
            resultRow.error = err.message || "Unknown error";
            await postResultRepo.save(resultRow);
            throw err;
        }

        const allResults = await postResultRepo.find({ where: { postId } });
        const pending = allResults.some(r => r.status === "pending");
        if (!pending) {
            const hasFailed = allResults.some(r => r.status === "failed");
            post.status = hasFailed ? "failed" : "published";
            await postRepo.save(post);
        }

        return sendSuccess(<any>res, { status: "processed" });
    } catch (error: any) {
        console.error("Discord Worker Error:", error);
        return sendError(<any>res, error.message, 500);
    }
}
