import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

export const uploadMedia = async (buffer: Buffer, mimetype: string, folder = "crossposter"): Promise<string> => {
    return new Promise((resolve, reject) => {
        const resourceType = mimetype.startsWith("video") ? "video" : "image";
        
        const uploadStream = cloudinary.uploader.upload_stream(
            { resource_type: resourceType, folder },
            (error, result) => {
                if (error || !result) {
                    console.error("Cloudinary Upload Error:", error);
                    return reject(new Error("Failed to upload media to Cloudinary"));
                }
                resolve(result.secure_url);
            }
        );

        uploadStream.end(buffer);
    });
};
