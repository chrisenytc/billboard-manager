import { afterEach, describe, expect, it, vi } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/jwt";

const claims = {
  sub: "user-1",
  name: "Ada",
  username: "ada",
  role: "ADMIN" as const,
};

const originalSecret = process.env.AUTH_JWT_SECRET;
const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  process.env.AUTH_JWT_SECRET = originalSecret;
  vi.stubEnv("NODE_ENV", originalNodeEnv ?? "test");
});

describe("session tokens", () => {
  it("round-trips a signed token", () => {
    const token = signSessionToken(claims);

    expect(verifySessionToken(token)).toMatchObject(claims);
  });

  it("rejects a tampered or expired token", () => {
    const token = signSessionToken(claims);
    const [header, body, signature] = token.split(".");

    expect(verifySessionToken(`${header}.${body}.${signature}x`)).toBeNull();
    expect(verifySessionToken("not-a-token")).toBeNull();
    expect(
      verifySessionToken(
        `${Buffer.from("{").toString("base64url")}.${body}.${signature}`,
      ),
    ).toBeNull();

    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 13 * 60 * 60 * 1000);
    expect(verifySessionToken(token)).toBeNull();
    vi.useRealTimers();
  });

  it("requires a long secret in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env.AUTH_JWT_SECRET = "too-short";

    expect(() => signSessionToken(claims)).toThrow(/AUTH_JWT_SECRET/);
  });
});
