"use client";

// A client boundary on purpose: the public page wraps this in its own
// NextIntlClientProvider set to the invitation's content language, and only
// client components read that nested provider (server components would use
// the page's UI language instead).
import type { CSSProperties } from "react";
import { eventDates } from "@/lib/eventDates";
import { useTranslations } from "next-intl";
import { getFamily } from "@/lib/family";
import {
  withDefaultSections,
  type InvitationData,
  type RsvpEntry,
  type GuestPhoto,
} from "@/lib/types";
import { getThemeClasses } from "./theme";
import { getFontPairing } from "@/lib/fontPairings";
import { getTemplateConfig, isPalaceLayout } from "@/lib/templates";
import { getCategoryMeta, formatOccasionTitle, withEventLabels } from "@/lib/i18n/categories";
import Hero from "./Hero";
import Story from "./Story";
import Family from "./Family";
import Schedule from "./Schedule";
import Gallery from "./Gallery";
import GuestGallery from "./GuestGallery";
import RsvpForm from "./RsvpForm";
import BlessingsWall from "./BlessingsWall";
import AddToCalendar from "./AddToCalendar";
import IntroHost from "./intros/IntroHost";
import AudioToggle from "./AudioToggle";
import ThingsToKnow from "./ThingsToKnow";
import Section from "./motion/Section";
import MotionThemeProvider from "./motion/MotionThemeProvider";
import ScrollScene from "./ScrollScene";
import NameFit from "./NameFit";
import { NameOrderProvider } from "./NameOrderContext";
import { inOrder, isGroomFirst } from "@/lib/couple";
import { inkOn, isRecolor } from "@/lib/color";
import RoyalInvitation from "./royal/RoyalInvitation";
import PremiumInvitation, { hasPremiumLayout } from "./premium/registry";
import GardenInvitation from "./garden/GardenInvitation";
import ChapelInvitation from "./chapel/ChapelInvitation";
import PalaceInvitation from "./palace/PalaceInvitation";
import InviteVideo from "@/components/invite/InviteVideo";

/**
 * Composes every section of an invitation. Shared between the editor's live
 * preview (mode="preview") and the public /invite/[slug] page
 * (mode="public"), so the two are guaranteed to stay visually identical.
 *
 * Section *structure* is the same for every occasion category (wedding,
 * anniversary, valentine, proposal, birthday, house warming) — only the
 * labels change, driven by lib/categories.ts. A category with no second
 * event or no family section just leaves those fields blank in the editor,
 * and Schedule/Family already hide themselves when empty.
 */
/** The invitation, with its names fitted to their lines (NameFit). */
export default function InvitationView(props: Parameters<typeof InvitationBody>[0]) {
  const { data } = props;
  // Text on a box in the couple's own colour, when that isn't the design's.
  const picked = isRecolor(getTemplateConfig(data.templateId).defaultAccent, data.accentColor);
  const onPicked = picked ? ({ "--on-picked": inkOn(data.accentColor) } as CSSProperties) : undefined;
  return (
    <NameOrderProvider value={data.nameOrder}>
      <NameFit names={[data.brideName, data.groomName]} size={data.nameSize ?? 1} style={onPicked}>
        <InvitationBody {...props} />
      </NameFit>
    </NameOrderProvider>
  );
}

