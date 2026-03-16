import { VercelRequest, VercelResponse } from "@vercel/node";
import { getDb } from "../../src/lib/db";
import { Platform } from "../../src/entities/Platform";
import { checkAuth } from "../../src/lib/auth";
import { sendSuccess, sendError } from "../../src/lib/response";
import TelegramBot from "node-telegram-bot-api";
import { Client, GatewayIntentBits, ChannelType } from "discord.js";

interface Target {
    id: string;
    name: string;
    type: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== "GET") {
        return sendError(<any>res, "Method not allowed", 405);
    }

    const userId = checkAuth(req, res);
    if (!userId) return;

    const { id } = req.query; // platform id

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

        const targets: Target[] = [];

        if (platform.type === "telegram") {
            const botToken = platform.credentials.botToken;
            if (botToken) {
                const bot = new TelegramBot(botToken, { polling: false });
                try {
                     const updates = await bot.getUpdates({ limit: 100 });
                     const uniqueChats = new Map<string, Target>();
                     updates.forEach((update: TelegramBot.Update) => {
                         const message = update.message || update.channel_post;
                         const chat = message?.chat || update.my_chat_member?.chat;
                         
                         if (chat && (chat.type === "group" || chat.type === "supergroup" || chat.type === "channel")) {
                             if (!uniqueChats.has(chat.id.toString())) {
                                 uniqueChats.set(chat.id.toString(), {
                                     id: chat.id.toString(),
                                     name: chat.title || chat.username || chat.id.toString(),
                                     type: chat.type
                                 });
                             }
                         }
                     });
                     
                     uniqueChats.forEach(target => targets.push(target));
                } catch (e: any) {
                    return sendError(<any>res, `Failed to connect to Telegram API: ${e.message}`, 500);
                }
            } else {
                 return sendError(<any>res, "Telegram connection must use a Bot Token.", 400);
            }
        } else if (platform.type === "discord") {
            const botToken = platform.credentials.botToken; 
            
            if (botToken) {
                const client = new Client({ intents: [GatewayIntentBits.Guilds] });
                try {
                    await client.login(botToken);
                    const guilds = client.guilds.cache;
                    
                    guilds.forEach((guild: any) => {
                        const textChannels = guild.channels.cache.filter((c: any) => c.type === ChannelType.GuildText);
                        textChannels.forEach((channel: any) => {
                            targets.push({
                                id: channel.id,
                                name: `${guild.name} - #${channel.name}`,
                                type: "text_channel"
                            });
                        });
                    });
                    client.destroy();
                } catch (e: any) {
                    client.destroy();
                    return sendError(<any>res, `Failed to connect to Discord API: ${e.message}`, 500);
                }
            } else {
                 return sendError(<any>res, "Discord connection must use a Bot Token (not just Webhook) to list channels.", 400);
            }
        } else {
            return sendError(<any>res, "Target fetching not supported for this platform type", 400);
        }

        return sendSuccess(<any>res, { targets });
    } catch (error) {
        console.error(error);
        return sendError(<any>res, "Internal server error", 500);
    }
}
