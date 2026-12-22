"use client";

import { useState } from "react";
import type { User } from "firebase/auth";
import { whatsappUrl } from "@/lib/share";

export interface Found {
  slug: string;
  title: string;
  status: string;
  editUrl: string;
  ownerPhone: string;
  paymentId: string;
}

/** An invitation's edit link and the buyer's number (admins only). */
export async function findOwner(user: User, invite: string): Promise<Found> {
  const res = await fetch(`/api/admin/owner?invite=${encodeURIComponent(invite)}`, {
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Couldn't look that up.");
  return json;
}

const pill = "rounded-full border px-3 py-1.5 text-sm font-semibold";

export function CopyButton({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<"" | "Copied" | "Couldn't copy">("");
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard
          .writeText(text)
          .then(() => setState("Copied"), () => setState("Couldn't copy"))
          .then(() => setTimeout(() => setState(""), 2000))
      }
      className={pill}
    >
      {state || label}
    </button>
  );
}

/** What support can do with one invitation: its links, the editor, WhatsApp. */
export function OwnerLinks({ found }: { found: Found }) {
  const message = `Hi! Here is the private edit link for your invitation (${found.title}). Use it to change anything or see RSVPs; please don't share it with guests:\n${found.editUrl}`;
  return (
    <div className="mt-3 space-y-2 text-sm">
      <p>
        <strong>{found.title || found.slug}</strong> · {found.status}
        {found.paymentId ? ` · ${found.paymentId}` : ""}
        {found.ownerPhone ? ` · ${found.ownerPhone}` : " · no number on file"}
      </p>
      <input readOnly aria-label="Edit link" value={found.editUrl} onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800" />
      <div className="flex flex-wrap gap-2">
        <a href={found.editUrl} target="_blank" rel="noreferrer" className={`${pill} bg-neutral-900 text-white dark:bg-white dark:text-neutral-900`}>
          Open editor
        </a>
        <CopyButton label="Copy edit link" text={found.editUrl} />
        <CopyButton label="Copy guest link" text={`${window.location.origin}/invite/${found.slug}`} />
        <CopyButton label="Copy message" text={message} />
        {found.ownerPhone && (
          <a href={whatsappUrl(message, found.ownerPhone)} target="_blank" rel="noreferrer" className="rounded-full bg-[#25D366] px-3 py-1.5 font-semibold text-white">
            Send on WhatsApp
          </a>
        )}
      </div>
      <p className="text-xs text-neutral-500">Saving in the editor changes the live invitation straight away.</p>
    </div>
  );
}

/**
 * Support: paste a couple's invitation link, get its edit link and their
 * number, and send it to them on WhatsApp (app/api/admin/owner).
 */
export default function OwnerLookup({ user, card }: { user: User; card: string }) {
  const [invite, setInvite] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState("");

  async function find(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFound(null);
    try {
      setFound(await findOwner(user, invite));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className={card}>
      <h2 className="font-semibold">Find an edit link (support)</h2>
      <p className="mt-1 text-sm text-neutral-500">Paste a couple&apos;s invitation link to get their edit link and send it to them.</p>
      <form onSubmit={find} className="mt-3 flex flex-wrap gap-2">
        <input
          value={invite}
          onChange={(e) => setInvite(e.target.value)}
          placeholder="https://inviteforyou.in/invite/…"
          className="min-w-[16rem] flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button type="submit" className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-neutral-900">
          Find
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {found && <OwnerLinks found={found} />}
    </section>
  );
}
