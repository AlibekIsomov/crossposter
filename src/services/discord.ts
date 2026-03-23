import { Client, GatewayIntentBits, ChannelType } from "discord.js";

export const sendDiscord = async (
    credentials: any,
    content?: string,
    mediaUrls?: string[],
    targetId?: string
) => {
    const { webhookUrl, botToken } = credentials;

    let messageContent = content || "";

    // Separate local file paths from public URLs
    const localFiles: string[] = [];
    const remoteUrls: string[] = [];
    for (const url of mediaUrls ?? []) {
        if (url.startsWith("http")) {
            remoteUrls.push(url);
        } else {
            localFiles.push(url);
        }
    }

    // Append any remote media URLs as inline links in the message
    if (remoteUrls.length > 0) {
        messageContent += "\n" + remoteUrls.join("\n");
    }

    if (!messageContent && localFiles.length === 0) {
        throw new Error("Post must have text or media");
    }

    // Build discord.js attachment objects for local files
    const files = localFiles.map((filePath) => ({ attachment: filePath }));

    // 1. Webhook fallback (if provided and no specific channel target)
    if (webhookUrl && !targetId) {
        const axios = await import("axios");
        await axios.default.post(webhookUrl, { content: messageContent });
        return;
    }

    // 2. Bot API (supports dynamic targets across channels/servers)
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

        await (channel as any).send({ content: messageContent, files });
    } finally {
        client.destroy();
    }
};
