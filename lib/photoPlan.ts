import { getTemplateConfig, isPalaceLayout } from "./templates";
import { withDefaultSections, type InvitationData } from "./types";

/**
 * Where each uploaded photo appears, per design — so the editor can label
 * every photo ("Top of the page", "Beside your story", "Gallery") and
 * suggest the shape that fits. Must follow the routing in
 * components/invite/InvitationView.tsx and each layout's use of data.photos.
 */
export type PhotoRole = "hero" | "magazineCover" | "portrait" | "story" | "letter" | "feature" | "scene" | "gallery";
export type PhotoShape = "original" | "square" | "portrait" | "landscape";

export const MAX_PHOTOS = 6;

/** How many photos this design takes: MAX_PHOTOS, or more for photo-led
 * designs (TemplateConfig.maxPhotos). */
export function maxPhotosFor(templateId: string): number {
  return getTemplateConfig(templateId).maxPhotos ?? MAX_PHOTOS;
}

interface Plan {
  /** Roles of the first photos, in order. */
  lead: PhotoRole[];
  /** Role of every later photo: "gallery" unless given. */
  rest?: PhotoRole;
}

const PREMIUM: Record<string, Plan> = {
  "temple-gopuram": { lead: ["letter"] },
  "luxe-editorial": { lead: ["magazineCover", "feature"] },
  "birthday-balloon-party": { lead: ["story"] },
  "baby-shower-balloons": { lead: ["story"] },
  "anniversary-wine-roses": { lead: [] },
  "living-temple": { lead: [] },
  // The first photo is the cover of the album; the rest fill its parts,
  // some of which stay when the gallery is off.
  "photo-story": { lead: ["hero"], rest: "scene" },
  "temple-photo-story": { lead: ["hero"], rest: "scene" },
  "pearl-curtain": { lead: [], rest: "scene" },
  "temple-journey": { lead: [], rest: "scene" },
  "lilac-seal": { lead: [] },
  "pastel-palace": { lead: [] },
  "madurai-meenakshi": { lead: [] },
  "cinematic-film": { lead: [] },
  "telugu-subhalekha": { lead: [] },
  "bengali-alpana": { lead: [] },
  "marathi-paithani": { lead: [] },
  "kerala-muslim-nikah": { lead: [] },
  "letterpress-ivory": { lead: [] },
  "art-deco-noir": { lead: [] },
  "kolam-pathirikai": { lead: [] },
  "paisley-silk-vivah": { lead: [] },
  "jaali-velvet-nikah": { lead: [] },
  "kerala-christian-kasavu": { lead: [] },
  "blush-lace": { lead: [] },
  "lilac-seal-proposal": { lead: [] },
  "cinematic-film-proposal": { lead: [] },
  "lilac-seal-valentine": { lead: [] },
  "pastel-palace-valentine": { lead: [] },
  "cinematic-film-housewarming": { lead: [] },
  "house-blessing-card": { lead: [] },
  "corporate-formal-card": { lead: [] },
  "milestone-birthday-card": { lead: [] },
  "nichayathartham-pathirikai": { lead: [] },
  "meenakshi-nichayathartham": { lead: [] },
  "lilac-seal-engagement": { lead: [] },
  "griha-pravesam-pathirikai": { lead: [] },
  "namakaranam-card": { lead: [] },
  "valaikaappu-card": { lead: [] },
  "pastel-palace-baby-shower": { lead: [] },
  "velum-mayilum-valaikappu": { lead: [] },
  "mangala-thirumanam": { lead: [] },
  "pudhumanai-puguvizha": { lead: [] },
  "kannan-valaikaappu": { lead: [] },
  "kerala-kalyanam": { lead: [] },
  "minnu-kettu": { lead: [] },
  "mylanchi-nikah": { lead: [] },
  "kerala-gruhapravesham": { lead: [] },
  "noolukettu": { lead: [] },
  "choroonu": { lead: [] },
  "shashtiabdapoorthi-card": { lead: [] },
  "lilac-seal-anniversary": { lead: [] },
  "cinematic-film-anniversary": { lead: [] },
  "first-birthday-card": { lead: [] },
  "pastel-palace-birthday": { lead: [] },
  "cinematic-film-birthday": { lead: [] },
  "cinematic-film-launch": { lead: [] },
  "kalyanam-rituals": { lead: [] },
  "kerala-sadya": { lead: [] },
  "manjal-pathirikai": { lead: [] },
  "maroon-pathirikai": { lead: [] },
  "kerala-sumuhurtham": { lead: [] },
  "emerald-nikah": { lead: [] },
  "ivory-nikah": { lead: [] },
  "ivory-holy-matrimony": { lead: [] },
  "royal-blue-matrimony": { lead: [] },
  "anand-karaj-ivory": { lead: [] },
  "phulkari-anand-karaj": { lead: [] },
  "jain-namokar-maroon": { lead: [] },
  "jain-kesar-ivory": { lead: [] },
};

const SHAPE: Record<PhotoRole, PhotoShape> = {
  hero: "portrait",
  magazineCover: "portrait",
  portrait: "portrait",
  story: "portrait",
  letter: "portrait",
  feature: "landscape",
  scene: "original",
  gallery: "original",
};

function plan(templateId: string): Plan {
  if (PREMIUM[templateId]) return PREMIUM[templateId];
  const tpl = getTemplateConfig(templateId);
  if (isPalaceLayout(tpl.pageLayout)) return { lead: ["portrait", "portrait"] };
  // Garden, chapel and royal layouts put the first photo beside the story;
  // the classic section layout uses it as the full-screen hero.
  if (tpl.pageLayout || tpl.category === "wedding" || tpl.layout) return { lead: ["story"] };
  return { lead: ["hero"] };
}

type Placed = Pick<InvitationData, "templateId" | "story" | "sections">;

const WITH_STORY = new Set<PhotoRole>(["story", "letter", "feature"]);

/** Roles of the first photos, in order. The story's photo moves to the
 * gallery when that section isn't on the page. */
function lead({ templateId, story, sections }: Placed): PhotoRole[] {
  const roles = plan(templateId).lead;
  const layout = getTemplateConfig(templateId).pageLayout;
  // The garden and the chapel show the section for its photo alone.
  const hasStory = Boolean(story?.trim()) || layout === "garden" || layout === "chapel";
  return withDefaultSections(sections).story && hasStory ? roles : roles.filter((r) => !WITH_STORY.has(r));
}

export function photoRole(data: Placed, index: number): PhotoRole {
  return lead(data)[index] ?? plan(data.templateId).rest ?? "gallery";
}

/** The photos no other part of the page shows. */
export function galleryPhotos(data: Placed & Pick<InvitationData, "photos">): string[] {
  return (data.photos ?? []).slice(lead(data).length);
}

/** The crop shape suggested for the photo at this position. */
export function photoShape(data: Placed, index: number): PhotoShape {
  const role = photoRole(data, index);
  // The round story photo of the baby-shower page.
  if (data.templateId === "baby-shower-balloons" && role === "story") return "square";
  return SHAPE[role];
}
