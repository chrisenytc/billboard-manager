import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { signSessionToken } from "@/lib/jwt";
import { isPublicPath, proxy } from "@/proxy";

describe("route protection", () => {
  it("keeps login, health, and visit registration public", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/health")).toBe(true);
    expect(isPublicPath("/billboard/board-1/register")).toBe(true);
    expect(isPublicPath("/users")).toBe(false);
  });

  it("sends anonymous visitors to the sign-in page", () => {
    const response = proxy(new NextRequest("http://localhost:3000/users"));

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login",
    );
  });

  it("lets a valid session open a protected page", () => {
    const token = signSessionToken({
      sub: "user-1",
      name: "Ada",
      username: "ada",
      role: "USER",
    });
    const response = proxy(
      new NextRequest("http://localhost:3000/", {
        headers: { cookie: `billboard_session=${token}` },
      }),
    );

    expect(response.headers.get("location")).toBeNull();
  });

  it("does not bounce a stale session away from login", () => {
    const token = signSessionToken({
      sub: "missing-user",
      name: "Old",
      username: "old",
      role: "ADMIN",
    });
    const response = proxy(
      new NextRequest("http://localhost:3000/login", {
        headers: { cookie: `billboard_session=${token}` },
      }),
    );

    expect(response.headers.get("location")).toBeNull();
  });
});
