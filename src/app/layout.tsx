import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// Cooper (SIL OFL, github.com/indestructible-type/Cooper) — the open-source
// cousin of Gooper. Licensed Gooper files take priority (see globals.css).
const cooper = localFont({
  variable: "--font-cooper",
  display: "swap",
  src: [
    { path: "./fonts/Cooper-ExtraBold.woff2", weight: "800", style: "normal" },
    { path: "./fonts/Cooper-Black.woff2", weight: "900", style: "normal" },
    { path: "./fonts/Cooper-BlackItalic.woff2", weight: "900", style: "italic" },
  ],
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
    <html lang="en" className={`${cooper.variable} ${outfit.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
