import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier"; // add to package.json if you enable this adapter
import { StorageAdapter } from "./StorageAdapter.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export class CloudinaryAdapter extends StorageAdapter {
  async upload(file) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: "carousel-builder" },
        (err, result) => {
          if (err) return reject(err);
          resolve({ url: result.secure_url, key: result.public_id });
        }
      );
      streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
  }

  async delete(key) {
    await cloudinary.uploader.destroy(key);
  }
}
