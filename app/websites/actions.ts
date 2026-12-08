"use server";

import { revalidatePath } from "next/cache";
import {
  insertWebsite,
  removeWebsite,
  updateWebsiteRecord,
} from "@/db/websites";
import { deleteImageObject, StorageError } from "@/lib/storage";
import {
  normalizeWebsiteDomain,
  type WebsiteFieldErrors,
  websiteFieldErrors,
} from "@/lib/website-form";

export type WebsiteFormState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
  fieldErrors?: WebsiteFieldErrors;
};

export type DeleteWebsiteState = {
  ok: boolean;
  noticeId?: string;
  error?: string;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateWebsite(formData: FormData) {
  const name = readText(formData, "name");
  const domain = normalizeWebsiteDomain(readText(formData, "domain"));

  return {
    name,
    domain,
    fieldErrors: websiteFieldErrors({ name, domain }),
  };
}

function formNotice(
  state: Omit<WebsiteFormState, "noticeId">,
): WebsiteFormState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function deleteNotice(
  state: Omit<DeleteWebsiteState, "noticeId">,
): DeleteWebsiteState {
  return { ...state, noticeId: crypto.randomUUID() };
}

function refreshWebsiteViews() {
  revalidatePath("/websites");
  revalidatePath("/");
}

export async function createWebsite(
  _state: WebsiteFormState,
  formData: FormData,
): Promise<WebsiteFormState> {
  const { name, domain, fieldErrors } = validateWebsite(formData);

  if (fieldErrors.name || fieldErrors.domain) {
    return formNotice({ ok: false, fieldErrors });
  }

  await insertWebsite({ name, domain });
  refreshWebsiteViews();

  return formNotice({ ok: true });
}

export async function updateWebsite(
  _state: WebsiteFormState,
  formData: FormData,
): Promise<WebsiteFormState> {
  const id = readText(formData, "id");
  const { name, domain, fieldErrors } = validateWebsite(formData);

  if (!uuidPattern.test(id)) {
    return formNotice({
      ok: false,
      error: "This website no longer exists.",
      fieldErrors,
    });
  }

  if (fieldErrors.name || fieldErrors.domain) {
    return formNotice({ ok: false, fieldErrors });
  }

  const updated = await updateWebsiteRecord(id, { name, domain });

  if (!updated) {
    return formNotice({ ok: false, error: "This website no longer exists." });
  }

  refreshWebsiteViews();

  return formNotice({ ok: true });
}

export async function deleteWebsite(
  _state: DeleteWebsiteState,
  formData: FormData,
): Promise<DeleteWebsiteState> {
  const id = readText(formData, "id");

  if (!uuidPattern.test(id)) {
    return deleteNotice({
      ok: false,
      error: "This website no longer exists.",
    });
  }

  const result = await removeWebsite(id);

  if (!result.ok) {
    return deleteNotice({ ok: false, error: result.error });
  }

  for (const imageUrl of result.billboardImageUrls) {
    try {
      await deleteImageObject(imageUrl);
    } catch (error) {
      return deleteNotice({
        ok: false,
        error:
          error instanceof StorageError
            ? error.message
            : "Could not remove the stored file.",
      });
    }
  }

  refreshWebsiteViews();

  return deleteNotice({ ok: true });
}
