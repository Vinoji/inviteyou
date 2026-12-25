---
name: i18n-maintenance
description: Keep messages/en.json and messages/ta.json in sync whenever UI text in this app changes. Use whenever you add, edit, or remove any user-facing string (labels, buttons, headings, placeholders, error messages, aria-labels) anywhere under app/, components/, or lib/ in this project.
---

# Keeping translations current

This app (InviteForYou) ships English + Tamil via `next-intl`. There is
**no English fallback at runtime** — a key missing from `messages/ta.json`
throws in Tamil, and a key missing from `messages/en.json` throws in
English. Every UI change that touches text is an i18n change, not a
follow-up.

## The rule

Any time you add, rename, or remove a hardcoded user-facing string in a
component or route:

1. Add/update the same key in **both** `messages/en.json` and
   `messages/ta.json` — never just one. Match the existing namespace
   structure. Current top-level namespaces: `common`, `site`, `settings`,
   `landing`, `seo`, `seoPages`, `templatesPage`, `aboutPage`, `blog`,
   `searchIndex`, `festivals`, `notFound`, `errorBoundary`, `editor`,
   `storyPresets`, `invite.<component>`, `premium`, `invitePage`,
   `rsvpsPage`, `host`, `notify`, `myInvitations`, `themeToggle`,
   `languageSwitcher`, `categories.<id>`, `templates.<id>`,
   `defaultContent.<templateId>`. List them with
   `node -e "console.log(Object.keys(require('./messages/en.json')))"`.
2. Write a **real Tamil translation** in `messages/ta.json` — not the
   English text left in place, not a placeholder, not a machine-literal
   transliteration. Match the tone of neighboring Tamil strings already in
   that file (conversational, warm, matches the wedding-invitation domain).
3. Preserve ICU interpolation placeholders exactly (`{name}`, `{n}`,
   `{count}`, `{color}`, `{title}`, `{who}`, `{category}`, etc.) — the key
   name inside `{}` must be identical in both files, only the surrounding
   sentence changes per language.
4. If the string needs different grammar per language (e.g. a possessive
   like `{who}'s {category}` doesn't translate literally into Tamil), write
   an entirely different sentence structure in `ta.json` rather than forcing
   English word order — see `common.occasionTitle` for the existing example
   of this.
5. Never write literal `&amp;`, `&middot;`, `&ldquo;`/`&rdquo;` etc. into
   message values — these are HTML entities that only decode inside literal
   JSX text, not inside strings returned by `t()`. Use the actual character
   (`&`, `·`, `"`) directly in the JSON.

## Verify before considering it done

Run this after every message-file edit — it catches missing/mismatched keys
in seconds, which is much faster than finding them via a runtime crash:

```bash
cd /Users/gowtham/Projects/inviteyou && node -e "
const fs = require('fs');
const en = JSON.parse(fs.readFileSync('messages/en.json','utf8'));
const ta = JSON.parse(fs.readFileSync('messages/ta.json','utf8'));
function keys(o, prefix='') {
  let r = [];
  for (const k in o) {
    const p = prefix ? prefix+'.'+k : k;
    if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) r = r.concat(keys(o[k], p));
    else r.push(p);
  }
  return r;
}
const ek = new Set(keys(en)), tk = new Set(keys(ta));
const missingInTa = [...ek].filter(k => !tk.has(k));
const missingInEn = [...tk].filter(k => !ek.has(k));
console.log('missing in ta:', missingInTa);
console.log('missing in en:', missingInEn);
"
```

Both arrays must print empty (`missing in ta: []` / `missing in en: []`)
before the change is done. Also spot-check with `npx tsc --noEmit` — a
component calling `t("someNewKey")` with a typo'd or unregistered key won't
be caught by TypeScript (next-intl's typed messages aren't wired up in this
project), so the array-diff check above is the real safety net. For a
rendered check, `npm run smoke` flags raw message keys on screen in both
languages (see the `run-namma` skill).

## Which messages reach the browser

Server components can read any namespace. Client components only get the
namespaces (or parts of one, like `site.nav`) sent to them, so a new one
used in a client component must also be added there, or it renders its raw
key:

- `lib/i18n/clientMessages.ts` — `CLIENT_BASE` (every page: only what the
  site's header, search, help and offer bar read) plus `SHOWCASE_EXTRA`,
  `EDITOR_EXTRA`, `HOST_EXTRA`, `OWNER_EXTRA` for pages with client
  components of their own, which are wrapped in `<PageMessages groups={…}>`.
- `lib/i18n/contentMessages.ts` — `INVITATION_NAMESPACES`: what the
  invitation renders with. The invitation has its own content language
  (`ContentLocale`), separate from the site's UI language, so these load
  per invitation, and `defaultContent` is narrowed to one template's seed
  (`TemplateConfig.seed` lets a template share another's sample).

## Where new locales' data-driven content lives

Two kinds of text live in these files beyond simple UI labels:

- `categories.<id>.*` and `templates.<id>.*` — the non-text config (ids,
  colors, `singlePerson`/`showCountdown` flags) lives in `lib/categories.ts`
  / `lib/templates.ts`; only the display strings live in the message files.
  See `lib/i18n/categories.ts` / `lib/i18n/templates.ts` for how they're
  merged back together at render time (`lib/i18n/showcase.ts` builds the
  gallery samples from them).
- `defaultContent.<templateId>.*` — the seed story/FAQ/venue/parent-name
  text shown in a fresh editor session, per template. Non-text seed values
  (dates, times) stay in `lib/defaultContent.ts`. See
  `lib/i18n/defaultContent.ts` for the merge.

If you add a new template or category, you must add entries to **all three**
places (the config file, `messages/en.json`, `messages/ta.json`) — the
config alone will throw a missing-translation error at render time.

## If a third language is ever added

Update `i18n/routing.ts`'s `locales` array, add `messages/<locale>.json`
with every key this skill's verify script would otherwise flag as missing,
and add that locale to the `LANGS` list in `components/site/SettingsMenu.tsx`
and the `languageSwitcher` message namespace. The invitation's content
language is a separate type, `ContentLocale` in `lib/types.ts`, and the
sitemap's hreflang list in `app/sitemap.ts` needs the new locale too.
