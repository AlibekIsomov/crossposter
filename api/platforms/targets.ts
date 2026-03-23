import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";
import TelegramBot from "node-telegram-bot-api";
import { Client, GatewayIntentBits, ChannelType } from "discord.js";

interface PlatformTarget {
    id: string;
    name: string;
    type: string;
}

const getTelegramTargets = async (credentials: any): Promise<PlatformTarget[]> => {
    const { botToken } = credentials;
    if (!botToken) throw new Error("Telegram connection requires a Bot Token.");

    const bot = new TelegramBot(botToken, { polling: false });
    const updates = await bot.getUpdates({ limit: 100 });

    const uniqueChats = new Map<string, PlatformTarget>();
    for (const update of updates) {
        const message = update.message || update.channel_post;
        const chat = message?.chat || update.my_chat_member?.chat;

        if (chat && (chat.type === "group" || chat.type === "supergroup" || chat.type === "channel")) {
            const chatId = chat.id.toString();
            if (!uniqueChats.has(chatId)) {
                uniqueChats.set(chatId, {
                    id: chatId,
                    name: chat.title || chat.username || chatId,
                    type: chat.type,
                });
            }
        }
    }

    return Array.from(uniqueChats.values());
};

const getDiscordTargets = async (credentials: any): Promise<PlatformTarget[]> => {
    const { botToken } = credentials;
    if (!botToken) throw new Error("Discord connection requires a Bot Token to list channels.");

    const client = new Client({ intents: [GatewayIntentBits.Guilds] });
    try {
        await client.login(botToken);
        // Fetch all guilds from the REST API to ensure the cache is populated
        await client.guilds.fetch();

        const targets: PlatformTarget[] = [];
        for (const [, guild] of client.guilds.cache) {
            const fullGuild = await guild.fetch();
            const textChannels = fullGuild.channels.cache.filter((c: any) => c.type === ChannelType.GuildText);
            for (const [, channel] of textChannels) {
                targets.push({
                    id: channel.id,
                    name: `${fullGuild.name} – #${channel.name}`,
                    type: "text_channel",
                });
            }
        }
        return targets;
    } finally {
        client.destroy();
    }
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "GET") {
        return sendError(<any>res, "Method not allowed", 405);
    }

    const userId = checkAuth(req, res);
    if (!userId) return;

    const { id } = req.query;
    if (!id || typeof id !== "string") {
        return sendError(<any>res, "Missing required query param: id", 400);
    }

    try {
        const db = await getDb();
        const platformRepo = db.getRepository(Platform);

        const platform = await platformRepo.findOne({ where: { id, userId } });
        if (!platform) {
            return sendError(<any>res, "Platform not found", 404);
        }

        let targets: PlatformTarget[];

        if (platform.type === "telegram") {
            targets = await getTelegramTargets(platform.credentials);
        } else if (platform.type === "discord") {
            targets = await getDiscordTargets(platform.credentials);
        } else {
            return sendError(<any>res, "Target fetching is not supported for this platform type", 400);
        }

        return sendSuccess(<any>res, { targets });
    } catch (error: any) {
        console.error("Fetch targets error:", error);
        return sendError(<any>res, error.message || "Internal server error", 500);
    }
}
