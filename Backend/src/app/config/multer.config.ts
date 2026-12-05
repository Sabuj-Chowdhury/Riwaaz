import multer from "multer";
import AppError from "../errorHelpers/AppError";
import httpStatus from "http-status-codes";

const storage = multer.memoryStorage();

const imageMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);

export const multerUpload = multer({
  storage,
  limits: {
    // Vercel caps a function request body at 4.5 MB. The admin uploads one
    // image per request so 4 MB stays safely under that limit.
    fileSize: 4 * 1024 * 1024,
    files: 8,
  },
  fileFilter: (_req, file, callback) => {
    if (!imageMimeTypes.has(file.mimetype)) {
      callback(new AppError(httpStatus.BAD_REQUEST, "Only image files are allowed"));
      return;
    }
    callback(null, true);
  },
});
