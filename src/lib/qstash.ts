import { Client } from "@upstash/qstash";

// The QStash client automatically uses QSTASH_TOKEN from the environment
export const qstash = new Client({
    token: process.env.QSTASH_TOKEN as string
});
