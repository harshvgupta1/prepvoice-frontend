"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import {
  AudioWaveform,
  User,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/setup";

  const { user, loginWithGoogleCredential, registerWithEmail } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      router.push(redirect);
    }
  }, [user, router, redirect]);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      setError("Google sign-up did not return a valid credential.");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify both fields.");
      return;
    }

    setLoading(true);
    setError(null);
    const result = await registerWithEmail(email, name, password, confirmPassword);
    setLoading(false);

    if (result.ok) {
      router.push(redirect);
    } else {
      setError(result.error || "Registration failed. Please try again.");
    }
  };

  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  return (
    <div className="glass-panel w-full max-w-md rounded-3xl p-7 sm:p-8 space-y-5 relative overflow-hidden">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 text-white shadow-lg shadow-sky-500/25">
          <AudioWaveform className="h-6 w-6" />
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-white tracking-tight">
          Create Your PrepVoice Account
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Claim 3 free monthly uses for AI voice interviews &amp; STAR scorecards.
        </p>
      </div>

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
          onError={() => setError("Google sign-up was canceled.")}
          useOneTap
          theme="outline"
          size="large"
          shape="pill"
          text="signup_with"
        />
      </div>

      <div className="relative flex items-center justify-center py-1">
        <div className="w-full border-t border-white/10" />
        <span className="absolute bg-[#0e111a] px-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          OR SIGN UP
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Full Name</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-9 pr-3 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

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
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 pl-9 pr-10 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-zinc-300">Confirm Password</label>
            {hasConfirmInput && (
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                  passwordsMatch ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {passwordsMatch ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Passwords match</span>
                  </>
                ) : (
                  <span>Does not match</span>
                )}
              </span>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
            <input
              type={showConfirm ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Re-enter password"
              className={`w-full rounded-xl border bg-black/40 py-2.5 pl-9 pr-10 text-xs text-white placeholder-zinc-500 focus:outline-none ${
                hasConfirmInput && !passwordsMatch
                  ? "border-rose-500/60 focus:border-rose-500"
                  : hasConfirmInput && passwordsMatch
                  ? "border-emerald-500/50 focus:border-emerald-500"
                  : "border-white/10 focus:border-sky-500"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Create Free Account</span>}
          {!loading && <ArrowRight className="h-3.5 w-3.5" />}
        </button>
      </form>

      <p className="text-center text-xs text-zinc-400">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-sky-400 hover:text-sky-300">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading Sign Up...</div>}>
        <SignupForm />
      </Suspense>
    </div>
  );
}
