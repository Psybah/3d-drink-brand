export type FlavourId = "red" | "tropical" | "tangy" | "bliss";

export type FruitKind =
  | "watermelon"
  | "beet"
  | "carrot"
  | "pineapple"
  | "tangerine"
  | "cucumber"
  | "banana"
  | "leaf";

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
  /** edge glow tints */
  glow: [string, string];
  fruits: FruitKind[];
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
    glow: ["#ff6f8e", "#b3204a"],
    fruits: ["watermelon", "beet", "leaf"],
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
    glow: ["#ffb347", "#f0701d"],
    fruits: ["carrot", "pineapple", "leaf"],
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
    glow: ["#e6f26b", "#ff9b2f"],
    fruits: ["tangerine", "cucumber", "leaf"],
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
    glow: ["#b99cff", "#ffe08a"],
    fruits: ["banana", "pineapple", "leaf"],
  },
];

export const FLAVOUR_BY_ID = Object.fromEntries(FLAVOURS.map((f) => [f.id, f])) as Record<
  FlavourId,
  Flavour
>;

export type ComboId = "duo" | "trio" | "box";

export interface Combo {
  id: ComboId;
  name: string;
  tagline: string;
  description: string;
  /** NOTE: placeholder pricing — confirm with the brand */
  price: number;
  slots: number;
  /** fixed contents (box) — duo/trio are mix & match */
  fixed?: FlavourId[];
}

export const COMBOS: Combo[] = [
  {
    id: "duo",
    name: "The Duo",
    tagline: "Any two, your way",
    description: "Pick two flavours for a perfect pair. Made for sharing, or not.",
    price: 4800,
    slots: 2,
  },
  {
    id: "trio",
    name: "The Trio",
    tagline: "Three's the charm",
    description: "Three bottles, three moods. Mix and match from the full lineup.",
    price: 7000,
    slots: 3,
  },
  {
    id: "box",
    name: "The Box",
    tagline: "All four + a smoothie",
    description: "Every flavour in the lineup plus an extra Liquid bliss, packed in our signature box.",
    price: 13000,
    slots: 5,
    fixed: ["red", "tropical", "tangy", "bliss", "bliss"],
  },
];

export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** Site-wide links — swap for the real handles. */
export const SOCIALS = {
  instagram: "https://instagram.com/",
  tiktok: "https://tiktok.com/",
  x: "https://x.com/",
  whatsappNumber: "2340000000000",
};
