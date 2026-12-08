"use server";

import { revalidatePath } from "next/cache";
import {
  billboardSources,
  changeBillboardStatus,
  insertBillboard,
  removeBillboard,
  updateBillboardRecord,
} from "@/db/billboards";
import {
  type BillboardFieldErrors,
  billboardFieldErrors,
} from "@/lib/billboard-form";
import {
  BillboardImageError,
  billboardVisitUrl,
  composeBillboardImage,
} from "@/lib/billboard-image";
import {
  deleteImageObject,
  StorageError,
  uploadImageObject,
} from "@/lib/storage";

export type BillboardFormState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
  fieldErrors?: BillboardFieldErrors;
};

export type BillboardActionState = {
  ok: boolean;
  error?: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function formNotice(
  state: Omit<BillboardFormState, "noticeId">,
): BillboardFormState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function refreshBillboardViews() {
  revalidatePath("/billboards");
  revalidatePath("/");
}

function readBillboardFields(formData: FormData) {
  const name = readText(formData, "name");
  const location = readText(formData, "location");
  const refId = readText(formData, "refId");
  const websiteId = readText(formData, "websiteId");
  const imageId = readText(formData, "imageId");

  return {
    name,
    location,
    refId,
    websiteId,
    imageId,
    fieldErrors: billboardFieldErrors({
      name,
      location,
      refId,
      websiteId,
      imageId,
    }),
  };
}

/**
 * Creates a billboard and composes its QR image.
 *
 * The image is generated only here. If the insert fails, the uploaded
 * object is deleted so storage does not keep an unused PNG.
 *
 * @param _state - Previous form state. Unused.
 * @param formData - Name, location, reference, website, and source image.
 */
export async function createBillboard(
  _state: BillboardFormState,
  formData: FormData,
): Promise<BillboardFormState> {
  const fields = readBillboardFields(formData);

  if (
    fields.fieldErrors.name ||
    fields.fieldErrors.location ||
    fields.fieldErrors.refId ||
    fields.fieldErrors.websiteId ||
    fields.fieldErrors.imageId
  ) {
    return formNotice({ ok: false, fieldErrors: fields.fieldErrors });
  }

  const sources = await billboardSources(fields.websiteId, fields.imageId);

  if (!sources.ok) {
    return formNotice({ ok: false, error: sources.error });
  }

  const id = crypto.randomUUID();
  let billboardImageUrl: string | undefined;

  try {
    const bytes = await composeBillboardImage({
      sourceUrl: sources.imageUrl,
      visitUrl: billboardVisitUrl(sources.domain, id),
    });
    billboardImageUrl = await uploadImageObject({
      bytes,
      contentType: "image/png",
      extension: ".png",
    });
    const result = await insertBillboard({
      id,
      name: fields.name,
      location: fields.location,
      refId: fields.refId,
      websiteId: fields.websiteId,
      imageId: fields.imageId,
      billboardImageUrl,
    });

    if (!result.ok) {
      await deleteImageObject(billboardImageUrl).catch(() => undefined);
      return formNotice({ ok: false, error: result.error });
    }
  } catch (error) {
    if (billboardImageUrl) {
      await deleteImageObject(billboardImageUrl).catch(() => undefined);
    }

    return formNotice({
      ok: false,
      error:
        error instanceof BillboardImageError || error instanceof StorageError
          ? error.message
          : "Could not create the billboard image.",
    });
  }

  refreshBillboardViews();

  return formNotice({ ok: true });
}

/**
 * Updates a `created` or `paused` billboard without regenerating the QR
 * image. Changing the website or source image does not change the code
 * already printed on the board.
 *
 * @param _state - Previous form state. Unused.
 * @param formData - Billboard id and replacement fields.
 */
export async function updateBillboard(
  _state: BillboardFormState,
  formData: FormData,
): Promise<BillboardFormState> {
  const id = readText(formData, "id");
  const fields = readBillboardFields(formData);

  if (!uuidPattern.test(id)) {
    return formNotice({
      ok: false,
      error: "This billboard no longer exists.",
    });
  }

  if (
    fields.fieldErrors.name ||
    fields.fieldErrors.location ||
    fields.fieldErrors.refId ||
    fields.fieldErrors.websiteId ||
    fields.fieldErrors.imageId
  ) {
    return formNotice({ ok: false, fieldErrors: fields.fieldErrors });
  }

  const result = await updateBillboardRecord(id, fields);

  if (!result.ok) {
    return formNotice({ ok: false, error: result.error });
  }

  refreshBillboardViews();

  return formNotice({ ok: true });
}

export async function setBillboardStatus(
  id: string,
  status: string,
): Promise<BillboardActionState> {
  if (!uuidPattern.test(id)) {
    return { ok: false, error: "This billboard no longer exists." };
  }

  const result = await changeBillboardStatus(id, status);

  if (!result.ok) {
    return result;
  }

  refreshBillboardViews();

  return { ok: true };
}

export async function deleteBillboard(
  _state: BillboardActionState,
  formData: FormData,
): Promise<BillboardActionState> {
  const id = readText(formData, "id");

  if (!uuidPattern.test(id)) {
    return { ok: false, error: "This billboard no longer exists." };
  }

  const result = await removeBillboard(id);

  if (!result.ok) {
    return result;
  }

  if (result.billboardImageUrl) {
    try {
      await deleteImageObject(result.billboardImageUrl);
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

  refreshBillboardViews();

  return { ok: true };
}
