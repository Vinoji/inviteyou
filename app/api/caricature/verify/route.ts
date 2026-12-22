import { NextRequest, NextResponse } from "next/server";
import { applyCaricaturePayment, isCaricatureOrder } from "@/lib/caricature";
import { fetchOrder } from "@/lib/payments";
import { verifyPaymentSignature } from "@/lib/razorpay";

/**
 * Completes a caricature order: checks the Razorpay signature, confirms with
 * Razorpay that the payment was for this order, then marks it paid. Replays
 * and the webhook are no-ops.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const [id, orderId, paymentId, signature] = [body?.id, body?.razorpay_order_id, body?.razorpay_payment_id, body?.razorpay_signature];
  if (![id, orderId, paymentId, signature].every((v) => typeof v === "string" && v)) {
    return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
  }
  if (!verifyPaymentSignature(orderId, paymentId, signature)) {
    return NextResponse.json({ error: "Payment verification failed." }, { status: 400 });
  }
  const order = await fetchOrder(orderId);
  if (!isCaricatureOrder(order, id)) {
    return NextResponse.json({ error: "This payment isn't for this order." }, { status: 400 });
  }
  const { found } = await applyCaricaturePayment(id, orderId, paymentId, { amountPaise: order.amount, test: order.notes.devPrice === "1" });
  return found ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Order not found." }, { status: 404 });
}
