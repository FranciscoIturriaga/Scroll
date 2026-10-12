import type { Metadata } from "next";
import Link from "next/link";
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
  title: "Scroll",
  description: "A note-taking app.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
      <html
          lang="en"
          className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
      <body className="min-h-screen flex flex-col bg-page text-page-text">
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      </body>
      </html>
  );
}

/**
 * Nav bar at the top of the page.
 * "Scroll" returns to the home page.
 * Log in and Register link to the appropriate pages.
 */
function SiteHeader() {
  return (
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-8 py-6">
        <Link
            href="/"
            className="text-2xl font-bold tracking-tight text-page-text transition-colors hover:text-subtle-text"
        >
          Scroll
        </Link>

        <nav className="flex gap-3">
          <Link href="/login" className="btn-outline">
            Log in
          </Link>
          <Link href="/register" className="btn-outline">
            Register
          </Link>
        </nav>
      </header>
  );
}