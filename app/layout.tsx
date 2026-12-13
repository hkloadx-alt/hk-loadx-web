
import type { Metadata } from "next";
import type React from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {metadataBase: new URL("https://hkloadx.com"),
  title: "HK LOADX | Transport & Logistics Marketplace",
  description:
    "HK LOADX connects companies, transporters and verified drivers through a trusted transport and logistics network across India.",
  applicationName: "HK LOADX",
  keywords: [
    "HK LOADX",
    "Transport",
    "Logistics",
    "Truck Booking",
    "India Logistics",
    "Transport Marketplace",
  ],
  openGraph: {
    title: "HK LOADX | Transport & Logistics Across India",
    description:
      "Connecting India. Delivering Trust. HK LOADX connects companies, transporters and verified drivers across India.",
    siteName: "HK LOADX",
    type: "website",
    locale: "en_IN",
    images: [
  {
    url: "/hk-loadx-logo.webp",
    width: 1200,
    height: 630,
    alt: "HK LOADX - Connecting India. Delivering Trust.",
  },
],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
