"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import {
  HandbagIcon,
  InstagramLogoIcon,
  MinusIcon,
  PlusIcon,
  TiktokLogoIcon,
  WhatsappLogoIcon,
  XIcon,
  ArrowUpRightIcon,
} from "@phosphor-icons/react";
import { SOCIALS, naira } from "@/lib/flavours";
import { getLenis, scrollToEl } from "@/lib/smooth";
import { useCart, useUI } from "@/lib/store";
import { BottleIcon, Roll } from "./ui";

/** true only on the client (cart lives in localStorage) */
const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

/* ---------------------------------------------------------------- top nav */
export function TopNav() {
  return (
    <header className="topnav">
      <a href="#top" aria-label="Pomona — home" onClick={(e) => (e.preventDefault(), scrollToEl(0))}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo-main" src="/brand/logo.png" alt="Pomona" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo-light" src="/brand/logo-white.png" alt="" aria-hidden />
      </a>
    </header>
  );
}

/* ------------------------------------------------------------------- dock */

/** Notch outline: rounded top corners, sides slanting outwards, and bottom
 *  corners that flare into the screen edge. One continuous path → no seams. */
function notchPath(w: number, h: number) {
  const s = 16; // outward slant of each side
  const r = 18; // top corner radius
  const f = 18; // bottom flare radius
  const xl = (y: number) => f + s * (1 - y / h);
  const xr = (y: number) => w - f - s * (1 - y / h);
  const H = h + 2; // overshoot the screen edge so no hairline shows
  return [
    `M0 ${H}`,
    `L0 ${h}`,
    `Q${f} ${h} ${xl(h - f)} ${h - f}`,
    `L${xl(r)} ${r}`,
    `Q${f + s} 0 ${f + s + r} 0`,
    `L${w - f - s - r} 0`,
    `Q${w - f - s} 0 ${xr(r)} ${r}`,
    `L${xr(h - f)} ${h - f}`,
    `Q${w - f} ${h} ${w} ${h}`,
    `L${w} ${H}`,
    "Z",
  ].join(" ");
}

export function Dock() {
  const ref = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const { menuOpen, setMenuOpen, setCartOpen, ready, bump } = useUI();
  const mounted = useMounted();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const draw = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      svg.current?.setAttribute("viewBox", `0 0 ${w} ${h + 2}`);
      path.current?.setAttribute("d", notchPath(w, h));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!bump || !badge.current) return;
    gsap.fromTo(badge.current, { scale: 0.4 }, { scale: 1, duration: 0.7, ease: "back.out(3)" });
  }, [bump]);

  return (
    <nav ref={ref} className={`dock ${ready ? "" : "is-hidden"} ${menuOpen ? "is-open" : ""}`} aria-label="Main">
      <svg ref={svg} className="dock__shape" aria-hidden preserveAspectRatio="none">
        <path ref={path} />
      </svg>
      <a className="icon-btn" href={SOCIALS.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
        <InstagramLogoIcon size={21} />
      </a>
      <a className="icon-btn" href={SOCIALS.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok">
        <TiktokLogoIcon size={20} />
      </a>
      <a
        className="icon-btn"
        href={`https://wa.me/${SOCIALS.whatsappNumber}`}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp"
      >
        <WhatsappLogoIcon size={21} />
      </a>
      <span className="dock__sep" />
      <button className="dock__menu" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
        <span className="burger" aria-hidden>
          <i />
          <i />
        </span>
        <Roll>{menuOpen ? "Close" : "Menu"}</Roll>
      </button>
      <span className="dock__sep" />
      <button className="dock__cart" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}>
        <HandbagIcon size={20} />
        <span ref={badge} className="dock__count">
          {mounted ? count : 0}
        </span>
      </button>
    </nav>
  );
}

/* ------------------------------------------------------------------- menu */
const LINKS = [
  { id: "flavours", label: "Flavours" },
  { id: "shop", label: "Shop" },
  { id: "combos", label: "Combos" },
  { id: "reviews", label: "Reviews" },
];

