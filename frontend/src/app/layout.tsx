import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "react-loading-skeleton/dist/skeleton.css";
import { AgentKerwinChat } from "@/components/chat/AgentKerwinChat";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Providers } from "@/components/Providers";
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
  title: {
    default: "Reneverse — Read Manhwa, Manga & Manhua",
    template: "%s · Reneverse",
  },
  description: "Discover, bookmark, and read manhwa, manga, and manhua with synced reading progress.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
          <Footer />
          <AgentKerwinChat />
        </Providers>
      </body>
    </html>
  );
}
