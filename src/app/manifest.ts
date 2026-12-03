import type { MetadataRoute } from "next";
import { APP_NAME, SITE_DESCRIPTION } from "@/lib/constants";

/** Lets phones add the site to the home screen with the right name, icon and colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_NAME}: find your Wrapped audio twin`,
    short_name: APP_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#0e0e0e",
    theme_color: "#0e0e0e",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
