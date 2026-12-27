import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const deleteLocalFile = (localPath) => {
    try {
        if (localPath && fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
        }
    } catch (error) {
        console.error("Error deleting local file:", error);
    }
};

const extractCloudinaryPublicId = (url) => {
    if (!url || typeof url !== "string" || !url.includes("res.cloudinary.com")) {
        return null;
    }
    try {
        const parsed = new URL(url);
        const match = parsed.pathname.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^/.]+)?$/);
        return match?.[1] || null;
    } catch {
        return null;
    }
};

const uploadOnCloudinary = async (localFilePath, { isImage = false } = {}) => {
    try {
        if (!localFilePath) return null;
        const options = isImage
            ? { resource_type: "image", format: "webp", quality: "auto" }
            : { resource_type: "auto" };

        const response = await cloudinary.uploader.upload(localFilePath, options);
        deleteLocalFile(localFilePath);
        return response;
    } catch (error) {
        deleteLocalFile(localFilePath);
        console.error("Error uploading file to Cloudinary:", error);
        throw error;
    }
};

const deleteFileFromCloudinary = async (publicIdOrUrl, resourceType = "image") => {
    try {
        if (!publicIdOrUrl) return null;
        const publicId = publicIdOrUrl.includes("res.cloudinary.com")
            ? extractCloudinaryPublicId(publicIdOrUrl)
            : publicIdOrUrl;
        if (!publicId) return null;
        return await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });
    } catch (error) {
        console.error("Error deleting file from Cloudinary:", error);
        return null;
    }
};

const listCloudinaryResources = async (resourceType = "video") => {
    const all = [];
    let nextCursor;
    let pages = 0;

    do {
        const res = await cloudinary.api.resources({
            resource_type: resourceType,
            type: "upload",
            max_results: 100,
            ...(nextCursor ? { next_cursor: nextCursor } : {}),
        });
        if (Array.isArray(res?.resources)) {
            all.push(...res.resources);
        }
        nextCursor = res?.next_cursor;
        pages += 1;
    } while (nextCursor && pages < 5);

    return all;
};

const deleteFilesFromCloudinary = async (publicIds = [], resourceType = "image") => {
    if (!publicIds.length) return { deleted: {} };
    const results = [];
    for (let i = 0; i < publicIds.length; i += 100) {
        const batch = publicIds.slice(i, i + 100);
        const res = await cloudinary.api.delete_resources(batch, {
            resource_type: resourceType,
        });
        results.push(res);
    }
    return results;
};

export {
    uploadOnCloudinary,
    deleteFileFromCloudinary,
    deleteFilesFromCloudinary,
    listCloudinaryResources,
    deleteLocalFile,
    extractCloudinaryPublicId,
};
