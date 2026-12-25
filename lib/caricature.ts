import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { getAdminApp, getAdminDb } from "./firebase-admin";
import type { OrderNotes } from "./payments";
import { CARICATURE_PRICE_INR, DEV_PRICE_INR, devPriceEnabled } from "./pricing";
import { STORAGE_BUCKET } from "./media/viaSite";

/**
 * The caricature postcard: a couple uploads their photo and card details and
 * pays (caricature/order → Razorpay → caricature/verify, or the webhook).
 * We make the card by hand and send it, working from the list on /admin.
 * Orders are caricatureOrders/{id}; photos are private files in Storage
 * (caricature/{id}/, closed to clients by storage.rules).
 */
export const CARICATURE_PRICE_PAISE = CARICATURE_PRICE_INR * 100;
export const CARICATURE_DEV_PRICE_PAISE = DEV_PRICE_INR * 100;
export const SEND_BY = ["whatsapp", "email", "sms"] as const;

const DAY = 86_400_000;
/** Unpaid orders go after a week; photos go 30 days after the card is sent. */
export const UNPAID_KEEP_MS = 7 * DAY;
export const SENT_KEEP_MS = 30 * DAY;

export interface CaricatureOrder {
  status: "pending_payment" | "paid" | "sent";
  /** A CARICATURE_STYLES id, or "custom" (their own idea). */
  style: string;
  names: string;
  date: string;
  venue: string;
  notes: string;
  phone: string;
  email: string;
  sendBy: (typeof SEND_BY)[number];
  locale: "en" | "ta";
  photos: string[];
  /** A picture of the look they want (Storage path). */
  reference?: string;
  createdAt: number;
  paidAt?: number;
  sentAt?: number;
  orderId?: string;
  paymentId?: string;
  test?: boolean;
  /** When sweepCaricatures clears it; absent while a paid card is still to be sent. */
  deleteAt?: number;
}

export const caricatureOrders = () => getAdminDb().collection("caricatureOrders");
export const caricatureBucket = () => getStorage(getAdminApp()).bucket(STORAGE_BUCKET);

export function isCaricatureOrder(order: { amount: number; notes: OrderNotes }, id?: string) {
  const priceOk =
    order.amount === CARICATURE_PRICE_PAISE ||
    (order.notes.devPrice === "1" && devPriceEnabled() && order.amount === CARICATURE_DEV_PRICE_PAISE);
  return (
    priceOk &&
    order.notes.purpose === "caricature" &&
    typeof order.notes.caricatureId === "string" &&
    (id === undefined || order.notes.caricatureId === id)
  );
}

/** Marks an order paid and adds it to the payments ledger. Idempotent: the
 * browser and the webhook both arrive, and a sent card stays sent. */
export async function applyCaricaturePayment(
  id: string,
  orderId: string,
  paymentId: string,
  sale: { amountPaise: number; test: boolean }
) {
  const ref = caricatureOrders().doc(id);
  return getAdminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { found: false };
    if (snap.data()?.status !== "pending_payment") return { found: true };
    const now = Date.now();
    tx.update(ref, {
      status: "paid",
      paidAt: now,
      orderId,
      paymentId,
      ...(sale.test ? { test: true } : {}),
      deleteAt: FieldValue.delete(),
    });
    tx.set(getAdminDb().collection("payments").doc(orderId), {
      purpose: "caricature",
      caricatureId: id,
      paymentId,
      at: now,
      amountPaise: sale.amountPaise,
      ...(sale.test ? { devPrice: true } : {}),
    });
    return { found: true };
  });
}

/**
 * Deletes what's past its deleteAt: an unpaid order whole, a sent one's
 * photos (the order itself stays, as a record of the sale).
 * shortcut: runs when an order is made or /admin is opened, not on a timer;
 * move to a cron job if orders stop for months at a time.
 */
export async function sweepCaricatures(now = Date.now()) {
  const due = await caricatureOrders().where("deleteAt", "<", now).limit(20).get();
  await Promise.all(
    due.docs.map(async (doc) => {
      // Paid or reopened since the query ran: leave it alone.
      const claimed = await getAdminDb().runTransaction(async (tx) => {
        const data = (await tx.get(doc.ref)).data();
        if (!data?.deleteAt || data.deleteAt >= now) return false;
        if (data.status === "pending_payment") tx.update(doc.ref, { deleteAt: now });
        return true;
      });
      if (!claimed) return;
      await caricatureBucket().deleteFiles({ prefix: `caricature/${doc.id}/` });
      if (doc.data().status === "pending_payment") await doc.ref.delete();
      else await doc.ref.update({ photos: [], reference: FieldValue.delete(), deleteAt: FieldValue.delete() });
    })
  );
}
