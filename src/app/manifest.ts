import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NgoIt - AI-Powered Learning Platform",
    short_name: "NgoIt",
    description: "AI-powered learning platform for students",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#D5BDAF",
    orientation: "portrait",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Dashboard",
        url: "/dashboard",
        description: "Go to your learning dashboard",
      },
      {
        name: "Flashcards",
        url: "/dashboard/flashcards",
        description: "Study your flashcards",
      },
    ],
    screenshots: [
      {
        src: "/screenshots/home.jpg",
        sizes: "1280x720",
        type: "image/jpeg",
        label: "Homepage of NgoIt",
      },
      {
        src: "/screenshots/dashboard.jpg",
        sizes: "1280x720",
        type: "image/jpeg",
        label: "Dashboard view",
      },
    ],
    related_applications: [],
    prefer_related_applications: false,
  };
} 