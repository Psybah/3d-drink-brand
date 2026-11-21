"use client";

import { FLAVOUR_BY_ID, type Combo, type Flavour, type FlavourId } from "./flavours";
import { useCart, useUI } from "./store";

export function addFlavour(f: Flavour, qty = 1) {
  useCart.getState().add(
    { kind: "single", title: f.name, subtitle: `${f.ingredients.join(" & ")} · ${f.volume}`, flavours: [f.id], unitPrice: f.price },
    qty,
  );
  useUI.getState().showToast(`${qty > 1 ? `${qty} × ` : ""}${f.name} added`, f.liquid);
}

export function addCombo(c: Combo, flavours: FlavourId[]) {
  useCart.getState().add({
    kind: "combo",
    title: c.name,
    subtitle: flavours.map((id) => FLAVOUR_BY_ID[id].name).join(", "),
    flavours,
    unitPrice: c.price,
  });
  useUI.getState().showToast(`${c.name} added`, "#5D2570");
}
