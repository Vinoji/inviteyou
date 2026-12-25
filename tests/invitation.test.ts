import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseIsoDate, startMs } from "@/lib/calendar";
import { inkOn, inkOnWhite, isDark } from "@/lib/color";
import { isRealDay } from "@/lib/dates";
import { expiresAt, isExpired } from "@/lib/expiry";
import { getDefaultInvitationData, withoutUnseenSamples } from "@/lib/i18n/defaultContent";
import { pauseInBackground } from "@/lib/media/pauseInBackground";
import { galleryPhotos, photoRole } from "@/lib/photoPlan";
import { cleanInvitation } from "@/lib/sanitize";
import { DEFAULT_SECTIONS } from "@/lib/types";
import en from "@/messages/en.json";
import ta from "@/messages/ta.json";

const wedding = { templateId: "traditional-gold", brideName: " Priya ", groomName: "Arjun", weddingDate: "2099-01-24" };
const cleaned = (extra: object, opts?: Parameters<typeof cleanInvitation>[1]) => {
  const r = cleanInvitation({ ...wedding, ...extra }, opts);
  assert.ok(r.ok, r.ok ? "" : r.error);
  return r.data;
};

test("an invitation needs a real design, its names and a date that exists", () => {
  assert.equal(cleaned({}).brideName, "Priya");
  for (const bad of [{ templateId: "nope" }, { groomName: "" }, { weddingDate: "2099-02-30" }, { weddingDate: "2020-01-01" }]) {
    assert.equal(cleanInvitation({ ...wedding, ...bad }).ok, false, JSON.stringify(bad));
  }
  assert.equal(cleanInvitation(null).ok, false);
});

test("a past date is fine when it's the saved one, or for a card", () => {
  assert.equal(cleaned({ weddingDate: "2020-01-01" }, { savedDate: "2020-01-01" }).weddingDate, "2020-01-01");
  assert.equal(cleaned({ weddingDate: "2020-01-01" }, { anyDate: true }).weddingDate, "2020-01-01");
});

test("links and files from elsewhere are dropped", () => {
  const data = cleaned({
    photos: ["https://example.com/a.jpg"],
    backgroundMusic: "https://example.com/a.mp3",
    ceremonyVenue: { name: "Hall", address: "", mapsLink: "javascript:alert(1)" },
  });
  assert.deepEqual(data.photos, []);
  assert.equal(data.backgroundMusic, "");
  assert.equal(data.ceremonyVenue.mapsLink, "");
});

test("a field the browser didn't send isn't saved as empty", () => {
  assert.equal("wording" in cleaned({}), false);
  assert.equal(cleaned({ eventALabel: "Muhurtham" }).eventALabel, "Muhurtham");
});

test("only days that exist count as dates", () => {
  assert.equal(isRealDay("2028-02-29"), true);
  for (const bad of ["2027-02-29", "2027-13-01", "2027-1-1", "", undefined]) assert.equal(isRealDay(bad), false, String(bad));
});

test("dates are shown and counted down to in India time, wherever the guest is", () => {
  assert.equal(parseIsoDate("2027-01-24")?.toISOString(), "2027-01-24T12:00:00.000Z");
  assert.equal(parseIsoDate("2027-02-30"), null);
  assert.equal(new Date(startMs("2027-01-24", "6:30 PM")).toISOString(), "2027-01-24T13:00:00.000Z");
  assert.equal(new Date(startMs("2027-01-24")).toISOString(), "2027-01-23T18:30:00.000Z");
});

test("an invitation ends 10 days after its last function, or later once restored", () => {
  const end = Date.parse("2027-02-03T23:59:59.999+05:30");
  assert.equal(expiresAt({ weddingDate: "2027-01-24" }), end);
  assert.equal(expiresAt({ weddingDate: "2027-01-20", receptionDate: "2027-01-24" }), end);
  assert.equal(expiresAt({ weddingDate: "2027-01-24", restoredUntil: end + 5 }), end + 5);
  assert.equal(expiresAt({ weddingDate: "" }), null);
  assert.equal(isExpired({ weddingDate: "2027-01-24" }, end), false);
  assert.equal(isExpired({ weddingDate: "2027-01-24" }, end + 1), true);
});

