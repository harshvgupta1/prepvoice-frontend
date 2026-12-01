import { apiRequest } from "@/lib/api";
import { User } from "@/types";

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutInstance {
  on: (event: string, callback: (resp: RazorpayFailedResponse) => void) => void;
  open: () => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayCheckoutInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface InitiatePrepVoiceCheckoutParams {
  plan: "monthly" | "yearly";
  currency?: "USD";
  user: User;
  onSuccess: (updatedUser: User) => void;
  onError: (message: string) => void;
  onDismiss?: () => void;
}

interface CreateOrderResponse {
  success: boolean;
  orderId: string;
  amount: number;
  currency: string;
  displayCurrency?: string;
  displayAmount?: string;
  keyId?: string;
  label?: string;
}

interface VerifyPaymentResponse {
  success: boolean;
  user?: User;
  error?: string;
}

/**
 * Opens official Razorpay Standard Checkout popup and only activates Pro
 * after backend HMAC-SHA256 payment signature verification succeeds.
 */
export async function initiatePrepVoiceCheckout({
  plan,
  currency = "USD",
  user,
  onSuccess,
  onError,
  onDismiss,
}: InitiatePrepVoiceCheckoutParams): Promise<void> {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    onError("Failed to load Razorpay Checkout SDK. Please check your internet connection or popup blocker.");
    return;
  }

  const paymentMethod = "auto";

  let orderData: CreateOrderResponse;
  try {
    orderData = await apiRequest<CreateOrderResponse>("/billing/create-order", {
      method: "POST",
      body: JSON.stringify({
        plan,
        currency,
        paymentMethod,
        product: "prepvoice",
      }),
    });
  } catch (err) {
    onError(err instanceof Error ? err.message : "Failed to initialize Razorpay order.");
    return;
  }

  if (!orderData?.orderId || !orderData?.keyId) {
    onError("Invalid order payload returned from payment server.");
    return;
  }

  const options: Record<string, unknown> = {
    key: orderData.keyId,
    amount: orderData.amount,
    currency: orderData.currency || "INR",
    display_currency: orderData.displayCurrency || "USD",
    ...(orderData.displayAmount ? { display_amount: orderData.displayAmount } : {}),
    name: "PrepVoice Pro Studio",
    description:
      orderData.label ||
      `${plan === "yearly" ? "Annual" : "Monthly"} Unlimited AI Voice Coaching`,
    order_id: orderData.orderId,
    prefill: {
      name: user.name || "",
      email: user.email || "",
    },
    theme: {
      color: "#4f46e5",
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
    handler: async (response: RazorpayHandlerResponse) => {
      try {
        const verifyRes = await apiRequest<VerifyPaymentResponse>("/billing/verify", {
          method: "POST",
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan,
            paymentMethod,
            product: "prepvoice",
          }),
        });

        if (verifyRes?.success && verifyRes.user) {
          onSuccess(verifyRes.user);
        } else {
          onError(verifyRes?.error || "Payment verification failed. Your account was not upgraded.");
        }
      } catch (err) {
        onError(
          err instanceof Error
            ? err.message
            : "Server payment signature verification failed."
        );
      }
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (resp: RazorpayFailedResponse) => {
    onError(resp.error?.description || "Payment was not completed.");
  });
  rzp.open();
}
