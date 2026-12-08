"use server";

import { revalidatePath } from "next/cache";
import { insertImage, removeImageRecord } from "@/db/images";
import {
  type ImageFieldErrors,
  imageFileError,
  imageMaxBytes,
  imageNameError,
  sniffImage,
} from "@/lib/image-form";
import {
  deleteImageObject,
  StorageError,
  uploadImageObject,
} from "@/lib/storage";

export type ImageFormState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
  fieldErrors?: ImageFieldErrors;
};

export type DeleteImageState = {
  ok: boolean;
  error?: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function formNotice(state: Omit<ImageFormState, "noticeId">): ImageFormState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function refreshImageViews() {
  revalidatePath("/images");
  revalidatePath("/");
}

export async function createImage(
  _state: ImageFormState,
  formData: FormData,
): Promise<ImageFormState> {
  const name = readText(formData, "name");
  const uploaded = formData.get("file");
  const file = uploaded instanceof File ? uploaded : null;
  const fieldErrors: ImageFieldErrors = {
    name: imageNameError(name),
    file: imageFileError(
      file ? { type: file.type, size: file.size, name: file.name } : null,
    ),
  };

  if (fieldErrors.name || fieldErrors.file) {
    return formNotice({ ok: false, fieldErrors });
  }

  if (!file || file.size > imageMaxBytes) {
    return formNotice({
      ok: false,
      fieldErrors: { file: "Use an image under 5 MB." },
    });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);

  if (!sniffed) {
    return formNotice({
      ok: false,
      fieldErrors: { file: "Use a JPEG, PNG, WebP, or GIF." },
    });
  }

  let imageUrl: string | undefined;

  try {
    imageUrl = await uploadImageObject({
      bytes,
      contentType: sniffed.contentType,
      extension: sniffed.extension,
    });
    await insertImage({ name, imageUrl });
  } catch (error) {
    if (imageUrl) {
      await deleteImageObject(imageUrl).catch(() => undefined);
    }

    return formNotice({
      ok: false,
      error:
        error instanceof StorageError
          ? error.message
          : "Could not store the image.",
    });
  }

  refreshImageViews();

  return formNotice({ ok: true });
}

export async function deleteImage(
  _state: DeleteImageState,
  formData: FormData,
): Promise<DeleteImageState> {
  const id = readText(formData, "id");

  if (!uuidPattern.test(id)) {
    return { ok: false, error: "This image no longer exists." };
  }

  const result = await removeImageRecord(id);

  if (!result.ok) return { ok: false, error: result.error };

  if (result.imageUrl) {
    try {
      await deleteImageObject(result.imageUrl);
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof StorageError
            ? error.message
            : "Could not remove the stored file.",
      };
    }
  }

  refreshImageViews();

  return { ok: true };
}
