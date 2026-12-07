import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "DapurKeluarga — Meal Preparation & Anggaran Belanja",
  description:
    "Aplikasi meal preparation keluarga yang simpel, minimalis, dan informatif dengan buku menu dan anggaran belanja.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
