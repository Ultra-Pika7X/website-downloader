import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: "Website Downloader - Download Any Website's Files",
  description: "Paste any website URL and instantly download all its files - HTML, CSS, JavaScript, images, fonts, and more. Fast, free, and easy to use.",
  keywords: "website downloader, download website, save website, website files, html downloader",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
