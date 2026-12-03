import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/brand";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** Browser tab and home-screen icon (the favicon.ico stays as the fallback). */
export default function Icon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG, not a page
      <img src={logoDataUri("#0e0e0e")} width={512} height={512} alt="" />
    ),
    size,
  );
}
