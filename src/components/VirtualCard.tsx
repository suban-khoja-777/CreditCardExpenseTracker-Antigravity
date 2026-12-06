"use client";

import React from "react";
import { resolveCardTheme } from "@/lib/card-themes";
import type { CardNetwork, CardThemePreset } from "@/types/expense";

interface NetworkBadgeProps {
  network: CardNetwork;
  isLight: boolean;
}

export function NetworkBadge({ network, isLight }: NetworkBadgeProps) {
  if (network === "Mastercard") {
    return (
      <div className="flex items-center" aria-label="Mastercard">
        <span className="inline-block h-6 w-6 rounded-full bg-[#EB001B] opacity-90" />
        <span className="-ml-2.5 inline-block h-6 w-6 rounded-full bg-[#F79E1B] opacity-90" />
      </div>
    );
  }

  if (network === "Visa") {
    return (
      <span
        className={`text-base font-extrabold italic tracking-wider ${
          isLight ? "text-[#1A1F71]" : "text-white"
        }`}
      >
        VISA
      </span>
    );
  }

  if (network === "RuPay") {
    return (
      <div className="flex items-center gap-0.5">
        <span
          className={`text-sm font-extrabold tracking-tight ${
            isLight ? "text-[#094C93]" : "text-white"
          }`}
        >
          RuPay
        </span>
        <span className="inline-block h-2.5 w-1.5 -skew-x-12 rounded-xs bg-[#F37021]" />
        <span className="inline-block h-2.5 w-1.5 -skew-x-12 rounded-xs bg-[#008C45]" />
      </div>
    );
  }

  return (
    <span
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
        isLight
          ? "bg-[#006FCF]/10 text-[#006FCF]"
          : "bg-white/20 text-white"
      }`}
    >
      AMEX
    </span>
  );
}

interface VirtualCardProps {
  name: string;
  bank: string;
  last4: string;
  network: CardNetwork;
  colorTheme: CardThemePreset;
  customColor?: string;
  statementDay: number;
  compact?: boolean;
  className?: string;
}

export function VirtualCard({
  name,
  bank,
  last4,
  network,
  colorTheme,
  customColor,
  statementDay,
  compact = false,
  className = "",
}: VirtualCardProps) {
  const theme = resolveCardTheme(colorTheme, customColor);
  const textPrimary = theme.isLight ? "text-[#111827]" : "text-white";
  const textSecondary = theme.isLight ? "text-[#6B7280]" : "text-white/75";
  const pillBg = theme.isLight
    ? "bg-black/[0.05] text-[#4B5563]"
    : "bg-white/15 text-white/90";

  return (
    <div
      style={{
        background: theme.background,
        borderColor: theme.accentBorder,
      }}
      className={`relative overflow-hidden rounded-2xl border shadow-[0_12px_30px_-10px_rgba(17,24,39,0.12)] select-none transition-all duration-300 ${
        compact ? "p-4" : "p-5 sm:p-6"
      } ${className}`}
    >
      {/* Subtle decorative orbs */}
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${
          theme.isLight ? "bg-[#6C47FF]/10" : "bg-white/15"
        }`}
      />
      <div
        className={`pointer-events-none absolute -bottom-12 -left-10 h-28 w-28 rounded-full blur-2xl ${
          theme.isLight ? "bg-[#6C47FF]/5" : "bg-black/15"
        }`}
      />

      <div className="relative flex h-full flex-col justify-between gap-6">
        {/* Top Row: Card Name & Network */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`truncate text-sm font-semibold ${textPrimary}`}>
              {name || "Credit Card"}
            </p>
            <p className={`truncate text-xs ${textSecondary}`}>
              {bank || "Bank Name"}
            </p>
          </div>
          <div className="shrink-0 pt-0.5">
            <NetworkBadge network={network} isLight={theme.isLight} />
          </div>
        </div>

        {/* Middle Row: Masked Last 4 */}
        <div className="py-1">
          <p
            className={`font-mono text-lg sm:text-xl font-semibold tracking-[0.14em] tabular-nums ${textPrimary}`}
          >
            •••• •••• •••• {(last4 || "0000").slice(-4).padStart(4, "0")}
          </p>
        </div>

        {/* Bottom Row: Holder / Billing Cycle Pill */}
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-medium ${textSecondary}`}>
            INR (₹) · {network}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${pillBg}`}
          >
            Cycle closes {statementDay}
            {getOrdinalSuffix(statementDay)}
          </span>
        </div>
      </div>
    </div>
  );
}

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return "th";
  switch (day % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}
