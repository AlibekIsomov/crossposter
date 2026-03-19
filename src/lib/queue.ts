import { Queue } from "bullmq";

export const redisOptions = {
    host: process.env.REDIS_HOST || "redis",
    port: Number(process.env.REDIS_PORT) || 6379,
    // Add password if configured in redis
};

export const postQueue = new Queue("crossposts", {
    connection: redisOptions
});
