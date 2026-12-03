import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/constants";
import { logoDataUri } from "@/lib/brand";

export const alt = `${APP_NAME}: find your Wrapped audio twin`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when someone shares the site on WhatsApp, X, iMessage and so on. Built once at deploy. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          background: "radial-gradient(circle at 30% 20%, #2a1a3a 0%, #0e0e0e 55%), #0e0e0e",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not a page */}
        <img src={logoDataUri()} width={168} height={168} alt="" />
        <div style={{ display: "flex", fontSize: 34, color: "#d7f57a" }}>Wrapped says your audio twin is out there.</div>
        <div style={{ display: "flex", fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>
          Let&rsquo;s actually find them.
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#a7a7a7" }}>{`${APP_NAME} · audio-twins.app`}</div>
      </div>
    ),
    size,
  );
}
