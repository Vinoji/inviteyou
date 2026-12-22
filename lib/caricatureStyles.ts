/**
 * The caricature postcard's designs, in the order the page shows them. Names
 * are in messages (caricature.styles.<id>); what each one looks like, for the
 * image tool, is in lib/caricaturePrompt.ts. A design appears on the page
 * once its sample is in public/caricature/<id>.webp.
 */
export const CARICATURE_STYLES = [
  "matchbox",
  "gopuram",
  "motorcycle",
  "auto",
  "cinema",
  "oonjal",
  "bullock-cart",
  "beach",
  "toy-train",
  "chettinad",
  "tanjore",
  "comic",
  "cricket",
  "coffee",
  "houseboat",
  "boarding-pass",
  "techies",
  "reception",
  "church",
  "nikah",
] as const;

export type CaricatureStyle = (typeof CARICATURE_STYLES)[number];

/** "My own idea": the couple's reference picture and words instead of a design. */
export const CUSTOM_STYLE = "custom";
