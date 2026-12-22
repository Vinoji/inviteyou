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
