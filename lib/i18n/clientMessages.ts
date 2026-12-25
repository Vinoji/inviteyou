import type { AbstractIntlMessages } from "next-intl";

/**
 * The texts the browser needs, as groups ("festivals"), parts of one
 * ("site.nav") or the same part of every entry ("templates.*.name"). All of
 * them are ~360 KB in English and ~720 KB in Tamil, which old phones would
 * have to download, parse and hydrate with each page. Server components
 * read any text directly; only client components need theirs sent.
 *
 * CLIENT_BASE goes with every page (layout): what the header, search, help,
 * settings and offer bar read. A page with client components of its own
 * wraps them in <PageMessages> with the groups they read. A client component
 * that reads something not sent to it shows its key, not text — add it here
 * when adding one.
 */
export const CLIENT_BASE = [
  "common",
  ...["brand", "home", "mainNav", "nav", "navCollections", "openMenu", "closeMenu"].map((key) => `site.${key}`),
  ...["backHome", "backDesigns", "gate", "help", "music", "search"].map((key) => `site.${key}`),
  "landing.offer",
  "festivals",
  "categories",
  "templates.*.name",
  "settings",
  "themeToggle",
  "languageSwitcher",
  "errorBoundary",
];
/** Designs that play their openings (TemplateShowcase, TemplateGallery). */
export const SHOWCASE_EXTRA = ["landing", "invite", "premium"];
export const EDITOR_EXTRA = ["editor", "templates", ...SHOWCASE_EXTRA];
export const HOST_EXTRA = ["rsvpsPage", "host", "invite.share"];
/** The couple's own tools on their public invitation. */
export const OWNER_EXTRA = ["invite.ownerBar", "invite.welcomeBanner", "invite.card", "invite.video"];

type Texts = Record<string, AbstractIntlMessages>;

export function pickMessages(messages: AbstractIntlMessages, paths: string[]): AbstractIntlMessages {
  const picked: Texts = {};
  for (const path of paths) copy(messages as Texts, picked, path.split("."));
  return picked;
}

function copy(from: Texts, to: Texts, [key, ...rest]: string[]) {
  for (const k of key === "*" ? Object.keys(from) : [key]) {
    if (rest.length) copy(from[k] as Texts, (to[k] = { ...to[k] }) as Texts, rest);
    else to[k] = from[k];
  }
}
