/**
 * Composes the billboard PNG.
 *
 * The QR payload is the website origin plus `?billboard_id=`. Localhost
 * stays on HTTP. Every other domain uses HTTPS. The code is placed in the
 * largest white square in the source image. This runs only when a
 * billboard is created.
 */
import QRCode from "qrcode";
import sharp from "sharp";
import { readImageObject, StorageError } from "@/lib/storage";

export class BillboardImageError extends Error {}

type WhiteSquare = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Builds the URL encoded in the QR code.
 *
 * @param domain - Stored website domain, without a scheme.
 * @param billboardId - Billboard primary key.
 */
export function billboardVisitUrl(domain: string, billboardId: string) {
  const protocol = domain.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${domain}?billboard_id=${billboardId}`;
}

function isWhite(data: Uint8Array, offset: number, channels: number) {
  const alpha = channels > 3 ? data[offset + 3] : 255;
  const red = data[offset];
  const green = data[offset + 1];
  const blue = data[offset + 2];
  const brightest = Math.max(red, green, blue);
  const dullest = Math.min(red, green, blue);

  return alpha >= 200 && dullest >= 235 && brightest - dullest <= 18;
}

/**
 * Finds the largest near-white rectangle in raw image pixels.
 *
 * Pixels must be almost white and almost gray. A tinted panel is ignored.
 * Returns `null` when no usable square exists.
 *
 * @param data - Raw pixel bytes from sharp.
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param channels - Channel count, including alpha when present.
 */
export function findWhiteSquare(
  data: Uint8Array,
  width: number,
  height: number,
  channels: number,
): WhiteSquare | null {
  const count = width * height;
  const white = new Uint8Array(count);

  for (let index = 0; index < count; index++) {
    if (isWhite(data, index * channels, channels)) white[index] = 1;
  }

  const seen = new Uint8Array(count);
  const minSide = Math.max(24, Math.round(Math.min(width, height) * 0.04));
  let best: (WhiteSquare & { pixels: number }) | null = null;

  for (let start = 0; start < count; start++) {
    if (!white[start] || seen[start]) continue;

    const queue = [start];
    seen[start] = 1;
    let head = 0;
    let pixels = 0;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    while (head < queue.length) {
      const index = queue[head];
      head += 1;
      pixels += 1;
      const x = index % width;
      const y = (index - x) / width;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;

      const neighbors = [
        [index - 1, true],
        [index + 1, true],
        [index - width, false],
        [index + width, false],
      ] as const;

      for (const [next, sameRow] of neighbors) {
        if (next < 0 || next >= count || seen[next] || !white[next]) continue;
        if (sameRow && Math.abs((next % width) - x) !== 1) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }

    const boxWidth = maxX - minX + 1;
    const boxHeight = maxY - minY + 1;
    const shorter = Math.min(boxWidth, boxHeight);
    const ratio = Math.max(boxWidth, boxHeight) / shorter;
    const fill = pixels / (boxWidth * boxHeight);

    if (shorter < minSide || ratio > 1.25 || fill < 0.72) continue;
    if (best && pixels <= best.pixels) continue;

    best = {
      left: minX,
      top: minY,
      width: boxWidth,
      height: boxHeight,
      pixels,
    };
  }

  return best;
}

/**
 * Reads the source image and paints the QR code into its white square.
 *
 * Stored files are read through the S3 endpoint, not the browser URL.
 *
 * The square must leave at least 32 pixels for the code after padding.
 * Call this only from billboard creation.
 *
 * @param input - Public source URL and the visit URL to encode.
 * @returns PNG bytes to upload.
 */
export async function composeBillboardImage(input: {
  sourceUrl: string;
  visitUrl: string;
}) {
  let source: Uint8Array;

  try {
    source = await readImageObject(input.sourceUrl);
  } catch (error) {
    if (error instanceof StorageError) {
      throw new BillboardImageError("Could not read the billboard image.");
    }
    throw error;
  }
  const image = sharp(source).ensureAlpha();
  const { data, info } = await image
    .raw()
    .toBuffer({ resolveWithObject: true });
  const square = findWhiteSquare(data, info.width, info.height, info.channels);

  if (!square) {
    throw new BillboardImageError(
      "This image needs a white square for the QR code.",
    );
  }

  const pad = Math.max(
    4,
    Math.round(Math.min(square.width, square.height) * 0.08),
  );
  const qrSize = Math.min(square.width, square.height) - pad * 2;

  if (qrSize < 32) {
    throw new BillboardImageError(
      "The white square in this image is too small for a QR code.",
    );
  }

  const qr = await QRCode.toBuffer(input.visitUrl, {
    type: "png",
    errorCorrectionLevel: "H",
    margin: 1,
    width: qrSize,
    color: { dark: "#000000", light: "#ffffff" },
  });

  const composed = await sharp(source)
    .composite([
      {
        input: qr,
        left: square.left + Math.round((square.width - qrSize) / 2),
        top: square.top + Math.round((square.height - qrSize) / 2),
      },
    ])
    .png()
    .toBuffer();

  return new Uint8Array(composed);
}
