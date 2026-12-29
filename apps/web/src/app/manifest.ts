import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Purusharth Studio",
    short_name: "Purusharth Studio",
    description: "Private wedding and event photography galleries.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F6F1",
    theme_color: "#8C5851",
    icons: [
      { src: "/studio-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/studio-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
