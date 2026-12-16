import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexo — Eaglercraft Launcher",
  description: "Your browser, your blocky worlds. Browse and launch community Eaglercraft builds, with offline-ready support.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Nexo" },
  applicationName: "Nexo Launcher",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
