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
  { quote: "The strawberry one is gone before it gets cold.", name: "Kemi", flavour: "strawberry", fruits: ["strawberry-1", "raspberry-2"], photo: "/reviews/r1.webp" },
  { quote: "Vanilla at 7am is my whole personality now.", name: "Ada", flavour: "vanilla", fruits: ["vanilla-1", "coconut-3"], photo: "/reviews/r4.webp" },
  { quote: "I bought one Mango. Then I bought the Box.", name: "Tobi", flavour: "mango", fruits: ["mango-8", "mango-1"], photo: "/reviews/r2.webp" },
  { quote: "Smooth, not too sweet, and the kids love it.", name: "Femi", flavour: "berry", fruits: ["blackberry-1", "blueberry-2"], photo: "/reviews/r5.webp" },
  { quote: "The Coconut one is my Friday reward. Non-negotiable.", name: "Zainab", flavour: "coconut", fruits: ["coconut-9", "coconut-2"], photo: "/reviews/r3.webp" },
];

/** Required attribution for the stand-in photos (CC BY / CC BY-SA, cropped). */
export const PHOTO_CREDITS = [
  { by: "Dorieo", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Mujer_joven_bebiendo_un_zumo.jpg" },
  { by: "Teemah 24", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Nigerian_man_drinking_the_coconut_water.jpg" },
  { by: "Novis-Healthcare", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Ornamin_Thermo_Mug_Woman_drinking_juice-headshot-insitu.jpg" },
  { by: "Mr2KM", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:A_ivorian_woman_drinking.JPG" },
  { by: "Shixart1985", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Woman_enjoying_a_refreshing_drink_while_working_at_home_in_a_cozy_indoor_setting_during_the_afternoon.jpg" },
];
