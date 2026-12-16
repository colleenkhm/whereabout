"use client";

import { authClient } from "./auth";

// Center-cropped JPEG at a fixed size, so uploads stay small whatever the phone shoots.
export async function croppedJpeg(file: File, width: number, height: number): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(bitmap.width / width, bitmap.height / height);
    const sw = width * scale;
    const sh = height * scale;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, width, height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  } catch {
    return null;
  }
}

// Whole photo, long side at most maxSide. Steps quality down to fit maxBytes (the bucket limit).
export async function fittedJpeg(file: File, maxSide: number, maxBytes: number): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    for (const quality of [0.85, 0.75, 0.6]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= maxBytes) return blob;
    }
    return null;
  } catch {
    return null;
  }
}

// Signed URLs for several objects in one call; missing ones are left out.
export async function signedUrls(bucket: string, paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await authClient().storage.from(bucket).createSignedUrls(paths, 60 * 60);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const d of data) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

// Signed URL for a private-bucket object; null on failure.
export async function signedUrl(bucket: string, path: string): Promise<string | null> {
  const { data, error } = await authClient().storage.from(bucket).createSignedUrl(path, 60 * 60);
  return error || !data ? null : data.signedUrl;
}
