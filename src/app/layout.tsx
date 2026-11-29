import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hojra Restaurant · Pakistani & Afghani Cuisine · Birmingham",
  description:
    "Finest Pakistani and Afghani cuisine situated in the heart of England. Slow-cooked pilaus, charcoal-grilled kebabs and karahi in Hall Green, Birmingham.",
  keywords: ["Afghan restaurant Birmingham", "Pakistani restaurant Birmingham", "hojra restaurant", "halal restaurant Birmingham", "kebabs Birmingham"],
  openGraph: {
    title: "Hojra Restaurant · Pakistani & Afghani Cuisine",
    description: "Finest Pakistani and Afghani cuisine situated in the heart of England.",
    type: "website",
    locale: "en_GB",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F6F4",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Herr+Von+Muellerhoff&family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="preload" as="image" href="/assets/generated/terrain-albedo.jpg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
