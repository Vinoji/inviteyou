import assert from "node:assert/strict";
import { test } from "node:test";
import type { AbstractIntlMessages } from "next-intl";
import { FESTIVAL_OFFERS } from "@/lib/festivals";
import { CLIENT_BASE, EDITOR_EXTRA, HOST_EXTRA, OWNER_EXTRA, pickMessages } from "@/lib/i18n/clientMessages";
import en from "@/messages/en.json";
import ta from "@/messages/ta.json";

/** Every text by its key, reduced to the {placeholders} it uses. */
function placeholders(texts: object, path = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(texts).flatMap(([key, v]) =>
      typeof v === "object"
        ? Object.entries(placeholders(v, `${path}${key}.`))
        : [[path + key, [...new Set(String(v).match(/\{\w+(?=[,}])/g))].sort().join(" ")]]
    )
  );
}

test("English and Tamil have the same texts with the same placeholders", () => {
  assert.deepEqual(placeholders(ta), placeholders(en));
});

test("every festival offer has its wording, before its first day comes", () => {
  for (const { theme } of FESTIVAL_OFFERS) assert.ok(theme in en.festivals, theme);
});

test("the browser is sent only the texts listed for it", () => {
  const all = { site: { nav: { create: "a", about: "b" }, terms: "c" }, templates: { gold: { name: "d", tagline: "e" } } };
  assert.deepEqual(pickMessages(all, ["site.nav.create", "templates.*.name"]), {
    site: { nav: { create: "a" } },
    templates: { gold: { name: "d" } },
  });
});

test("every text listed for the browser exists", () => {
  for (const path of [...CLIENT_BASE, ...EDITOR_EXTRA, ...HOST_EXTRA, ...OWNER_EXTRA]) {
    assert.match(JSON.stringify(pickMessages(en as object as AbstractIntlMessages, [path])), /":"/, path);
  }
});
