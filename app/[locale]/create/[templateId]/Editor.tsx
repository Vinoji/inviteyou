"use client";

import { isGroomFirst, orderedNames } from "@/lib/couple";
import { rememberInvitation } from "@/lib/myInvitations";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  BookHeart,
  CalendarCheck,
  Camera,
  HelpCircle,
  Images,
  Landmark,
  MapPin,
  Monitor,
  Music,
  Palette,
  Plane,
  Eye,
  PenLine,
  RotateCcw,
  Download,
  X,
  Smartphone,
  Sparkles,
  ArrowRight,
  Type,
  Video,
  Tablet,
  UsersRound,
} from "lucide-react";
import {
  NextIntlClientProvider,
  createTranslator,
  useLocale,
  useTimeZone,
  useTranslations,
  type AbstractIntlMessages,
} from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { MAX_AUDIO_INPUT, compressAudio } from "@/lib/media/compressAudio";
import { compressPhoto } from "@/lib/media/compressImage";
import { viaSite } from "@/lib/media/viaSite";
import { maxPhotosFor, photoShape, type PhotoShape } from "@/lib/photoPlan";
import { getTemplateMeta, getTemplatesByCategory } from "@/lib/i18n/templates";
import { TEMPLATE_STYLE_KEYS, changedFields, clearDraft, loadDraft, saveDraft } from "@/lib/draftStore";
import { getCategoryMeta } from "@/lib/i18n/categories";
import { getDefaultInvitationData } from "@/lib/i18n/defaultContent";
import { SITE } from "@/lib/site";
import { isDateAllowed, todayIso } from "@/lib/dates";
import { OWNER_PHONE_KEY } from "@/components/invite/WelcomeBanner";
import {
  EMPTY_MONOGRAM,
  MAX_EVENTS,
  ALBUM_PARTS,
  EMPTY_TRAVEL,
  NAME_SIZE_MAX,
  NAME_SIZE_MIN,
  type ContentLocale,
  type FamilySide,
  type InvitationData,
  type ExtraEvent,
  type VenueInfo,
} from "@/lib/types";
import type { NearbySuggestion as NearbyResult } from "@/lib/geo";
import { getFamily, legacyParentsLine } from "@/lib/family";
import { STORY_PRESETS } from "@/lib/storyPresets";
import { followNames } from "@/lib/seedNames";
import { parseYouTube } from "@/lib/youtube";
import { devPriceEnabled, isFreeTemplate, templateListPriceInr, templatePriceInr } from "@/lib/pricing";
import { autoCoupon, payableInr } from "@/lib/coupons";
import { waPhone } from "@/lib/share";
import { savedRef } from "@/lib/referral";
import CheckoutSheet from "@/components/editor/CheckoutSheet";
import UpgradeSheet from "@/components/editor/UpgradeSheet";
import OfferCountdown from "@/components/landing/OfferCountdown";
import { EVENTS_HEADING, INVITE_LINE, getTemplateConfig, isPalaceLayout } from "@/lib/templates";
import { CARD_WORDING_KEYS, CARD_WORDING_MAX, type CardWordingKey } from "@/lib/cardWording";
import { PRINTED } from "@/components/invite/premium/printed/designs";
import { firstGrapheme, resolveMonogram, scriptLang } from "@/lib/monogram";
import InvitationView from "@/components/invite/InvitationView";
import PreviewWatermark from "@/components/editor/PreviewWatermark";
import InspectGuard from "@/components/invite/InspectGuard";
import { FormSection, Field, inputClass, SectionToggle } from "@/components/editor/FormFields";
import SectionHeadingsEditor, { type HeadingDefaults } from "@/components/editor/SectionHeadingsEditor";
import WordingPanel from "@/components/editor/WordingPanel";
import { applyWording, createRecorder, messageAt, recordReads } from "@/lib/wording";
import { SECTION_HEADINGS } from "@/lib/headings";
import { worldOf } from "@/components/invite/palace/world";
import { StepNav, StepHeader, StepFooter, type EditorStep } from "@/components/editor/StepNav";
import {
  ColorPicker,
  FontPicker,
  LanguagePicker,
  TemplatePicker,
  type DesignOption,
} from "@/components/editor/DesignPickers";
import ExtraCard from "@/components/editor/ExtraCard";
import EventFields from "@/components/editor/EventFields";
import FaqFields from "@/components/editor/FaqFields";
import VenueSearch, { type VenueHit } from "@/components/editor/VenueSearch";
import NearbyFill, { type NearbyState } from "@/components/editor/NearbyFill";
import PublishOverlay, { type PublishPhase } from "@/components/editor/PublishOverlay";
import { pinUrl } from "@/lib/maps";
import { forceFullMotion, primeFullMotion, useSavedReducedMotion } from "@/lib/motionPref";
import { AddPhotos, PhotoList } from "@/components/editor/PhotoSlot";
import PhotoCropper from "@/components/editor/PhotoCropper";
import PhotoLibrary from "@/components/editor/PhotoLibrary";
import MusicPicker from "@/components/editor/MusicPicker";
import AudioTrimmer from "@/components/editor/AudioTrimmer";
import AudioToggle from "@/components/invite/AudioToggle";
import { findTrack } from "@/lib/mediaLibrary";
import TravelFields from "@/components/editor/TravelFields";
import PlacesFields from "@/components/editor/PlacesFields";
import StoryPicker from "@/components/editor/StoryPicker";
import FamilyFields, { type FamilyUpdate } from "@/components/editor/FamilyFields";
import { REPLAY_INTRO_EVENT } from "@/components/invite/intros/events";
import { Thoranam } from "@/components/site/festive";
import festive from "@/components/landing/landing.module.css";
import ed from "@/components/editor/editor.module.css";
import { track } from "@/lib/analytics";

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  theme?: { color?: string };
  prefill?: { contact?: string; email?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: () => void) => void;
}
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

/** Translator over the invitation-language messages (not the UI's). */
function contentT(
  messages: Record<ContentLocale, AbstractIntlMessages>,
  locale: ContentLocale,
  namespace: string
): ContentT {
  // Untyped messages make createTranslator infer "no values allowed"; the
  // lib helpers (getDefaultInvitationData, story presets) take this shape.
  return createTranslator({ locale, messages: messages[locale], namespace }) as unknown as ContentT;
}
type ContentT = {
  (key: string, values?: Record<string, string | number>): string;
  raw: (key: string) => unknown;
};

/** Seed fields that follow the invitation language while untouched: switch
 * the language and any of these still equal to the old language's seed are
 * swapped for the new one; anything the couple typed stays as it is. */
const SEED_KEYS = [
  "brideName",
  "groomName",
  "story",
  "ceremonyVenue",
  "receptionVenue",
  "brideParents",
  "groomParents",
  "brideFamily",
  "groomFamily",
  "faq",
  "travel",
  "places",
] as const satisfies readonly (keyof InvitationData)[];

/** A function's venue: the usual two by name, the added ones by position. */
type VenueKey = "ceremonyVenue" | "receptionVenue" | number;
/** The data with one function's venue changed. */
function withVenue(d: InvitationData, which: VenueKey, change: (v: VenueInfo) => VenueInfo): InvitationData {
  if (typeof which !== "number") return { ...d, [which]: change(d[which]) };
  return { ...d, extraEvents: d.extraEvents?.map((e, i) => (i === which ? { ...e, venue: change(e.venue) } : e)) };
}

/** Progress steps for saving edits and for renewing an expired invitation
 * (publishing uses PublishOverlay's full list). */
const SAVE_STEPS: PublishPhase[] = ["saving", "opening"];
const RESTORE_STEPS: PublishPhase[] = ["checkout", "verifying"];

/** When this device downloaded its first free card (an event handler's timestamp). */
const nowStamp = () => String(Date.now());
/** Set once this device has downloaded a free card (see downloadCard). */
const FREE_CARD_KEY = "namma:freeCard";
function madeFreeCard(): boolean {
  try {
    return Boolean(localStorage.getItem(FREE_CARD_KEY));
  } catch {
    return false;
  }
}

