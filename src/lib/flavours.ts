export type FlavourId = "red" | "tropical" | "tangy" | "bliss";

export interface Flavour {
  id: FlavourId;
  name: string;
  /** giant word used behind the bottle */
  word: string;
  ingredients: [string, string];
  description: string;
  price: number;
  volume: string;
  kind: "Juice" | "Smoothie";
  /** liquid colour inside the bottle */
  liquid: string;
  /** soft panel / section background (same hue family as the liquid) */
  bg: string;
  /** deep tone for text on the panel */
  deep: string;
  /** label print ink on the bottle */
  ink: string;
}

export const FLAVOURS: Flavour[] = [
  {
    id: "red",
    name: "Refreshing red",
    word: "Red",
    ingredients: ["Watermelon", "Beetroot"],
    description:
      "Watermelon and beetroot pressed into a deep ruby pour. Earthy, sweet and impossibly bright.",
    price: 2500,
    volume: "350ml",
    kind: "Juice",
    liquid: "#8c1838",
    bg: "#eaa9b3",
    deep: "#4f0c20",
    ink: "#f8e9ec",
  },
  {
    id: "tropical",
    name: "Tropical blend",
    word: "Tropical",
    ingredients: ["Carrot", "Pineapple"],
    description:
      "Sun-ripe pineapple meets crunchy carrot. A golden pour that tastes like the afternoon sun.",
    price: 2500,
    volume: "350ml",
    kind: "Juice",
    liquid: "#e5801f",
    bg: "#f6b97c",
    deep: "#6e2c06",
    ink: "#2b1404",
  },
  {
    id: "tangy",
    name: "Tangy blend",
    word: "Tangy",
    ingredients: ["Cucumber", "Tangerine"],
    description:
      "Cool cucumber and zesty tangerine. A crisp, green wake-up call with a citrus kick.",
    price: 2500,
    volume: "350ml",
    kind: "Juice",
    liquid: "#bfc23a",
    bg: "#d2db7f",
    deep: "#3f4710",
    ink: "#1d2006",
  },
  {
    id: "bliss",
    name: "Liquid bliss",
    word: "Bliss",
    ingredients: ["Banana", "Pineapple"],
    description:
      "Banana and pineapple blended thick and creamy. Our smoothie: slow, silky and spoon-worthy.",
    price: 3200,
    volume: "350ml",
    kind: "Smoothie",
    liquid: "#ece4d3",
    bg: "#cbbbe6",
    deep: "#35195a",
    ink: "#2a2030",
  },
];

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
    price: 4800,
  },
  {
    id: "trio",
    name: "The Trio",
    description: "Three bottles, three moods. Mix and match from the full lineup.",
    price: 7000,
  },
  {
    id: "box",
    name: "The Box",
    description: "Every flavour in the lineup plus an extra Liquid bliss, packed in our signature box.",
    price: 13000,
    fixed: ["red", "tropical", "tangy", "bliss", "bliss"],
  },
];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Site-wide links — swap for the real handles. */
export const SOCIALS = {
  instagram: "https://instagram.com/",
  tiktok: "https://tiktok.com/",
  x: "https://x.com/",
  /** 07014541564 in international format */
  whatsappNumber: "2347014541564",
};

/** WhatsApp link from the dock / menu: an enquiry about buying the site. */
export const WHATSAPP_ENQUIRY = `https://wa.me/${SOCIALS.whatsappNumber}?text=${encodeURIComponent(
  "Hi! I just saw the Pomona juice site you built and I'd love to buy it (or get one like it). Can we talk?",
)}`;
