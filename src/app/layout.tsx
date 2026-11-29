import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";

import { HydrationMarker } from "@/components/hydration-marker";
import { TimeZoneCookie } from "@/components/time-zone-cookie";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const poppins = Poppins({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: { default: "DoneDone", template: "%s · DoneDone" },
  description: "Our household, organized.",
  applicationName: "DoneDone",
  appleWebApp: { capable: true, title: "DoneDone", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-CA" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <Toaster position="top-center" />
        <HydrationMarker />
        <TimeZoneCookie />
      </body>
    </html>
  );
}
