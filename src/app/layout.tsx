import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "AppForge — AI App Generator",
  description:
    "Build fully-functional apps from JSON configuration. Dynamic UI, APIs, database, and workflows — all generated from metadata.",
  keywords: ["app generator", "low-code", "no-code", "JSON config", "dynamic app"],
  openGraph: {
    title: "AppForge — AI App Generator",
    description: "Build apps from JSON configuration in minutes",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