function InvitationBody({
  data,
  slug,
  mode,
  rsvpMessages = [],
  guestPhotos = [],
  guestGreeting = "",
}: {
  data: InvitationData;
  slug: string;
  mode: "preview" | "public";
  /** Accepted RSVPs with a message, newest first — public mode only. */
  rsvpMessages?: RsvpEntry[];
  /** Guest-uploaded photos, newest first — public mode only. */
  guestPhotos?: GuestPhoto[];
  /** From a personal link (?to=Ravi & family) — greets that guest. */
  guestGreeting?: string;
}) {
  const t = useTranslations("invite.view");
  const tCommon = useTranslations("common");
  const tCategories = useTranslations("categories");
  const theme = getThemeClasses(data.templateId);
  const font = getFontPairing(data.fontPairing);
  const template = getTemplateConfig(data.templateId);
  const category = withEventLabels(getCategoryMeta(template.category, tCategories, template.id), data);
  // Safe even for docs published before section toggles existed — missing
  // keys default to shown, matching their original always-on behavior.
  const sections = withDefaultSections(data.sections);
  // the couple in their chosen order (lib/couple.ts)
  const [firstName, secondName] = inOrder(
    data.nameOrder,
    data.templateId,
    data.brideName || tCommon("brideFallback"),
    data.groomName || tCommon("groomFallback")
  );
  const [firstRaw, secondRaw] = inOrder(data.nameOrder, data.templateId, data.brideName, data.groomName);
  const coupleLabel = category.singlePerson ? data.brideName || tCommon("friendFallback") : `${firstName} & ${secondName}`;
  const occasionTitle = category.singlePerson
    ? formatOccasionTitle(category, data.brideName, data.groomName, tCommon)
    : formatOccasionTitle(category, firstRaw, secondRaw, tCommon);

  // Premium templates have a page of their own.
  if (hasPremiumLayout(template.id)) {
    return (
      <MotionThemeProvider templateId={data.templateId}>
        <PremiumInvitation
          data={data}
          slug={slug}
          mode={mode}
          category={category}
          occasionTitle={occasionTitle}
          coupleLabel={coupleLabel}
          rsvpMessages={rsvpMessages}
          guestPhotos={guestPhotos}
          guestGreeting={guestGreeting}
        />
      </MotionThemeProvider>
    );
  }

  // A template with its own page (see TemplateConfig.pageLayout).
  if (template.pageLayout) {
    const Page =
      template.pageLayout === "chapel"
        ? ChapelInvitation
        : isPalaceLayout(template.pageLayout)
          ? PalaceInvitation
          : GardenInvitation;
    return (
      <MotionThemeProvider templateId={data.templateId}>
        <Page
          data={data}
          slug={slug}
          mode={mode}
          category={category}
          occasionTitle={occasionTitle}
          coupleLabel={coupleLabel}
          rsvpMessages={rsvpMessages}
          guestPhotos={guestPhotos}
          guestGreeting={guestGreeting}
        />
      </MotionThemeProvider>
    );
  }

  // Wedding templates, and every template with a layout style (any
  // occasion), use the royal layout; other occasions keep the section
  // layout below.
  if (template.category === "wedding" || template.layout) {
    return (
      <MotionThemeProvider templateId={data.templateId}>
        <RoyalInvitation
          data={data}
          slug={slug}
          mode={mode}
          category={category}
          occasionTitle={occasionTitle}
          coupleLabel={coupleLabel}
          rsvpMessages={rsvpMessages}
          guestPhotos={guestPhotos}
          guestGreeting={guestGreeting}
        />
      </MotionThemeProvider>
    );
  }

  return (
    <MotionThemeProvider templateId={data.templateId}>
      <div
        data-invite-root
        // The page is light whatever the guest's phone is set to, so its text is dark.
        className={`relative min-h-full w-full text-neutral-900 ${theme.page}`}
        style={{
          ["--accent" as string]: data.accentColor,
          // The chosen font pairing, for everything that doesn't set its own:
          // body text inherits it, and headings opt in via --inv-heading.
          ["--inv-heading" as string]: font.headingVar,
          fontFamily: font.bodyVar,
        }}
      >
        <IntroHost
          introId={template.intro}
          templateId={data.templateId}
          slug={slug}
          preview={mode === "preview"}
          weddingDate={data.weddingDate}
          brideName={data.brideName}
          groomName={data.groomName}
          singlePerson={category.singlePerson}
          accentColor={data.accentColor}
          fontPairing={data.fontPairing}
          monogram={data.monogram}
          greeting={guestGreeting}
        />
        {mode === "public" && (
          <AudioToggle
            src={data.backgroundMusic || undefined}
            templateId={data.templateId}
            accentColor={data.accentColor}
          />
        )}
        <Hero
          groomName={secondRaw}
          brideName={firstRaw}
          weddingDate={data.weddingDate}
          accentColor={data.accentColor}
          fontPairing={data.fontPairing}
          templateId={data.templateId}
          coverPhoto={data.photos[0]}
        />
        {sections.story && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="story">
            <Section>
              <Story
                story={data.story}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
                title={category.storyTitle}
              />
            </Section>
          </ScrollScene>
        )}
        {category.familyTitle && !category.singlePerson && sections.family && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="family">
            <Section delay={0.03}>
              <Family
                groomFirst={isGroomFirst(data.nameOrder, data.templateId)}
                groomName={data.groomName}
                brideName={data.brideName}
                brideFamily={getFamily(data, "bride")}
                groomFamily={getFamily(data, "groom")}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
                title={category.familyTitle}
              />
            </Section>
          </ScrollScene>
        )}
        {sections.schedule && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="schedule">
            <Section delay={0.06}>
              <Schedule
                ceremonyTime={data.ceremonyTime}
                ceremonyVenue={data.ceremonyVenue}
                receptionTime={data.receptionTime}
                receptionVenue={data.receptionVenue}
                ceremonyDate={eventDates(data).a}
                receptionDate={eventDates(data).b}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
                eventALabel={category.eventALabel}
                eventBLabel={category.eventBLabel || t("defaultReception")}
              >
                <AddToCalendar
                  slug={slug}
                  title={occasionTitle}
                  date={data.weddingDate}
                  events={[
                    { label: category.eventALabel, time: data.ceremonyTime, venue: data.ceremonyVenue, date: eventDates(data).a },
                    ...(category.eventBLabel
                      ? [{ label: category.eventBLabel, time: data.receptionTime, venue: data.receptionVenue, date: eventDates(data).b }]
                      : []),
                  ]}
                />
              </Schedule>
            </Section>
          </ScrollScene>
        )}
        {data.videoUrl && <InviteVideo url={data.videoUrl} accent={data.accentColor} />}
        {sections.gallery && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="gallery">
            <Section delay={0.09}>
              <Gallery
                photos={data.photos}
                accentColor={data.accentColor}
                templateId={data.templateId}
                coupleLabel={coupleLabel}
              />
            </Section>
          </ScrollScene>
        )}
        {sections.guestPhotos && (
          <ScrollScene
            templateId={data.templateId}
            accentColor={data.accentColor}
            kind="guestPhotos"
          >
            <Section delay={0.04}>
              <GuestGallery
                slug={slug}
                photos={guestPhotos}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
                mode={mode}
              />
            </Section>
          </ScrollScene>
        )}
        {sections.faq && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="faq">
            <Section delay={0.07}>
              <ThingsToKnow
                faq={data.faq ?? []}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
              />
            </Section>
          </ScrollScene>
        )}
        {sections.rsvp && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="rsvp">
            <Section delay={0.08}>
              <RsvpForm
                slug={slug}
                accentColor={data.accentColor}
                templateId={data.templateId}
                brideName={data.brideName}
                groomName={data.groomName}
                mode={mode}
                initialName={guestGreeting}
              />
            </Section>
          </ScrollScene>
        )}
        {sections.rsvp && mode === "public" && rsvpMessages.length > 0 && (
          <ScrollScene templateId={data.templateId} accentColor={data.accentColor} kind="blessings">
            <Section delay={0.06}>
              <BlessingsWall
                messages={rsvpMessages}
                accentColor={data.accentColor}
                fontPairing={data.fontPairing}
                templateId={data.templateId}
              />
            </Section>
          </ScrollScene>
        )}

        <footer className="px-6 pb-10 text-center text-xs text-neutral-400">
          {t("madeWith", { couple: coupleLabel })}
        </footer>
      </div>
    </MotionThemeProvider>
  );
}
