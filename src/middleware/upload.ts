import type { RequestHandler } from 'express';
import multer, { MulterError } from 'multer';
import { AppError } from '../lib/errors';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Max images stored per catalog product (also the per-request file cap). */
export const MAX_IMAGES = 5;

const multerArray = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, or WebP images are allowed'));
  },
}).array('images', MAX_IMAGES);

/**
 * multer `.array('images')` on memory storage, with Multer size/count errors
 * mapped to clean 400s (they would otherwise fall through to a 500).
 */
export const uploadImages: RequestHandler = (req, res, next) => {
  multerArray(req, res, (err: unknown) => {
    if (err instanceof MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Each image must be 5MB or smaller'
          : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
            ? `You can upload at most ${MAX_IMAGES} images at once`
            : 'Image upload failed';
      return next(new AppError(400, 'UPLOAD_ERROR', message));
    }
    if (err) return next(err);
    next();
  });
};
