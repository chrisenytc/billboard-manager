/**
 * Billboard form and status rules.
 *
 * `created` to `active` only. `active` to `paused` or `completed`.
 * `paused` to `active` or `completed`. `completed` cannot move. Editing
 * and removal are allowed only for `created`, and editing is also allowed
 * for `paused`. The database functions repeat these checks.
 */
import { type BillboardStatus, billboardStatuses } from "@/db/schema";

export const billboardNameMaxLength = 80;
export const billboardLocationMaxLength = 120;
export const billboardRefIdMaxLength = 80;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const billboardStatusLabel: Record<BillboardStatus, string> = {
  created: "Created",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
};

export const billboardStatusAction: Record<BillboardStatus, string> = {
  created: "Created",
  active: "Activate",
  paused: "Pause",
  completed: "Complete",
};

const statusMoves: Record<BillboardStatus, readonly BillboardStatus[]> = {
  created: ["active"],
  active: ["paused", "completed"],
  paused: ["active", "completed"],
  completed: [],
};

export type BillboardFieldErrors = {
  name?: string;
  location?: string;
  refId?: string;
  websiteId?: string;
  imageId?: string;
};

export function isBillboardStatus(value: string): value is BillboardStatus {
  return (billboardStatuses as readonly string[]).includes(value);
}

/**
 * Statuses a board is allowed to move to from `status`.
 *
 * @param status - Current status.
 */
export function nextBillboardStatuses(status: BillboardStatus) {
  return statusMoves[status];
}

export function canEditBillboard(status: BillboardStatus) {
  return status === "created" || status === "paused";
}

export function canRemoveBillboard(status: BillboardStatus) {
  return status === "created";
}

export function editBlockedMessage(status: BillboardStatus) {
  if (status === "completed") {
    return "A completed billboard cannot be changed.";
  }

  return "A billboard can only be edited while it is created or paused.";
}

export function removeBlockedMessage(status: BillboardStatus) {
  if (status === "completed") {
    return "A completed billboard cannot be removed.";
  }

  return "A billboard can only be removed while its status is created.";
}

export function statusChangeError(
  current: BillboardStatus,
  next: BillboardStatus,
) {
  if (current === "completed") {
    return "A completed billboard cannot be changed.";
  }

  if (current === "created") {
    return "A created billboard can only be activated.";
  }

  if (current === "active") {
    return "An active billboard can only be paused or completed.";
  }

  if (current === "paused") {
    return "A paused billboard can only be activated or completed.";
  }

  return `${billboardStatusLabel[current]} cannot move to ${billboardStatusLabel[next].toLowerCase()}.`;
}

export function billboardFieldErrors(input: {
  name: string;
  location: string;
  refId: string;
  websiteId: string;
  imageId: string;
}): BillboardFieldErrors {
  const name = input.name.trim();
  const location = input.location.trim();
  const refId = input.refId.trim();
  const fieldErrors: BillboardFieldErrors = {};

  if (name.length === 0) {
    fieldErrors.name = "Enter a name.";
  } else if (name.length > billboardNameMaxLength) {
    fieldErrors.name = "Use 80 characters or fewer.";
  }

  if (location.length === 0) {
    fieldErrors.location = "Enter a location.";
  } else if (location.length > billboardLocationMaxLength) {
    fieldErrors.location = "Use 120 characters or fewer.";
  }

  if (refId.length === 0) {
    fieldErrors.refId = "Enter a reference ID.";
  } else if (refId.length > billboardRefIdMaxLength) {
    fieldErrors.refId = "Use 80 characters or fewer.";
  }

  if (!uuidPattern.test(input.websiteId)) {
    fieldErrors.websiteId = "Choose a website.";
  }

  if (!uuidPattern.test(input.imageId)) {
    fieldErrors.imageId = "Choose an image.";
  }

  return fieldErrors;
}

export function billboardFormMessage(fieldErrors: BillboardFieldErrors) {
  const messages = [
    fieldErrors.name,
    fieldErrors.location,
    fieldErrors.refId,
    fieldErrors.websiteId,
    fieldErrors.imageId,
  ].filter((message): message is string => Boolean(message));

  if (messages.length > 1) {
    return "Enter a name, location, and reference ID, and choose a website and an image.";
  }

  return messages[0] ?? "Check the form and try again.";
}
