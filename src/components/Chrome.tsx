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
  XLogoIcon,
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
export function Dock() {
  const ref = useRef<HTMLElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const { menuOpen, setMenuOpen, setCartOpen, ready, bump } = useUI();
  const mounted = useMounted();

  // tuck into the bottom edge while scrolling down, peek back out on scroll up / idle
  useEffect(() => {
    let idle: ReturnType<typeof setTimeout>;
    const tick = () => {
      const l = getLenis();
      const el = ref.current;
      if (!l || !el) return;
      if (l.direction === 1 && l.velocity > 4 && l.scroll > 200 && !useUI.getState().menuOpen) {
        el.classList.add("is-tucked");
        clearTimeout(idle);
        idle = setTimeout(() => el.classList.remove("is-tucked"), 700);
      } else if (l.direction === -1) el.classList.remove("is-tucked");
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      clearTimeout(idle);
    };
  }, []);

  useEffect(() => {
    if (!bump || !badge.current) return;
    gsap.fromTo(badge.current, { scale: 0.4 }, { scale: 1, duration: 0.7, ease: "back.out(3)" });
  }, [bump]);

  return (
    <nav ref={ref} className={`dock ${ready ? "" : "is-hidden"} ${menuOpen ? "is-open" : ""}`} aria-label="Main">
      <a className="icon-btn" href={SOCIALS.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
        <InstagramLogoIcon size={21} weight="fill" />
      </a>
      <a className="icon-btn" href={SOCIALS.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok">
        <TiktokLogoIcon size={20} weight="fill" />
      </a>
      <a
        className="icon-btn"
        href={`https://wa.me/${SOCIALS.whatsappNumber}`}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp"
      >
        <WhatsappLogoIcon size={21} weight="fill" />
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
        <HandbagIcon size={19} weight="fill" />
        <span ref={badge} className="dock__count">
          {mounted ? count : 0}
        </span>
      </button>
    </nav>
  );
}

/* ------------------------------------------------------------------- menu */
const LINKS = [
  { id: "flavours", label: "Flavours", em: "the" },
  { id: "shop", label: "Shop", em: "the" },
  { id: "combos", label: "Combos", em: "the" },
  { id: "contact", label: "Contact", em: "" },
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
              <small>0{i + 1}</small>
              <span className="mask">
                <span style={{ transitionDelay: menuOpen ? `${0.25 + i * 0.07}s` : "0s" }}>
                  {i % 2 ? <em>{l.label}</em> : l.label}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="menu__foot">
        <span>Fresh-pressed · 350ml</span>
        <span style={{ display: "flex", gap: 16 }}>
          <a href={SOCIALS.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={SOCIALS.tiktok} target="_blank" rel="noreferrer">TikTok</a>
          <a href={SOCIALS.x} target="_blank" rel="noreferrer" aria-label="X">
            <XLogoIcon size={16} weight="fill" />
          </a>
        </span>
      </div>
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
            <XIcon size={18} weight="bold" />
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
                <WhatsappLogoIcon size={20} weight="fill" />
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

/* ----------------------------------------------------------------- cursor */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(pointer: coarse)").matches) return;
    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const cur = { ...pos };
    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      const t = e.target as HTMLElement;
      el.classList.toggle("is-hover", !!t.closest("a, button, [data-cursor]"));
    };
    const tick = (_: number, dt: number) => {
      const k = 1 - Math.exp(-0.018 * dt);
      cur.x += (pos.x - cur.x) * k;
      cur.y += (pos.y - cur.y) * k;
      el.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.ticker.remove(tick);
    };
  }, []);
  return <div className="cursor" ref={ref} aria-hidden />;
}

