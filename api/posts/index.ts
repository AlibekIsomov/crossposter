import { VercelRequest, VercelResponse } from "@vercel/node";
import multer from "multer";
import fs from "fs";
import path from "path";
import { In } from "typeorm";
import { getDb } from "../../src/lib/db";
import { Post } from "../../src/entities/Post";
import { PostResult } from "../../src/entities/PostResult";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";
import { uploadMedia } from "../../src/lib/cloudinary";
import { qstash } from "../../src/lib/qstash";

// Disable Vercel body parser — Multer handles multipart/form-data
export const config = {
    api: {
        bodyParser: false,
    },
};

interface PostTarget {
    platformId: string;
    targetId?: string;
}

// Store uploaded files on disk under /files instead of memory
const FILES_DIR = path.join(process.cwd(), "files");
if (!fs.existsSync(FILES_DIR)) {
    fs.mkdirSync(FILES_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, FILES_DIR),
    filename: (req, file, cb) => {
        const ext = require("path").extname(file.originalname) || '';
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + ext);
    }
});
const upload = multer({ storage });

const runMiddleware = (req: any, res: any, fn: any): Promise<void> => {
    return new Promise((resolve, reject) => {
        fn(req, res, (result: any) => {
            if (result instanceof Error) return reject(result);
            return resolve(result);
        });
    });
};

const parseTargets = (raw: string | string[]): PostTarget[] => {
    const str = Array.isArray(raw) ? raw[0] : raw;
    return typeof str === "string" ? JSON.parse(str) : (str as unknown as PostTarget[]);
};

const isProduction = (): boolean => process.env.NODE_ENV === "production";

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
                relations: ["results"],
            });
            return sendSuccess(<any>res, { posts });
        } catch (error) {
            console.error("Fetch posts error:", error);
            return sendError(<any>res, "Failed to fetch posts", 500);
        }
    }

    if (req.method === "POST") {
        try {
            await runMiddleware(req, res, upload.array("media", 5));

            const { content } = req.body;
            const targetsRaw = req.body.targets;

            if (!targetsRaw) {
                return sendError(<any>res, "No targets selected", 400);
            }

            let targets: PostTarget[];
            try {
                targets = parseTargets(targetsRaw);
            } catch {
                return sendError(<any>res, "Invalid targets format. Must be a JSON array.", 400);
            }

            if (!Array.isArray(targets) || targets.length === 0) {
                return sendError(<any>res, "Targets must be a non-empty array", 400);
            }

            // Verify all platforms belong to the authenticated user
            const platformIds = [...new Set(targets.map((t) => t.platformId))];
            const platforms = await platformRepo.find({ where: { id: In(platformIds) } });

            const userPlatformMap = new Map<string, Platform>();
            for (const p of platforms) {
                if (p.userId === userId) userPlatformMap.set(p.id, p);
            }

            if (userPlatformMap.size === 0) {
                return sendError(<any>res, "No valid platforms found for this user", 400);
            }

            // Handle uploaded media files
            const files = (req as any).files as Express.Multer.File[];
            let mediaUrls: string[] = [];
            let mediaType: string | undefined;

            if (files && files.length > 0) {
                mediaType = files[0].mimetype.startsWith("video") ? "video" : "image";

                // Only upload to Cloudinary if any target platform is Instagram
                // (Instagram requires a public URL; Telegram/Discord can use local file paths)
                const hasInstagram = targets.some((t) => {
                    const p = userPlatformMap.get(t.platformId);
                    return p?.type === "instagram";
                });

                if (hasInstagram) {
                    mediaUrls = await Promise.all(
                        files.map(async (f) => {
                            const buffer = fs.readFileSync(f.path);
                            const url = await uploadMedia(buffer, f.mimetype);
                            fs.unlinkSync(f.path); // clean up local file after cloud upload
                            return url;
                        })
                    );
                } else {
                    // For Telegram/Discord: store the file path in DB
                    // Workers will stream the file directly to the platform API
                    mediaUrls = files.map((f) => f.path);
                }
            }

            // Persist the post
            const post = postRepo.create({ userId, content, mediaUrls, mediaType, status: "pending" });
            await postRepo.save(post);

            // Create a PostResult per target and dispatch jobs
            const jobPromises: Promise<any>[] = [];

            for (const target of targets) {
                const platform = userPlatformMap.get(target.platformId);
                if (!platform) continue;

                const result = postResultRepo.create({
                    postId: post.id,
                    platformId: platform.id,
                    platformType: platform.type,
                    targetId: target.targetId,
                    status: "pending",
                });
                await postResultRepo.save(result);

                if (isProduction()) {
                    const serverUrl = process.env.SERVER_URL || `https://${req.headers.host}`;
                    jobPromises.push(
                        qstash
                            .publishJSON({
                                url: `${serverUrl}/api/workers/${platform.type}`,
                                body: { postId: post.id, platformId: platform.id, postResultId: result.id },
                            })
                            .catch((err) => console.error("QStash publish failed:", platform.id, err))
                    );
                } else {
                    try {
                        const { postQueue } = require("../../src/lib/queue");
                        await postQueue.add("sendPost", {
                            postId: post.id,
                            platformId: platform.id,
                            postResultId: result.id,
                            platformType: platform.type,
                        });
                        console.log(`[Queue] Job added for platform ${platform.id} (${platform.type})`);
                    } catch (err) {
                        console.error("[Queue] BullMQ add failed:", err);
                    }
                }
            }

            if (jobPromises.length > 0) await Promise.all(jobPromises);

            console.log(`Post ${post.id} created and queued for ${targets.length} target(s).`);

            const results = await postResultRepo.find({ where: { postId: post.id } });
            return sendSuccess(<any>res, { post: { ...post, results } }, 201);
        } catch (error) {
            console.error("Post creation error:", error);
            return sendError(<any>res, "Failed to create post", 500);
        }
    }

    return sendError(<any>res, "Method not allowed", 405);
}
