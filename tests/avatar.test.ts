import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/avatar/blur/route";
import {
  createBlurredAvatarUrl,
  decryptAvatarToken,
  encryptAvatarToken,
  normalizeGoogleAvatarUrl,
} from "@/server/avatar";

const SAMPLE_GOOGLE_URL = "https://lh3.googleusercontent.com/a/ACg8ocSamplePhotoToken=s96-c";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("blurred Google avatar tokens", () => {
  it("normalizes and round-trips valid Google avatar URLs deterministically", () => {
    expect(normalizeGoogleAvatarUrl(`  ${SAMPLE_GOOGLE_URL}  `)).toBe(SAMPLE_GOOGLE_URL);
    const tokenA = encryptAvatarToken(SAMPLE_GOOGLE_URL);
    const tokenB = encryptAvatarToken(SAMPLE_GOOGLE_URL);
    expect(tokenA).toBeTruthy();
    expect(tokenA).toBe(tokenB);
    expect(tokenA).not.toContain("googleusercontent");
    expect(tokenA).not.toContain("ACg8ocSamplePhotoToken");
    expect(decryptAvatarToken(tokenA)).toBe(SAMPLE_GOOGLE_URL);

    const previewUrl = createBlurredAvatarUrl(SAMPLE_GOOGLE_URL);
    expect(previewUrl).toBe(`/api/avatar/blur?t=${tokenA}`);
  });

  it("rejects non-Google hosts, insecure URLs, and tampered tokens", () => {
    expect(normalizeGoogleAvatarUrl("http://lh3.googleusercontent.com/a/abc=s96-c")).toBeNull();
    expect(normalizeGoogleAvatarUrl("https://evil.example/a/abc=s96-c")).toBeNull();
    expect(normalizeGoogleAvatarUrl("https://lh3.googleusercontent.com.evil.example/a/abc=s96-c")).toBeNull();
    expect(normalizeGoogleAvatarUrl("https://user:pass@lh3.googleusercontent.com/a/abc=s96-c")).toBeNull();
    expect(normalizeGoogleAvatarUrl("https://lh3.googleusercontent.com:8443/a/abc=s96-c")).toBeNull();
    expect(createBlurredAvatarUrl("https://evil.example/photo.jpg")).toBeNull();

    const valid = encryptAvatarToken(SAMPLE_GOOGLE_URL)!;
    const tampered = `${valid.slice(0, -2)}${valid.endsWith("AA") ? "BB" : "AA"}`;
    expect(decryptAvatarToken(tampered)).toBeNull();
    expect(decryptAvatarToken("not-a-valid-token")).toBeNull();
    expect(decryptAvatarToken("")).toBeNull();
    expect(decryptAvatarToken(null)).toBeNull();
  });
});

describe("GET /api/avatar/blur", () => {
  it("returns 400 no-store for missing or invalid tokens", async () => {
    const missing = await GET(new NextRequest("http://localhost/api/avatar/blur"));
    expect(missing.status).toBe(400);
    expect(missing.headers.get("cache-control")).toContain("no-store");

    const invalid = await GET(new NextRequest("http://localhost/api/avatar/blur?t=bad-token"));
    expect(invalid.status).toBe(400);
  });

  it("fetches, blurs server-side into a 96x96 WebP, and sets CDN cache headers", async () => {
    const samplePng = await sharp({
      create: { width: 96, height: 96, channels: 4, background: { r: 60, g: 120, b: 220, alpha: 1 } },
    })
      .composite([
        {
          input: Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><circle cx="48" cy="48" r="24" fill="#ff5a5f"/></svg>`,
          ),
        },
      ])
      .png()
      .toBuffer();

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new Uint8Array(samplePng), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      }),
    );

    const previewPath = createBlurredAvatarUrl(SAMPLE_GOOGLE_URL)!;
    const res = await GET(new NextRequest(`http://localhost${previewPath}`));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(SAMPLE_GOOGLE_URL);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toContain("s-maxage=604800");
    expect(res.headers.get("cdn-cache-control")).toContain("max-age=604800");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");

    const body = Buffer.from(await res.arrayBuffer());
    const meta = await sharp(body).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(96);
    expect(meta.height).toBe(96);
  });

  it("blocks redirects to non-Google hosts and returns 502 no-store on upstream failure", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 302, headers: { Location: "https://evil.example/ssrf.png" } }),
    );

    const previewPath = createBlurredAvatarUrl(SAMPLE_GOOGLE_URL)!;
    const res = await GET(new NextRequest(`http://localhost${previewPath}`));
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toContain("no-store");
  });
});
