@AGENTS.md

# InviteForYou — architecture

Animated digital invitations (weddings and Indian celebrations), English + Tamil, one shareable link per invitation. Live at inviteforyou.in, deployed on Vercel from `main`. Package name is `namma`. Product/business detail (pricing tiers, coupons, festival offers, reviews) lives in [README.md](README.md); feature inventory in [FEATURES.md](FEATURES.md).

## Stack

- Next.js 16 App Router (Turbopack), React 19, TypeScript — read `node_modules/next/dist/docs/` before using Next APIs (see AGENTS.md).
- Tailwind v4 + CSS Modules; framer-motion; three / @react-three/fiber / drei for 3D designs.
- next-intl: English unprefixed, Tamil under `/ta`. Middleware is `proxy.ts` (Next 16 name), config in `i18n/`.
- Firebase: Firestore + Storage. Admin SDK on the server (`lib/firebase-admin.ts`), client SDK only for Storage uploads (`lib/firebase.ts`).
- Razorpay for payments; PostHog + AdSense for analytics/ads; sharp for images; jose for tokens.

## Top-level layout

```
app/[locale]/      Pages (all user-facing routes are locale-scoped)
app/api/           Route handlers — the ONLY place Firestore is written
app/               sitemap.ts, robots.ts, manifest.ts, llms.txt/, ads.txt/, icons, global-error
components/
  invite/          The invitation renderer guests see (also the editor's live preview)
  editor/          Editor form steps, pickers, cropper, checkout/upgrade sheets
  host/            Owner-only tools (guest list page, reminders, reviews)
  landing/         Home page sections, pricing, gallery, ads
  site/            Header, footer, search, menus, site music, structured data
  offers/          Festival offer art and theming
  analytics/       PostHog wiring
lib/               Domain logic and config (see below)
messages/          en.json / ta.json — every UI string; keys must match exactly
i18n/              next-intl routing, request config, navigation helpers
render/            Cloud Run job (Docker) that records an invite into the ₹99 WhatsApp MP4
scripts/           art-manifest (pre dev/build), snap-thumbs, smoke-templates (Playwright)
tests/             Unit tests (node --test, no framework); resolve.mjs loads the app's TypeScript
public/            Template art (public/art/<templateId>/), thumbs, photo + music library
docs/              Art credits, motion prompts, premium 3D notes
firestore.rules    Deny-all (everything goes through the Admin SDK)
storage.rules      Create-only image/audio uploads under invitations/
```

## Pages (`app/[locale]/`)

| Route | Purpose |
|---|---|
| `/` | Landing: hero, template gallery, pricing, real stats, reviews |
| `/invitations/[category]` | Occasion landing pages (SEO) |
| `/templates`, `/sample/[templateId]`, `/demo` | Browse designs, sample invite, all openings |
| `/create/[templateId]` | Editor: stepped form + live preview. `?edit=<slug>&token=…` edits a published invite |
| `/invite/[slug]` | Public invitation, server-rendered from Firestore, `noindex`, dynamic OG image |
| `/invite/[slug]/card` | Downloadable card image (free designs) |
| `/rsvps/[slug]?token=…` | Owner's private guest list + host tools |
| `/my-invitations` | Invitations remembered on this device (`lib/myInvitations.ts`) |
| `/blog`, `/blog/[slug]` | Blog (content in `lib/blog*.ts`) |
| `/admin` | Admin stats (`lib/admin.ts`) |
| `/about`, `/support`, `/privacy`, `/terms`, `/dev/payments` | Static / support / payment test |

## Core data model

Types in `lib/types.ts`: `InvitationData` (everything the editor edits), `InvitationDoc` (stored), `InvitationPrivateMeta` (secrets).

Firestore collections:

- `invitations/{slug}` — public invitation data; `status: "pending_payment" | "published"`.
  - `private/meta` — `editToken`, owner contact, video job state. Never readable by clients.
  - `rsvps/*`, `rsvpContacts/*`, `guestPhotos/*` — guest submissions.
- `payments/{orderId}` — paid orders (coupon, amount, template, `fromFreeCard`).
- `couponUses/{code}` — partner coupon counters.
- `reviews/*` — owner reviews, shown only once `approved: true`.
- `stats/*` — funnel counters; `lib/stats.ts` aggregates and caches for an hour.

Public pages read an invitation through `getPublishedInvitation` (`lib/invitations.ts`, once per request).

Storage: `invitations/<draftId>/…` for photos and music (compressed client-side in `lib/media/`; `/api/media` is a same-origin proxy limited to that folder).

## Templates and rendering

- `lib/templates.ts` — `TEMPLATES: TemplateConfig[]` (~140 designs): id, category, `intro`, layout style, palette, fonts, `free` / `badge: "premium"`. `getTemplateConfig(id)` is the lookup.
- `lib/categories.ts` — occasion categories; they relabel the same fields (e.g. bride/groom → host).
- `components/invite/InvitationView.tsx` is the single entry for rendering an invitation:
  1. `intros/IntroHost` plays the opening from `intros/registry.ts` (envelope, kolam, curtain…).
  2. If `premium/registry.tsx` has a layout for the template (`hasPremiumLayout`), it renders that (meenakshi, pearl, cinema, journey…).
  3. Otherwise the shared sections render (Hero, Schedule, Family, Story, Gallery, RsvpForm, Countdown, ThingsToKnow…) styled by `lib/layoutStyles.ts` / `styles/`.
  - Bespoke whole-page designs: `chapel/`, `garden/`, `palace/`, `royal/` (3D).
