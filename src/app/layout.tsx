import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// Cooper (SIL OFL, github.com/indestructible-type/Cooper), the open-source cousin
// of Gooper. Medium for most headings, Black for the hero + giant flavour words.
// Licensed Gooper files take priority when present (see globals.css).
const cooper = localFont({
  variable: "--font-cooper",
  display: "swap",
  src: [
    { path: "./fonts/Cooper-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Cooper-MediumItalic.woff2", weight: "500", style: "italic" },
    { path: "./fonts/Cooper-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Cooper-Black.woff2", weight: "900", style: "normal" },
    { path: "./fonts/Cooper-BlackItalic.woff2", weight: "900", style: "italic" },
  ],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Zayith Yogurt Drinks — Smooth, creamy, made fresh in Lagos",
  description:
    "Zayith yogurt drinks in five flavours: Vanilla, Strawberry, Coconut, Mango and Mixed berry. Real dairy, no artificial flavours, made fresh in Lagos.",
};

export const viewport: Viewport = {
  themeColor: "#2f4a17",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${cooper.variable} ${outfit.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
