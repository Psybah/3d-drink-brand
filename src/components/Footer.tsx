"use client";

import { SOCIALS } from "@/lib/flavours";
import { scrollToEl } from "@/lib/smooth";

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer__row">
        <a href="#top" onClick={(e) => (e.preventDefault(), scrollToEl(0))} aria-label="Back to top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="footer__logo" src="/brand/logo.png" alt="Pomona" />
        </a>
        <nav className="footer__links" aria-label="Social">
          <a href={SOCIALS.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={SOCIALS.tiktok} target="_blank" rel="noreferrer">TikTok</a>
          <a href={`https://wa.me/${SOCIALS.whatsappNumber}`} target="_blank" rel="noreferrer">WhatsApp</a>
        </nav>
      </div>
      <div className="footer__row footer__base">
        <span>© 2026 Pomona</span>
        <span>
          Designed & developed by <a href="#top">Cybersmith</a>
        </span>
      </div>
    </footer>
  );
}
