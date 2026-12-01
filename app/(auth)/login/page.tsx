"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import {
  AudioWaveform,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  Clock,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const isExpired = searchParams.get("expired") === "true";

  const { user, loginWithGoogleCredential, loginWithEmail } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      router.push(redirect);
    }
  }, [user, router, redirect]);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      setError("Google sign-in did not return a valid credential.");
      return;
    }
    setLoading(true);
    setError(null);
    const ok = await loginWithGoogleCredential(credentialResponse.credential);
    setLoading(false);
    if (ok) {
      router.push(redirect);
    } else {
      setError("Failed to verify Google credential with backend API.");
    }
  };

  const handleGoogleError = () => {
    setError("Google sign-in was closed or failed. Please try again.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    const result = await loginWithEmail(email, undefined, password || undefined);
    setLoading(false);
    if (result.ok) {
      router.push(redirect);
    } else {
      setError(result.error || "Invalid email or password.");
    }
  };

  return (
    <div className="glass-panel w-full max-w-md rounded-3xl p-7 sm:p-8 space-y-5 relative overflow-hidden">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 text-white shadow-lg shadow-sky-500/25">
          <AudioWaveform className="h-6 w-6" />
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-white tracking-tight">
          Sign In to PrepVoice
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Access your mock interview scorecards & acoustic improvement trends.
        </p>
      </div>

      {isExpired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <Clock className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <span className="font-bold block">Session Expired (24-Hour Policy)</span>
            <span className="text-[11px] text-amber-300/80 block mt-0.5">
              For your security, sessions expire every 24 hours. Please sign in again.
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Official Google SSO Button */}
      <div className="flex justify-center pt-1">
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
          useOneTap
          theme="outline"
          size="large"
          shape="pill"
          text="continue_with"
        />
      </div>

      <div className="relative flex items-center justify-center py-1">
        <div className="w-full border-t border-white/10" />
        <span className="absolute bg-[#0e111a] px-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          OR EMAIL
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="candidate@example.com"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-9 pr-3 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-9 pr-3 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Continue with Email</span>}
          {!loading && <ArrowRight className="h-3.5 w-3.5" />}
        </button>
      </form>

      <p className="text-center text-xs text-zinc-400">
        New to PrepVoice?{" "}
        <Link href="/signup" className="font-bold text-sky-400 hover:text-sky-300">
          Create free account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading Sign In...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
