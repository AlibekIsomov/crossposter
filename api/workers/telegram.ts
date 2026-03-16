import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Post } from "../../src/entities/Post";
import { PostResult } from "../../src/entities/PostResult";
import { Platform } from "../../src/entities/Platform";
import { sendTelegram } from "../../src/services/telegram";
import { sendSuccess, sendError } from "../../src/lib/response";

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "POST") return sendError(<any>res, "Method not allowed", 405);

    // Note: In production, verify the QStash signature here using @upstash/qstash Receiver.
    // That requires reading the raw body string and checking req.headers["upstash-signature"].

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
            await sendTelegram(platform.credentials, post.content, post.mediaUrls, post.mediaType, resultRow.targetId);
            
            resultRow.status = "success";
            await postResultRepo.save(resultRow);
        } catch (err: any) {
            resultRow.status = "failed";
            resultRow.error = err.message || "Unknown error";
            await postResultRepo.save(resultRow);
            
            // Re-throw so QStash knows the job failed and will retry
            throw err;
        }

        // Check if all platforms are processed to update the main Post status
        const allResults = await postResultRepo.find({ where: { postId } });
        const pending = allResults.some(r => r.status === "pending");
        if (!pending) {
            const hasFailed = allResults.some(r => r.status === "failed");
            post.status = hasFailed ? "failed" : "published"; // or "partial"
            await postRepo.save(post);
        }

        return sendSuccess(<any>res, { status: "processed" });

    } catch (error: any) {
        console.error("Telegram Worker Error:", error);
        return sendError(<any>res, error.message, 500);
    }
}
