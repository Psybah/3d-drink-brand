export type FlavourId = "vanilla" | "strawberry" | "coconut" | "mango" | "berry";

export interface Flavour {
  id: FlavourId;
  name: string;
  /** giant word used behind the bottle */
  word: string;
  /** the two lines printed on the bottle label */
  label: [string, string];
  description: string;
  price: number;
  volume: string;
  kind: string;
  /** drink / bottle colour */
  liquid: string;
  /** soft section background (same hue family as the drink) */
  bg: string;
  /** deep tone for text on the section */
  deep: string;
  /** label print ink on the bottle */
  ink: string;
  /** coloured size band at the foot of the label */
  band: string;
  /** fruit cut-out printed on the label (public/fruit) */
  labelFruit: string;
  /** flecks in the drink (fruit seeds, vanilla bean) */
  speckle?: boolean;
}

export const FLAVOURS: Flavour[] = [
  {
    id: "vanilla",
    name: "Vanilla",
    word: "Vanilla",
    label: ["Vanilla", "yogurt drink"],
    description:
      "Mild, smooth and creamy, with a gentle vanilla note. The one that goes with everything.",
    price: 3200,
    volume: "500ml",
    kind: "Yogurt drink",
    liquid: "#f3e6bf",
    bg: "#f1dc9c",
    deep: "#5a4412",
    ink: "#2a2112",
    band: "#efcf63",
    labelFruit: "vanilla-1",
    speckle: true,
  },
  {
    id: "strawberry",
    name: "Strawberry",
    word: "Strawberry",
    label: ["Strawberry", "yogurt drink"],
    description: "Sweet strawberry folded into creamy yogurt. Bright, fruity and smooth.",
    price: 3200,
    volume: "500ml",
    kind: "Yogurt drink",
    liquid: "#f2abbf",
    bg: "#f6c2d0",
    deep: "#7a1d3d",
    ink: "#2a0f17",
    band: "#d6246f",
    labelFruit: "strawberry-1",
    speckle: true,
  },
  {
    id: "coconut",
    name: "Coconut",
    word: "Coconut",
    label: ["Coconut", "yogurt drink"],
    description: "Creamy coconut with a light, tropical finish. Our newest drink.",
    price: 3200,
    volume: "500ml",
    kind: "Yogurt drink",
    liquid: "#f4efe6",
    bg: "#dcc6a6",
    deep: "#4a3420",
    ink: "#2b2118",
    band: "#b98a5e",
    labelFruit: "coconut-3",
  },
  {
    id: "mango",
    name: "Mango",
    word: "Mango",
    label: ["Mango", "yogurt drink"],
    description: "Ripe mango blended into smooth yogurt. Sunny, rich and refreshing.",
    price: 3200,
    volume: "500ml",
    kind: "Yogurt drink",
    liquid: "#f6b630",
    bg: "#ffd56e",
    deep: "#6b3e00",
    ink: "#2b1a02",
    band: "#f0a516",
    labelFruit: "mango-8",
  },
  {
    id: "berry",
    name: "Mixed berry",
    word: "Berry",
    label: ["Mixed berry", "yogurt drink"],
    description: "Blackberry, blueberry and raspberry in a smooth, tangy-sweet yogurt drink.",
    price: 3200,
    volume: "500ml",
    kind: "Yogurt drink",
    liquid: "#b9a2e4",
    bg: "#c9b6f0",
    deep: "#3a2468",
    ink: "#21143d",
    band: "#6a44c6",
    labelFruit: "blackberry-1",
    speckle: true,
  },
];

/** number of flavours / index of the last one (drives every layout) */
export const FLAVOUR_COUNT = FLAVOURS.length;
export const LAST_FLAVOUR = FLAVOUR_COUNT - 1;

export const FLAVOUR_BY_ID = Object.fromEntries(FLAVOURS.map((f) => [f.id, f])) as Record<
  FlavourId,
  Flavour
>;

type ComboId = "duo" | "trio" | "box";

export interface Combo {
  id: ComboId;
  name: string;
  description: string;
  /** NOTE: placeholder pricing — confirm with the brand */
  price: number;
  /** fixed contents (box) — duo/trio are mix & match */
  fixed?: FlavourId[];
}

export const COMBOS: Combo[] = [
  {
    id: "duo",
    name: "The Duo",
    description: "Pick two flavours for a perfect pair. Made for sharing, or not.",
    price: 6200,
  },
  {
    id: "trio",
    name: "The Trio",
    description: "Three bottles, three moods. Mix and match from the full lineup.",
    price: 9000,
  },
  {
    id: "box",
    name: "The Box",
    description: "One of every flavour in the lineup, packed in our signature box.",
    price: 15000,
    fixed: ["vanilla", "strawberry", "coconut", "mango", "berry"],
  },
];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Zayith's public links (from zayithyogurt.com/contact). */
export const SOCIALS = {
  instagram: "https://www.instagram.com/zayithyogurt/",
  facebook: "https://www.facebook.com/zayithyogurt/",
  x: "https://x.com/zayithyogurt",
  /** 07014541564 in international format */
  whatsappNumber: "2347014541564",
};

/** WhatsApp link from the dock / menu: an enquiry about buying the site. */
export const WHATSAPP_ENQUIRY = `https://wa.me/${SOCIALS.whatsappNumber}?text=${encodeURIComponent(
  "Hi! I just saw the Zayith yogurt site you built and I'd love to buy it (or get one like it). Can we talk?",
)}`;

/** Zayith contact details (from zayithyogurt.com/contact). */
export const CONTACT = {
  address: "4 Mercy Eneli St, off Masha, Surulere, Lagos 101245",
  phones: ["+234 905 863 0862", "+234 913 899 0196"],
  email: "zayithfoods@gmail.com",
  hours: "Mon–Sat 8am–6pm · Sun 8am–4pm",
  /** order line used for WhatsApp checkout — confirm it's WhatsApp-enabled */
  orderWhatsApp: "2349058630862",
};
