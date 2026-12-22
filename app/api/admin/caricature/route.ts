import { NextRequest, NextResponse, after } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireAdmin } from "@/lib/admin";
import { SENT_KEEP_MS, caricatureBucket, caricatureOrders, sweepCaricatures, type CaricatureOrder } from "@/lib/caricature";
import { orderPrompt } from "@/lib/caricaturePrompt";
import { getAdminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

/** GET — caricature orders for /admin: every one still to send, oldest
 * first, then the last few sent, each with its image-tool prompt. Photo
 * links last an hour. */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return NextResponse.json({ error: "Not allowed." }, { status: admin.status });
  const [todo, recent] = await Promise.all([
    caricatureOrders().where("status", "==", "paid").get(),
    caricatureOrders().orderBy("paidAt", "desc").limit(20).get(),
  ]);
  const docs = [
    ...todo.docs.sort((a, b) => a.data().paidAt - b.data().paidAt),
    ...recent.docs.filter((d) => d.data().status === "sent"),
  ];
  const orders = await Promise.all(
    docs.map(async (d) => {
      const o = d.data() as CaricatureOrder;
      const link = async (p: string) => (await caricatureBucket().file(p).getSignedUrl({ action: "read", expires: Date.now() + 60 * 60 * 1000 }))[0];
      return {
        ...o,
        id: d.id,
        photos: await Promise.all(o.photos.map(link)),
        reference: o.reference && (await link(o.reference)),
        prompt: orderPrompt(o),
      };
    })
  );
  after(() => sweepCaricatures().catch((err) => console.error("[caricature] sweep failed", err)));
  return NextResponse.json({ orders });
}

/** POST { id, sent } — marks a card sent, or puts it back on the list. */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return NextResponse.json({ error: "Not allowed." }, { status: admin.status });
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string" || !/^[A-Za-z0-9]{10,40}$/.test(body.id) || typeof body.sent !== "boolean") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const ref = caricatureOrders().doc(body.id);
  const ok = await getAdminDb().runTransaction(async (tx) => {
    const status = (await tx.get(ref)).data()?.status;
    if (status !== "paid" && status !== "sent") return false;
    const now = Date.now();
    tx.update(
      ref,
      body.sent
        ? { status: "sent", sentAt: now, deleteAt: now + SENT_KEEP_MS }
        : { status: "paid", sentAt: FieldValue.delete(), deleteAt: FieldValue.delete() }
    );
    return true;
  });
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Order not found." }, { status: 404 });
}
