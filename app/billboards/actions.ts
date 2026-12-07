"use server";

import { revalidatePath } from "next/cache";
import {
  changeBillboardStatus,
  insertBillboard,
  removeBillboard,
  updateBillboardRecord,
} from "@/db/billboards";
import {
  type BillboardFieldErrors,
  billboardFieldErrors,
} from "@/lib/billboard-form";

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

  const result = insertBillboard(fields);

  if (!result.ok) {
    return formNotice({ ok: false, error: result.error });
  }

  refreshBillboardViews();

  return formNotice({ ok: true });
}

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

  const result = updateBillboardRecord(id, fields);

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

  const result = changeBillboardStatus(id, status);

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

  const result = removeBillboard(id);

  if (!result.ok) {
    return result;
  }

  refreshBillboardViews();

  return { ok: true };
}
