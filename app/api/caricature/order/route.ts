import { NextRequest, NextResponse, after } from "next/server";
import sharp from "sharp";
import {
  CARICATURE_DEV_PRICE_PAISE,
  CARICATURE_PRICE_PAISE,
  SEND_BY,
  UNPAID_KEEP_MS,
  caricatureBucket,
  caricatureOrders,
  sweepCaricatures,
  type CaricatureOrder,
} from "@/lib/caricature";
import { CARICATURE_STYLES, CUSTOM_STYLE } from "@/lib/caricatureStyles";
import { earliestAllowedOnServer, isDateAllowed } from "@/lib/dates";
import { devPriceEnabled } from "@/lib/pricing";
import { tooMany } from "@/lib/rateLimit";
import { getRazorpay } from "@/lib/razorpay";
import { waPhone } from "@/lib/share";

/** Vercel refuses request bodies over 4.5 MB; the form compresses to fit. */
const MAX_BODY = 4.5 * 1024 * 1024;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Saves a caricature postcard order (photos, design and card details, multipart)
 * as unpaid and starts its ₹99 payment. With devPrice (the ?dev_option=1
 * payment test, where enabled) it costs ₹1.
 */
export async function POST(req: NextRequest) {
  const limited = tooMany(req, "caricature", 10, 60 * 60 * 1000);
  if (limited) return limited;
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return bad("Those photos are too large.", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return bad("Invalid request.");

  const text = (key: string, max: number) => {
    const v = form.get(key);
    return typeof v === "string" ? v.trim().slice(0, max) : "";
  };
  const names = text("names", 100);
  const date = text("date", 10);
  const venue = text("venue", 300);
  const email = text("email", 200);
  const phone = waPhone(text("phone", 30));
  const sendBy = SEND_BY.find((s) => s === form.get("sendBy"));
  const style = [...CARICATURE_STYLES, CUSTOM_STYLE].find((s) => s === form.get("style"));
  const notes = text("notes", 800);
  const files = form.getAll("photos").filter((f): f is File => f instanceof File);
  const reference = form.get("reference");
  const hasReference = reference instanceof File;

  if (!style || (style === CUSTOM_STYLE && !notes && !hasReference)) return bad("Please choose a design, or tell us your idea.");

  if (!names || !venue || !date || !isDateAllowed(date, { allowPast: false, earliest: earliestAllowedOnServer() })) {
    return bad("Please fill in the names, a coming date and the venue.");
  }
  if (!phone) return bad("Please enter a valid mobile number.");
  if (!sendBy || (email ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) : sendBy === "email")) return bad("Please enter a valid email address.");
  if (form.get("consent") !== "yes") return bad("Please confirm that everyone in the photo agrees.");
  if (files.length < 1 || files.length > 2) return bad("Please add one or two photos.");

  // Re-encoded here: proves each file is a real photo and drops its metadata (GPS).
  const images = await Promise.all(
    [...files, ...(hasReference ? [reference] : [])].map(async (f) => sharp(Buffer.from(await f.arrayBuffer())).rotate().jpeg({ quality: 90 }).toBuffer())
  ).catch(() => null);
  if (!images) return bad("We couldn't read that photo. Please try a JPG or PNG.");

  const rz = getRazorpay();
  if (!rz) return bad("Payments are not configured on the server.", 500);

  const ref = caricatureOrders().doc();
  const now = Date.now();
  const paths = images.map((_, i) => `caricature/${ref.id}/${i < files.length ? `photo-${i + 1}` : "reference"}.jpg`);
  // The order first, so photos never exist without a record that clears them.
  await ref.set({
    status: "pending_payment",
    style,
    names,
    date,
    venue,
    notes,
    phone: `+${phone}`,
    email,
    sendBy,
    locale: form.get("locale") === "ta" ? "ta" : "en",
    photos: paths.slice(0, files.length),
    ...(hasReference ? { reference: paths[files.length] } : {}),
    createdAt: now,
    deleteAt: now + UNPAID_KEEP_MS,
  } satisfies CaricatureOrder);
  await Promise.all(images.map((p, i) => caricatureBucket().file(paths[i]).save(p, { resumable: false, contentType: "image/jpeg" })));

  const dev = form.get("devPrice") === "1" && devPriceEnabled();
  const order = await rz.instance.orders.create({
    amount: dev ? CARICATURE_DEV_PRICE_PAISE : CARICATURE_PRICE_PAISE,
    currency: "INR",
    receipt: `caricature-${ref.id}`.slice(0, 40),
    notes: { purpose: "caricature", caricatureId: ref.id, ...(dev ? { devPrice: "1" } : {}) },
  });
  after(() => sweepCaricatures().catch((err) => console.error("[caricature] sweep failed", err)));
  return NextResponse.json({ id: ref.id, orderId: order.id, amount: order.amount, currency: order.currency, keyId: rz.keyId });
}
