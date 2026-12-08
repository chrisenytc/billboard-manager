import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  needsPasswordUpgrade,
  passwordsMatch,
} from "@/lib/password";

describe("passwords", () => {
  it("stores a salted scrypt hash", () => {
    const first = hashPassword("admin");
    const second = hashPassword("admin");

    expect(first.startsWith("scrypt$")).toBe(true);
    expect(first).not.toBe(second);
    expect(needsPasswordUpgrade(first)).toBe(false);
    expect(passwordsMatch("admin", first)).toBe(true);
    expect(passwordsMatch("other", first)).toBe(false);
  });

  it("still accepts the previous unsalted sha256 hash", () => {
    const legacy = createHash("sha256").update("admin", "utf8").digest("hex");

    expect(needsPasswordUpgrade(legacy)).toBe(true);
    expect(passwordsMatch("admin", legacy)).toBe(true);
    expect(passwordsMatch("other", legacy)).toBe(false);
    expect(passwordsMatch("admin", "not-a-hash")).toBe(false);
    expect(passwordsMatch("admin", "scrypt$only")).toBe(false);
  });
});
