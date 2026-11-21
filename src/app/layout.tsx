import type { Metadata, Viewport } from "next";
import { Chewy, Outfit } from "next/font/google";
import "./globals.css";

// bubbly display face
const chewy = Chewy({
  variable: "--font-chewy",
  subsets: ["latin"],
  weight: "400",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pomona — Fresh-pressed juices & smoothies",
  description:
    "Four bold flavours, pressed fresh and bottled in 350ml. Refreshing red, Tropical blend, Tangy blend and Liquid bliss.",
};

export const viewport: Viewport = {
  themeColor: "#5D2570",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${chewy.variable} ${outfit.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
