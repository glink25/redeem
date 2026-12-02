import type { Metadata } from "next";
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
  title: "Redeem · 兑换码赠与管理",
  description: "管理 App Store 一次性兑换码，逐条赠与并写回原始 CSV",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <footer className="mx-auto flex w-full max-w-5xl flex-wrap gap-x-4 gap-y-2 px-4 pb-6 text-sm text-gray-500">
          <a className="underline" href="https://www.linkai.work/redeem" target="_blank" rel="noopener">
            了解 Redeem
          </a>
          <a className="underline" href="https://www.linkai.work/" target="_blank" rel="noopener">
            Link AI
          </a>
        </footer>
      </body>
    </html>
  );
}
