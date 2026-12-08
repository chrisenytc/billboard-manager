import { describe, expect, it } from "vitest";
import {
  billboardFieldErrors,
  billboardFormMessage,
  canEditBillboard,
  canRemoveBillboard,
  editBlockedMessage,
  isBillboardStatus,
  nextBillboardStatuses,
  removeBlockedMessage,
  statusChangeError,
} from "@/lib/billboard-form";
import {
  imageFileError,
  imageFormMessage,
  imageNameError,
  sniffImage,
} from "@/lib/image-form";
import { userFieldErrors, userFormMessage } from "@/lib/user-form";
import { visitCountLabel } from "@/lib/visit-count";
import {
  normalizeWebsiteDomain,
  websiteFieldErrors,
  websiteFormMessage,
} from "@/lib/website-form";

describe("visit labels", () => {
  it("pluralizes the count", () => {
    expect(visitCountLabel(1)).toBe("1 visit");
    expect(visitCountLabel(2)).toBe("2 visits");
  });
});

describe("website form", () => {
  it("normalizes a pasted URL to a domain", () => {
    expect(normalizeWebsiteDomain("HTTPS://Example.COM/path")).toBe(
      "example.com",
    );
  });

  it("rejects an empty website", () => {
    const errors = websiteFieldErrors({ name: "", domain: "" });

    expect(errors.name).toBeTruthy();
    expect(errors.domain).toBeTruthy();
    expect(websiteFormMessage(errors)).toMatch(/name and a valid domain/);
  });

  it("accepts a normal domain", () => {
    expect(
      websiteFieldErrors({ name: "Example", domain: "example.com" }),
    ).toEqual({});
  });
});

describe("user form", () => {
  it("requires a password only when creating a user", () => {
    const input = {
      name: "Ada",
      username: "ada",
      password: "",
      role: "USER",
    };

    expect(userFieldErrors(input, "create").password).toBeTruthy();
    expect(userFieldErrors(input, "edit").password).toBeUndefined();
  });

  it("rejects an unknown role and a username with spaces", () => {
    const errors = userFieldErrors(
      {
        name: "Ada",
        username: "ada lovelace",
        password: "secret",
        role: "OWNER",
      },
      "edit",
    );

    expect(errors.username).toBeTruthy();
    expect(errors.role).toBeTruthy();
    expect(userFormMessage(errors)).toMatch(/role/);
  });
});

describe("billboard status", () => {
  it("allows activation from created and blocks removal afterwards", () => {
    expect(nextBillboardStatuses("created")).toEqual(["active"]);
    expect(canEditBillboard("created")).toBe(true);
    expect(canRemoveBillboard("created")).toBe(true);
    expect(canRemoveBillboard("active")).toBe(false);
    expect(statusChangeError("created", "paused")).toMatch(/activated/);
    expect(statusChangeError("active", "created")).toMatch(
      /paused or completed/,
    );
    expect(statusChangeError("paused", "created")).toMatch(
      /activated or completed/,
    );
    expect(statusChangeError("completed", "active")).toMatch(
      /cannot be changed/,
    );
    expect(editBlockedMessage("completed")).toMatch(/completed/);
    expect(removeBlockedMessage("active")).toMatch(/created/);
    expect(isBillboardStatus("active")).toBe(true);
    expect(isBillboardStatus("draft")).toBe(false);
  });

  it("requires every billboard field", () => {
    const errors = billboardFieldErrors({
      name: "",
      location: "",
      refId: "",
      websiteId: "nope",
      imageId: "nope",
    });

    expect(billboardFormMessage(errors)).toMatch(/reference ID/);
    expect(
      billboardFieldErrors({
        name: "Board",
        location: "Main street",
        refId: "100",
        websiteId: "11111111-1111-1111-1111-111111111111",
        imageId: "22222222-2222-2222-2222-222222222222",
      }),
    ).toEqual({});
  });
});

describe("image files", () => {
  it("recognizes a JPEG by its magic bytes", () => {
    expect(sniffImage(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toEqual({
      contentType: "image/jpeg",
      extension: ".jpg",
    });
    expect(sniffImage(Uint8Array.from([0x00, 0x01]))).toBeNull();
  });

  it("rejects an oversized file", () => {
    expect(
      imageFileError({ type: "image/png", size: 6 * 1024 * 1024 }),
    ).toMatch(/5 MB/);
    expect(imageFileError(null)).toMatch(/Choose an image/);
    expect(imageFileError({ type: "text/plain", size: 10 })).toMatch(/JPEG/);
    expect(imageNameError("")).toMatch(/name/);
    expect(
      imageFormMessage({ name: "Enter a name.", file: "Choose an image." }),
    ).toMatch(/name and choose/);
  });

  it("recognizes PNG, GIF, and WebP signatures", () => {
    expect(
      sniffImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])),
    ).toMatchObject({ contentType: "image/png" });
    expect(
      sniffImage(Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])),
    ).toMatchObject({ contentType: "image/gif" });
    expect(
      sniffImage(
        Uint8Array.from([
          0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
        ]),
      ),
    ).toMatchObject({ contentType: "image/webp" });
  });
});
