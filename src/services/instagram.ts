import axios from "axios";

export const sendInstagram = async (credentials: any, content?: string, mediaUrls?: string[], mediaType?: string) => {
    const { accessToken, instagramAccountId } = credentials;

    if (!accessToken || !instagramAccountId) {
        throw new Error("Missing accessToken or instagramAccountId in credentials");
    }

    if (!mediaUrls || mediaUrls.length === 0) {
        throw new Error("Instagram requires at least one image or video");
    }

    const graphApiUrl = `https://graph.facebook.com/v19.0/${instagramAccountId}`;

    // Step 1: Create Media Container
    let containerId: string;

    if (mediaUrls.length === 1) {
        // Single Image or Video
        const url = mediaUrls[0];
        const mediaParams: any = {
            access_token: accessToken,
            caption: content || ""
        };

        if (mediaType === "video") {
            mediaParams.media_type = "REELS";
            mediaParams.video_url = url;
        } else {
            mediaParams.image_url = url;
        }

        const createRes = await axios.post(`${graphApiUrl}/media`, mediaParams);
        containerId = createRes.data.id;
    } else {
        // Carousel (Multiple Images/Videos)
        // First create individual item containers
        const childrenIds = [];
        for (const url of mediaUrls) {
            const itemParams: any = {
                access_token: accessToken,
                is_carousel_item: true
            };
            if (mediaType === "video") {
                itemParams.media_type = "VIDEO";
                itemParams.video_url = url;
            } else {
                itemParams.image_url = url;
            }
            const itemRes = await axios.post(`${graphApiUrl}/media`, itemParams);
            childrenIds.push(itemRes.data.id);
        }

        // Create the carousel container
        const carouselParams = {
            access_token: accessToken,
            media_type: "CAROUSEL",
            children: childrenIds.join(","),
            caption: content || ""
        };

        const carouselRes = await axios.post(`${graphApiUrl}/media`, carouselParams);
        containerId = carouselRes.data.id;
    }

    // Since Instagram video processing is async, we ideally need to poll or wait.
    // In serverless, we might just fire and hope, or sleep briefly.
    // For robust implementation, QStash should retry if standard publishing fails due to "processing" status.
    if (mediaType === "video") {
        await new Promise(resolve => setTimeout(resolve, 5000)); // wait 5 seconds hopfully
    }

    // Step 2: Publish Container
    await axios.post(`${graphApiUrl}/media_publish`, {
        creation_id: containerId,
        access_token: accessToken
    });
};
