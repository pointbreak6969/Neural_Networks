import type { Metadata } from "next";
import localFont from "next/font/local";
import "katex/dist/katex.min.css";
import "./globals.css";

const lexend = localFont({
  src: "./fonts/lexend.woff2",
  weight: "300 800",
  variable: "--font-lexend",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Neural Lab: learn neural networks step by step",
  description:
    "A guided course for beginners. Short videos explain how a neural network works, then you train one yourself, one button at a time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${lexend.variable}`}>
      <body className="bg-[var(--bg-canvas)] font-sans text-[var(--text-primary)] antialiased selection:bg-[#58C4DD]/25 selection:text-white">
        {children}
      </body>
    </html>
  );
}
