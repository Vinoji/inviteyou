/**
 * The couple's own words for any text a design shows (InvitationData.wording).
 *
 * Every design gets its fixed wording from the messages (`invite.palace.
 * family.heading`, `premium.lilac.eventsTitle`…). Rather than give each
 * design its own fields, the couple's words replace those messages where
 * the invitation is rendered (applyWording), so every design, old and new,
 * can be reworded line by line. A key set to "" hides that text.
 *
 * The editor learns which texts the current design shows by watching which
 * messages the preview reads (recordReads), in the order the page reads
 * them, and lists those it then finds on the page (WordingPanel).
 */

export type Wording = Record<string, string>;

/** Most lines a couple can change, and how long each may be. */
export const WORDING_MAX_KEYS = 400;
export const WORDING_MAX_LENGTH = 400;

const KEY_RE = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+){1,8}$/;
const ARG_RE = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

type Messages = { [key: string]: Messages | string };

/** Keeps `{name}` placeholders, drops any other braces or tags, and uses a
 * typographic apostrophe (a plain one is an escape character in messages). */
function cleanText(v: string): string {
  const kept: string[] = [];
  return v
    .slice(0, WORDING_MAX_LENGTH)
    .replace(/[<>\u0000]/g, "")
    .replace(/'/g, "’")
    .replace(ARG_RE, (m) => `\u0000${kept.push(m) - 1}\u0000`)
    .replace(/[{}]/g, "")
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => kept[Number(i)])
    .trim();
}

/** Server side: known-shaped keys only, each line cleaned; "" (hidden) is kept. */
export function sanitizeWording(v: unknown): Wording | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: Wording = {};
  let n = 0;
  for (const [key, value] of Object.entries(v as Record<string, unknown>)) {
    if (n >= WORDING_MAX_KEYS) break;
    if (typeof value !== "string" || key.length > 160 || !KEY_RE.test(key)) continue;
    out[key] = cleanText(value);
    n++;
  }
  return out;
}

/** Whether a design's message can be reworded: plain text, or text with
 * simple `{name}` placeholders (not plural/select forms or rich-text tags). */
export function isRewordable(message: unknown): message is string {
  if (typeof message !== "string" || !message.trim()) return false;
  if (message.includes("<")) return false;
  // Only simple {arg} placeholders: anything else with braces is ICU syntax.
  return !message.replace(ARG_RE, "").includes("{");
}

/** Lines the couple can't change: our credit, and notes only the editor's
 * preview shows. */
const LOCKED_KEY = /(disabledPreview|madeWith|poweredBy|watermark)$/i;
export function isLocked(path: string, message: string): boolean {
  return LOCKED_KEY.test(path) || /InviteForYou/i.test(message);
}

function argsOf(message: string): Set<string> {
  return new Set([...message.matchAll(ARG_RE)].map((m) => m[1]));
}

function leaf(messages: Messages, path: string): unknown {
  let at: unknown = messages;
  for (const part of path.split(".")) {
    if (!at || typeof at !== "object") return undefined;
    at = (at as Messages)[part];
  }
  return at;
}

/**
 * The messages with the couple's words in place. Only the objects along a
 * changed path are copied, so the rest is shared. A line is used only where
 * the design has a rewordable message at that key, and keeps only the
 * placeholders that message has (so it can't break the formatting).
 */
export function applyWording<M extends object>(messages: M, wording: Wording | undefined): M {
  if (!wording) return messages;
  let out = messages as unknown as Messages;
  for (const [key, raw] of Object.entries(wording)) {
    const original = leaf(messages as unknown as Messages, key);
    if (!isRewordable(original) || isLocked(key, original) || typeof raw !== "string") continue;
    const allowed = argsOf(original);
    const text = cleanText(raw).replace(ARG_RE, (m, name: string) => (allowed.has(name) ? m : name));
    out = setPath(out, key.split("."), text);
  }
  return out as unknown as M;
}

function setPath(obj: Messages, parts: string[], value: string): Messages {
  const [head, ...rest] = parts;
  const copy: Messages = { ...obj };
  copy[head] = rest.length ? setPath((obj[head] as Messages) ?? {}, rest, value) : value;
  return copy;
}

/* ------------------------------------------------------------------ */
/* Which texts the preview shows                                       */
/* ------------------------------------------------------------------ */

export type WordingRecorder = {
  /** Message paths read while rendering, in the order the page read them. */
  paths: Set<string>;
  version: number;
  listeners: Set<() => void>;
  scheduled: boolean;
};

export function createRecorder(): WordingRecorder {
  return { paths: new Set(), version: 0, listeners: new Set(), scheduled: false };
}

/** Tell the editor's list about new texts, after the render (not during it). */
function notify(r: WordingRecorder) {
  if (r.scheduled) return;
  r.scheduled = true;
  setTimeout(() => {
    r.scheduled = false;
    r.version++;
    r.listeners.forEach((l) => l());
  }, 250);
}

/**
 * The messages, watched: each text the invitation reads is noted in the
 * recorder. Proxies are made lazily and kept per object, so reading stays
 * cheap and the same object always gives the same proxy.
 */
export function recordReads<M extends object>(messages: M, r: WordingRecorder): M {
  const proxies = new WeakMap<object, object>();
  const wrap = (target: object, base: string): object => {
    const known = proxies.get(target);
    if (known) return known;
    const proxy = new Proxy(target, {
      get(t, prop, receiver) {
        const value = Reflect.get(t, prop, receiver);
        if (typeof prop !== "string") return value;
        const path = base ? `${base}.${prop}` : prop;
        if (typeof value === "string") {
          if (!r.paths.has(path) && isRewordable(value) && !isLocked(path, value)) {
            r.paths.add(path);
            notify(r);
          }
          return value;
        }
        return value && typeof value === "object" && !Array.isArray(value) ? wrap(value, path) : value;
      },
    });
    proxies.set(target, proxy);
    return proxy;
  };
  return wrap(messages, "") as M;
}

/** The message at a path (the design's own words, for placeholders). */
export function messageAt(messages: object, path: string): string {
  const v = leaf(messages as Messages, path);
  return typeof v === "string" ? v : "";
}
