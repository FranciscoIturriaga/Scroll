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
    title: "Scroll",
    description: "A note-taking app.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html
            lang="en"
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
            suppressHydrationWarning
        >
        <body className="min-h-screen bg-page text-page-text">
        {/*
          If user has already picked a color theme - keep it
          Otherwise, it is chosen by your OS's default scheme.
        */}
        <script
            dangerouslySetInnerHTML={{
                __html: `
      try {
        var saved = localStorage.getItem('theme');
        var root = document.documentElement;
        if (saved === 'light') {
          root.classList.remove('dark');
        } else if (saved === 'dark') {
          root.classList.add('dark');
        } else {
          if (window.matchMedia('(prefers-color-scheme: light)').matches) {
            root.classList.remove('dark');
          } else {
            root.classList.add('dark');
          }
        }
      } catch (e) {}
    `,
            }}
        />
        {children}
        </body>
        </html>
    );
}