- The editor preview uses the same components, so a visual change shows in both.
- Pop-ups that cover the page use `lib/useModal.ts` (focus, Tab, Escape).
- Wording/text helpers: `lib/wording.ts`, `cardWording.ts`, `headings.ts`, `family.ts`, `tamilText.ts`, `couple.ts`.
- Art: `scripts/art-manifest.mjs` writes `lib/artManifest.generated.json` and `lib/thumbs.generated.json`; art slots fall back to drawn art when an image is missing. Re-run `npm run art` after adding images.

## Editor and drafts

- `app/[locale]/create/[templateId]` + `components/editor/`.
- Drafts autosave to localStorage per category (`lib/draftStore.ts`); only fields changed from the template's sample content are stored, so a draft can switch templates within a category.
- Defaults/sample content: `lib/defaultContent.ts`, `seedNames.ts`, `storyPresets.ts`.

## Publish and payment flow

1. `POST /api/draft` — saves the draft as `pending_payment` (Admin SDK).
2. `POST /api/create-order` — Razorpay order; price from `lib/pricing.ts` + `lib/festivals.ts` + `lib/coupons.ts` (validated server-side, never trusted from client).
3. `POST /api/verify-payment` — recomputes Razorpay HMAC, marks published, mints slug (`lib/slug.ts`) and `editToken`. Without a signature it asks Razorpay whether the order was paid: the editor checks its last order this way when it opens and before charging (`lastOrder` in `lib/draftStore.ts`), as phones often reload the page after a UPI payment.
4. `POST /api/razorpay-webhook` — independent second confirmation (same publish path, idempotent).
- Free designs never publish; they produce a card image (`/api/card`, `lib/cardImage.tsx`).
- Expiry (`lib/expiry.ts`): live until 10 days after the event; `restore-order` / `verify-restore` extend it.
- WhatsApp video (`lib/video.ts`): `video/order` → `video/verify` → starts Cloud Run job `invite-video` (`render/`) → progress in `private/meta.video` → `video/status` polled by the owner.
- Shared payment helpers: `lib/razorpay.ts`, `lib/payments.ts`; in the browser `lib/checkout.ts`, whose `confirmPayment` repeats a verify call after a lost connection — so every verify route must stay safe to repeat.

## Auth model

No user accounts. Guests reach an invite by its unguessable slug. Owners hold the secret `editToken` (in edit / guest-list links); every owner-only route calls `requireEditToken` in `lib/ownerAuth.ts` (constant-time compare). `recover-edit-link` re-sends owner links (`lib/ownerLinks.ts`, `lib/notify.ts`). Rate limits are in-memory, per instance (`lib/rateLimit.ts`). Input sanitising: `lib/sanitize.ts` (`cleanInvitation` is the one list of an invitation's fields). Nothing sent to analytics may carry an owner token or a guest's details: `lib/hideTokens.ts`, `components/analytics/Analytics.tsx`, class `ph-no-capture`.

## API routes (`app/api/`)

| Route | Purpose |
|---|---|
| `draft`, `invitation/[slug]` (GET/PUT) | Save draft; load / save owner edits |
| `create-order`, `verify-payment`, `razorpay-webhook`, `coupon` | Publish payment |
| `restore-order`, `verify-restore` | Extend expired invitation |
| `video/order`, `video/verify`, `video/status`, `dev/video` | WhatsApp video |
| `rsvp/[slug]`, `guest-photos/[slug]`, `view/[slug]` | Guest RSVP, guest photo wall, view counter |
| `review`, `recover-edit-link` | Owner review, recover owner links |
| `card`, `og` | Card image, Open Graph images |
| `media` | Same-origin proxy for Storage media |
| `geo/search`, `geo/nearby` | Venue search / nearby places (`lib/geo.ts`, `lib/maps.ts`) |
| `search/[locale]` | Static site-search index (`lib/search.ts`) |
| `admin/stats`, `admin/owner` | Admin dashboard data |

## SEO and i18n

- `lib/seo.ts`, `lib/site.ts` (site URL), `components/site/StructuredData.tsx`, bilingual `sitemap.ts` with hreflang, `llms.txt`.
- Site locale (UI) and content locale (`ContentLocale`, the invitation's own language) are separate.
- Add strings to both `messages/en.json` and `messages/ta.json` (skill: `i18n-maintenance`).
- Client components only get the texts listed in `lib/i18n/clientMessages.ts`: every page the base, a page with client components of its own the groups it passes to `<PageMessages>`.

## Commands

- `npm run dev` / `build` / `start` — art manifest regenerates first.
- `npx tsc --noEmit` — type-check. `npm test` — unit tests. `npm run lint`, `npm run lint:css`. CI runs all four (`.github/workflows/`).
- `npm run smoke -- [base] [ids…|--site]` — Playwright smoke over every design's sample + editor, en/ta, phone width (needs a running server).
- `npm run thumbs` — regenerate gallery thumbnails.
- Env vars: see `.env.example`.

## Project skills (`.claude/skills/`)

- `run-namma` — start the dev server, screenshot pages with `driver.mjs`, run the smoke test.
- `i18n-maintenance` — required whenever user-facing text changes: keep `messages/en.json` / `ta.json` keys in sync and send new namespaces to client components.
