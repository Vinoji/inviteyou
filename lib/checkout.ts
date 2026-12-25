const CHECKOUT_JS = "https://checkout.razorpay.com/v1/checkout.js";

/** Loads Razorpay's checkout script once; rejects with "checkout" if it can't. */
export function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = CHECKOUT_JS;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("checkout"));
    document.head.appendChild(s);
  });
}

/**
 * Tells the server about a payment Razorpay has taken. Returns its answer,
 * or null if the payment couldn't be confirmed. Tried again when the
 * connection drops or the server fails (every verify route is safe to
 * repeat): a phone coming back from its UPI app often has no network for a
 * moment, and an error there makes people pay twice.
 */
export async function confirmPayment(path: string, body: object) {
  for (const waitMs of [1000, 3000, 6000, 0]) {
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) return await res.json();
      if (res.status < 500) return null;
    } catch {
      // No connection; the next try may have one.
    }
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  return null;
}
