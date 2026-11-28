import type { MetadataRoute } from "next";

// Installable to the home screen only; there is no service worker or offline mode in V1.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sổ chi tiêu",
    short_name: "Chi tiêu",
    description: "Ghi lại thu chi cá nhân, xem tổng kết tháng và theo dõi ngân sách.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "vi",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
