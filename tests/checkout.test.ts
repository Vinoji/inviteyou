import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { confirmPayment } from "@/lib/checkout";
import { lastOrder, saveOrder } from "@/lib/draftStore";

/** Answers each try with the next item: a status, or "offline". */
function server(t: TestContext, answers: (number | "offline")[]) {
  t.mock.method(globalThis, "setTimeout", (done: () => void) => done());
  return t.mock.method(globalThis, "fetch", async () => {
    const next = answers.shift()!;
    if (next === "offline") throw new TypeError("Failed to fetch");
    return Response.json({ slug: "priya-arjun" }, { status: next });
  });
}

test("a payment is confirmed again after a lost connection or a failing server", async (t) => {
  const calls = server(t, ["offline", 500, 200]);
  assert.deepEqual(await confirmPayment("/api/verify-payment", { draftId: "d" }), { slug: "priya-arjun" });
  assert.equal(calls.mock.callCount(), 3);
});

test("a payment the server refuses isn't asked about again", async (t) => {
  const calls = server(t, [400]);
  assert.equal(await confirmPayment("/api/verify-payment", {}), null);
  assert.equal(calls.mock.callCount(), 1);
});

test("it gives up after four tries", async (t) => {
  const calls = server(t, ["offline", "offline", "offline", "offline"]);
  assert.equal(await confirmPayment("/api/verify-payment", {}), null);
  assert.equal(calls.mock.callCount(), 4);
});

test("the last order is remembered for its own draft, and blocked storage is no error", (t) => {
  assert.equal(lastOrder("d1"), null);
  const kept = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) },
  });
  t.after(() => Reflect.deleteProperty(globalThis, "localStorage"));
  saveOrder("d1", "order_1");
  assert.equal(lastOrder("d1"), "order_1");
  assert.equal(lastOrder("d2"), null);
});
