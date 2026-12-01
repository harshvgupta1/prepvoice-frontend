import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PrepVoice | Real-Time Voice AI Mock Interview & Speech Coach",
  description:
    "Practice live conversational mock interviews with an interactive AI interviewer, real-time acoustic pace/filler telemetry, and STAR framework scoring.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#07080d] text-zinc-100 font-sans selection:bg-sky-500 selection:text-white relative">
        {/* Global Acoustic Mesh & Studio Ambient Light */}
        <div className="fixed inset-0 pointer-events-none z-0 bg-acoustic-grid opacity-70" />
        <div className="fixed -top-40 left-1/2 -translate-x-1/2 w-[1050px] h-[520px] studio-glow-top pointer-events-none z-0" />

        <AuthProvider>
          <Navbar />
          <main className="flex-1 relative z-10">{children}</main>
          <footer className="relative z-10 border-t border-white/10 bg-[#07080d]/85 backdrop-blur-md py-7 no-print">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>PrepVoice Acoustic Engine • Web Audio + STAR Scoring Ready</span>
              </div>
              <div className="flex items-center gap-6">
                <Link href="/setup" className="hover:text-zinc-300 transition-colors">
                  Configure Room
                </Link>
                <Link href="/interview" className="hover:text-zinc-300 transition-colors">
                  Voice Studio
                </Link>
                <Link href="/report" className="hover:text-zinc-300 transition-colors">
                  Sample Scorecard
                </Link>
                <Link href="/pricing" className="hover:text-zinc-300 transition-colors">
                  Pricing
                </Link>
              </div>
              <div>© 2026 PrepVoice. Speak with Conviction.</div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
