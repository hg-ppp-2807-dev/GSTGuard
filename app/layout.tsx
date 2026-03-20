// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geist = Inter({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GSTGuard — GST Invoice Compliance, Instantly",
    template: "%s | GSTGuard",
  },
  description:
    "Upload any GST invoice and instantly check ITC eligibility, detect compliance issues, and avoid penalties. Powered by AI extraction + deterministic Indian GST rules.",
  keywords: [
    "GST ITC check",
    "invoice compliance India",
    "CGST Section 17(5)",
    "GSTR-2B matching",
    "GST penalty prevention",
    "input tax credit",
  ],
  authors: [{ name: "GSTGuard" }],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    title: "GSTGuard — GST Invoice Compliance",
    description: "Check GST invoices instantly. Avoid ITC penalties in seconds.",
    siteName: "GSTGuard",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080c14",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Fraunces display font loaded via CSS @import in globals.css */}
      </head>
      <body className="min-h-screen bg-[#080c14] text-slate-100 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
