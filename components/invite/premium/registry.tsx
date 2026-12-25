import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import type { PremiumProps } from "./types";

/**
 * Templates with a page of their own — composition, materials and art made
 * for that one design, not a recolour of a shared layout. Each is its own
 * chunk. Every other template uses the royal or section layout.
 */
const Pathirikai = dynamic(() => import("./pathirikai/PathirikaiInvitation"));
const Editorial = dynamic(() => import("./editorial/EditorialInvitation"));
// Cinematic photo templates (./cinema): real photographs with motion.
const Party = dynamic(() => import("./cinema/PartyInvitation"));
const Candlelight = dynamic(() => import("./cinema/CandlelightInvitation"));
const Fresh = dynamic(() => import("./cinema/FreshInvitation"));
// Real photos that move in 3D (./living): depth-map parallax.
const LivingTemple = dynamic(() => import("./living/LivingTempleInvitation"));
// Trending, simple and elegant.
const LilacSeal = dynamic(() => import("./lilac/LilacSealInvitation"));
const PastelPalace = dynamic(() => import("./pastel/PastelPalaceInvitation"));
// The Tamil valaikaappu card with baby Murugan, bells and bangles.
const Valaikappu = dynamic(() => import("./valaikappu/ValaikappuInvitation"));
const MaduraiMeenakshi = dynamic(() => import("./meenakshi/MaduraiMeenakshiInvitation"));
const PrintedCard = dynamic(() => import("./printed/PrintedCardInvitation"));
const CinematicFilm = dynamic(() => import("./film/CinematicFilmInvitation"));
// A photo-led scrapbook album with interactive pieces (./album).
const Album = dynamic(() => import("./album/AlbumInvitation"));
// A scroll journey through a painted temple (./journey).
const Journey = dynamic(() => import("./journey/JourneyInvitation"));

/** The page each of these designs uses. */
const PAGES: Record<string, ComponentType<PremiumProps>> = {
  "temple-gopuram": Pathirikai,
  "luxe-editorial": Editorial,
  "birthday-balloon-party": Party,
  "anniversary-wine-roses": Candlelight,
  "baby-shower-balloons": Fresh,
  "pastel-palace": PastelPalace,
  "pastel-palace-baby-shower": PastelPalace,
  "pastel-palace-birthday": PastelPalace,
  "pastel-palace-valentine": PastelPalace,
  "velum-mayilum-valaikappu": Valaikappu,
  "mangala-thirumanam": Valaikappu,
  "pudhumanai-puguvizha": Valaikappu,
  "kannan-valaikaappu": Valaikappu,
  "kerala-kalyanam": Valaikappu,
  "minnu-kettu": Valaikappu,
  "mylanchi-nikah": Valaikappu,
  "kerala-gruhapravesham": Valaikappu,
  "noolukettu": Valaikappu,
  "choroonu": Valaikappu,
  "madurai-meenakshi": MaduraiMeenakshi,
  "meenakshi-nichayathartham": MaduraiMeenakshi,
  "cinematic-film": CinematicFilm,
  "cinematic-film-anniversary": CinematicFilm,
  "cinematic-film-birthday": CinematicFilm,
  "cinematic-film-launch": CinematicFilm,
  "cinematic-film-proposal": CinematicFilm,
  "cinematic-film-housewarming": CinematicFilm,
  "kalyanam-rituals": PrintedCard,
  "kerala-sadya": PrintedCard,
  "manjal-pathirikai": PrintedCard,
  "maroon-pathirikai": PrintedCard,
  "kerala-sumuhurtham": PrintedCard,
  "emerald-nikah": PrintedCard,
  "ivory-nikah": PrintedCard,
  "ivory-holy-matrimony": PrintedCard,
  "royal-blue-matrimony": PrintedCard,
  "anand-karaj-ivory": PrintedCard,
  "phulkari-anand-karaj": PrintedCard,
  "jain-namokar-maroon": PrintedCard,
  "jain-kesar-ivory": PrintedCard,
  "nichayathartham-pathirikai": PrintedCard,
  "griha-pravesam-pathirikai": PrintedCard,
  "namakaranam-card": PrintedCard,
  "valaikaappu-card": PrintedCard,
  "shashtiabdapoorthi-card": PrintedCard,
  "first-birthday-card": PrintedCard,
  "house-blessing-card": PrintedCard,
  "corporate-formal-card": PrintedCard,
  "milestone-birthday-card": PrintedCard,
  "letterpress-ivory": PrintedCard,
  "art-deco-noir": PrintedCard,
  "kolam-pathirikai": PrintedCard,
  "paisley-silk-vivah": PrintedCard,
  "jaali-velvet-nikah": PrintedCard,
  "kerala-christian-kasavu": PrintedCard,
  "blush-lace": PrintedCard,
  "telugu-subhalekha": PrintedCard,
  "bengali-alpana": PrintedCard,
  "marathi-paithani": PrintedCard,
  "kerala-muslim-nikah": PrintedCard,
  "lilac-seal": LilacSeal,
  "lilac-seal-engagement": LilacSeal,
  "lilac-seal-anniversary": LilacSeal,
  "lilac-seal-proposal": LilacSeal,
  "lilac-seal-valentine": LilacSeal,
  "living-temple": LivingTemple,
  "photo-story": Album,
  "temple-photo-story": Album,
  "pearl-curtain": Album,
  "temple-journey": Journey,
};

export function hasPremiumLayout(templateId: string): boolean {
  return templateId in PAGES;
}

export default function PremiumInvitation(props: PremiumProps) {
  const Page = PAGES[props.data.templateId];
  return <Page {...props} />;
}
