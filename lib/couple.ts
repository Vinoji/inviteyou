import type { NameOrder } from "./types";
import { PRINTED } from "@/components/invite/premium/printed/designs";
import { SCENE_DESIGNS } from "@/components/invite/premium/valaikappu/scenes";

/** Designs that name the groom first unless the couple chooses otherwise:
 * the printed Tamil, Nikah and Christian cards, the Tamil & Kerala scene
 * cards, the pathirikai and the film title cards. */
export function groomFirstByDefault(templateId: string): boolean {
  return Boolean(PRINTED[templateId]?.groomFirst || SCENE_DESIGNS[templateId] || GROOM_FIRST.has(templateId));
}
/** Other designs drawn groom first: the Tamil pathirikai and the film title cards. */
const GROOM_FIRST = new Set(["temple-gopuram", "cinematic-film", "cinematic-film-proposal", "cinematic-film-anniversary"]);

/**
 * Whose name comes first, everywhere the couple is named together — the
 * opening, the hero, the families, the card, the link preview. The couple
 * chooses it in the editor (InvitationData.nameOrder); without a choice a
 * design keeps its own order (`groomFirstByDefault`, e.g. the Tamil
 * printed cards). Only the order changes: "daughter of" / "son of" and
 * every other bride/groom wording stays with its own side.
 */
export function isGroomFirst(nameOrder: NameOrder | undefined, templateId: string): boolean {
  return nameOrder ? nameOrder === "groom-first" : groomFirstByDefault(templateId);
}

/** The two names (or anything paired by side) in display order. */
export function inOrder<T>(nameOrder: NameOrder | undefined, templateId: string, bride: T, groom: T): [T, T] {
  return isGroomFirst(nameOrder, templateId) ? [groom, bride] : [bride, groom];
}

/** The couple's two names in display order, from an invitation. */
export function orderedNames(data: { brideName?: string; groomName?: string; nameOrder?: NameOrder; templateId?: string }): [string, string] {
  return inOrder(data.nameOrder, data.templateId ?? "", data.brideName ?? "", data.groomName ?? "");
}
