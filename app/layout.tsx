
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

export const metadata: Metadata = {
  metadataBase: new URL("https://www.hkloadx.com"),
  title: {
    default: "Transport & Logistics Services Across India | HK LOADX",
    template: "%s | HK LOADX",
  },
  description:
    "HK LOADX connects businesses with transport partners and drivers for goods transportation, truck booking and logistics coordination across India.",
  applicationName: "HK LOADX",
  verification: {
    google: "8GuRdlAVOKSgNViGYn14_lLAUvV33G660Kqpc1uwFxc",
  },
  keywords: [
    "HK LOADX",
    "Transport Services India",
    "Logistics Services India",
    "Goods Transportation",
    "Truck Booking India",
    "Commercial Vehicle Transport",
    "Transport Coordination",
    "Indian Transport Network",
  ],
  alternates: {
    canonical: "https://www.hkloadx.com/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    title: "HK LOADX | Transport & Logistics Across India",
    description:
      "Connecting India. Delivering Trust. HK LOADX connects businesses with transport partners and drivers across India.",
    url: "https://www.hkloadx.com/",
    siteName: "HK LOADX",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/hk-loadx-banner.webp",
        width: 1672,
        height: 941,
        alt: "HK LOADX Transport and Logistics Network Across India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "HK LOADX | Transport & Logistics Across India",
    description:
      "Goods transportation and logistics coordination across India.",
    images: ["/hk-loadx-banner.webp"],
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
