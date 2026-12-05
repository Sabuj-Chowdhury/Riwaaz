import { Readable } from "node:stream";
import httpStatus from "http-status-codes";
import { cloudinary } from "../config/cloudinary.config";
import { env } from "../config/env";
import AppError from "../errorHelpers/AppError";

export interface UploadedImage {
  url: string;
  publicId: string;
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: { folder?: string; publicId?: string } = {},
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder ?? env.CLOUDINARY_FOLDER,
        public_id: options.publicId,
        resource_type: "image",
        quality: "auto",
        fetch_format: "auto",
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              httpStatus.BAD_GATEWAY,
              "Cloudinary image upload failed",
              error?.message,
            ),
          );
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );

    Readable.from(buffer).pipe(stream);
  });
}

export function getCloudinaryPublicId(url: string): string | null {
  const clean = url.split("?")[0] ?? url;
  const match = clean.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+$/);
  return match?.[1] ?? null;
}

export async function deleteImageFromCloudinary(url: string): Promise<void> {
  const publicId = getCloudinaryPublicId(url);
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.error("Cloudinary delete failed", { publicId, error });
  }
}

export async function deleteImagesFromCloudinary(urls: string[]): Promise<void> {
  await Promise.all(urls.map((url) => deleteImageFromCloudinary(url)));
}