export function Menu() {
  const { menuOpen, setMenuOpen } = useUI();
  useEffect(() => {
    const l = getLenis();
    if (!l) return;
    if (menuOpen) l.stop();
    else if (useUI.getState().ready && !useUI.getState().cartOpen) l.start();
  }, [menuOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setMenuOpen]);

  return (
    <div className={`menu ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
      <ul className="menu__links">
        {LINKS.map((l, i) => (
          <li key={l.id}>
            <a
              href={`#${l.id}`}
              className="display"
              tabIndex={menuOpen ? 0 : -1}
              onClick={(e) => {
                e.preventDefault();
                setMenuOpen(false);
                setTimeout(() => {
                  getLenis()?.start();
                  scrollToEl(`#${l.id}`);
                }, 350);
              }}
            >
              <span className="mask">
                <span style={{ transitionDelay: menuOpen ? `${0.25 + i * 0.07}s` : "0s" }}>
                  {i % 2 ? <em>{l.label}</em> : l.label}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------- cart */
export function Cart() {
  const { cartOpen, setCartOpen } = useUI();
  const { items, setQty, remove } = useCart();
  const mounted = useMounted();
  const list = mounted ? items : [];
  const total = list.reduce((n, i) => n + i.unitPrice * i.qty, 0);
  const count = list.reduce((n, i) => n + i.qty, 0);

  useEffect(() => {
    const l = getLenis();
    if (!l) return;
    if (cartOpen) l.stop();
    else if (useUI.getState().ready && !useUI.getState().menuOpen) l.start();
  }, [cartOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setCartOpen]);

  const checkout = () => {
    const lines = list.map(
      (i) => `• ${i.qty} × ${i.title}${i.kind === "combo" ? ` (${i.subtitle})` : ""} — ${naira(i.unitPrice * i.qty)}`,
    );
    const text = `Hi Pomona! I'd like to order:\n${lines.join("\n")}\n\nTotal: ${naira(total)}`;
    window.open(`https://wa.me/${SOCIALS.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <>
      <div className={`cart-backdrop ${cartOpen ? "is-open" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`cart ${cartOpen ? "is-open" : ""}`} aria-hidden={!cartOpen} aria-label="Cart">
        <div className="cart__head">
          <h2 className="display">
            Your cart<sup>{count}</sup>
          </h2>
          <button className="cart__close" onClick={() => setCartOpen(false)} aria-label="Close cart" tabIndex={cartOpen ? 0 : -1}>
            <XIcon size={18} />
          </button>
        </div>
        {list.length === 0 ? (
          <div className="cart__empty">
            <div>
              <h3 className="display">
                Thirsty<em>?</em>
              </h3>
              <p>Your cart is empty. Four flavours are waiting.</p>
              <button
                className="btn"
                tabIndex={cartOpen ? 0 : -1}
                onClick={() => {
                  setCartOpen(false);
                  setTimeout(() => scrollToEl("#shop"), 300);
                }}
              >
                <Roll>Pick a flavour</Roll>
                <ArrowUpRightIcon size={16} weight="bold" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <ul className="cart__list" data-lenis-prevent>
              {list.map((i) => (
                <li className="cart__item" key={i.key}>
                  <div className="cart__thumbs">
                    {i.flavours.slice(0, 5).map((f, k) => (
                      <BottleIcon key={k} id={f} size={i.flavours.length > 2 ? 52 : 64} />
                    ))}
                  </div>
                  <div>
                    <h3 className="display">{i.title}</h3>
                    <p>{i.subtitle}</p>
                    <div className="qty">
                      <button onClick={() => setQty(i.key, i.qty - 1)} aria-label="Decrease">
                        <MinusIcon size={14} weight="bold" />
                      </button>
                      <span>{i.qty}</span>
                      <button onClick={() => setQty(i.key, i.qty + 1)} aria-label="Increase">
                        <PlusIcon size={14} weight="bold" />
                      </button>
                    </div>
                  </div>
                  <div className="cart__price">
                    {naira(i.unitPrice * i.qty)}
                    <br />
                    <button className="cart__remove" onClick={() => remove(i.key)}>
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="cart__foot">
              <div className="cart__total">
                <span>Subtotal</span>
                <strong>{naira(total)}</strong>
              </div>
              <p className="cart__note">Delivery is confirmed with you on WhatsApp.</p>
              <button className="btn" onClick={checkout} tabIndex={cartOpen ? 0 : -1}>
                <WhatsappLogoIcon size={20} />
                <Roll>Checkout on WhatsApp</Roll>
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------ toast */
export function Toast() {
  const toast = useUI((s) => s.toast);
  return (
    <div role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast is-on">
          <i style={{ background: toast.color }} />
          {toast.text}
        </div>
      )}
    </div>
  );
}
