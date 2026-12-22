"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { whatsappUrl } from "@/lib/share";
import { CopyButton } from "./OwnerLookup";

interface Order {
  id: string;
  status: "paid" | "sent";
  style: string;
  names: string;
  date: string;
  venue: string;
  notes: string;
  phone: string;
  email: string;
  sendBy: "whatsapp" | "email" | "sms";
  photos: string[];
  reference?: string;
  prompt: string;
  paidAt: number;
  test?: boolean;
}

const pill = "rounded-full border px-3 py-1.5 text-sm font-semibold";
const DAY = 86_400_000;

/** Time left of the 24 hours promised on /caricature. */
function due(paidAt: number, now: number) {
  const hours = Math.round((paidAt + DAY - now) / 3_600_000);
  return hours >= 0 ? `${hours}h left` : `${-hours}h late`;
}

/** Caricature postcards to make and send (app/api/admin/caricature). */
export default function CaricatureOrders({ user, card }: { user: User; card: string }) {
  const [data, setData] = useState<{ orders: Order[]; at: number } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  const call = useCallback(
    async (init?: RequestInit) => {
      const res = await fetch("/api/admin/caricature", { ...init, headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: "no-store" });
      if (!res.ok) throw new Error();
      return res.json();
    },
    [user]
  );
  const load = useCallback(
    () => call().then((j) => (setError(""), setData({ orders: j.orders, at: Date.now() })), () => setError("Couldn't load the caricature orders.")),
    [call]
  );
  useEffect(() => {
    load();
  }, [load]);

  async function mark(id: string, sent: boolean) {
    setSaving(id);
    await call({ method: "POST", body: JSON.stringify({ id, sent }) }).then(load, () => setError("Couldn't save that. Please try again."));
    setSaving("");
  }

  const todo = data?.orders.filter((o) => o.status === "paid").length ?? 0;
  return (
    <section className={card}>
      <h2 className="font-semibold">Caricature postcards{data ? ` · ${todo} to send` : ""}</h2>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {!data && !error && <p className="mt-2 text-sm text-neutral-500">Loading…</p>}
      {data?.orders.length === 0 && <p className="mt-2 text-sm text-neutral-500">No orders yet.</p>}
      <ul className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-800">
        {data?.orders.map((o) => {
          const message = `Hi! Your caricature postcard for ${o.names} is ready. Please check the names, date and venue, and tell us if anything needs a change. Thank you for choosing InviteForYou!`;
          const send = {
            whatsapp: whatsappUrl(message, o.phone),
            email: `mailto:${o.email}?subject=${encodeURIComponent("Your caricature postcard is ready")}&body=${encodeURIComponent(message)}`,
            sms: `sms:${o.phone}?&body=${encodeURIComponent(message)}`,
          };
          return (
            <li key={o.id} className={`space-y-2 py-4 text-sm ${o.status === "sent" ? "opacity-60" : ""}`}>
              <p>
                <strong>{o.names}</strong> · {o.style} · {o.id.slice(0, 6).toUpperCase()} · {o.status === "sent" ? "sent" : due(o.paidAt, data.at)}
                {o.test ? " · TEST" : ""}
              </p>
              <p className="whitespace-pre-line">
                {o.date} · {o.venue}
              </p>
              {o.notes && <p className="whitespace-pre-line text-neutral-600 dark:text-neutral-400">“{o.notes}”</p>}
              <p>
                Send by <strong>{o.sendBy}</strong> · {o.phone}
                {o.email ? ` · ${o.email}` : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                {o.photos.map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className={pill}>
                    Photo {i + 1}
                  </a>
                ))}
                {o.reference && (
                  <a href={o.reference} target="_blank" rel="noreferrer" className={pill}>
                    Reference picture
                  </a>
                )}
                <CopyButton label="Copy image prompt" text={o.prompt} />
                <a href={send[o.sendBy]} target="_blank" rel="noreferrer" className={`${pill} border-transparent bg-[#25D366] text-[#08331a]`}>
                  Open {o.sendBy}
                </a>
                <button type="button" disabled={saving === o.id} onClick={() => mark(o.id, o.status === "paid")} className={`${pill} disabled:opacity-50`}>
                  {o.status === "paid" ? "Mark as sent" : "Not sent yet"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
