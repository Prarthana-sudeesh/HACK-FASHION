"use client";
// Browser image helpers: resize to a JPEG data URL (≤ 4 MB for Clothsy), and
// read pixels for on-device colour detection and lighting checks.

import { dominantColour, lightingCheck, rgbToHex } from "./colors";

export const MAX_SIDE = 1600;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read that image. Use a JPEG or PNG."));
    img.src = src;
  });
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Couldn't read that file."));
    r.readAsDataURL(file);
  });
}

/** Resize (max 1600 px), strip metadata and re-encode as JPEG. */
export async function prepareImage(src: File | string, maxSide = MAX_SIDE, quality = 0.88): Promise<string> {
  if (src instanceof File && !/^image\/(jpeg|png|webp)$/.test(src.type)) throw new Error("Please choose a JPEG or PNG image.");
  if (src instanceof File && src.size > 20 * 1024 * 1024) throw new Error("That image is too large (max 20 MB before resizing).");
  const url = src instanceof File ? await fileToDataUrl(src) : src;
  const img = await loadImage(url);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  let out = canvas.toDataURL("image/jpeg", quality);
  // Base64 is ~4/3 of the bytes; keep well under Clothsy's 4 MB limit.
  if (out.length > 5_000_000) out = canvas.toDataURL("image/jpeg", 0.7);
  return out;
}

async function pixels(src: string, side = 96): Promise<Uint8ClampedArray> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  const scale = side / Math.max(img.width, img.height);
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return new Uint8ClampedArray();
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

export async function detectColour(src: string): Promise<string> {
  return dominantColour(await pixels(src));
}

/** Up to `n` main colours, most common first (ignores light backgrounds). */
export async function detectPalette(src: string, n = 4): Promise<string[]> {
  const px = await pixels(src, 120);
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    if (r > 225 && g > 220 && b > 210) continue;
    const key = `${r >> 6}-${g >> 6}-${b >> 6}`;
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
    buckets.set(key, e);
  }
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, n)
    .map((e) => rgbToHex({ r: e.r / e.n, g: e.g / e.n, b: e.b / e.n }));
}

/** Lighting check plus the average colour of the centre of the photo. */
export async function analysePhoto(src: string) {
  const px = await pixels(src, 64);
  const light = lightingCheck(px);
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i + 3 < px.length; i += 4) {
    r += px[i];
    g += px[i + 1];
    b += px[i + 2];
    n++;
  }
  return { ...light, avgHex: n ? rgbToHex({ r: r / n, g: g / n, b: b / n }) : "#808080" };
}

/** A sample /samples/… path or a data URL, as a JPEG data URL ready to send. */
export async function toSendable(src: string): Promise<string> {
  if (src.startsWith("data:image/jpeg")) return src;
  return prepareImage(src);
}

export async function thumbnail(src: string): Promise<string> {
  return prepareImage(src, 360, 0.8);
}

/**
 * Cut one piece out of a photo. `box` is [top, left, bottom, right] as fractions.
 * Adds a little margin and pads to the 6:7 card shape on white, so it sits like
 * the other closet photos.
 */
export async function cropPiece(src: string, box: [number, number, number, number], maxSide = 720): Promise<string> {
  const img = await loadImage(src);
  const [t, l, b, r] = box;
  const padX = (r - l) * 0.08;
  const padY = (b - t) * 0.08;
  const x0 = Math.max(0, (l - padX) * img.width);
  const y0 = Math.max(0, (t - padY) * img.height);
  const x1 = Math.min(img.width, (r + padX) * img.width);
  const y1 = Math.min(img.height, (b + padY) * img.height);
  const w = x1 - x0;
  const h = y1 - y0;
  // Fit into a 6:7 frame.
  const frameW = Math.max(w, (h * 6) / 7);
  const frameH = (frameW * 7) / 6;
  const scale = Math.min(1, maxSide / frameH);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(frameW * scale);
  canvas.height = Math.round(frameH * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser can't process images.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const dw = w * scale;
  const dh = h * scale;
  ctx.drawImage(img, x0, y0, w, h, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  return canvas.toDataURL("image/jpeg", 0.88);
}
