import { describe, expect, it } from "vitest";
import { publicOrigin } from "@/server/auth";

describe("publicOrigin", () => {
  it("uses the visitor's address behind a proxy, not the server's own", () => {
    const request = new Request("http://localhost:10000/auth/callback?code=x", {
      headers: { host: "localhost:10000", "x-forwarded-host": "audio-twins.app", "x-forwarded-proto": "https" },
    });
    expect(publicOrigin(request)).toBe("https://audio-twins.app");
  });

  it("falls back to the request URL without proxy headers", () => {
    expect(publicOrigin(new Request("http://localhost:3000/auth/callback"))).toBe("http://localhost:3000");
  });
});
