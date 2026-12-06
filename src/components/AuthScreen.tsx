"use client";

import React, { useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";

interface AuthScreenProps {
  authError: string | null;
  onClearError: () => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEnterDemo: () => void;
}

export function AuthScreen({
  authError,
  onClearError,
  onEmailSignIn,
  onEnterDemo,
}: AuthScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onEmailSignIn(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#EAECF0] bg-white p-6 sm:p-8 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.08)]">
        {/* Brand Header */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#6C47FF] text-white font-bold">
            ₹
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#111827]">CardPulse</h1>
            <p className="text-xs text-[#6B7280]">
              Credit Card Expense &amp; Billing Cycle Tracker
            </p>
          </div>
        </div>

        <h2 className="mb-4 text-sm font-semibold text-[#111827]">
          Sign in to your account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (authError) onClearError();
              }}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (authError) onClearError();
              }}
              placeholder="••••••••"
              minLength={6}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>

          {authError && (
            <p className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#6C47FF] py-2.5 text-sm font-semibold text-white transition hover:bg-[#5A36EB] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-5 border-t border-[#F3F4F6] pt-4">
          <button
            type="button"
            onClick={onEnterDemo}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2EEFF] py-2.5 text-xs font-semibold text-[#6C47FF] transition hover:bg-[#E7E0FF]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Try Instant Demo Mode (Local Browser Storage)
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#6B7280]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
            Never stores CVV or Expiry Date
          </p>
        </div>
      </div>
    </div>
  );
}
