import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Icon for "Add to Home Screen" on iPhone. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0e0e0e" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not a page */}
        <img src={logoDataUri()} width={150} height={150} alt="" />
      </div>
    ),
    size,
  );
}
