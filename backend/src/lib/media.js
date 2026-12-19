import sharp from 'sharp';
import {normalizeEmail, validIdentity} from './access.js';

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const MAX_UPLOAD_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_UPLOAD_REQUEST_BYTES = MAX_UPLOAD_SOURCE_BYTES + 16 * 1024;
const MAX_IMAGE_PIXELS = 32 * 1024 * 1024;
const PHOTO_PATH = /^\/api\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMAGE_MIMES = {
  jpeg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  webp: ["image/webp"],
  gif: ["image/gif"],
  tiff: ["image/tiff", "image/tif"],
  heif: ["image/heif", "image/heic", "image/avif"],
};

/** Only server-hosted media IDs may be saved in an employee profile. */
export function validatePhotoPath(value) {
  return typeof value === 'string' && (value === '' || PHOTO_PATH.test(value));
}

export function canReadUpload(user, upload) {
  if (!validIdentity(user) || !upload || upload.workspaceId !== user.workspaceId) return false;
  return user.role !== 'employee' || (!!normalizeEmail(upload.ownerEmail) && normalizeEmail(upload.ownerEmail) === normalizeEmail(user.email));
}

export function canUploadForEmployee(user, employee) {
  if (!validIdentity(user) || !employee || employee.workspaceId !== user.workspaceId || !employee.id || !normalizeEmail(employee.email)) return false;
  return user.role !== 'employee' || normalizeEmail(employee.email) === normalizeEmail(user.email);
}

function mediaError(message, status) {
  return Object.assign(new Error(message), {status});
}

/** Decode, resize, and re-encode supported still images, stripping metadata and appended payloads. */
export async function inspectUploadedImage(file) {
  if (!file || typeof file.arrayBuffer !== 'function' || !Number.isFinite(file.size) || file.size <= 0) throw mediaError('Choose a profile image', 400);
  if (file.size > MAX_UPLOAD_SOURCE_BYTES) throw mediaError('Choose an image smaller than 20 MB', 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > MAX_UPLOAD_SOURCE_BYTES) throw mediaError('Choose an image smaller than 20 MB', 413);
  try {
    const declaredMime = typeof file.type === 'string' ? file.type.trim().toLowerCase() : '';
    if (declaredMime && !Object.values(IMAGE_MIMES).some((mimes) => mimes.includes(declaredMime))) throw mediaError('Use a supported raster image such as JPEG, PNG, WebP, AVIF, or HEIC', 415);
    const image = sharp(bytes, {animated: true, failOn: 'warning', limitInputPixels: MAX_IMAGE_PIXELS});
    const metadata = await image.metadata();
    const format = metadata.format;
    const allowedMimes = IMAGE_MIMES[format];
    if (!allowedMimes || (declaredMime && (!declaredMime.startsWith('image/') || !allowedMimes.includes(declaredMime)))) throw mediaError('Use a supported raster image such as JPEG, PNG, WebP, AVIF, or HEIC', 415);
    if (!metadata.width || !metadata.height || metadata.width > 10000 || metadata.height > 10000 || metadata.width * metadata.height > MAX_IMAGE_PIXELS) throw mediaError('Choose an image smaller than 32 megapixels', 400);
    if ((metadata.pages || 1) !== 1) throw mediaError('Choose a still profile image', 400);
    for (const options of [
      {width: 1024, quality: 86},
      {width: 1024, quality: 76},
      {width: 1024, quality: 66},
      {width: 800, quality: 74},
      {width: 640, quality: 68},
    ]) {
      const {data, info} = await image.clone().rotate().resize({width: options.width, height: options.width, fit: 'inside', withoutEnlargement: true}).webp({quality: options.quality, effort: 4, smartSubsample: true}).toBuffer({resolveWithObject: true});
      if (data.length <= MAX_UPLOAD_BYTES) return {data, mimeType: 'image/webp', width: info.width, height: info.height};
    }
    throw mediaError('This image could not be compressed below 2 MB. Choose a simpler or smaller photo.', 413);
  } catch (cause) {
    if (cause.status) throw cause;
    throw mediaError('This image could not be read. Choose a supported still image such as JPEG, PNG, WebP, AVIF, or HEIC.', 400);
  }
}
