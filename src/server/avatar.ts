import "server-only";
import { createCipheriv, createDecipheriv, createHmac } from "node:crypto";
import sharp from "sharp";
import { isDemoMode } from "@/lib/env";

const GOOGLE_AVATAR_HOST_RE = /^lh\d+\.googleusercontent\.com$/;
const GOOGLE_REDIRECT_HOST_RE = /^(?:lh\d+\.googleusercontent\.com|[a-z0-9-]+\.gstatic\.com)$/;
const MAX_URL_LENGTH = 2048;
const MAX_TOKEN_LENGTH = 3072;
const MAX_UPSTREAM_BYTES = 512 * 1024;
const FETCH_TIMEOUT_MS = 4000;
const BLUR_SIZE_PX = 96;
const BLUR_SIGMA = 6.5;

const IV_BYTES = 12;
const TAG_BYTES = 16;

function isAllowedHost(hostname: string, pattern: RegExp): boolean {
  return pattern.test(hostname.toLowerCase());
}

/** Validates and normalizes a Google profile photo URL before tokenizing or fetching it. */
export function normalizeGoogleAvatarUrl(raw: string | null | undefined, allowGstatic = false): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password || parsed.port) return null;
  if (!isAllowedHost(parsed.hostname, allowGstatic ? GOOGLE_REDIRECT_HOST_RE : GOOGLE_AVATAR_HOST_RE)) {
    return null;
  }
  return parsed.toString();
}

function getKeys(): { encKey: Buffer; ivKey: Buffer } | null {
  const secret =
    process.env.AVATAR_TOKEN_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    (isDemoMode() || process.env.NODE_ENV === "test" ? "twinfinder-demo-avatar-token-key" : "");
  if (!secret) return null;
  return {
    encKey: createHmac("sha256", secret).update("twinfinder:avatar-blur:v1:enc").digest(),
    ivKey: createHmac("sha256", secret).update("twinfinder:avatar-blur:v1:iv").digest(),
  };
}

/**
 * Deterministically encrypts & authenticates a Google avatar URL with AES-256-GCM.
 * Deterministic per URL so Vercel CDN & browsers cache blurred previews cleanly,
 * while never exposing the raw `googleusercontent.com` URL to unpaid clients.
 */
export function encryptAvatarToken(rawUrl: string | null | undefined): string | null {
  const normalized = normalizeGoogleAvatarUrl(rawUrl);
  if (!normalized) return null;
  const keys = getKeys();
  if (!keys) return null;

  const iv = createHmac("sha256", keys.ivKey).update(normalized).digest().subarray(0, IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", keys.encKey, iv);
  const encrypted = Buffer.concat([cipher.update(normalized, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

/** Decrypts and verifies a blurred-avatar token, re-checking the Google host allowlist. */
export function decryptAvatarToken(token: string | null | undefined): string | null {
  if (!token || token.length > MAX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  const keys = getKeys();
  if (!keys) return null;

  let raw: Buffer;
  try {
    raw = Buffer.from(token, "base64url");
  } catch {
    return null;
  }
  if (raw.length <= IV_BYTES + TAG_BYTES) return null;

  const iv = raw.subarray(0, IV_BYTES);
  const tag = raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = raw.subarray(IV_BYTES + TAG_BYTES);

  try {
    const decipher = createDecipheriv("aes-256-gcm", keys.encKey, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    return normalizeGoogleAvatarUrl(decrypted);
  } catch {
    return null;
  }
}

/** Returns the same-origin blurred preview path (`/api/avatar/blur?t=...`) for a Google avatar URL. */
export function createBlurredAvatarUrl(avatarUrl: string | null | undefined): string | null {
  const token = encryptAvatarToken(avatarUrl);
  return token ? `/api/avatar/blur?t=${token}` : null;
}

async function readBoundedBytes(response: Response, maxBytes: number): Promise<Buffer | null> {
  const contentLength = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) return null;

  if (!response.body) {
    const buf = Buffer.from(await response.arrayBuffer());
    return buf.length > 0 && buf.length <= maxBytes ? buf : null;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return total > 0 ? Buffer.concat(chunks, total) : null;
}

async function fetchGoogleImage(initialUrl: string): Promise<Buffer | null> {
  let currentUrl = normalizeGoogleAvatarUrl(initialUrl);
  if (!currentUrl) return null;

  // Allow at most 1 redirect, strictly within Google's image CDN hosts.
  for (let hop = 0; hop < 2; hop += 1) {
    const response = await fetch(currentUrl, {
      method: "GET",
      redirect: "manual",
      headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,*/*" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) return null;
      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        return null;
      }
      const allowed = normalizeGoogleAvatarUrl(nextUrl, true);
      if (!allowed) return null;
      currentUrl = allowed;
      continue;
    }

    if (!response.ok) return null;
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.startsWith("image/")) return null;
    return readBoundedBytes(response, MAX_UPSTREAM_BYTES);
  }
  return null;
}

/**
 * Fetches a Google profile photo and bakes an irreversible server-side Gaussian
 * blur into a tiny 96×96 WebP so free previews look genuinely real without ever
 * exposing the unblurred image or Google URL to unpaid browsers.
 */
export async function renderBlurredGoogleAvatar(googleUrl: string): Promise<Buffer | null> {
  try {
    const input = await fetchGoogleImage(googleUrl);
    if (!input) return null;
    return await sharp(input, { limitInputPixels: 4_000_000 })
      .rotate()
      .resize(BLUR_SIZE_PX, BLUR_SIZE_PX, { fit: "cover" })
      .blur(BLUR_SIGMA)
      .webp({ quality: 70 })
      .toBuffer();
  } catch {
    return null;
  }
}
