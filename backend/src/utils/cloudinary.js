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

export {
    uploadOnCloudinary,
    deleteFileFromCloudinary,
    deleteLocalFile,
    extractCloudinaryPublicId,
};
