import axios from "axios";

export const sendTelegram = async (credentials: any, content?: string, mediaUrls?: string[], mediaType?: string, targetId?: string) => {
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
            text: content
        });
        return;
    }

    // Single media
    if (mediaUrls.length === 1) {
        const url = mediaUrls[0];
        
        if (mediaType === "video") {
            await axios.post(`${apiUrl}/sendVideo`, {
                chat_id: chatId,
                video: url,
                caption: content || ""
            });
        } else {
            // Assume image/photo
            await axios.post(`${apiUrl}/sendPhoto`, {
                chat_id: chatId,
                photo: url,
                caption: content || ""
            });
        }
        return;
    }

    // Multiple media (Media Group)
    // Telegram restricts media group captions to the first item
    const mediaGroup = mediaUrls.map((url, index) => ({
        type: mediaType === "video" ? "video" : "photo",
        media: url,
        caption: index === 0 ? (content || "") : undefined
    }));

    await axios.post(`${apiUrl}/sendMediaGroup`, {
        chat_id: chatId,
        media: mediaGroup
    });
};
