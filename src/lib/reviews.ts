import type { FlavourId } from "./flavours";

export interface Review {
  quote: string;
  name: string;
  flavour: FlavourId;
  /** fruit cut-outs (public/fruit) shown on the card; swap for a customer photo via `photo` */
  fruits: [string, string];
  photo?: string;
}

/** PLACEHOLDER reviews — replace with real customer quotes (and photos) before launch. */
export const REVIEWS: Review[] = [
  { quote: "Refreshing red tastes like a cold glass of sunshine.", name: "Kemi", flavour: "red", fruits: ["watermelon-1", "beet-1"] },
  { quote: "Tangy blend at 7am is my whole personality now.", name: "Ada", flavour: "tangy", fruits: ["cucumber-2", "orange-1"] },
  { quote: "I bought one Liquid bliss. Then I bought the Box.", name: "Tobi", flavour: "bliss", fruits: ["banana-1", "pineapple-1"] },
  { quote: "My kids fight over the Tropical. I hide it now.", name: "Mrs. Bello", flavour: "tropical", fruits: ["carrot-1", "pineapple-2"] },
  { quote: "Finally, a juice that tastes like the actual fruit.", name: "Femi", flavour: "red", fruits: ["beet-1", "watermelon-1"] },
  { quote: "The Duo is my Friday reward. Non-negotiable.", name: "Zainab", flavour: "tangy", fruits: ["tangerine-2", "cucumber-1"] },
];
