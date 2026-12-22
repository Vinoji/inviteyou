import type { CaricatureOrder } from "./caricature";
import { CUSTOM_STYLE, type CaricatureStyle } from "./caricatureStyles";

const SILK =
  "The bride wears a Kanchipuram silk saree with a gold border, jasmine in her hair, jhumkas and bangles. The groom wears a cream silk shirt and a white veshti with a gold border.";

/** What each design looks like: the scene, the clothes and the drawing style. */
export const SCENES: Record<CaricatureStyle, string> = {
  matchbox: `A vintage Sivakasi matchbox label. The couple stand holding hands in front of orange and yellow sun rays, under a mango-leaf and marigold thoranam, both in rose and jasmine garlands. ${SILK} Flat bold colours in vermilion, marigold yellow and teal, thick dark purple outlines, a yellow border.`,
  gopuram: `The couple stand on temple steps with folded hands, a tall colourful South Indian gopuram glowing behind them at sunrise, brass lamps on both sides and flower petals in the air. ${SILK} Warm golden storybook illustration.`,
  motorcycle: `The couple ride a classic vintage motorcycle decorated with marigold garlands down a road lined with coconut trees, tin cans and a "Just Married" board trailing behind. ${SILK} Both wear helmets with flowers tied on. Lively cartoon in teal, orange and cream.`,
  auto: `The couple lean out of a yellow auto-rickshaw covered in flowers and paper streamers on a busy, cheerful Chennai street, waving at the viewer. ${SILK} Bright pop-art cartoon with bold outlines.`,
  cinema: `A hand-painted 1980s Tamil cinema hoarding. The groom strikes a hero pose in sunglasses, the bride beside him with a dramatic smile, light rays, painted brush strokes and small film-reel details around them. ${SILK} Rich reds, blues and yellows. No real actors and no real film titles.`,
  oonjal: `The couple sit together on a carved wooden oonjal (wedding swing) hung with jasmine and marigold strings on a tiled veranda with brass lamps and a kolam on the floor. ${SILK} Soft, warm watercolour in rose, green and gold.`,
  "bullock-cart": `The couple ride a decorated village bullock cart through green paddy fields, the bulls' horns painted and hung with bells, palm trees and a small temple far behind. ${SILK} Cheerful storybook illustration in fresh greens and yellows.`,
  beach: `The couple walk barefoot along a beach at sunset, holding hands, with a sundal cart, kites and a lighthouse behind them. The bride wears a light coral saree, the groom a white linen shirt and rolled-up trousers. Dreamy pastel illustration in peach, coral and blue.`,
  "toy-train": `The couple lean out of the window of a small blue mountain toy train curving through misty tea gardens, waving, with flowers tied along the carriage. ${SILK} Vintage travel poster in teal, green and cream.`,
  chettinad: `The couple stand in the carved teak doorway of a grand Chettinad mansion, with patterned Athangudi floor tiles, polished pillars and brass lamps. ${SILK} Elegant detailed illustration in teak brown, mustard and deep green.`,
  tanjore: `A Thanjavur painting. The couple sit side by side under an ornate gold arch with peacocks at each side, embossed gold-foil jewellery and gem-like dots. ${SILK} Deep red, green and rich gold, with a traditional decorated border. The couple are shown as themselves, not as gods.`,
  comic: `A comic-book cover. The couple are original superheroes in capes made of silk-saree and veshti fabric, back to back in a proud pose above a city skyline, with halftone dots, a starburst and speed lines. No existing superhero, logo or costume.`,
  cricket: `The couple stand in the middle of a floodlit cricket stadium, the groom with a bat on his shoulder, the bride tossing a ball, confetti falling and the scoreboard behind them left blank. Both wear matching plain blue and yellow jerseys with flower garlands, no team names or logos. Energetic sports-poster cartoon.`,
  coffee: `The couple share filter coffee in brass tumblers at a cosy roadside tea stall, steam rising into a heart shape, with banana bunches, glass biscuit jars and a small radio around them. ${SILK} Cosy retro illustration in coffee brown, cream and red.`,
  houseboat: `The couple stand at the front of a flower-decorated Kerala houseboat on calm backwaters, with coconut palms, water lilies and small birds around them. The bride wears a cream and gold kasavu saree, the groom a cream shirt and kasavu mundu. Peaceful illustration in green, gold and cream.`,
  "boarding-pass": `The card is a playful airline boarding pass. The couple stand with suitcases and passports beside a small cartoon plane trailing hearts, with a tear-off stub, a dotted flight path and stamp marks around them. Both wear smart travel clothes with flower garlands. Clean modern flat design in sky blue, white and coral. No real airline names.`,
  techies: `The couple sit back to back on office chairs with laptops, heart icons, code brackets and coffee cups floating around them, ID cards around their necks. The bride wears a kurta and jeans, the groom a checked shirt, both with small flower garlands. Clean modern flat design in purple, mint and white. No company logos.`,
  reception: `The couple stand on a glamorous reception stage with fairy lights, tall flower arrangements, soft spotlights and falling petals. The bride wears a sparkling wine-red lehenga, the groom a black bandhgala suit. Elegant illustration in burgundy, blush and gold.`,
  church: `The couple stand under a white flower arch outside a church with stained-glass windows, doves flying and petals falling. The bride wears a white gown with a veil and holds a bouquet, the groom a dark suit with a flower on his lapel. Soft romantic watercolour in white, sage green and blush.`,
  nikah: `The couple sit side by side beneath an ornate Mughal arch with hanging lanterns, a crescent moon and fresh flower curtains. The bride wears an emerald and gold sharara with a dupatta over her hair, the groom an ivory sherwani and cap. Elegant illustration in emerald, ivory and gold, with no religious writing.`,
};

