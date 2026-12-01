"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  X,
  Sparkles,
  Check,
  Zap,
  Shield,
  ArrowRight,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { initiatePrepVoiceCheckout } from "@/lib/razorpay";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCycle?: "monthly" | "yearly";
}

const GST_RATE = 0.18;
const emptySubscribe = () => () => {};

function detectDefaultCurrency(): "INR" | "USD" {
  if (typeof window === "undefined") return "USD";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const lang = navigator.language || "";
    if (tz.includes("Kolkata") || tz.includes("Calcutta") || lang.endsWith("-IN")) {
      return "INR";
    }
  } catch {}
  return "USD";
}

export function UpgradeModal({
  isOpen,
  onClose,
  defaultCycle = "monthly",
}: UpgradeModalProps) {
  const { user, setUserState, refreshUser } = useAuth();
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [prevDefaultCycle, setPrevDefaultCycle] = useState(defaultCycle);
  const [cycle, setCycle] = useState<"monthly" | "yearly">(defaultCycle);
  if (prevDefaultCycle !== defaultCycle) {
    setPrevDefaultCycle(defaultCycle);
    setCycle(defaultCycle);
  }
  const [currency, setCurrency] = useState<"USD" | "INR">(detectDefaultCurrency);
  const [exchangeRate, setExchangeRate] = useState<number>(86.5);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let active = true;
    apiRequest<{ rate: number }>("/billing/exchange-rate")
      .then((res) => {
        if (active && res?.rate) setExchangeRate(Number(res.rate));
      })
      .catch(() => {});
    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !isClient) return null;

  const usdBase = cycle === "monthly" ? 19 : 144;
  const usdGst = +(usdBase * GST_RATE).toFixed(2);
  const usdTotal = +(usdBase + usdGst).toFixed(2);

  const inrBase = Math.round(usdBase * exchangeRate);
  const inrGst = Math.round(inrBase * GST_RATE);
  const inrTotal = inrBase + inrGst;

  const baseDisplay = currency === "INR" ? `₹${inrBase.toLocaleString("en-IN")}` : `$${usdBase.toFixed(2)}`;
  const gstDisplay = currency === "INR" ? `₹${inrGst.toLocaleString("en-IN")}` : `$${usdGst.toFixed(2)}`;
  const totalDisplay =
    currency === "INR" ? `₹${inrTotal.toLocaleString("en-IN")}` : `$${usdTotal.toFixed(2)}`;

  const handleCheckout = async () => {
    if (!user) {
      setErrorMessage("Please sign in first before upgrading.");
      return;
    }

    setProcessing(true);
    setErrorMessage(null);

    await initiatePrepVoiceCheckout({
      plan: cycle,
      currency,
      user,
      onSuccess: async (updatedUser) => {
        setUserState(updatedUser);
        await refreshUser();
        setProcessing(false);
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 1500);
      },
      onError: (msg) => {
        setProcessing(false);
        setErrorMessage(msg);
      },
      onDismiss: () => {
        setProcessing(false);
      },
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-[#0d1019] p-5 shadow-2xl text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-24 -right-24 h-44 w-44 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade modal"
          className="absolute top-4 right-4 z-10 rounded-xl p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="pr-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300 mb-1.5">
            <Sparkles className="h-3 w-3" />
            <span>PrepVoice Pro Studio</span>
          </div>
          <h3 className="text-xl font-black tracking-tight text-white">
            Unlock Unlimited Voice Coaching
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Practice 30-minute FAANG loops, pressure drill-downs, and company-specific scorecards without limits.
          </p>
        </div>

        {/* Billing Cycle & Currency */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-zinc-400">Billing Cycle</span>
            <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setCycle("monthly")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  cycle === "monthly" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                Monthly ($19)
              </button>
              <button
                type="button"
                onClick={() => setCycle("yearly")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  cycle === "yearly" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                Yearly ($12/mo)
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-zinc-400">Currency</span>
            <div className="flex rounded-xl border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setCurrency("INR")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  currency === "INR" ? "bg-sky-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                ₹ INR (All Options)
              </button>
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  currency === "USD" ? "bg-sky-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                $ USD (Global Card)
              </button>
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="mt-3.5 rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-2xl sm:text-3xl font-black text-white">{totalDisplay}</span>
              <span className="ml-1.5 text-xs text-zinc-400">
                {cycle === "monthly" ? "/ month" : "/ year"} (incl. 18% GST)
              </span>
            </div>
            <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-bold text-sky-300 shrink-0">
              Razorpay Secured
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-[11px]">
            <span className="text-zinc-400">
              Base: <strong className="text-zinc-200">{baseDisplay}</strong>
            </span>
            <span className="text-emerald-400 font-semibold">
              +18% GST: +{gstDisplay}
            </span>
            <span className="font-bold text-sky-300">
              Total: {totalDisplay}
            </span>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11.5px] text-zinc-300 pt-0.5">
            <li className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Unlimited 30-Min AI Voice Loops</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Barge-In &amp; Pressure Drill-Downs</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Acoustic WPM &amp; Filler Telemetry</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Top-1% STAR Answer Rewrites</span>
            </li>
          </ul>
        </div>

        {errorMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-4">
          {success ? (
            <div className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white">
              <Check className="h-4 w-4" />
              <span>Payment Verified! PrepVoice Pro Activated</span>
            </div>
          ) : !user ? (
            <Link
              href="/login?redirect=/pricing"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 transition-all"
            >
              <span>Sign In to Upgrade to Pro</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleCheckout}
              disabled={processing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Opening Razorpay Checkout...</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 fill-white" />
                  <span>Proceed to Pay {totalDisplay}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-zinc-500">
          <Shield className="h-3 w-3" />
          <span>
            {currency === "INR"
              ? "Razorpay Secured • Netbanking, Wallets, Pay Later, Cards & UPI supported"
              : "Razorpay Secured • Global Credit & Debit Cards supported in USD"}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
