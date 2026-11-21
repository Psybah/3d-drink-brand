import type { FlavourId } from "./flavours";

export interface Review {
  quote: string;
  name: string;
  flavour: FlavourId;
  /** fruit cut-outs (public/fruit) shown on the card; swap for a customer photo via `photo` */
  fruits: [string, string];
  photo?: string;
}

/**
 * PLACEHOLDER reviews — replace with real customers (quote + photo, with their consent)
 * before launch. Current photos are stand-ins from Wikimedia Commons; see PHOTO_CREDITS.
 */
export const REVIEWS: Review[] = [
  { quote: "Refreshing red tastes like a cold glass of sunshine.", name: "Kemi", flavour: "red", fruits: ["watermelon-1", "beet-1"], photo: "/reviews/r1.webp" },
  { quote: "Tangy blend at 7am is my whole personality now.", name: "Ada", flavour: "tangy", fruits: ["cucumber-2", "orange-1"], photo: "/reviews/r4.webp" },
  { quote: "I bought one Liquid bliss. Then I bought the Box.", name: "Tobi", flavour: "bliss", fruits: ["banana-1", "pineapple-1"], photo: "/reviews/r2.webp" },
  { quote: "Finally, a juice that tastes like the actual fruit.", name: "Femi", flavour: "tropical", fruits: ["carrot-1", "pineapple-2"], photo: "/reviews/r5.webp" },
  { quote: "The Duo is my Friday reward. Non-negotiable.", name: "Zainab", flavour: "tangy", fruits: ["tangerine-2", "cucumber-1"], photo: "/reviews/r3.webp" },
];

/** Required attribution for the stand-in photos (CC BY / CC BY-SA, cropped). */
export const PHOTO_CREDITS = [
  { by: "Dorieo", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Mujer_joven_bebiendo_un_zumo.jpg" },
  { by: "Teemah 24", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Nigerian_man_drinking_the_coconut_water.jpg" },
  { by: "Novis-Healthcare", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Ornamin_Thermo_Mug_Woman_drinking_juice-headshot-insitu.jpg" },
  { by: "Mr2KM", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:A_ivorian_woman_drinking.JPG" },
  { by: "Shixart1985", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Woman_enjoying_a_refreshing_drink_while_working_at_home_in_a_cozy_indoor_setting_during_the_afternoon.jpg" },
];
