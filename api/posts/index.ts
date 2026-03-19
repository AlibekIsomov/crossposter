import { VercelRequest, VercelResponse } from "@vercel/node";
import multer from "multer";
import { getDb } from "../../src/lib/db";
import { Post } from "../../src/entities/Post";
import { PostResult } from "../../src/entities/PostResult";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";
import { uploadMedia } from "../../src/lib/cloudinary";
import { qstash } from "../../src/lib/qstash";

// Disable Vercel's body parser to allow Multer to handle multipart/form-data
export const config = {
    api: {
        bodyParser: false,
    },
};

const upload = multer({ storage: multer.memoryStorage() });

const runMiddleware = (req: any, res: any, fn: any) => {
    return new Promise((resolve, reject) => {
        fn(req, res, (result: any) => {
            if (result instanceof Error) return reject(result);
            return resolve(result);
        });
    });
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const userId = checkAuth(req, res);
    if (!userId) return;

    const db = await getDb();
    const postRepo = db.getRepository(Post);
    const postResultRepo = db.getRepository(PostResult);
    const platformRepo = db.getRepository(Platform);

    if (req.method === "GET") {
        try {
            const posts = await postRepo.find({
                where: { userId },
                order: { createdAt: "DESC" },
                relations: ["results"]
            });
            return sendSuccess(<any>res, { posts });
        } catch (error) {
            console.error(error);
            return sendError(<any>res, "Failed to fetch posts", 500);
        }
    }

    if (req.method === "POST") {
        try {
            // Run multer middleware
            await runMiddleware(req, res, upload.array("media", 5)); // Allow up to 5 files
            
            // req.body and req.files are now populated by multer
            const { content } = req.body;
            let targetsInput = req.body.targets;
            
            if (!targetsInput) {
                return sendError(<any>res, "No targets selected", 400);
            }

            let targets: { platformId: string; targetId?: string }[] = [];
            
            try {
                targets = typeof targetsInput === "string" ? JSON.parse(targetsInput) : targetsInput;
            } catch {
                return sendError(<any>res, "Invalid targets format. Must be JSON array.", 400);
            }

            if (!Array.isArray(targets) || targets.length === 0) {
                return sendError(<any>res, "Targets must be a non-empty array", 400);
            }

            const files = (req as any).files as Express.Multer.File[];
            let mediaUrls: string[] = [];
            let mediaType: string | undefined = undefined;

            if (files && files.length > 0) {
                mediaType = files[0].mimetype.startsWith("video") ? "video" : "image";
                const uploadPromises = files.map(file => uploadMedia(file.buffer, file.mimetype));
                mediaUrls = await Promise.all(uploadPromises);
            }

            // Verify platforms belong to user
            const platformIds = Array.from(new Set(targets.map(t => t.platformId)));
            const platforms = await platformRepo.findByIds(platformIds);
            const userPlatformMap = new Map();
            platforms.forEach(p => {
                if (p.userId === userId) userPlatformMap.set(p.id, p);
            });

            if (userPlatformMap.size === 0) {
                return sendError(<any>res, "No valid platforms found for this user", 400);
            }

            // Save Post
            const post = postRepo.create({
                userId,
                content,
                mediaUrls,
                mediaType,
                status: "pending"
            });
            await postRepo.save(post);

            // Create PostResult for each target and publish QStash jobs
            const jobPromises = [];
            const results = [];

            for (const t of targets) {
                const p = userPlatformMap.get(t.platformId);
                if (!p) continue; // skip invalid or unauthorized platforms

                const result = postResultRepo.create({
                    postId: post.id,
                    platformId: p.id,
                    platformType: p.type,
                    targetId: t.targetId, // Saved individually per chat/channel
                    status: "pending"
                });
                await postResultRepo.save(result);
                results.push(result);

                // Dispath to Worker Queue (QStash for Production, BullMQ for Local)
                const isLocal = !process.env.QSTASH_TOKEN || process.env.NODE_ENV !== 'production';

                if (isLocal) {
                    try {
                        const { postQueue } = require("../../src/lib/queue");
                        await postQueue.add("sendPost", {
                            postId: post.id,
                            platformId: p.id,
                            postResultId: result.id,
                            platformType: p.type
                        });
                        console.log(`Added job to local BullMQ for target: ${t.platformId}`);
                    } catch (err) {
                        console.error("Local BullMQ Failed:", err);
                    }
                } else {
                    const serverUrl = process.env.SERVER_URL || `https://${req.headers.host}`;
                    const publishJob = (async () => {
                        try {
                            return await qstash.publishJSON({
                                url: `${serverUrl}/api/workers/${p.type}`,
                                body: {
                                    postId: post.id,
                                    platformId: p.id,
                                    postResultId: result.id
                                }
                            });
                        } catch (qstashError) {
                            console.error("QStash Publish Failed parallel:", t.platformId, qstashError);
                            return null;
                        }
                    })();
                    jobPromises.push(publishJob);
                }
            }

            if (jobPromises.length > 0) {
                await Promise.all(jobPromises);
            }
            console.log(`Successfully queued ${jobPromises.length} platform jobs.`);

            return sendSuccess(<any>res, { 
                post: { ...post, results } 
            }, 201);
        } catch (error) {
            console.error("Post Creation Error:", error);
            return sendError(<any>res, "Failed to create post", 500);
        }
    }

    return sendError(<any>res, "Method not allowed", 405);
}
