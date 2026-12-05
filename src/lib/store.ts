"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { FlavourId } from "./flavours";

export interface CartItem {
  key: string;
  kind: "single" | "combo";
  title: string;
  subtitle: string;
  flavours: FlavourId[];
  unitPrice: number;
  qty: number;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty" | "key">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const key = `${item.kind}:${item.title}:${item.flavours.join("+")}`;
          const existing = s.items.find((i) => i.key === key);
          if (existing) {
            return {
              items: s.items.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i)),
            };
          }
          return { items: [...s.items, { ...item, key, qty }] };
        }),
      setQty: (key, qty) =>
        set((s) => ({
          items:
            qty <= 0
              ? s.items.filter((i) => i.key !== key)
              : s.items.map((i) => (i.key === key ? { ...i, qty } : i)),
        })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
    }),
    { name: "zayith-cart" },
  ),
);

interface UIState {
  ready: boolean;
  setReady: (v: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
  shopIndex: number;
  setShopIndex: (i: number) => void;
  comboStep: number;
  setComboStep: (i: number) => void;
  duo: FlavourId[];
  trio: FlavourId[];
  setSlot: (combo: "duo" | "trio", slot: number, id: FlavourId) => void;
  toast: { id: number; text: string; color: string } | null;
  showToast: (text: string, color: string) => void;
  bump: number;
}

export const useUI = create<UIState>()((set) => ({
  ready: false,
  setReady: (ready) => set({ ready }),
  cartOpen: false,
  setCartOpen: (cartOpen) => set({ cartOpen, menuOpen: false }),
  menuOpen: false,
  setMenuOpen: (menuOpen) => set({ menuOpen, cartOpen: false }),
  shopIndex: 0,
  setShopIndex: (shopIndex) => set({ shopIndex }),
  comboStep: 0,
  setComboStep: (comboStep) => set({ comboStep }),
  duo: ["strawberry", "mango"],
  trio: ["vanilla", "strawberry", "berry"],
  setSlot: (combo, slot, id) =>
    set((s) => {
      const next = [...s[combo]];
      next[slot] = id;
      return { [combo]: next } as Partial<UIState>;
    }),
  toast: null,
  showToast: (text, color) =>
    set((s) => ({ toast: { id: Date.now(), text, color }, bump: s.bump + 1 })),
  bump: 0,
}));