const RULES = `- Portrait card, 3:4 shape, high resolution, artwork filling the whole card.
- Caricature style: big heads, small bodies, bright eyes and happy smiles. Kind and flattering, never mocking. Not photorealistic.
- Exactly two people, both adults, with natural hands and five fingers on each.
- Leave clear space for the text so it never covers their faces. Spell every word exactly as given and add no other words, logos or watermark.`;

const card = (people: string, scene: string, text: string) =>
  `Create a finished wedding invitation card.\n\nPeople:\n${people}\n\nDesign:\n${scene}\n\nText on the card (large, neat and easy to read):\n${text}\n\nRules:\n${RULES}`;

/** For a design's sample picture on the site: an invented couple. */
export function samplePrompt(style: CaricatureStyle) {
  return card(
    "An invented Indian bride and groom in their late twenties, not based on any real person. Warm brown skin, friendly faces.",
    SCENES[style],
    "Meera & Karthik\nare getting married!\nSunday, 24 January 2027\nSri Lakshmi Mahal, Madurai"
  );
}

/** For a paid order: attach the couple's photos (and reference picture) with it. */
export function orderPrompt(o: Pick<CaricatureOrder, "style" | "names" | "date" | "venue" | "notes" | "reference">) {
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${o.date}T00:00:00Z`));
  const own = o.reference
    ? "Follow the look, colours and layout of the attached reference picture, but do not copy any person, name or logo in it."
    : "Follow the couple's request below.";
  return (
    card(
      "The couple in the attached photo. Keep each person clearly recognisable: same face shape, eyes, nose, smile, hairstyle, facial hair and glasses. Keep their real skin tones; do not lighten or slim them.",
      o.style === CUSTOM_STYLE ? own : `${SCENES[o.style as CaricatureStyle]}${o.reference ? ` ${own}` : ""}`,
      `${o.names}\nare getting married!\n${date}\n${o.venue}`
    ) + (o.notes ? `\n\nThe couple's request (follow it where it differs from the design):\n${o.notes}` : "")
  );
}
