import { Client, GatewayIntentBits, ChannelType } from "discord.js";

export const sendDiscord = async (credentials: any, content?: string, mediaUrls?: string[], targetId?: string) => {
    const { webhookUrl, botToken } = credentials;

    let messageContent = content || "";
    if (mediaUrls && mediaUrls.length > 0) {
        messageContent += "\n" + mediaUrls.join("\n");
    }

    if (!messageContent) {
        throw new Error("Post must have text or media");
    }

    // Auto add @everyone per user instruction
    messageContent = `@everyone ${messageContent}`;

    // 1. WebHook Fallback (If provided and we don't have a specific target mapping)
    if (webhookUrl && !targetId) {
         const axios = await import("axios");
         await axios.default.post(webhookUrl, { content: messageContent });
         return;
    }

    // 2. Bot API (Allows dynamic targets across multiple channels inside servers)
    if (!botToken || !targetId) {
        throw new Error("Missing botToken or targetId for Discord");
    }

    const client = new Client({ intents: [GatewayIntentBits.Guilds] });
    
    try {
        await client.login(botToken);
        const channel = await client.channels.fetch(targetId);

        if (!channel || channel.type !== ChannelType.GuildText) {
             throw new Error("Channel you selected is not a text-based guild channel");
        }

        await (channel as any).send({ content: messageContent });
        client.destroy();
    } catch (e: any) {
        client.destroy();
        throw e;
    }
};
