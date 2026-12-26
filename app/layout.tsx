import type { Metadata, Viewport } from "next";
import "./globals.css";
import {WebLanguageProvider} from "@/lib/coaching/web-language";

export const metadata: Metadata = {
  title: "Undefined Online Coaching",
  description: "Undefined Athletics online coaching platform",
  applicationName: "Undefined Athletics",
  appleWebApp: { capable: true, title: "UA Coaching", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/pwa-192.png", sizes: "192x192", type: "image/png" }], apple: [{ url: "/pwa-192.png", sizes: "192x192", type: "image/png" }] }
};

export const viewport: Viewport = {
  themeColor: "#090b10",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr"><body><WebLanguageProvider>{children}</WebLanguageProvider></body></html>;
}
