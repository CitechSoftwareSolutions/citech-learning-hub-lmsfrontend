/**
 * Commercial Bank MPGS hosted checkout in the browser.
 *
 * The backend creates the checkout session and tells us where the gateway's
 * checkout.js lives; this loads that script once and hands the session to it,
 * which navigates away to the bank's payment page.
 */

declare global {
  interface Window {
    Checkout?: {
      configure: (config: { session: { id: string }; version?: string }) => void;
      showPaymentPage: () => void;
    };
  }
}

const loaded = new Map<string, Promise<void>>();

function loadScript(src: string): Promise<void> {
  const existing = loaded.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loaded.delete(src);
      reject(new Error("Could not load the payment page. Please check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  loaded.set(src, promise);
  return promise;
}

export async function showMpgsPaymentPage(checkoutScriptUrl: string, sessionId: string): Promise<void> {
  await loadScript(checkoutScriptUrl);
  if (!window.Checkout) throw new Error("The payment page could not be started. Please try again.");
  window.Checkout.configure({ session: { id: sessionId }, version: "100" });
  window.Checkout.showPaymentPage();
}
