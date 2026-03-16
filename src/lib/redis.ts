import { Redis } from "@upstash/redis";

// The Redis client automatically uses UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
// if they are defined in the environment.
export const redis = Redis.fromEnv();
