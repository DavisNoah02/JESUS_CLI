import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://jesus.io"),
  title: { default: "jesuschrist — Scripture in your terminal", template: "%s · jesuschrist" },
  description: "A fast, keyboard-first Bible CLI and terminal interface for Node.js developers.",
  keywords: ["Bible CLI", "Node.js", "Scripture", "KJV", "terminal Bible"],
  alternates: { canonical: "https://jesus.io" },
  openGraph: { title: "jesuschrist — Scripture in your terminal", description: "Read, search, and navigate Scripture from your terminal.", url: "https://jesus.io", siteName: "jesuschrist", type: "website" },
  twitter: { card: "summary_large_image", title: "jesuschrist — Scripture in your terminal", description: "A fast, keyboard-first Bible CLI for Node.js developers." },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#303034",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "jesuschrist",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "macOS, Linux, Windows",
    softwareVersion: "0.1.1",
    url: "https://jesus.io",
    downloadUrl: "https://www.npmjs.com/package/jesuschrist",
  };

  return <html lang="en" data-theme="dark" suppressHydrationWarning><body>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} /></body></html>;
}
