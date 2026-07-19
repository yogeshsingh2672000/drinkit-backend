import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { env, cloudinaryConfigured } from './env';
import { AppError } from '../lib/errors';

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const FOLDER = 'drinkit/catalog';

/** Throws a 503 if Cloudinary credentials are missing. Call before any upload. */
export function assertCloudinaryConfigured(): void {
  if (!cloudinaryConfigured) {
    throw new AppError(
      503,
      'UPLOADS_UNAVAILABLE',
      'Image uploads are not configured on the server (missing Cloudinary credentials).',
    );
  }
}

export interface UploadedImage {
  url: string;
  publicId: string;
}

/** Uploads a single image buffer to Cloudinary; resolves to its URL + public id. */
export function uploadImageBuffer(buffer: Buffer): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, resource_type: 'image' },
      (error, result?: UploadApiResponse) => {
        if (error || !result) return reject(error ?? new Error('Cloudinary upload failed'));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });
}

/** Best-effort delete of an image from Cloudinary by public id. */
export async function destroyImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId);
}
