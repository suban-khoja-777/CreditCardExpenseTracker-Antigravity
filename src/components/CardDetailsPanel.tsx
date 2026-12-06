"use client";

import React from "react";
import {
  Building2,
  CalendarClock,
  CreditCard as CardIcon,
  IndianRupee,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { formatDateShort, formatINR } from "@/lib/format";
import type { CardComputedMetrics, CreditCard } from "@/types/expense";

interface CardDetailsPanelProps {
  card: CreditCard;
  metrics: CardComputedMetrics;
  onEditCard: () => void;
  onDeleteCard: () => void;
  onAddTransaction: () => void;
  onPayBill: () => void;
}

export function CardDetailsPanel({
  card,
  metrics,
  onEditCard,
  onDeleteCard,
  onAddTransaction,
  onPayBill,
}: CardDetailsPanelProps) {
  const utilizationColor =
    metrics.utilizationPct > 70
      ? "bg-[#EF4444]"
      : metrics.utilizationPct > 30
      ? "bg-[#F59E0B]"
      : "bg-[#10B981]";

  const utilizationText =
    metrics.utilizationPct > 70
      ? "text-[#DC2626]"
      : metrics.utilizationPct > 30
      ? "text-[#D97706]"
      : "text-[#059669]";

  return (
    <div className="space-y-5">
      {/* Action Row matching Wee Bank screenshot */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onAddTransaction}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#6C47FF] px-3 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#5A36EB]"
        >
          <Plus className="h-4 w-4" />
          Add Spend
        </button>
        <button
          type="button"
          onClick={onPayBill}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F2EEFF] px-3 py-2.5 text-sm font-semibold text-[#6C47FF] transition hover:bg-[#E7E0FF]"
        >
          <IndianRupee className="h-4 w-4" />
          Pay Bill
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDeleteCard}
          aria-label="Delete card"
          title="Delete card"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] transition hover:bg-[#FEE2E2]"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onEditCard}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#EAECF0] bg-white px-4 text-sm font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
        >
          <Pencil className="h-4 w-4 text-[#6B7280]" />
          Edit Card
        </button>
      </div>

      {/* Utilization Bar */}
      <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[#6B7280]">Credit Utilization</span>
          <span className={`font-bold tabular-nums ${utilizationText}`}>
            {metrics.utilizationPct}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${utilizationColor}`}
            style={{ width: `${Math.min(100, metrics.utilizationPct)}%` }}
          />
        </div>
        {metrics.nextDueCycle && (
          <p className="mt-2 text-xs text-[#6B7280]">
            Statement due:{" "}
            <span className="font-semibold text-[#111827] tabular-nums">
              {formatINR(metrics.nextDueCycle.remainingDue)}
            </span>{" "}
            by {formatDateShort(metrics.nextDueCycle.dueDate)}
          </p>
        )}
      </div>

      {/* Card Details List */}
      <div>
        <h3 className="mb-3 text-base font-semibold text-[#111827]">
          Card Details
        </h3>
        <dl className="space-y-3.5">
          <DetailRow
            icon={<Building2 className="h-4 w-4 text-[#9CA3AF]" />}
            label="Bank & Card"
            value={`${card.bank} · ${card.name}`}
          />
          <DetailRow
            icon={<CardIcon className="h-4 w-4 text-[#9CA3AF]" />}
            label="Card Number"
            value={`•••• •••• •••• ${card.last4}`}
            mono
          />
          <DetailRow
            icon={<Wallet className="h-4 w-4 text-[#9CA3AF]" />}
            label="Current Balance"
            value={formatINR(Math.max(0, metrics.currentBalance))}
            highlight
          />
          <DetailRow
            icon={<ShieldCheck className="h-4 w-4 text-[#9CA3AF]" />}
            label="Credit Limit"
            value={formatINR(card.creditLimit)}
          />
          <DetailRow
            icon={<IndianRupee className="h-4 w-4 text-[#9CA3AF]" />}
            label="Remaining Credit"
            value={formatINR(metrics.remainingCredit)}
          />
          <DetailRow
            icon={<CalendarClock className="h-4 w-4 text-[#9CA3AF]" />}
            label="Billing Cycle"
            value={`Closes ${card.statementDay}th · Due +${card.dueDayOffset}d`}
          />
        </dl>
      </div>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
  mono = false,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-[#6B7280]">{label}</dt>
        <dd
          className={`mt-0.5 text-sm font-semibold ${
            highlight ? "text-[#111827]" : "text-[#1F2937]"
          } ${mono ? "font-mono tracking-wider" : ""} tabular-nums`}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}
