import { ADSENSE_CLIENT } from "@/lib/constants";

// Tells ad buyers who may sell ads on this site (IAB ads.txt). Without it
// AdSense warns and earns less. f08c47fec0942fa0 is Google's own ID.
export function GET() {
  const publisher = ADSENSE_CLIENT.replace(/^ca-/, "");
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
