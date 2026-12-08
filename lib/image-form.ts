export const imageNameMaxLength = 80;
export const imageMaxBytes = 5 * 1024 * 1024;

const imageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export type ImageFieldErrors = {
  name?: string;
  file?: string;
};

export function imageNameError(name: string) {
  const trimmed = name.trim();

  if (trimmed.length === 0) return "Enter a name.";
  if (trimmed.length > imageNameMaxLength) return "Use 80 characters or fewer.";

  return undefined;
}

export function imageFileError(
  file: { type: string; size: number; name?: string } | null,
) {
  if (!file || file.size === 0) return "Choose an image.";
  if (file.size > imageMaxBytes) return "Use an image under 5 MB.";

  if (file.type) {
    if (!imageTypes.has(file.type)) return "Use a JPEG, PNG, WebP, or GIF.";
    return undefined;
  }

  if (!/\.(jpe?g|png|webp|gif)$/i.test(file.name ?? "")) {
    return "Use a JPEG, PNG, WebP, or GIF.";
  }

  return undefined;
}

export function imageFormMessage(fieldErrors: ImageFieldErrors) {
  if (fieldErrors.name && fieldErrors.file) {
    return "Enter a name and choose an image.";
  }

  return (
    fieldErrors.name ?? fieldErrors.file ?? "Check the form and try again."
  );
}

/**
 * Recognizes JPEG, PNG, GIF, and WebP from magic bytes.
 *
 * This is the type stored and uploaded. The browser content type is only
 * a first filter, so a renamed file still has to match one of these.
 *
 * @param bytes - Start of the uploaded file. The whole file is accepted.
 * @returns The content type and extension, or `null` when the file is not
 * one of those images.
 */
export function sniffImage(bytes: Uint8Array) {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { contentType: "image/jpeg", extension: ".jpg" };
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { contentType: "image/png", extension: ".png" };
  }

  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46
  ) {
    return { contentType: "image/gif", extension: ".gif" };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { contentType: "image/webp", extension: ".webp" };
  }

  return null;
}
