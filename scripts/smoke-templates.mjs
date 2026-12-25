// Smoke test for every visible design: its sample page in English and
// Tamil, and its editor, at phone width. Reports crashes, console errors,
// raw message keys / "undefined" / "NaN" on screen, sideways scroll, and
// whether the invitation rendered. Exits 1 when anything is found.
//
//   npm run build && npm start          (or any running server)
//   npm run smoke -- [base] [id ...]    (default base http://localhost:3000,
//                                        default ids: every visible design)
//   npm run smoke -- [base] --site      every page in the sitemap, each blog
//                                        post and My invitations, en and ta
//
// Nothing is written to the live database: the pages' API writes are blocked.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const PROJ = process.cwd();

const BASE = process.argv[2] || "http://localhost:3000";
const src = fs.readFileSync(path.join(PROJ, "lib/templates.ts"), "utf8");
const SITE = process.argv.includes("--site");
const IDS = SITE
  ? []
  : process.argv.slice(3).length
  ? process.argv.slice(3)
  : [...src.matchAll(/\n    id: "([^"]+)",/g)]
      .map((m) => m[1])
      .filter((id) => {
        const i = src.indexOf(`id: "${id}"`);
        return !/hidden: true/.test(src.slice(i, src.indexOf("\n  },", i)));
      });
const CONC = 4;
/** Where sideways scroll is looked for: small, usual and large phones, and a tablet. */
const WIDTHS = [360, 390, 412, 820];
const NOISE = /posthog|favicon|Failed to load resource|net::ERR|ERR_ABORTED|Download the React DevTools|hydrat|WebGL|THREE\.|GPU stall|third-party cookie|preload|permissions policy/i;
const KEY_RE = /\b(?:invite|premium|editor|common|categories|templates|site|landing|myInvitations)\.[a-z][A-Za-z0-9]*\.[A-Za-z0-9.]+\b/;

(async () => {
  const args = ["--use-gl=angle", "--use-angle=swiftshader"];
  const b = await chromium.launch({ args }).catch(() => {
    const cache = path.join(process.env.HOME ?? "", "Library/Caches/ms-playwright");
    const dir = fs.readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
    return chromium.launch({ args, executablePath: path.join(cache, dir, "chrome-mac/Chromium.app/Contents/MacOS/Chromium") });
  });
  const jobs = [];
  if (SITE) {
    // The sitemap's pages (served with the production host: keep the path),
    // every blog post linked from the blog, and My invitations.
    const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
    const paths = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
    for (const blog of ["/blog", "/ta/blog"]) {
      const html = await (await fetch(`${BASE}${blog}`)).text();
      for (const m of html.matchAll(/href="(\/(?:ta\/)?blog\/[a-z0-9-]+)"/g)) paths.add(m[1]);
    }
    paths.add("/my-invitations");
    paths.add("/ta/my-invitations");
    for (const p of paths) jobs.push({ id: p, loc: p.startsWith("/ta") ? "ta" : "en", kind: "site" });
  }
  for (const id of IDS) {
    jobs.push({ id, loc: "en", kind: "sample" });
    jobs.push({ id, loc: "ta", kind: "sample" });
    jobs.push({ id, loc: "en", kind: "editor" });
  }
  const problems = [];
  let done = 0;
  const work = async () => {
    while (jobs.length) {
      const j = jobs.shift();
      let ctx;
      try {
        ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: j.loc === "ta" ? "ta-IN" : "en-IN" });
      } catch (e) {
        console.log("PROBLEM could not open " + j.id + ": " + String(e.message).slice(0, 80));
        continue;
      }
      await ctx.route("**/api/**", (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
      const p = await ctx.newPage().catch(() => null);
      if (!p) {
        jobs.push(j); // try it again later
        await ctx.close().catch(() => {});
        continue;
      }
      const errs = [];
      p.on("pageerror", (e) => errs.push("PAGEERROR " + String(e.message).slice(0, 160)));
      p.on("console", (m) => {
        if (m.type() === "error" && !NOISE.test(m.text())) errs.push("console: " + m.text().slice(0, 160));
      });
      const url =
        j.kind === "site" ? `${BASE}${j.id}` : j.kind === "sample" ? `${BASE}/${j.loc}/sample/${j.id}` : `${BASE}/${j.loc}/create/${j.id}`;
      const issues = [];
      try {
        const res = await p.goto(url, { waitUntil: "domcontentloaded", timeout: 90000 });
        if (!res || res.status() !== 200) issues.push(`status ${res?.status()}`);
        await p.waitForTimeout(j.kind === "sample" ? 7000 : j.kind === "site" ? 2500 : 5000);
        // scroll through so every section renders
        await p.evaluate(async () => {
          const el = document.querySelector("[data-preview-root]") || document.scrollingElement;
          for (let y = 0; y < el.scrollHeight; y += 700) {
            el.scrollTop = y;
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 120));
          }
        });
        await p.waitForTimeout(800);
        const info = await p.evaluate((keySrc) => {
          const keyRe = new RegExp(keySrc);
          const text = document.body.innerText;
          const root = document.querySelector("[data-invite-root]") || document.querySelector("section");
          const raw = text.match(keyRe)?.[0] ?? "";
          const bad = (text.match(/\b(undefined|NaN|\[object Object\])\b/) || [])[0] || "";
          return { rendered: Boolean(root), raw, bad, len: text.length };
        }, KEY_RE.source);
        if (!info.rendered && j.kind !== "site") issues.push("not rendered");
        if (info.raw) issues.push(`raw key: ${info.raw}`);
        if (info.bad) issues.push(`shows "${info.bad}"`);
        if (info.len < 200) issues.push(`little text (${info.len})`);
        for (const width of WIDTHS) {
          await p.setViewportSize({ width, height: 844 });
          await p.waitForTimeout(200);
          // Not against innerWidth: on a phone it grows with a page that is too wide.
          const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (over > 2) issues.push(`sideways scroll ${over}px at ${width}px`);
        }
      } catch (e) {
        issues.push("ERR " + String(e.message).slice(0, 120));
      }
      issues.push(...[...new Set(errs)].slice(0, 4));
      if (issues.length) {
        const line = `${j.kind} ${j.loc} ${j.id}: ${issues.join(" | ")}`;
        problems.push(line);
        console.log("PROBLEM " + line);
      }
      done++;
      if (done % 30 === 0) console.log(`…${done}`);
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: CONC }, work));
  await b.close();
  console.log(SITE ? `checked ${done} site pages` : `checked ${IDS.length} designs (${done} pages)`);
  console.log(problems.length ? `${problems.length} problem(s), listed above` : "no problems");
  process.exit(problems.length ? 1 : 0);
})();
