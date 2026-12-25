import assert from "node:assert/strict";
import { test } from "node:test";
import { hideTokens } from "@/lib/hideTokens";
import { waPhone } from "@/lib/share";

test("an owner's secret token never reaches analytics", () => {
  const seen = hideTokens({
    $current_url: "https://inviteforyou.in/create/x?edit=a-b&token=SECRET_1",
    nested: { href: "https://api.whatsapp.com/send?text=https%3A%2F%2Fx.in%2Frsvps%2Fa%3Ftoken%3DSECRET-2", list: ["?editToken=SECRET3&sent=sms"] },
    kept: "?ref=RAVI&step=design",
  });
  assert.equal(JSON.stringify(seen).includes("SECRET"), false);
  assert.equal(seen.kept, "?ref=RAVI&step=design");
  assert.equal(hideTokens(undefined), undefined);
});

test("phone numbers become the form WhatsApp wants", () => {
  const numbers = {
    "98765 43210": "919876543210",
    "09876543210": "919876543210",
    "+91 98765-43210": "919876543210",
    "+65 9123 4567": "6591234567",
    "0044 7911 123456": "447911123456",
    "+1 (415) 555-0132": "14155550132",
    "12345": "",
    "+0 1234 5678": "",
  };
  for (const [typed, expected] of Object.entries(numbers)) assert.equal(waPhone(typed), expected, typed);
});