/** "<time>-<random>" in lowercase base36 — the shape storage.rules expects. */
function uniqueSuffix() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8) || "0"}`;
}

function generateDraftId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function Editor({
  templateId,
  contentMessages,
  designs,
}: {
  templateId: string;
  /** Invitation-language messages for both locales (see page.tsx). */
  contentMessages: Record<ContentLocale, AbstractIntlMessages>;
  /** This occasion's designs, for the design picker. */
  designs: DesignOption[];
}) {
  const router = useRouter();
  // Editing a published invitation: /create/<id>?edit=<slug>&token=<token>
  const searchParams = useSearchParams();
  const editSlug = searchParams.get("edit");
  const editToken = searchParams.get("token");
  const t = useTranslations("editor");
  // The preview and design cards always play in full here (lib/motionPref).
  // Switched on during the first render, before the preview reads it, so
  // it never starts out frozen.
  useState(() => {
    if (typeof window !== "undefined") primeFullMotion();
  });
  useEffect(() => {
    forceFullMotion(true);
    return () => forceFullMotion(false);
  }, []);
  useEffect(() => {
    track("design_opened", { templateId });
  }, [templateId]);
  const motionReducedElsewhere = useSavedReducedMotion();
  const tTemplates = useTranslations("templates");
  const tCategories = useTranslations("categories");
  const uiLocale: ContentLocale = useLocale() === "ta" ? "ta" : "en";
  const timeZone = useTimeZone();
  const template = getTemplateMeta(templateId, tTemplates);
  const category = getCategoryMeta(template.category, tCategories, templateId);
  const isEditMode = Boolean(editSlug && editToken);

  const [draftId, setDraftId] = useState(() => generateDraftId());
  const [data, setData] = useState<InvitationData>(() => ({
    ...getDefaultInvitationData(templateId, contentT(contentMessages, uiLocale, "defaultContent")),
    contentLocale: uiLocale,
  }));
  // Older published docs have no contentLocale; they rendered in the page's language.
  const contentLocale: ContentLocale = data.contentLocale ?? uiLocale;
  const tPresets = useMemo(
    () => contentT(contentMessages, contentLocale, "storyPresets"),
    [contentMessages, contentLocale]
  );
  const tCommon = useMemo(
    () => contentT(contentMessages, contentLocale, "common"),
    [contentMessages, contentLocale]
  );
  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [photoProgress, setPhotoProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [musicProgress, setMusicProgress] = useState<number | null>(null);
  // A chosen song waiting in the trimmer (AudioTrimmer) before it's uploaded.
  const [songToTrim, setSongToTrim] = useState<File | null>(null);
  const [publishing, setPublishing] = useState(false);
  // The full-screen progress for publish / save / restore (PublishOverlay).
  const [progress, setProgress] = useState<{ phase: PublishPhase; steps?: PublishPhase[] } | null>(null);
  const showProgress = (phase: PublishPhase, steps?: PublishPhase[]) => setProgress({ phase, steps });
  const [publishError, setPublishError] = useState<string | null>(null);
  // Phones: a newly opened design starts on its preview, so the visitor
  // first sees the invitation they picked (the Edit tab is right below);
  // editing a published one, or coming back to a step, starts on the form.
  const [mobileView, setMobileView] = useState<"edit" | "preview">(() =>
    searchParams.get("edit") || searchParams.get("step") ? "edit" : "preview"
  );
  // Phones: the bottom bar steps aside while the keyboard is up.
  const keyboardOpen = useKeyboardOpen();
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  // Phones: the preview at a phone's own width, or a tablet's / computer's
  // drawn at their width and scaled down to fit (CSS zoom).
  const [phoneDevice, setPhoneDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const previewRootRef = useRef<HTMLDivElement>(null);
  // "Edit text": every text the design shows, from the preview (lib/wording.ts).
  const [wordingOpen, setWordingOpen] = useState(false);
  const [wordingFocus, setWordingFocus] = useState<string | null>(null);
  const [previewW, setPreviewW] = useState(0);
  useEffect(() => {
    const el = previewRootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPreviewW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const isPhone = previewW > 0 && previewW < 640;
  const PHONE_DEVICE_W = { mobile: 0, tablet: 768, desktop: 1280 } as const;
  const zoomW = isPhone ? PHONE_DEVICE_W[phoneDevice] : 0;
  const [razorpayReady, setRazorpayReady] = useState(false);
  // Which ready-made story (if any) is in the story box, and the seed story a
  // fresh editor starts with — both count as "not the user's own words", so
  // replacing them needs no confirmation.
  const [storyPreset, setStoryPreset] = useState<string | null>(null);
  // The template's sample content in the invitation language — what the
  // autosave diffs against, and what "Start fresh" goes back to.
  const seed = useMemo(
    () => ({
      ...getDefaultInvitationData(templateId, contentT(contentMessages, contentLocale, "defaultContent")),
      contentLocale,
    }),
    [templateId, contentMessages, contentLocale]
  );
  const seedStory = seed.story;
  // Autosave only starts once any saved draft has been read back in, so an
  // untouched first render can't overwrite it.
  const [draftReady, setDraftReady] = useState(false);
  const [draftNotice, setDraftNotice] = useState<
    { kind: "restored" } | { kind: "carried"; from: string } | null
  >(null);
  // The photo in the cropper: a new pick, or (replace) one already uploaded.
  const [crop, setCrop] = useState<{ file: File; shape: PhotoShape; replace?: string } | null>(null);
  // Originals of this session's uploads, so "Adjust" can zoom back out.
  const photoOriginals = useRef(new Map<string, File>());
  const [photoLibraryOpen, setPhotoLibraryOpen] = useState(false);
  // The buyer's own number: their edit link is sent there after payment.
  const [ownerPhone, setOwnerPhone] = useState("");
  // Publish opens the checkout sheet (price, code, number, Pay).
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // No past event dates (lib/dates.ts). "Today" is read after mount, from
  // the visitor's clock, so server and client render the same HTML.
  const [today, setToday] = useState("");
  const [savedDate, setSavedDate] = useState<string | undefined>(undefined);
  const dateRef = useRef<HTMLInputElement>(null);
  // Edit mode: whether the invitation has expired (lib/expiry.ts).
  const [expiry, setExpiry] = useState<{ expiresAt: number | null; expired: boolean } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const sameCategoryTemplates = getTemplatesByCategory(template.category, tTemplates, template.id);
  const storyRef = useRef<HTMLTextAreaElement>(null);
  // Which part of the form is open. A design switch comes back to the
  // design step (?step=design); otherwise start with the names.
  const [step, setStep] = useState(() => (searchParams.get("step") === "design" ? "design" : "names"));
  const formScrollRef = useRef<HTMLDivElement>(null);
  // Phones scroll the whole form panel (the step bar stays pinned).
  const panelRef = useRef<HTMLDivElement>(null);
  function goTo(id: string) {
    setStep(id);
    track("editor_step", { templateId, step: id });
    formScrollRef.current?.scrollTo({ top: 0 });
    panelRef.current?.scrollTo({ top: 0 });
  }

  useEffect(() => {
    if (!isEditMode || !editSlug || !editToken) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/invitation/${editSlug}?token=${encodeURIComponent(editToken)}`
        );
        if (!res.ok) throw new Error(t("errEditLinkInvalid"));
        const json = await res.json();
        if (cancelled) return;
        const loaded = json.invitation as InvitationData;
        setSavedDate(loaded.weddingDate);
        setExpiry(json.expiry ?? null);
        // A working edit link: remember it on this device (My invitations).
        rememberInvitation({
          slug: editSlug,
          templateId: loaded.templateId,
          token: editToken,
          title: orderedNames(loaded).filter(Boolean).join(" & "),
          date: loaded.weddingDate,
        });
        if (loaded.templateId !== templateId) {
          // Opened through the design switcher: keep the content, take the
          // new template's colours, fonts and card wording.
          const next = getTemplateMeta(templateId, tTemplates);
          setDraftNotice({ kind: "carried", from: getTemplateMeta(loaded.templateId, tTemplates).name });
          setData({ ...loaded, templateId, accentColor: next.defaultAccent, fontPairing: next.defaultFont, cardWording: {} });
        } else {
          setData(loaded);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : t("errLoadFailed"));
        }
      } finally {
        if (!cancelled) setLoadingExisting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, editSlug, editToken]);

  useEffect(() => {
    const id = setTimeout(() => setToday(todayIso()), 0);
    return () => clearTimeout(id);
  }, []);

  // New invitations: read back this device's draft for the category, from
  // this template or (after a design switch) another one.
  useEffect(() => {
    if (isEditMode) return;
    const id = setTimeout(() => {
      const draft = loadDraft(template.category);
      if (draft && sameCategoryTemplates.some((tpl) => tpl.id === draft.templateId)) {
        const base = {
          ...getDefaultInvitationData(templateId, contentT(contentMessages, draft.contentLocale, "defaultContent")),
          contentLocale: draft.contentLocale,
        };
        const fields = { ...draft.fields };
        if (draft.templateId !== templateId) {
          for (const k of TEMPLATE_STYLE_KEYS) delete fields[k];
        }
        const restored = { ...base, ...fields, templateId };
        // Drafts from before sample texts followed the names catch up here.
        setData(followNames(base, restored, restored));
        setDraftId(draft.draftId);
        setStoryPreset(draft.storyPreset);
        setDraftNotice(
          draft.templateId === templateId
            ? { kind: "restored" }
            : { kind: "carried", from: getTemplateMeta(draft.templateId, tTemplates).name }
        );
      }
      setDraftReady(true);
    }, 0);
    return () => clearTimeout(id);
    // Once per editor load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function persistDraft() {
    if (isEditMode || !draftReady) return;
    saveDraft(template.category, {
      templateId,
      draftId,
      contentLocale,
      storyPreset,
      fields: changedFields(data, seed),
    });
  }
  const persistRef = useRef(persistDraft);
  useEffect(() => {
    persistRef.current = persistDraft;
  });
  useEffect(() => {
    if (isEditMode || !draftReady) return;
    const id = setTimeout(() => persistRef.current(), 500);
    return () => clearTimeout(id);
  }, [data, storyPreset, draftReady, isEditMode]);
  // Don't lose the last half-second of typing when the tab closes.
  useEffect(() => {
    const flush = () => persistRef.current();
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  // "Start fresh" asks in the notice itself — a window.confirm() is
  // silently blocked by some phone in-app browsers, so the tap did nothing.
  const [confirmFresh, setConfirmFresh] = useState(false);
  function startFresh() {
    setConfirmFresh(false);
    clearDraft(template.category);
    setData({ ...seed, contentLocale: uiLocale });
    setStoryPreset(null);
    setDraftId(generateDraftId());
    setDraftNotice(null);
    goTo("names");
  }

  function update<K extends keyof InvitationData>(key: K, value: InvitationData[K]) {
    setData((d) => ({ ...d, [key]: value }));
  }

  function fillStoryWith(tp: ContentT, tc: ContentT, id: string, a: string, b: string) {
    return tp(`${template.category}.${id}.text`, {
      a: a.trim() || (category.singlePerson ? tc("youFallback") : tc("brideFallback")),
      b: b.trim() || tc("groomFallback"),
    });
  }
  function fillStory(id: string, a: string, b: string) {
    return fillStoryWith(tPresets, tCommon, id, a, b);
  }

  function switchContentLocale(next: ContentLocale) {
    if (next === contentLocale) return;
    const oldSeed = getDefaultInvitationData(
      templateId,
      contentT(contentMessages, contentLocale, "defaultContent")
    );
    const newSeed = getDefaultInvitationData(
      templateId,
      contentT(contentMessages, next, "defaultContent")
    );
    const nextPresets = contentT(contentMessages, next, "storyPresets");
    const nextCommon = contentT(contentMessages, next, "common");
    setData((d) => {
      const out: InvitationData = { ...d, contentLocale: next };
      for (const key of SEED_KEYS) {
        if (JSON.stringify(d[key]) === JSON.stringify(oldSeed[key])) {
          Object.assign(out, { [key]: newSeed[key] });
        }
      }
      if (storyPreset && d.story === fillStory(storyPreset, d.brideName, d.groomName)) {
        out.story = fillStoryWith(nextPresets, nextCommon, storyPreset, out.brideName, out.groomName);
      }
      return out;
    });
  }

  /** A name edit also re-fills an untouched ready-made story, so picking a
   * story before typing the names still ends up with the right names in it. */
  function updateName(key: "brideName" | "groomName", value: string) {
    setData((d) => {
      // Sample texts nobody has rewritten yet (the seed story…) follow the names.
      const next = followNames(seed, d, { ...d, [key]: value });
      if (storyPreset && d.story === fillStory(storyPreset, d.brideName, d.groomName)) {
        next.story = fillStory(storyPreset, next.brideName, next.groomName);
      }
      return next;
    });
  }

  function storyIsOwnWords() {
    const current = data.story.trim();
    if (!current || data.story === seedStory) return false;
    // The sample story with the couple's names put in is still the sample.
    if (data.story === followNames(seed, seed, { ...seed, brideName: data.brideName, groomName: data.groomName }).story) return false;
    return !(storyPreset && data.story === fillStory(storyPreset, data.brideName, data.groomName));
  }

  function chooseStory(id: string) {
    const title = tPresets(`${template.category}.${id}.title`);
    if (storyIsOwnWords() && !window.confirm(t("storyReplaceConfirm", { title }))) return;
    setStoryPreset(id);
    update("story", fillStory(id, data.brideName, data.groomName));
  }

  function writeOwnStory() {
    if (storyIsOwnWords() && !window.confirm(t("storyClearConfirm"))) return;
    setStoryPreset(null);
    update("story", "");
    storyRef.current?.focus();
  }

  /** Keeps the legacy one-line parents field in step with the structured
   * list, for anything still reading brideParents/groomParents. */
  function updateFamily(side: FamilySide, update: FamilyUpdate) {
    setData((d) => {
      const prev = (side === "bride" ? d.brideFamily : d.groomFamily) ?? getFamily(d, side);
      const members = update(prev);
      return side === "bride"
        ? { ...d, brideFamily: members, brideParents: legacyParentsLine(members) }
        : { ...d, groomFamily: members, groomParents: legacyParentsLine(members) };
    });
  }

  function updateMonogram(key: "a" | "b", value: string) {
    setData((d) => ({ ...d, monogram: { ...(d.monogram ?? EMPTY_MONOGRAM), [key]: value } }));
  }
  function updateCardWording(key: CardWordingKey, value: string) {
    setData((d) => ({ ...d, cardWording: { ...d.cardWording, [key]: value } }));
  }
  function updateVenue(
    which: VenueKey,
    field: "name" | "address" | "mapsLink",
    value: string
  ) {
    setData((d) => withVenue(d, which, (v) => ({ ...v, [field]: value })));
  }
  const extraEvents = data.extraEvents ?? [];
  // The number the next added function would have, counting the usual ones.
  const nextEvent = extraEvents.length + (category.eventBLabel ? 3 : 2);
  function updateExtraEvent(index: number, change: Partial<ExtraEvent>) {
    setData((d) => ({ ...d, extraEvents: d.extraEvents?.map((e, i) => (i === index ? { ...e, ...change } : e)) }));
  }
  function addExtraEvent() {
    const label = contentT(contentMessages, contentLocale, "invite.view")("extraEvent", { n: nextEvent });
    update("extraEvents", [...extraEvents, { label, date: "", time: "", venue: { name: "", address: "", mapsLink: "" } }]);
  }
  // The design's own wording for the functions heading, as placeholders
  // for the couple's (only designs that have one: EVENTS_HEADING).
  const headingDefaults = useMemo(() => {
    const keys = EVENTS_HEADING[templateId];
    if (!keys) return null;
    try {
      const tt = contentT(contentMessages, contentLocale, keys.ns);
      const tTitle = keys.titleNs ? contentT(contentMessages, contentLocale, keys.titleNs) : tt;
      return { kicker: tt(keys.kicker), title: tTitle(keys.title), canHide: Boolean(keys.canHide) };
    } catch {
      return { kicker: "", title: "", canHide: false };
    }
  }, [templateId, contentMessages, contentLocale]);
  // The photo-album designs' pieces, named by the design's own headings.
  const albumParts = useMemo(() => {
    const ns = EVENTS_HEADING[templateId]?.ns;
    if (!ns || !/^premium\.(album|templeAlbum|pearlAlbum)$/.test(ns)) return [];
    const tt = contentT(contentMessages, contentLocale, ns);
    return ALBUM_PARTS.filter((p) => !p.templeOnly || ns === "premium.templeAlbum").map((p) => ({ ...p, title: tt(`${p.key}Title`) }));
  }, [templateId, contentMessages, contentLocale]);
  // The 3D designs' section headings in their own world's words, as the
  // placeholders for the couple's (lib/headings.ts).
  const sectionHeadingDefaults = useMemo((): HeadingDefaults | null => {
    if (!isPalaceLayout(getTemplateConfig(templateId).pageLayout)) return null;
    const world = worldOf(templateId);
    const palace = (contentMessages[contentLocale] as Record<string, Record<string, unknown>>).invite?.palace as
      | Record<string, Record<string, Record<string, string>>>
      | undefined;
    const worlds = palace?.worlds as unknown as Record<string, Record<string, Record<string, string>>> | undefined;
    const pick = (ns: string, key: string) => (world !== "palace" ? worlds?.[world]?.[ns]?.[key] : undefined) ?? palace?.[ns]?.[key] ?? "";
    return Object.fromEntries(
      SECTION_HEADINGS.map((ns) => [ns, { eyebrow: pick(ns, "eyebrow"), heading: pick(ns, "heading"), sub: pick(ns, "sub") }])
    ) as HeadingDefaults;
  }, [templateId, contentMessages, contentLocale]);
  // The design's sample travel guide and nearby places (Jaipur's airports,
  // trains…) must never go out on a real invitation: any part still exactly
  // the sample, in either language, is cleared before saving or publishing.
  const withoutSamples = useCallback(
    (d: InvitationData): InvitationData => {
      const seeds = (["en", "ta"] as const).map((l) => getDefaultInvitationData(templateId, contentT(contentMessages, l, "defaultContent")));
      const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
      const sample = (pick: (x: InvitationData) => unknown) => seeds.some((s) => same(pick(s), pick(d)));
      const travel = { ...d.travel };
      if (travel.city && sample((x) => x.travel.city)) {
        travel.city = "";
        travel.cityCode = "";
      }
      if (travel.airports.length && sample((x) => x.travel.airports)) travel.airports = [];
      if ((travel.stations ?? []).length && sample((x) => x.travel.stations)) travel.stations = [];
      if (travel.routes.length && sample((x) => x.travel.routes)) travel.routes = [];
      const places = d.places.length && sample((x) => x.places) ? [] : d.places;
      return { ...d, travel, places };
    },
    [templateId, contentMessages]
  );
  // The preview's messages: the couple's words in place, and watched, so
  // "Edit text" can list every text this design shows.
  // One for the whole visit: message keys are the same in every language,
  // and the panel lists only lines it finds on the page right now.
  const [recorder] = useState(createRecorder);
  const previewMessages = useMemo(
    () => recordReads(applyWording(contentMessages[contentLocale], data.wording), recorder),
    [contentMessages, contentLocale, data.wording, recorder]
  );
  const readPreviewText = useCallback(() => previewRootRef.current?.textContent ?? "", []);
  // While "Edit text" is open, tapping a text in the preview finds it there.
  useEffect(() => {
    const root = previewRootRef.current;
    if (!wordingOpen || !root) return;
    const norm = (v: string) => v.replace(/\s+/g, " ").trim().toLowerCase();
    const onClick = (e: MouseEvent) => {
      const own = data.wording ?? {};
      const defaults = contentMessages[contentLocale] as object;
      let el = e.target as HTMLElement | null;
      for (let depth = 0; el && el !== root && depth < 4; depth++, el = el.parentElement) {
        const text = norm(el.textContent ?? "");
        if (!text) continue;
        const hit = [...recorder.paths].find((path) => {
          const words = own[path] ?? messageAt(defaults, path);
          return words && !words.includes("{") && norm(words) === text;
        });
        if (hit) {
          setWordingFocus(hit);
          setMobileView("edit");
          return;
        }
      }
    };
    root.addEventListener("click", onClick, true);
    return () => root.removeEventListener("click", onClick, true);
  }, [wordingOpen, recorder, data.wording, contentMessages, contentLocale]);
  // The design's own invite line under the names (INVITE_LINE), as the
  // placeholder for the couple's.
  const inviteLineDefault = useMemo(() => {
    const keys = INVITE_LINE[templateId];
    if (!keys) return null;
    try {
      return contentT(contentMessages, contentLocale, keys.ns)(keys.key);
    } catch {
      return "";
    }
  }, [templateId, contentMessages, contentLocale]);
  // The printed cards' own wording, as placeholders for the couple's.
  const cardWordingDefaults = useMemo(() => {
    const design = PRINTED[templateId];
    if (!design) return null;
    try {
      const tt = contentT(contentMessages, contentLocale, "premium.printed");
      return Object.fromEntries(CARD_WORDING_KEYS.map((k) => [k, tt(`${design.wording}.${k}`)])) as Record<CardWordingKey, string>;
    } catch {
      return Object.fromEntries(CARD_WORDING_KEYS.map((k) => [k, ""])) as Record<CardWordingKey, string>;
    }
  }, [templateId, contentMessages, contentLocale]);
  // A function switched off on the Venues step: designs hide one with no
  // time and no venue, so its details are set aside (and come back if it's
  // switched on again). Until switched, a function is on if it has details.
  const [eventOn, setEventOn] = useState<{ a?: boolean; b?: boolean }>({});
  const setAside = useRef<{ a?: [string, InvitationData["ceremonyVenue"]]; b?: [string, InvitationData["ceremonyVenue"]] }>({});
  const eventIncluded = (key: "a" | "b") => {
    const [time, venue] = key === "a" ? [data.ceremonyTime, data.ceremonyVenue] : [data.receptionTime, data.receptionVenue];
    return eventOn[key] ?? Boolean(time.trim() || venue?.name?.trim());
  };
  function includeEvent(key: "a" | "b", on: boolean) {
    const [timeKey, venueKey] = key === "a" ? (["ceremonyTime", "ceremonyVenue"] as const) : (["receptionTime", "receptionVenue"] as const);
    setEventOn((s) => ({ ...s, [key]: on }));
    setData((d) => {
      if (!on) {
        setAside.current[key] = [d[timeKey], d[venueKey]];
        return { ...d, [timeKey]: "", [venueKey]: { name: "", address: "", mapsLink: "" } };
      }
      const back = setAside.current[key];
      return back ? { ...d, [timeKey]: back[0], [venueKey]: back[1] } : d;
    });
  }
  /** A venue picked on the map: its name, address and pin. */
  function pinVenue(which: VenueKey, hit: VenueHit) {
    setData((d) =>
      withVenue(d, which, () => ({ name: hit.name, address: hit.address, mapsLink: pinUrl(hit.lat, hit.lng), lat: hit.lat, lng: hit.lng }))
    );
  }
  function unpinVenue(which: VenueKey) {
    setData((d) =>
      withVenue(d, which, ({ lat, lng, ...rest }) => {
        // The map link came from the pin, so it goes with it.
        const fromPin = lat !== undefined && lng !== undefined && rest.mapsLink === pinUrl(lat, lng);
        return { ...rest, mapsLink: fromPin ? "" : rest.mapsLink };
      })
    );
  }
  function mapSearchFor(which: VenueKey) {
    const v = typeof which === "number" ? data.extraEvents?.[which]?.venue : data[which];
    if (!v) return null;
    return (
      <VenueSearch
        key={`${which}-${v.lat ?? "none"}`}
        // "Venue, Town" — the last part of the address is usually the town.
        initialQuery={[v.name, v.address.split(",").at(-1)?.trim()].filter(Boolean).join(", ")}
        locale={contentLocale}
        pinned={typeof v.lat === "number" && typeof v.lng === "number" ? { lat: v.lat, lng: v.lng } : null}
        onPick={(hit) => pinVenue(which, hit)}
        onUnpin={() => unpinVenue(which)}
      />
    );
  }

  // Travel / Places suggestions from the venue's pin (app/api/geo/nearby).
  const [nearbyState, setNearbyState] = useState<Record<"travel" | "places", NearbyState>>({
    travel: "idle",
    places: "idle",
  });
  const nearbyCache = useRef<{ key: string; value: NearbyResult } | null>(null);
  async function fillFromVenue(what: "travel" | "places") {
    const pinned = [data.ceremonyVenue, data.receptionVenue].find(
      (v) => typeof v.lat === "number" && typeof v.lng === "number"
    );
    const set = (state: NearbyState) => setNearbyState((s) => ({ ...s, [what]: state }));
    if (!pinned) return set("nopin");
    // Replacing the sample content needs no asking; replacing theirs does.
    const current = what === "travel" ? data.travel : data.places;
    const own = JSON.stringify(current) !== JSON.stringify(seed[what]) &&
      (what === "travel" ? Boolean(data.travel?.city || data.travel?.airports.length) : Boolean(data.places?.length));
    if (own && !window.confirm(t("nearbyReplaceConfirm"))) return;
    set("loading");
    try {
      const key = `${pinned.lat},${pinned.lng},${contentLocale}`;
      let result = nearbyCache.current?.key === key ? nearbyCache.current.value : null;
      if (!result) {
        const res = await fetch(
          `/api/geo/nearby?${new URLSearchParams({ lat: String(pinned.lat), lng: String(pinned.lng), locale: contentLocale })}`
        );
        if (!res.ok) throw new Error();
        result = (await res.json()) as NearbyResult;
        nearbyCache.current = { key, value: result };
      }
      const tRoyal = contentT(contentMessages, contentLocale, "invite.royal");
      const km = (n: number) => tRoyal("travel.km", { km: n });
      if (what === "travel") {
        setData((d) => ({
          ...d,
          travel: {
            ...(d.travel ?? EMPTY_TRAVEL),
            city: result.city || d.travel?.city || "",
            cityCode: result.cityCode,
            airports: result.airports.map((a) => ({ code: a.code, name: a.name, distance: km(a.km) })),
            stations: result.stations.map((st) => ({ code: st.code, name: st.name, distance: km(st.km) })),
            // The template's example trains are for its sample city; keep
            // only trains the couple added themselves.
            routes:
              JSON.stringify(d.travel?.routes) === JSON.stringify(seed.travel?.routes) ? [] : (d.travel?.routes ?? []),
          },
          sections: { ...d.sections, travel: true },
        }));
      } else {
        if (result.places.length === 0) return set("error");
        setData((d) => ({
          ...d,
          places: result.places.map((pl) => ({
            title: pl.title,
            description: pl.description,
            distance: tRoyal("places.kmFromVenue", { km: pl.km }),
            scene: pl.scene,
          })),
          sections: { ...d.sections, places: true },
        }));
      }
      set("done");
    } catch {
      set("error");
    }
  }

  function updateSection(key: keyof InvitationData["sections"], value: boolean) {
    setData((d) => ({ ...d, sections: { ...d.sections, [key]: value } }));
  }
  function updateFaq(index: number, field: "question" | "answer", value: string) {
    setData((d) => {
      const faq = [...d.faq];
      faq[index] = { ...faq[index], [field]: value };
      return { ...d, faq };
    });
  }
  function addFaqItem() {
    setData((d) =>
      d.faq.length >= 4 ? d : { ...d, faq: [...d.faq, { question: "", answer: "" }] }
    );
  }
  function removeFaqItem(index: number) {
    setData((d) => ({ ...d, faq: d.faq.filter((_, i) => i !== index) }));
  }

  /** One photo goes through the cropper first; several upload as they are
   * (compressed) and can be adjusted afterwards. */
  function pickPhotos(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length < files.length) alert(t("errImageFile"));
    const max = maxPhotosFor(data.templateId);
    const room = max - data.photos.filter(Boolean).length;
    if (images.length > room) alert(t("errTooManyPhotos", { max }));
    const batch = images.slice(0, room);
    if (batch.length === 1) {
      setCrop({ file: batch[0], shape: photoShape(data.templateId, max - room) });
    } else if (batch.length > 1) {
      void uploadPhotos(batch);
    }
  }

  /** Uploads one finished photo and returns its URL. */
  async function storePhoto(blob: Blob) {
    // A unique name per upload: slots move around when photos are
    // reordered or removed, so an index-based name could overwrite a
    // photo that's still in use.
    const storageRef = ref(storage, `invitations/${draftId}/photo-${uniqueSuffix()}.jpg`);
    await uploadBytes(storageRef, blob, { contentType: blob.type || "image/jpeg" });
    return getDownloadURL(storageRef);
  }

  function addPhotoUrl(url: string) {
    setData((d) =>
      d.photos.length >= maxPhotosFor(d.templateId) ? d : { ...d, photos: [...d.photos.filter(Boolean), url] }
    );
  }

  async function uploadPhotos(files: File[]) {
    let failed = 0;
    setPhotoProgress({ done: 0, total: files.length });
    for (const [i, file] of files.entries()) {
      try {
        const blob = await compressPhoto(file);
        // Only an undecodable original (sent as-is) can be this big.
        if (blob.size > 8 * 1024 * 1024) throw new Error("too big");
        const url = await storePhoto(blob);
        photoOriginals.current.set(url, file);
        addPhotoUrl(url);
      } catch (err) {
        console.error(err);
        failed++;
      }
      setPhotoProgress({ done: i + 1, total: files.length });
    }
    setPhotoProgress(null);
    if (failed) alert(t("errSomePhotos", { count: failed }));
  }

  async function applyCrop(blob: Blob) {
    const target = crop;
    setCrop(null);
    if (!target) return;
    // Cropped output is a small JPEG; only an undecodable original (sent
    // as-is) can still be over the storage limit.
    if (blob.size > 8 * 1024 * 1024) {
      alert(t("errImageSize"));
      return;
    }
    setPhotoProgress({ done: 0, total: 1 });
    try {
      const url = await storePhoto(blob);
      photoOriginals.current.set(url, target.file);
      if (target.replace) {
        // By URL, not index: the photo may have been moved meanwhile.
        setData((d) => ({ ...d, photos: d.photos.map((u) => (u === target.replace ? url : u)) }));
      } else {
        addPhotoUrl(url);
      }
    } catch (err) {
      console.error(err);
      alert(t("errPhotoUpload"));
    } finally {
      setPhotoProgress(null);
    }
  }

  /** Re-crops an uploaded photo — from its original when it was added in
   * this session, otherwise from the uploaded copy. */
  async function adjustPhoto(index: number) {
    const url = data.photos.filter(Boolean)[index];
    if (!url) return;
    let file = photoOriginals.current.get(url);
    if (!file) {
      try {
        const res = await fetch(viaSite(url));
        if (!res.ok) throw new Error(String(res.status));
        file = new File([await res.blob()], "photo.jpg", { type: "image/jpeg" });
      } catch (err) {
        console.error(err);
        alert(t("errPhotoLoad"));
        return;
      }
    }
    setCrop({ file, shape: photoShape(data.templateId, index), replace: url });
  }

  // Files stay in Storage (the rules don't allow client deletes); the
  // photo just leaves the invitation.
  function removePhoto(index: number) {
    setData((d) => ({ ...d, photos: d.photos.filter(Boolean).filter((_, i) => i !== index) }));
  }

  function movePhoto(index: number, by: -1 | 1) {
    setData((d) => {
      const to = index + by;
      const photos = d.photos.filter(Boolean);
      if (to < 0 || to >= photos.length) return d;
      [photos[index], photos[to]] = [photos[to], photos[index]];
      return { ...d, photos };
    });
  }

  async function handleMusicChange(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      alert(t("errAudioFile"));
      return;
    }
    if (file.size > MAX_AUDIO_INPUT) {
      alert(t("errAudioSize"));
      return;
    }
    // First the trimmer: which part of the song the guests hear.
    setSongToTrim(file);
  }

  /** Uploads the song from the trimmer: its cut part (already an MP3), or
   * the whole file, re-encoded in the browser when that helps. */
  async function uploadSong(original: File, chosen: Blob, trimmed: boolean) {
    setSongToTrim(null);
    const file = original;
    setUploadingMusic(true);
    try {
      // Re-encoded in the browser when it helps (WAV, FLAC, 320 kbps MP3…).
      setMusicProgress(0);
      const song = trimmed ? chosen : await compressAudio(file, setMusicProgress);
      setMusicProgress(null);
      if (song.size > 15 * 1024 * 1024) {
        alert(t("errAudioSize"));
        return;
      }
      // Unique per upload, like photos: storage rules only allow creating files.
      const storageRef = ref(storage, `invitations/${draftId}/music-${uniqueSuffix()}`);
      await uploadBytes(storageRef, song, { contentType: song.type || file.type });
      const url = await getDownloadURL(storageRef);
      update("backgroundMusic", url);
    } catch (err) {
      console.error(err);
      alert(t("errAudioUpload"));
    } finally {
      setMusicProgress(null);
      setUploadingMusic(false);
    }
  }

  const initials = resolveMonogram(data.brideName, data.groomName, data.monogram, false);
  const monogramText = [initials.a, initials.b].filter(Boolean).join(" & ");
  const photos = data.photos.filter(Boolean);
  const fontSample = category.singlePerson
    ? data.brideName.trim() || template.name
    : orderedNames(data).map((n) => n.trim()).filter(Boolean).join(" & ") || template.name;

  const dateOk =
    !today ||
    isDateAllowed(data.weddingDate, {
      allowPast: category.allowPastDate,
      earliest: today,
      saved: savedDate,
    });

  const steps: EditorStep[] = [
    { id: "design", icon: Palette, done: true, ...stepText("design") },
    {
      id: "names",
      icon: UsersRound,
      done: Boolean(data.brideName.trim() && (category.singlePerson || data.groomName.trim()) && data.weddingDate && dateOk),
      ...stepText("names"),
    },
    {
      id: "events",
      icon: MapPin,
      done: Boolean(data.ceremonyTime.trim() || data.ceremonyVenue.name.trim()),
      ...stepText("events"),
    },
    {
      id: "story",
      icon: BookHeart,
      done: Boolean(data.story.trim()),
      ...stepText("story"),
      ...(category.familyTitle ? {} : { title: category.storyTitle }),
    },
    { id: "photos", icon: Images, done: photos.length > 0, ...stepText("photos") },
  ];
  function stepText(id: string) {
    return { label: t(`steps.${id}.label`), title: t(`steps.${id}.title`), hint: t(`steps.${id}.hint`) };
  }
  const stepIndex = Math.max(0, steps.findIndex((s) => s.id === step));
  const currentStep = steps[stepIndex];

  /** Opens the names step and focuses a field there once it has rendered. */
  function showNamesField(el: () => HTMLElement | null) {
    goTo("names");
    setMobileView("edit");
    setTimeout(() => el()?.focus(), 50);
  }

  const canSubmit =
    Boolean(data.brideName.trim() && (category.singlePerson || data.groomName.trim())) &&
    !publishing;

  async function handleSaveEdit() {
    if (!editSlug || !editToken) return;
    if (!dateOk) {
      // The message is already shown under the date field; take them there.
      setMobileView("edit");
      showNamesField(() => dateRef.current);
      return;
    }
    setPublishing(true);
    setPublishError(null);
    showProgress("saving", SAVE_STEPS);
    try {
      const res = await fetch(`/api/invitation/${editSlug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...withoutSamples(data), token: editToken }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? t("errSaveFailed"));
      }
      showProgress("opening", SAVE_STEPS);
      rememberInvitation({
        slug: editSlug,
        templateId: data.templateId,
        token: editToken,
        title: orderedNames(data).filter(Boolean).join(" & "),
        date: data.weddingDate,
      });
      router.push(`/invite/${editSlug}`);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : t("errSaveFailed"));
      setPublishing(false);
      setProgress(null);
    }
  }

  /** Pays ₹50 to bring an expired invitation back for 30 more days. */
  async function handleRestore() {
    if (!editSlug || !editToken) return;
    setRestoring(true);
    setPublishError(null);
    try {
      const orderRes = await fetch("/api/restore-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: editSlug, token: editToken }),
      });
      if (!orderRes.ok) {
        const j = await orderRes.json().catch(() => ({}));
        throw new Error(j.error ?? t("errPaymentStart"));
      }
      const order = await orderRes.json();
      if (!window.Razorpay) throw new Error(t("errPaymentLibrary"));
      const rz = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: SITE.name,
        description: t("restoreCheckoutDescription"),
        theme: { color: data.accentColor },
        handler: async (response) => {
          showProgress("verifying", RESTORE_STEPS);
          try {
            const res = await fetch("/api/verify-restore", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slug: editSlug, token: editToken, ...response }),
            });
            if (!res.ok) {
              const j = await res.json().catch(() => ({}));
              throw new Error(j.error ?? t("errPaymentVerifyFailed"));
            }
            const { expiresAt } = await res.json();
            setExpiry({ expiresAt, expired: false });
          } catch (err) {
            setPublishError(err instanceof Error ? err.message : t("errPaymentVerifyFailed"));
          } finally {
            setRestoring(false);
            setProgress(null);
          }
        },
        modal: { ondismiss: () => setRestoring(false) },
      });
      rz.on("payment.failed", () => {
        setPublishError(t("errPaymentFailed"));
        setRestoring(false);
      });
      rz.open();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : t("errGeneric"));
      setRestoring(false);
    }
  }

  /** Checks what Publish needs and says what's missing, instead of a
   * silently disabled button. */
  const free = isFreeTemplate(templateId);
  // Opened from the Free group (?card=free): a live design whose card image
  // is free — downloading is the main action, going live the step up.
  const cardMode = free || searchParams.get("card") === "free";
  const designName = designs.find((d) => d.id === templateId)?.name ?? "";
  const [downloading, setDownloading] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  // A discount code — from a partner's link (?ref=) or typed in.
  const [coupon, setCoupon] = useState("");
  useEffect(() => {
    const ref = savedRef();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this device's storage after mount
    if (ref) setCoupon(ref);
  }, []);
  // Payment test: ?dev_option=1 charges ₹1 (only where lib/pricing.ts allows).
  const devOption = searchParams.get("dev_option") === "1" && devPriceEnabled();
  // While an offer runs, an `auto` code (lib/coupons.ts) applies by
  // itself unless the buyer typed another or removed it.
  const [autoOff, setAutoOff] = useState(false);
  const appliedCoupon = coupon || (autoOff ? "" : autoCoupon(templateId));
  const payable = payableInr(templateId, appliedCoupon, devOption);

  /** Free designs: the card image, drawn on the server from the details as
   * they are now (nothing saved) — shared straight from the phone where it
   * can be, otherwise downloaded. */
  async function downloadCard() {
    setPublishError(null);
    if (!data.brideName.trim() || (!category.singlePerson && !data.groomName.trim())) {
      setPublishError(t("errNamesRequired"));
      setMobileView("edit");
      goTo("names");
      return;
    }
    setDownloading(true);
    try {
      // Real funnel numbers (lib/stats.ts): a device's first free card is
      // counted once, and a later purchase is marked as coming from one.
      let firstCard = false;
      try {
        firstCard = !localStorage.getItem(FREE_CARD_KEY);
      } catch {
        // Private mode — not counted.
      }
      const res = await fetch("/api/card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, templateId, firstCard }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? t("errGeneric"));
      const blob = await res.blob();
      try {
        localStorage.setItem(FREE_CARD_KEY, nowStamp());
      } catch {
        // Private mode.
      }
      const file = new File([blob], "invitation-card.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (window.matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "invitation-card.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      track("free_card_downloaded", { templateId });
      setUpgradeOpen(true);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : t("errGeneric"));
    } finally {
      setDownloading(false);
    }
  }

  function tryPublish() {
    setPublishError(null);
    if (!data.brideName.trim() || (!category.singlePerson && !data.groomName.trim())) {
      setPublishError(t("errNamesRequired"));
      setMobileView("edit");
      goTo("names");
      return;
    }
    if (!dateOk) {
      // The message is already shown under the date field; take them there.
      showNamesField(() => dateRef.current);
      return;
    }
    setCheckoutOpen(true);
    track("checkout_opened", { templateId });
  }

  /** Pay from the checkout sheet (it has checked the number). */
  function payNow() {
    if (!razorpayReady || !window.Razorpay) {
      setPublishError(t("errPaymentLoading"));
      return;
    }
    setCheckoutOpen(false);
    handlePublish();
  }

  async function handlePublish() {
    setPublishing(true);
    setPublishError(null);
    showProgress("saving");
    const stop = (message: string) => {
      setPublishError(message);
      setPublishing(false);
      setProgress(null);
    };
    try {
      const draftRes = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId, ...withoutSamples(data), ownerPhone, ownerLocale: uiLocale, coupon: appliedCoupon, fromFreeCard: madeFreeCard(), devOption }),
      });
      if (!draftRes.ok) {
        const j = await draftRes.json().catch(() => ({}));
        throw new Error(j.error ?? t("errDraftSaveFailed"));
      }

      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId }),
      });
      if (!orderRes.ok) {
        const j = await orderRes.json().catch(() => ({}));
        throw new Error(j.error ?? t("errPaymentStart"));
      }
      const order = await orderRes.json();

      if (!window.Razorpay) {
        throw new Error(t("errPaymentLibrary"));
      }

      const rz = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: SITE.name,
        description: category.singlePerson
          ? `${data.brideName} — ${template.name}`
          : `${orderedNames(data).join(" & ")} — ${template.name}`,
        theme: { color: data.accentColor },
        // The number from our checkout sheet, so Razorpay doesn't ask again.
        prefill: { contact: `+${waPhone(ownerPhone)}` },
        handler: async (response) => {
          // Paid: confirming it also publishes and sends the edit link,
          // which can take a few seconds.
          showProgress("verifying");
          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ draftId, ...response }),
            });
            if (!verifyRes.ok) {
              const j = await verifyRes.json().catch(() => ({}));
              throw new Error(j.error ?? t("errPaymentVerifyFailed"));
            }
            const { slug, editToken: newToken, sent } = await verifyRes.json();
            clearDraft(template.category);
            try {
              // For the popup's "send to myself" buttons; never put in the URL.
              sessionStorage.setItem(OWNER_PHONE_KEY, ownerPhone);
            } catch {
              // Not critical — the buttons just open without a number.
            }
            track("invitation_published", { templateId });
            // Stays up until the invitation page replaces the editor.
            showProgress("opening");
            router.push(
              `/invite/${slug}?welcome=1&editToken=${encodeURIComponent(newToken)}&templateId=${encodeURIComponent(templateId)}${sent ? `&sent=${sent}` : ""}`
            );
          } catch (err) {
            stop(err instanceof Error ? err.message : t("errPaymentVerifyFailed"));
          }
        },
        modal: {
          ondismiss: () => {
            // User closed the checkout without paying — stay on the editor.
            setPublishing(false);
            setProgress(null);
          },
        },
      });
      rz.on("payment.failed", () => {
        track("payment_failed", { templateId });
        stop(t("errPaymentFailed"));
      });
      // Razorpay's own window takes over the screen from here.
      showProgress("checkout");
      track("payment_started", { templateId });
      rz.open();
    } catch (err) {
      stop(err instanceof Error ? err.message : t("errGeneric"));
    }
  }

  // On phones the button lives in the bottom bar, so this footer shows only
  // when it has something else: the phone field or the expiry notices.
  const formFooterOnPhone = Boolean(isEditMode && expiry && (expiry.expired || expiry.expiresAt));

  // The family: with the names for one-person occasions (a baby shower's
  // hosting family), with the story for couples.
  const familySection = category.familyTitle ? (
    <FormSection
      title={category.familyTitle}
      toggle={{
        enabled: data.sections.family,
        onChange: (v) => updateSection("family", v),
      }}
    >
      <FamilyFields
        brideHeading={t("familySideOf", {
          name: data.brideName.trim() || category.personALabel,
        })}
        groomHeading={
          category.singlePerson
            ? undefined
            : t("familySideOf", { name: data.groomName.trim() || category.personBLabel })
        }
        brideMembers={data.brideFamily ?? getFamily(data, "bride")}
        groomMembers={data.groomFamily ?? getFamily(data, "groom")}
        onChange={updateFamily}
      />
    </FormSection>
  ) : null;

  return (
    // The screen below the 44px (h-11) app toolbar, so the publish bar and
    // the phone's Edit / Preview tabs stay in view.
    <div className="flex h-[calc(100dvh-2.75rem)] flex-col lg:flex-row">
      <PublishOverlay phase={progress?.phase ?? null} steps={progress?.steps} accent={data.accentColor} />
      {songToTrim && (
        <AudioTrimmer
          file={songToTrim}
          onDone={(song, trimmed) => uploadSong(songToTrim, song, trimmed)}
          onCancel={() => setSongToTrim(null)}
        />
      )}
      {checkoutOpen && (
        <CheckoutSheet
          templateId={templateId}
          designName={template.name}
          coupon={appliedCoupon}
          onCoupon={(code) => {
            setCoupon(code);
            if (!code) setAutoOff(true);
          }}
          devPrice={devOption}
          phone={ownerPhone}
          onPhone={setOwnerPhone}
          busy={publishing}
          error={publishError}
          onPay={payNow}
          onClose={() => setCheckoutOpen(false)}
        />
      )}
      {upgradeOpen && (
        <UpgradeSheet
          designs={designs}
          onLeave={persistDraft}
          onClose={() => setUpgradeOpen(false)}
          current={
            free
              ? undefined
              : {
                  name: designName,
                  price: payable,
                  was: templateListPriceInr(templateId),
                  onGoLive: () => {
                    setUpgradeOpen(false);
                    tryPublish();
                  },
                }
          }
        />
      )}
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        // onReady, not onLoad: onLoad fires only the first time the script
        // loads, so coming back to the editor (client-side navigation) left
        // the Pay button waiting forever. onReady also runs on every mount.
        onReady={() => setRazorpayReady(true)}
      />

      {/* Form panel */}
      <div
        ref={panelRef}
        className={`relative flex-1 flex-col overflow-y-auto overscroll-contain lg:flex lg:w-[440px] lg:overflow-hidden lg:flex-none lg:border-r lg:border-neutral-200 dark:lg:border-neutral-800 ${festive.formPaper} ${
          mobileView === "preview" ? "hidden lg:flex" : "flex"
        }`}
      >
        {wordingOpen && (
          <WordingPanel
            recorder={recorder}
            defaults={contentMessages[contentLocale]}
            value={data.wording ?? {}}
            onChange={(next) => update("wording", next)}
            onClose={() => {
              setWordingOpen(false);
              setWordingFocus(null);
            }}
            focusKey={wordingFocus}
            previewText={readPreviewText}
          />
        )}
        {/* The plum band: design name, title and the step bar. */}
        {/* Phones: pinned while the form scrolls, out of the way while typing. */}
        <div className={`${ed.band} ${keyboardOpen ? "max-lg:hidden" : ""}`}>
        {/* Decoration only on wide screens — phones need the room for the form. */}
        <div className="hidden lg:block">
          <Thoranam compact />
        </div>
        <header className={`items-center justify-between gap-3 px-4 pt-2 pb-1 lg:-mt-3 ${isEditMode ? "flex" : "hidden lg:flex"} lg:px-5 lg:pt-1 lg:pb-2`}>
          <div className="min-w-0">
            <p className={`truncate text-[11px] font-semibold tracking-[0.2em] uppercase ${ed.eyebrow}`}>
              {template.name}
            </p>
            <h1 className={`font-serif text-lg leading-tight font-bold ${ed.title}`}>
              {isEditMode ? t("editHeading") : t("createHeading")}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {isEditMode && editSlug && editToken && (
              <Link
                href={`/rsvps/${editSlug}?token=${editToken}`}
                className="text-xs font-semibold text-[#ffe9b8] hover:underline"
              >
                {t("viewRsvps")}
              </Link>
            )}
            {step !== "design" && (
              <button
                type="button"
                onClick={() => goTo("design")}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${ed.switch}`}
              >
                <Palette size={13} aria-hidden />
                {t("switchTemplate")}
              </button>
            )}
          </div>
        </header>

        {!loadingExisting && !loadError && <StepNav steps={steps} current={step} onSelect={goTo} />}
        </div>

        {loadingExisting ? (
          <div className="p-6 text-sm text-neutral-500">{t("loading")}</div>
        ) : loadError ? (
          <div className="p-6 text-sm text-red-600">{loadError}</div>
        ) : (
          <div ref={formScrollRef} className="flex-1 px-4 py-4 lg:overflow-y-auto lg:px-5 lg:py-5">
            {draftNotice && (
              <div className="mb-5 rounded-2xl border border-[#e8b04a]/40 bg-[#fff6e0] px-3.5 py-2.5 text-xs text-[#5a3a12] shadow-sm dark:border-[#e8b04a]/30 dark:bg-[#2a0c27] dark:text-[#ffe9b8]">
                {confirmFresh ? (
                  <>
                    <p className="font-semibold">{t("startFreshConfirm")}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={startFresh}
                        className="rounded-full bg-[#3d1236] px-3.5 py-1.5 font-semibold text-[#ffe9b8] dark:bg-[#ffe9b8] dark:text-[#3d1236]"
                      >
                        {t("startFreshYes")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmFresh(false)}
                        className="rounded-full px-3.5 py-1.5 font-semibold underline"
                      >
                        {t("startFreshKeep")}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <p>
                      {draftNotice.kind === "restored"
                        ? t("draftRestored")
                        : t("draftCarried", { template: draftNotice.from })}
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      {!isEditMode && (
                        <button type="button" onClick={() => setConfirmFresh(true)} className="font-semibold underline">
                          {t("startFresh")}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDraftNotice(null)}
                        aria-label={t("dismiss")}
                        className="-m-1.5 rounded p-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                      >
                        <X size={14} aria-hidden />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <StepHeader step={currentStep} n={stepIndex + 1} total={steps.length} />
            <button
              type="button"
              onClick={() => setWordingOpen(true)}
              className="-mt-2 mb-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#c98f3a]/50 bg-[#c98f3a]/10 px-3.5 text-sm font-semibold text-[#7a4b12] hover:bg-[#c98f3a]/20 dark:text-[#ffd58a]"
            >
              <PenLine size={15} aria-hidden />
              {t("wording.open")}
            </button>

            {step === "design" && (
              <div className="space-y-7">
                {/* Other occasions live on the home page's design list. */}
                <Link
                  href="/templates"
                  onClick={persistDraft}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8b04a]/40 bg-[#fff6e0] px-4 py-3 text-sm text-[#5a3a12] dark:border-[#e8b04a]/30 dark:bg-[#2a0c27] dark:text-[#ffe9b8]"
                >
                  <span>{t("browseAllQ")}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-2">
                    {t("browseAll")}
                    <ArrowRight size={14} aria-hidden />
                  </span>
                </Link>
                <TemplatePicker
                  designs={designs}
                  currentId={templateId}
                  hrefFor={(id) =>
                    isEditMode
                      ? `/create/${id}?edit=${editSlug}&token=${editToken}&step=design`
                      : `/create/${id}?step=design${devOption ? "&dev_option=1" : ""}`
                  }
                  onLeave={persistDraft}
                />
                <ColorPicker
                  value={data.accentColor}
                  designColor={template.defaultAccent}
                  onChange={(c) => update("accentColor", c)}
                />
                <FontPicker
                  value={data.fontPairing}
                  sample={fontSample}
                  accent={data.accentColor}
                  onChange={(id) => update("fontPairing", id)}
                />
                <LanguagePicker
                  value={contentLocale}
                  onChange={switchContentLocale}
                  showTamilFontTip={contentLocale === "ta" && !data.fontPairing.startsWith("tamil")}
                  onUseTamilFont={() => update("fontPairing", "tamil-classic")}
                />
              </div>
            )}

            {step === "names" && (
              <div className="space-y-6">
                <div className={category.singlePerson ? "" : "grid gap-3 sm:grid-cols-2"}>
                  <Field label={category.personALabel}>
                    <input
                      className={inputClass}
                      value={data.brideName}
                      onChange={(e) => updateName("brideName", e.target.value)}
                      placeholder={t("namePlaceholderA")}
                    />
                  </Field>
                  {!category.singlePerson && (
                    <Field label={category.personBLabel}>
                      <input
                        className={inputClass}
                        value={data.groomName}
                        onChange={(e) => updateName("groomName", e.target.value)}
                        placeholder={t("namePlaceholderB")}
                      />
                    </Field>
                  )}
                </div>

                {/* Whose name comes first — everywhere: the opening, the names,
                    the families, the card and the link preview (lib/couple.ts). */}
                {!category.singlePerson && (
                  <div role="radiogroup" aria-label={t("nameOrder.label")}>
                    <p className="mb-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300">{t("nameOrder.label")}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(["bride-first", "groom-first"] as const).map((order) => {
                        const active = isGroomFirst(data.nameOrder, templateId) === (order === "groom-first");
                        const a = data.brideName.trim() || category.personALabel;
                        const b = data.groomName.trim() || category.personBLabel;
                        return (
                          <button
                            key={order}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => update("nameOrder", order)}
                            className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                              active
                                ? "border-[#c98f3a] bg-[#c98f3a]/15 text-[#7a4b12] dark:text-[#ffd58a]"
                                : "border-neutral-300 text-neutral-700 hover:border-[#c98f3a]/60 dark:border-neutral-700 dark:text-neutral-300"
                            }`}
                          >
                            <span className="line-clamp-2 break-words">{order === "groom-first" ? `${b} & ${a}` : `${a} & ${b}`}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">{t("nameOrder.hint")}</p>
                  </div>
                )}

                {inviteLineDefault !== null && (
                  <Field label={t("inviteLineLabel")}>
                    <textarea
                      className={`${inputClass} min-h-[4.5rem] resize-y`}
                      value={data.inviteLine ?? ""}
                      maxLength={160}
                      rows={2}
                      onChange={(e) => update("inviteLine", e.target.value)}
                      placeholder={inviteLineDefault}
                    />
                    <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">{t("inviteLineHint")}</span>
                  </Field>
                )}

                <Field label={category.dateLabel}>
                  <input
                    ref={dateRef}
                    type="date"
                    className={`${inputClass} ${dateOk ? "" : "border-red-400 dark:border-red-500"}`}
                    value={data.weddingDate}
                    // The picker won't offer past days (a proposal's date may be past).
                    min={category.allowPastDate || !today ? undefined : today}
                    onChange={(e) => update("weddingDate", e.target.value)}
                    aria-invalid={!dateOk}
                    aria-describedby={dateOk ? undefined : "date-error"}
                  />
                </Field>
                {!dateOk && (
                  <p id="date-error" className="-mt-4 text-xs text-red-600 dark:text-red-400">
                    {t("errDatePast")}
                  </p>
                )}

                {/* Names always shrink to fit their line; this is the couple's
                    own size on top (lib/types NAME_SIZE_*). */}
                <div className="rounded-2xl border border-neutral-200 px-4 py-3 dark:border-neutral-800">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="name-size" className="flex items-center gap-2 text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      <Type size={16} className="text-[#b0791f] dark:text-[#ffd35c]" aria-hidden />
                      {t("nameSize")}
                    </label>
                    <span className="flex items-center gap-2 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                      {Math.round((data.nameSize ?? 1) * 100)}%
                      {(data.nameSize ?? 1) !== 1 && (
                        <button type="button" onClick={() => update("nameSize", 1)} className="font-semibold text-[#b0791f] underline dark:text-[#ffd35c]">
                          {t("nameSizeReset")}
                        </button>
                      )}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <span aria-hidden className="text-xs font-semibold text-neutral-400">A</span>
                    <input
                      id="name-size"
                      type="range"
                      min={NAME_SIZE_MIN}
                      max={NAME_SIZE_MAX}
                      step={0.05}
                      value={data.nameSize ?? 1}
                      onChange={(e) => update("nameSize", Number(e.target.value))}
                      className="h-2 flex-1 accent-[#c98f3a]"
                    />
                    <span aria-hidden className="text-lg font-semibold text-neutral-400">A</span>
                  </div>
                  <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">{t("nameSizeHint")}</p>
                </div>

                {template.category === "wedding" && (
                  <ExtraCard icon={Sparkles} title={t("monogramTitle")} summary={monogramText}>
                    <div className="grid grid-cols-2 items-end gap-3">
                      <Field label={t("monogramFirst")}>
                        <input
                          className={inputClass}
                          value={data.monogram?.a ?? ""}
                          maxLength={8}
                          onChange={(e) => updateMonogram("a", e.target.value)}
                          placeholder={firstGrapheme(data.brideName)}
                        />
                      </Field>
                      <Field label={t("monogramSecond")}>
                        <input
                          className={inputClass}
                          value={data.monogram?.b ?? ""}
                          maxLength={8}
                          onChange={(e) => updateMonogram("b", e.target.value)}
                          placeholder={firstGrapheme(data.groomName)}
                        />
                      </Field>
                    </div>
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{t("monogramHint")}</p>
                  </ExtraCard>
                )}

                {cardWordingDefaults && (
                  <ExtraCard
                    icon={PenLine}
                    title={t("cardWordingTitle")}
                    summary={data.cardWording?.title?.trim() || cardWordingDefaults.title}
                  >
                    <p className="text-xs text-neutral-400 dark:text-neutral-500">{t("cardWordingHint")}</p>
                    {CARD_WORDING_KEYS.map((k) => {
                      const long = CARD_WORDING_MAX[k] > 120;
                      const props = {
                        className: inputClass,
                        value: data.cardWording?.[k] ?? "",
                        maxLength: CARD_WORDING_MAX[k],
                        placeholder: cardWordingDefaults[k],
                      };
                      return (
                        <Field key={k} label={t(`cardWording.${k}`)}>
                          {long ? (
                            <textarea {...props} rows={3} onChange={(e) => updateCardWording(k, e.target.value)} />
                          ) : (
                            <input {...props} onChange={(e) => updateCardWording(k, e.target.value)} />
                          )}
                        </Field>
                      );
                    })}
                  </ExtraCard>
                )}

                {category.singlePerson && familySection}
              </div>
            )}

            {step === "events" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50/70 px-3 py-2 dark:bg-amber-950/30">
                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">{t("eventSchedule")}</span>
                  <SectionToggle enabled={data.sections.schedule} onChange={(v) => updateSection("schedule", v)} />
                </div>
                <div className={`space-y-4 transition-opacity ${!data.sections.schedule ? "opacity-45" : ""}`}>
                  {headingDefaults && (
                    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                      <h3 className="mb-1 font-serif text-lg font-bold text-neutral-900 dark:text-neutral-50">{t("eventsHeadingTitle")}</h3>
                      <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">{t("eventsHeadingHint")}</p>
                      <div className="space-y-3">
                        <Field label={t("eventsKickerLabel")}>
                          <input
                            className={inputClass}
                            value={data.eventsKicker ?? ""}
                            maxLength={60}
                            onChange={(e) => update("eventsKicker", e.target.value)}
                            placeholder={headingDefaults.kicker}
                          />
                        </Field>
                        <Field label={t("eventsTitleLabel")}>
                          <input
                            className={`${inputClass} disabled:opacity-50`}
                            value={data.eventsTitle ?? ""}
                            maxLength={60}
                            disabled={Boolean(data.eventsTitleHidden)}
                            onChange={(e) => update("eventsTitle", e.target.value)}
                            placeholder={headingDefaults.title}
                          />
                        </Field>
                        {headingDefaults.canHide && (
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm text-neutral-700 dark:text-neutral-300">{t("eventsTitleShow")}</span>
                            <SectionToggle enabled={!data.eventsTitleHidden} onChange={(v) => update("eventsTitleHidden", !v)} />
                          </div>
                        )}
                      </div>
                    </section>
                  )}
                  <EventFields
                    title={category.eventALabel}
                    time={data.ceremonyTime}
                    venue={data.ceremonyVenue}
                    placeholders={{
                      time: t("ceremonyPlaceholderTime"),
                      venue: t("ceremonyPlaceholderVenue"),
                      address: t("ceremonyPlaceholderAddress"),
                    }}
                    onTime={(v) => update("ceremonyTime", v)}
                    onVenue={(f, v) => updateVenue("ceremonyVenue", f, v)}
                    mapSearch={mapSearchFor("ceremonyVenue")}
                    name={data.eventALabel}
                    onName={(v) => update("eventALabel", v)}
                    included={eventIncluded("a")}
                    onInclude={category.eventBLabel ? (on) => includeEvent("a", on) : undefined}
                  />
                  {category.eventBLabel && (
                    <EventFields
                      title={category.eventBLabel}
                      time={data.receptionTime}
                      venue={data.receptionVenue}
                      placeholders={{
                        time: t("receptionPlaceholderTime"),
                        venue: t("receptionPlaceholderVenue"),
                        address: t("receptionPlaceholderAddress"),
                      }}
                      onTime={(v) => update("receptionTime", v)}
                      onVenue={(f, v) => updateVenue("receptionVenue", f, v)}
                      mapSearch={mapSearchFor("receptionVenue")}
                      name={data.eventBLabel}
                      onName={(v) => update("eventBLabel", v)}
                      date={data.receptionDate}
                      onDate={(v) => update("receptionDate", v)}
                      included={eventIncluded("b")}
                      onInclude={(on) => includeEvent("b", on)}
                    />
                  )}
                  {extraEvents.map((e, i) => (
                    <EventFields
                      // Removing one moves the rest up: start their fields afresh.
                      key={`${i}/${extraEvents.length}`}
                      title={t("extraEventTitle", { n: nextEvent - extraEvents.length + i })}
                      time={e.time}
                      venue={e.venue}
                      placeholders={{
                        time: t("ceremonyPlaceholderTime"),
                        venue: t("ceremonyPlaceholderVenue"),
                        address: t("ceremonyPlaceholderAddress"),
                      }}
                      onTime={(v) => updateExtraEvent(i, { time: v })}
                      onVenue={(f, v) => updateVenue(i, f, v)}
                      mapSearch={mapSearchFor(i)}
                      name={e.label}
                      onName={(v) => updateExtraEvent(i, { label: v })}
                      date={e.date}
                      onDate={(v) => updateExtraEvent(i, { date: v })}
                      onRemove={() => update("extraEvents", extraEvents.filter((_, j) => j !== i))}
                    />
                  ))}
                  {nextEvent <= MAX_EVENTS && (
                    <button
                      type="button"
                      onClick={addExtraEvent}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    >
                      <Plus size={14} aria-hidden />
                      {t("addEvent", { count: nextEvent - 1, max: MAX_EVENTS })}
                    </button>
                  )}
                  {/* The town shown with the functions and in the link preview
                      (also the travel guide's city, under Photos → Extras). */}
                  <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                    <Field label={t("eventCityLabel")}>
                      <input
                        className={inputClass}
                        value={data.travel.city}
                        maxLength={60}
                        onChange={(e) => update("travel", { ...data.travel, city: e.target.value })}
                        placeholder={t("eventCityPlaceholder")}
                      />
                      <span className="mt-1 block text-xs text-neutral-500 dark:text-neutral-400">{t("eventCityHint")}</span>
                    </Field>
                  </section>
                </div>
              </div>
            )}

            {step === "story" && (
              <div className="space-y-8">
                <FormSection
                  title={category.storyTitle}
                  toggle={{ enabled: data.sections.story, onChange: (v) => updateSection("story", v) }}
                >
                  <StoryPicker
                    options={(STORY_PRESETS[template.category] ?? []).map((id) => ({
                      id,
                      title: tPresets(`${template.category}.${id}.title`),
                      tag: tPresets(`${template.category}.${id}.tag`),
                      preview: fillStory(id, data.brideName, data.groomName),
                    }))}
                    selectedId={
                      storyPreset && data.story === fillStory(storyPreset, data.brideName, data.groomName)
                        ? storyPreset
                        : null
                    }
                    onChoose={chooseStory}
                    onWriteOwn={writeOwnStory}
                  />
                  <textarea
                    ref={storyRef}
                    className={inputClass}
                    rows={6}
                    lang={scriptLang(data.story)}
                    value={data.story}
                    onChange={(e) => update("story", e.target.value)}
                    placeholder={t("storyPlaceholder")}
                  />
                </FormSection>

                {!category.singlePerson && familySection}

                {sectionHeadingDefaults && (
                  <SectionHeadingsEditor
                    value={data.headings ?? {}}
                    defaults={sectionHeadingDefaults}
                    onChange={(next) => update("headings", next)}
                  />
                )}
              </div>
            )}

            {step === "photos" && (
              <div className="space-y-8">
                <FormSection
                  title={t("photoGallery")}
                  toggle={{
                    enabled: data.sections.gallery,
                    onChange: (v) => updateSection("gallery", v),
                  }}
                >
                  <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                    {t("photoPlanHint")}
                  </p>
                  <PhotoList
                    templateId={data.templateId}
                    photos={photos}
                    galleryShown={data.sections.gallery}
                    onReorder={(next) => setData((d) => ({ ...d, photos: next }))}
                    onRemove={removePhoto}
                    onMove={movePhoto}
                    onAdjust={(i) => void adjustPhoto(i)}
                  />
                  <AddPhotos count={photos.length} max={maxPhotosFor(data.templateId)} progress={photoProgress} onPick={pickPhotos} />
                  {photos.length < maxPhotosFor(data.templateId) && (
                    <button
                      type="button"
                      onClick={() => setPhotoLibraryOpen(true)}
                      className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
                    >
                      {t("photoLibrary.open")}
                    </button>
                  )}
                  {photoLibraryOpen && (
                    <PhotoLibrary
                      category={template.category}
                      room={maxPhotosFor(data.templateId) - photos.length}
                      existing={photos}
                      onClose={() => setPhotoLibraryOpen(false)}
                      onAdd={(srcs) => {
                        setPhotoLibraryOpen(false);
                        srcs.forEach(addPhotoUrl);
                      }}
                    />
                  )}
                  {crop && (
                    <PhotoCropper
                      key={crop.replace ?? crop.file.name}
                      file={crop.file}
                      initialAspect={crop.shape}
                      onCancel={() => setCrop(null)}
                      onApply={applyCrop}
                    />
                  )}
                </FormSection>

                {albumParts.length > 0 && (
                  <FormSection title={t("albumPartsTitle")}>
                    <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">{t("albumPartsHint")}</p>
                    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                      {albumParts
                        .filter((p) => !p.gallery || data.sections.gallery)
                        .map((p) => (
                          <li key={p.key} className="flex min-h-11 items-center justify-between gap-3 text-sm text-neutral-800 dark:text-neutral-200">
                            <span id={`part-${p.key}`} lang={contentLocale}>{p.title}</span>
                            {/* Drafts saved before these switches have no value: on. */}
                            <SectionToggle
                              labelledBy={`part-${p.key}`}
                              enabled={data.sections[p.key] ?? true}
                              onChange={(v) => updateSection(p.key, v)}
                            />
                          </li>
                        ))}
                    </ul>
                  </FormSection>
                )}

                {/* A YouTube video on the invitation (lib/youtube.ts). */}
                <ExtraCard
                  icon={Video}
                  title={t("videoTitle")}
                  summary={data.videoUrl ? (parseYouTube(data.videoUrl) ? data.videoUrl : t("videoInvalid")) : t("videoHint")}
                >
                  <Field label={t("videoLabel")}>
                    <input
                      type="url"
                      inputMode="url"
                      className={`${inputClass} ${data.videoUrl && !parseYouTube(data.videoUrl) ? "border-red-400 dark:border-red-500" : ""}`}
                      value={data.videoUrl ?? ""}
                      onChange={(e) => update("videoUrl", e.target.value)}
                      placeholder="https://youtu.be/…"
                    />
                  </Field>
                  <p className={`text-xs ${data.videoUrl && !parseYouTube(data.videoUrl) ? "text-red-600 dark:text-red-400" : "text-neutral-500 dark:text-neutral-400"}`}>
                    {data.videoUrl && !parseYouTube(data.videoUrl) ? t("videoInvalid") : t("videoHint")}
                  </p>
                </ExtraCard>

                <div>
                  <h3 className="mb-1 text-sm font-semibold text-neutral-800 dark:text-neutral-200">{t("extrasTitle")}</h3>
                  <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">{t("extrasHint")}</p>
                  <div className="space-y-2.5">
                    <ExtraCard
                      icon={Music}
                      title={t("musicTitle")}
                      summary={
                        data.backgroundMusic
                          ? findTrack(data.backgroundMusic)
                            ? t(`musicLibrary.tracks.${findTrack(data.backgroundMusic)!.id}.name`)
                            : t("musicLibrary.yourSong")
                          : t("musicHint")
                      }
                    >
                      <MusicPicker
                        category={template.category}
                        value={data.backgroundMusic}
                        onChange={(src) => update("backgroundMusic", src)}
                        uploading={uploadingMusic}
                        onUpload={handleMusicChange}
                        uploadLabel={
                          musicProgress !== null
                            ? t("optimizingAudio", { percent: Math.round(musicProgress * 100) })
                            : uploadingMusic
                              ? t("uploading")
                              : t("uploadAudio")
                        }
                      />
                    </ExtraCard>

                    <ExtraCard
                      icon={CalendarCheck}
                      title={t("guestRsvpTitle")}
                      summary={t("guestRsvpHint")}
                      toggle={{ enabled: data.sections.rsvp, onChange: (v) => updateSection("rsvp", v) }}
                    />

                    <ExtraCard
                      icon={HelpCircle}
                      title={t("thingsToKnowTitle")}
                      summary={t("questionCount", { count: data.faq.length })}
                      toggle={{ enabled: data.sections.faq, onChange: (v) => updateSection("faq", v) }}
                    >
                      <FaqFields
                        items={data.faq}
                        onChange={updateFaq}
                        onAdd={addFaqItem}
                        onRemove={removeFaqItem}
                      />
                    </ExtraCard>

                    <ExtraCard
                      icon={Camera}
                      title={t("guestPhotosTitle")}
                      summary={t("guestPhotosHint")}
                      toggle={{
                        enabled: data.sections.guestPhotos,
                        onChange: (v) => updateSection("guestPhotos", v),
                      }}
                    />

                    {/* Only the wedding (royal palace) layout renders these sections. */}
                    {template.category === "wedding" && (
                      <>
                        <ExtraCard
                          icon={Plane}
                          title={t("travelTitle")}
                          summary={t("travelHint")}
                          toggle={{ enabled: data.sections.travel, onChange: (v) => updateSection("travel", v) }}
                        >
                          <NearbyFill
                            label={t("nearbyFillTravel")}
                            state={nearbyState.travel}
                            onFill={() => fillFromVenue("travel")}
                            onFindVenue={() => goTo("events")}
                          />
                          <TravelFields
                            value={data.travel ?? EMPTY_TRAVEL}
                            onChange={(v) => update("travel", v)}
                          />
                        </ExtraCard>
                        <ExtraCard
                          icon={Landmark}
                          title={t("placesTitle")}
                          summary={t("placesHint")}
                          toggle={{ enabled: data.sections.places, onChange: (v) => updateSection("places", v) }}
                        >
                          <NearbyFill
                            label={t("nearbyFillPlaces")}
                            state={nearbyState.places}
                            onFill={() => fillFromVenue("places")}
                            onFindVenue={() => goTo("events")}
                          />
                          <PlacesFields value={data.places ?? []} onChange={(v) => update("places", v)} />
                        </ExtraCard>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            <StepFooter
              prev={steps[stepIndex - 1]}
              next={steps[stepIndex + 1]}
              onSelect={goTo}
              onFinish={() => setMobileView("preview")}
            />
          </div>
        )}

        <div
          className={`border-t border-neutral-200 p-4 dark:border-neutral-800 ${formFooterOnPhone ? "" : "hidden lg:block"}`}
        >
          {isEditMode && expiry?.expired && (
            <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold">{t("expiredBannerTitle")}</p>
              <p className="mt-1 text-xs">{t("expiredBannerBody")}</p>
              <button
                type="button"
                onClick={handleRestore}
                disabled={restoring || !razorpayReady}
                className="mt-2 w-full rounded-lg bg-amber-600 py-2 text-sm font-semibold text-white transition disabled:opacity-50"
              >
                {restoring ? t("processing") : t("restoreCta")}
              </button>
            </div>
          )}
          {isEditMode && expiry && !expiry.expired && expiry.expiresAt && (
            <p className="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
              {t("liveUntil", {
                date: new Intl.DateTimeFormat(uiLocale === "ta" ? "ta-IN" : "en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                }).format(expiry.expiresAt),
              })}
            </p>
          )}
          {publishError && <p className="mb-2 hidden text-sm text-red-600 lg:block">{publishError}</p>}
          {!isEditMode && !cardMode && !getTemplateConfig(templateId).price && (
            <OfferCountdown
              compact
              price={templatePriceInr(templateId)}
              was={templateListPriceInr(templateId) ?? undefined}
              className="mb-2 hidden lg:flex"
            />
          )}
          {!isEditMode && free && <p className="mb-2 hidden text-center text-xs text-neutral-500 lg:block dark:text-neutral-400">{t("freeUpsell")}</p>}
          {!isEditMode && cardMode && !free && (
            <button
              type="button"
              onClick={tryPublish}
              disabled={publishing}
              className="mb-2 hidden w-full items-center justify-center gap-1.5 rounded-full border border-[#e8b04a] px-3 py-2.5 text-[13px] font-semibold text-[#7a4a12] hover:bg-[#e8b04a]/10 lg:flex dark:text-[#ffd35c]"
            >
              <Sparkles size={14} aria-hidden />
              {t("goLiveLine", { price: payable })}
            </button>
          )}
          <div className="hidden lg:block">
          {isEditMode ? (
            <button
              onClick={handleSaveEdit}
              disabled={!canSubmit}
              className={`h-12 w-full rounded-full text-sm font-bold ${ed.gold}`}
            >
              {publishing ? t("saving") : t("saveChanges")}
            </button>
          ) : (
            <button
              onClick={cardMode ? downloadCard : tryPublish}
              disabled={publishing || downloading}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold ${ed.gold}`}
            >
              {cardMode ? (
                <>
                  <Download size={16} aria-hidden />
                  {downloading ? t("preparingCard") : t("downloadCardFree")}
                </>
              ) : (
                <>
                  {!publishing && <Sparkles size={16} aria-hidden />}
                  {publishing ? t("processing") : t("publishCta", { price: payable })}
                </>
              )}
            </button>
          )}
          {!isEditMode && !cardMode && (
            <button
              type="button"
              onClick={downloadCard}
              disabled={downloading}
              className="mt-2 flex w-full items-center justify-center gap-1.5 text-xs font-medium text-neutral-500 underline underline-offset-2 hover:text-neutral-700 dark:text-neutral-400"
            >
              <Download size={13} aria-hidden />
              {downloading ? t("preparingCard") : t("freeCardLink")}
            </button>
          )}
          </div>
        </div>
      </div>

      {/* Live preview panel */}
      <div
        className={`flex-1 flex-col overflow-hidden ${festive.previewStage} ${
          mobileView === "edit" ? "hidden lg:flex" : "flex"
        }`}
      >
        <div className={`hidden items-center justify-between px-4 py-2 lg:flex ${ed.band}`}>
          <div className="flex items-center gap-3">
            <p className={`text-xs font-semibold tracking-[0.2em] uppercase ${ed.eyebrow}`}>
              {t("previewLabel")}
            </p>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(REPLAY_INTRO_EVENT))}
              className="inline-flex h-8 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#ffe9b8]/75 hover:bg-[#ffe9b8]/10 hover:text-[#ffe9b8]"
            >
              <RotateCcw size={13} aria-hidden />
              {t("replayIntro")}
            </button>
            <button
              type="button"
              onClick={() => setWordingOpen(true)}
              className="inline-flex h-8 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#ffe9b8]/75 hover:bg-[#ffe9b8]/10 hover:text-[#ffe9b8]"
            >
              <PenLine size={13} aria-hidden />
              {t("wording.toolbar")}
            </button>
            {motionReducedElsewhere && (
              <span
                className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                title={t("motionForcedHint")}
              >
                {t("motionForced")}
              </span>
            )}
          </div>
          <div className={`inline-flex rounded-full p-1 ${ed.seg}`}>
            {[
              { id: "desktop", label: t("desktop"), icon: Monitor },
              { id: "tablet", label: t("tablet"), icon: Tablet },
              { id: "mobile", label: t("mobile"), icon: Smartphone },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPreviewDevice(id as typeof previewDevice)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                  previewDevice === id ? ed.segOn : ed.segBtn
                }`}
                aria-pressed={previewDevice === id}
              >
                <Icon size={14} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>
        {/* Phones: which screen to preview on. */}
        <div className={`justify-center px-3 py-1.5 lg:hidden ${isPhone ? "flex" : "hidden"}`}>
          <div className={`inline-flex rounded-full p-0.5 ${ed.seg}`}>
            {[
              { id: "mobile", label: t("mobile"), icon: Smartphone },
              { id: "tablet", label: t("tablet"), icon: Tablet },
              { id: "desktop", label: t("desktop"), icon: Monitor },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPhoneDevice(id as typeof phoneDevice)}
                className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition ${
                  phoneDevice === id ? ed.segOn : ed.segBtn
                }`}
                aria-pressed={phoneDevice === id}
              >
                <Icon size={12} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
        <div ref={previewRootRef} className="h-full overflow-y-auto" data-preview-root>
          <div
            style={zoomW ? { width: zoomW, zoom: previewW / zoomW } : undefined}
            className={`mx-auto min-h-full bg-white shadow-sm transition-[max-width] duration-300 dark:bg-neutral-900 ${
              previewDevice === "mobile"
                ? "max-w-[390px]"
                : previewDevice === "tablet"
                  ? "max-w-[768px]"
                  : "max-w-none"
            }`}
          >
            <NextIntlClientProvider locale={contentLocale} messages={previewMessages} timeZone={timeZone}>
              <div lang={contentLocale}>
                <InvitationView data={data} slug={editSlug ?? "preview"} mode="preview" />
              </div>
            </NextIntlClientProvider>
          </div>
        </div>
        <PreviewWatermark />
        <InspectGuard />
        {/* The guests' music button, in the corner of the preview: same
            track, autoplay on a tap inside the preview, looping. */}
        <NextIntlClientProvider locale={contentLocale} messages={contentMessages[contentLocale]} timeZone={timeZone}>
          <AudioToggle
            preview
            src={data.backgroundMusic || undefined}
            templateId={data.templateId}
            accentColor={data.accentColor}
          />
        </NextIntlClientProvider>
        </div>
      </div>

      {/* Phones: one bar for switching Edit / Preview and the main action,
          clear of the home indicator, and out of the way while typing. */}
      {!keyboardOpen && (
        <div className={`px-3 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden ${ed.dock}`}>
          {publishError && <p className="mb-2 px-1 text-sm font-medium text-[#ffb4a8]">{publishError}</p>}
          {!isEditMode && free && <p className="mb-2 text-center text-[11px] text-[#ffe9b8]/75">{t("freeUpsellShort")}</p>}
          {!isEditMode && cardMode && !free && (
            <button
              type="button"
              onClick={tryPublish}
              disabled={publishing}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#e8b04a]/60 px-3 py-1.5 text-[12px] font-semibold text-[#ffd35c]"
            >
              <Sparkles size={13} aria-hidden />
              {t("goLiveLine", { price: payable })}
            </button>
          )}
          {!isEditMode && !cardMode && (
            <button
              type="button"
              onClick={downloadCard}
              disabled={downloading}
              className="mb-2 flex w-full items-center justify-center gap-1.5 text-[11.5px] text-[#ffe9b8]/80 underline underline-offset-2"
            >
              <Download size={12} aria-hidden />
              {downloading ? t("preparingCard") : t("freeCardLink")}
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className={`flex shrink-0 rounded-full p-1 ${ed.seg}`} role="tablist">
              {(["edit", "preview"] as const).map((view) => {
                const active = mobileView === view;
                const Icon = view === "edit" ? PenLine : Eye;
                return (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobileView(view)}
                    className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition ${
                      active ? ed.segOn : ed.segBtn
                    }`}
                  >
                    <Icon size={15} aria-hidden />
                    {t(view === "edit" ? "editTab" : "previewTab")}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={isEditMode ? handleSaveEdit : cardMode ? downloadCard : tryPublish}
              disabled={isEditMode ? !canSubmit : publishing || downloading}
              className={`flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold ${ed.gold}`}
            >
              {isEditMode ? (
                publishing ? t("saving") : t("saveChanges")
              ) : cardMode ? (
                <>
                  <Download size={16} aria-hidden className="shrink-0" />
                  <span className="truncate">{downloading ? t("preparingCard") : t("downloadCardShort")}</span>
                </>
              ) : publishing ? (
                t("processing")
              ) : (
                <>
                  <Sparkles size={16} aria-hidden className="shrink-0 max-[389px]:hidden" />
                  <span className="truncate">{t("publishLabel")}</span>
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-xs ${ed.price}`}>
                    {templateListPriceInr(templateId) && (
                      <s className="mr-1 font-medium opacity-60">₹{templateListPriceInr(templateId)}</s>
                    )}
                    ₹{payable}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
