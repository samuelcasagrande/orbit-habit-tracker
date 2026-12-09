import { supabase } from '../lib/supabase';

// Industry standard limits for profile avatars:
// - Max input file size: 2 MB
// - Accepted formats: JPG, PNG, WebP
// - Output normalized client-side to 512x512 square WebP (~40-90 KB) before uploading
export const MAX_AVATAR_SIZE_MB = 2;
export const MAX_AVATAR_BYTES = MAX_AVATAR_SIZE_MB * 1024 * 1024;
export const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const OUTPUT_DIMENSION = 512;

export type AvatarUploadErrorCode = 'invalid_type' | 'file_too_large' | 'processing_failed' | 'upload_failed';

export interface AvatarUploadResult {
  ok: boolean;
  url?: string;
  errorCode?: AvatarUploadErrorCode;
  errorMessage?: string;
}

export function validateAvatarFile(file: File): AvatarUploadErrorCode | null {
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
    return 'invalid_type';
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return 'file_too_large';
  }
  return null;
}

/**
 * Center-crops any uploaded portrait/landscape photo into a crisp 512x512 square
 * and compresses it to WebP (with JPEG fallback) to keep storage footprint tiny.
 */
async function compressAvatarToSquareBlob(file: File): Promise<{ blob: Blob; ext: 'webp' | 'jpg'; mime: string }> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.floor((bitmap.width - side) / 2);
  const sy = Math.floor((bitmap.height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_DIMENSION;
  canvas.height = OUTPUT_DIMENSION;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas context unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, OUTPUT_DIMENSION, OUTPUT_DIMENSION);
  bitmap.close();

  const tryEncode = (mime: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

  const webpBlob = await tryEncode('image/webp', 0.84);
  if (webpBlob && webpBlob.type === 'image/webp') {
    return { blob: webpBlob, ext: 'webp', mime: 'image/webp' };
  }

  const jpgBlob = await tryEncode('image/jpeg', 0.86);
  if (!jpgBlob) throw new Error('Image compression failed');
  return { blob: jpgBlob, ext: 'jpg', mime: 'image/jpeg' };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read compressed image'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadUserAvatarPhoto(
  file: File,
  userId: string | null
): Promise<AvatarUploadResult> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    return { ok: false, errorCode: validationError };
  }

  let processed: { blob: Blob; ext: 'webp' | 'jpg'; mime: string };
  try {
    processed = await compressAvatarToSquareBlob(file);
  } catch {
    return { ok: false, errorCode: 'processing_failed' };
  }

  // Cloud mode: upload to Supabase Storage `avatars/{userId}/avatar.{ext}`
  if (supabase && userId) {
    const objectPath = `${userId}/avatar.${processed.ext}`;
    const { error } = await supabase.storage
      .from('avatars')
      .upload(objectPath, processed.blob, {
        contentType: processed.mime,
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      return { ok: false, errorCode: 'upload_failed', errorMessage: error.message };
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(objectPath);
    // Append timestamp query param so browser refreshes the updated image immediately
    return { ok: true, url: `${data.publicUrl}?v=${Date.now()}` };
  }

  // Local Demo mode fallback: store compressed data URL locally
  try {
    const dataUrl = await blobToDataUrl(processed.blob);
    return { ok: true, url: dataUrl };
  } catch {
    return { ok: false, errorCode: 'processing_failed' };
  }
}

export async function deleteUserAvatarPhoto(userId: string | null): Promise<void> {
  if (!supabase || !userId) return;
  await supabase.storage
    .from('avatars')
    .remove([`${userId}/avatar.webp`, `${userId}/avatar.jpg`, `${userId}/avatar.png`]);
}
