import axios from "axios";
import fs from "fs";
import FormData from "form-data";

export const sendTelegram = async (
    credentials: any,
    content?: string,
    mediaUrls?: string[],
    mediaType?: string,
    targetId?: string
) => {
    const { botToken } = credentials;
    const chatId = targetId || credentials.chatId;

    if (!botToken || !chatId) {
        throw new Error("Missing botToken or chatId in credentials");
    }

    const apiUrl = `https://api.telegram.org/bot${botToken}`;

    // Text only
    if (!mediaUrls || mediaUrls.length === 0) {
        if (!content) throw new Error("Post must have text or media");

        await axios.post(`${apiUrl}/sendMessage`, {
            chat_id: chatId,
            text: content,
        });
        return;
    }

    const isLocalPath = (url: string) => !url.startsWith("http");

    // Single media
    if (mediaUrls.length === 1) {
        const url = mediaUrls[0];
        const endpoint = mediaType === "video" ? "sendVideo" : "sendPhoto";
        const field = mediaType === "video" ? "video" : "photo";

        if (isLocalPath(url)) {
            const form = new FormData();
            form.append("chat_id", chatId);
            form.append("caption", content || "");
            form.append(field, fs.createReadStream(url));

            await axios.post(`${apiUrl}/${endpoint}`, form, {
                headers: form.getHeaders(),
            });
        } else {
            await axios.post(`${apiUrl}/${endpoint}`, {
                chat_id: chatId,
                [field]: url,
                caption: content || "",
            });
        }
        return;
    }

    // Multiple media (Media Group)
    // Telegram restricts media group captions to the first item
    const mediaGroup = mediaUrls.map((url, index) => ({
        type: mediaType === "video" ? "video" : "photo",
        media: url,
        caption: index === 0 ? content || "" : undefined,
    }));

    await axios.post(`${apiUrl}/sendMediaGroup`, {
        chat_id: chatId,
        media: mediaGroup,
    });
};