test("sample text the owner never saw in the preview stays off the live page", () => {
  const seedsOf = (id: string) =>
    [en, ta].map((messages) => {
      const get = (key: string): unknown => key.split(".").reduce((o, k) => (o as Record<string, unknown>)[k], messages.defaultContent as unknown);
      return getDefaultInvitationData(id, Object.assign((key: string) => get(key) as string, { raw: get }));
    });
  const [seed, tamil] = seedsOf("living-temple");
  const mine = [{ relation: "parents" as const, name: "Mr. & Mrs. Nair", label: "" }];
  const temple = withoutUnseenSamples({ ...seed, brideFamily: mine, groomFamily: tamil.groomFamily }, [seed, tamil]);
  assert.deepEqual([temple.brideFamily, temple.groomFamily, temple.story], [mine, [], seed.story]);

  const [journey] = seedsOf("temple-journey");
  const named = { ...journey, brideName: "Meena", groomName: "Karthik", story: journey.story.replace("Priya", "Meena").replace("Arjun", "Karthik") };
  assert.equal(withoutUnseenSamples(named, seedsOf("temple-journey")).story, "");
  assert.equal(withoutUnseenSamples({ ...named, story: "Our own words" }, seedsOf("temple-journey")).story, "Our own words");
});

test("text on an accent button can be read, also when the accent is pale", () => {
  assert.equal(inkOn("#7a1424"), "#fff");
  assert.equal(inkOnWhite("#7a1424"), "#7a1424");
  for (const pale of ["#ffffff", "#d4af37", "#FFF8E7"]) {
    assert.ok(isDark(inkOn(pale)), pale);
    assert.ok(isDark(inkOnWhite(pale)), pale);
  }
});

test("every photo has a place, also when the story it stands beside isn't shown", () => {
  const data = { ...cleaned({ story: "Hello" }), photos: ["first.jpg", "second.jpg"] };
  assert.deepEqual([photoRole(data, 0), galleryPhotos(data).length], ["story", 1]);
  for (const without of [{ ...data, story: " " }, { ...data, sections: { ...data.sections, story: false } }]) {
    assert.deepEqual([photoRole(without, 0), galleryPhotos(without).length], ["gallery", 2]);
  }
});

test("each premium page has its own photo plan", () => {
  const pages = [...readFileSync("components/invite/premium/registry.tsx", "utf8").matchAll(/^ {2}"([\w-]+)": [A-Z]\w+,$/gm)].map((m) => m[1]);
  assert.ok(pages.length > 60, `${pages.length} pages found`);
  // The label of the royal layout, for a design that isn't in the plan.
  const besideStory = pages.filter((templateId) => photoRole({ templateId, story: "Hello", sections: DEFAULT_SECTIONS }, 0) === "story");
  assert.deepEqual(besideStory, ["birthday-balloon-party", "baby-shower-balloons"]);
});

test("the song stops while the guest is in another app, and comes back only if it was playing", () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  (globalThis as { document?: unknown }).document = page;
  const song = { paused: false, pause: () => (song.paused = true), play: async () => void (song.paused = false) };
  const stop = pauseInBackground(() => song as unknown as HTMLAudioElement);
  const show = (hidden: boolean) => ((page.hidden = hidden), page.dispatchEvent(new Event("visibilitychange")), song.paused);
  assert.deepEqual([show(true), show(false)], [true, false]);
  song.pause(); // by the guest
  assert.deepEqual([show(true), show(false)], [true, true]);
  stop();
  delete (globalThis as { document?: unknown }).document;
});
