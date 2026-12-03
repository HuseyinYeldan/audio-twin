import type { NextRequest } from "next/server";
import { decryptAvatarToken, renderBlurredGoogleAvatar } from "@/server/avatar";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

/**
 * Serves an irreversibly server-blurred 96×96 WebP copy of a listener's real
 * Google profile picture for locked Closest cards. The `t` parameter is an
 * AES-256-GCM encrypted token so unpaid clients never learn the raw Google URL
 * and cannot use this route as an open proxy.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const token = request.nextUrl.searchParams.get("t");
  const googleUrl = decryptAvatarToken(token);
  if (!googleUrl) {
    return new Response(null, { status: 400, headers: NO_STORE_HEADERS });
  }

  const webp = await renderBlurredGoogleAvatar(googleUrl);
  if (!webp) {
    return new Response(null, { status: 502, headers: NO_STORE_HEADERS });
  }

  return new Response(new Uint8Array(webp), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "CDN-Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
