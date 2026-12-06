"use client";

import React, { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CreditCard as CardIcon,
  IndianRupee,
  Plus,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import { TopExpensesBar } from "@/components/TopExpensesBar";
import { TransactionRow } from "@/components/TransactionRow";
import { VirtualCard } from "@/components/VirtualCard";
import { CycleStatusPill } from "@/components/StatusPill";
import { computeCardCycles } from "@/lib/billing-cycle";
import { formatDateShort, formatINR } from "@/lib/format";
import type {
  CreditCard,
  ExpenseTag,
  QuickPreset,
  Transaction,
} from "@/types/expense";

interface OverviewViewProps {
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
  presets: QuickPreset[];
  onSelectCardAndNavigate: (cardIndex: number) => void;
  onAddCard: () => void;
  onAddTransaction: (cardId?: string) => void;
  onPayBill: (cardId: string, cycleKey?: string, amount?: number) => void;
  onEditTransaction: (txn: Transaction) => void;
  onDeleteTransaction: (txnId: string) => void;
  onQuickLogPreset: (preset: QuickPreset) => void;
}

export function OverviewView({
  cards,
  transactions,
  tags,
  presets,
  onSelectCardAndNavigate,
  onAddCard,
  onAddTransaction,
  onPayBill,
  onEditTransaction,
  onDeleteTransaction,
  onQuickLogPreset,
}: OverviewViewProps) {
  const [selectedTagId, setSelectedTagId] = React.useState<string | null>(null);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);
  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const perCardMetrics = useMemo(
    () =>
      cards.map((card, idx) => ({
        card,
        index: idx,
        metrics: computeCardCycles(card, transactions),
      })),
    [cards, transactions]
  );

  const totals = useMemo(() => {
    let totalOutstanding = 0;
    let totalLimit = 0;
    let totalRemaining = 0;
    let totalUnpaidStatements = 0;
    let currentCycleSpend = 0;

    for (const item of perCardMetrics) {
      totalOutstanding += Math.max(0, item.metrics.currentBalance);
      totalLimit += item.card.creditLimit;
      totalRemaining += item.metrics.remainingCredit;
      totalUnpaidStatements += item.metrics.totalUnpaidStatements;
      currentCycleSpend += item.metrics.currentCycle.netStatementAmount;
    }

    return {
      totalOutstanding,
      totalLimit,
      totalRemaining,
      totalUnpaidStatements,
      currentCycleSpend,
    };
  }, [perCardMetrics]);

  const alerts = useMemo(() => {
    const items: Array<{
      id: string;
      severity: "danger" | "warning";
      message: string;
      actionLabel?: string;
      onAction?: () => void;
    }> = [];

    for (const { card, metrics } of perCardMetrics) {
      if (metrics.nextDueCycle) {
        const due = metrics.nextDueCycle;
        if (due.status === "Overdue") {
          items.push({
            id: `overdue-${card.id}`,
            severity: "danger",
            message: `${card.name} (••${card.last4}) statement of ${formatINR(
              due.remainingDue
            )} is OVERDUE (was due ${formatDateShort(due.dueDate)}).`,
            actionLabel: "Pay Now",
            onAction: () => onPayBill(card.id, due.cycleKey, due.remainingDue),
          });
        } else if (due.status === "Due Soon") {
          items.push({
            id: `duesoon-${card.id}`,
            severity: "warning",
            message: `${card.name} (••${card.last4}) bill of ${formatINR(
              due.remainingDue
            )} is due in ${Math.max(0, due.daysUntilDue)} day(s) (${formatDateShort(
              due.dueDate
            )}).`,
            actionLabel: "Log Payment",
            onAction: () => onPayBill(card.id, due.cycleKey, due.remainingDue),
          });
        }
      }

      if (metrics.utilizationPct > 70) {
        items.push({
          id: `util-${card.id}`,
          severity: "warning",
          message: `High credit utilization (${metrics.utilizationPct}%) on ${card.name} (••${card.last4}). Keeping below 30% helps credit health.`,
        });
      }
    }

    return items;
  }, [perCardMetrics, onPayBill]);

  // Recurring presets due this month that haven't been logged this month yet
  const pendingRecurring = useMemo(() => {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    return presets.filter((p) => {
      if (!p.isRecurring) return false;
      const alreadyLogged = transactions.some(
        (t) =>
          t.type === "expense" &&
          t.date.startsWith(ym) &&
          (t.presetId === p.id ||
            t.title.toLowerCase() === p.title.toLowerCase())
      );
      return !alreadyLogged;
    });
  }, [presets, transactions]);

  const recentTxns = useMemo(() => {
    return transactions
      .filter((t) => {
        if (!selectedTagId) return true;
        if (selectedTagId === "untagged") return t.tags.length === 0;
        return t.tags.includes(selectedTagId);
      })
      .slice(0, 8);
  }, [transactions, selectedTagId]);

  return (
    <div className="space-y-6">
      {/* Smart Due & Utilization Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((al) => (
            <div
              key={al.id}
              className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                al.severity === "danger"
                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                  : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                {al.severity === "danger" ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                ) : (
                  <BellRing className="h-4 w-4 shrink-0 text-[#D97706]" />
                )}
                <span>{al.message}</span>
              </div>
              {al.actionLabel && al.onAction && (
                <button
                  type="button"
                  onClick={al.onAction}
                  className="self-start sm:self-auto shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-xs transition hover:bg-[#F9FAFB]"
                >
                  {al.actionLabel}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Outstanding"
          value={formatINR(totals.totalOutstanding)}
          hint={`Across ${cards.length} active card${cards.length === 1 ? "" : "s"}`}
          icon={<IndianRupee className="h-4 w-4 text-[#6C47FF]" />}
          iconBg="bg-[#F2EEFF]"
        />
        <KpiCard
          label="Available Credit"
          value={formatINR(totals.totalRemaining)}
          hint={`Total limit ${formatINR(totals.totalLimit, { showDecimals: false })}`}
          icon={<ShieldCheck className="h-4 w-4 text-[#059669]" />}
          iconBg="bg-[#ECFDF5]"
        />
        <KpiCard
          label="Unpaid Statements"
          value={formatINR(totals.totalUnpaidStatements)}
          hint={
            totals.totalUnpaidStatements > 0
              ? "Closed bills pending payment"
              : "All past statements settled"
          }
          icon={<CardIcon className="h-4 w-4 text-[#D97706]" />}
          iconBg="bg-[#FFFBEB]"
        />
        <KpiCard
          label="Current Cycle Spend"
          value={formatINR(totals.currentCycleSpend)}
          hint="Unbilled spend across cards"
          icon={<Plus className="h-4 w-4 text-[#2563EB]" />}
          iconBg="bg-[#EFF6FF]"
        />
      </div>

      {/* Pending Recurring Subscriptions Strip */}
      {pendingRecurring.length > 0 && (
        <section className="rounded-2xl border border-[#EAECF0] bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-[#6C47FF]" />
              <h2 className="text-sm font-semibold text-[#111827]">
                Recurring Bills Not Logged This Month
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingRecurring.map((preset) => {
              const card = preset.cardId ? cardMap.get(preset.cardId) : undefined;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onQuickLogPreset(preset)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#111827] transition hover:border-[#6C47FF] hover:bg-[#F2EEFF]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#6C47FF]" />
                  <span className="font-semibold">{preset.title}</span>
                  {preset.defaultAmount !== undefined && (
                    <span className="text-[#6C47FF] tabular-nums">
                      {formatINR(preset.defaultAmount, { showDecimals: false })}
                    </span>
                  )}
                  {card && (
                    <span className="text-[#6B7280]">({card.name})</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Cards Showcase Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#111827]">Your Cards</h2>
          <button
            type="button"
            onClick={onAddCard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] transition hover:border-[#6C47FF] hover:text-[#6C47FF]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Card
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {perCardMetrics.map(({ card, index, metrics }) => (
            <div
              key={card.id}
              onClick={() => onSelectCardAndNavigate(index)}
              className="group cursor-pointer rounded-2xl border border-[#EAECF0] bg-white p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] transition hover:border-[#6C47FF]/40 hover:shadow-md"
            >
              <VirtualCard
                name={card.name}
                bank={card.bank}
                last4={card.last4}
                network={card.network}
                colorTheme={card.colorTheme}
                customColor={card.customColor}
                statementDay={card.statementDay}
                compact
              />
              <div className="mt-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="text-[#6B7280]">Current Balance</p>
                  <p className="text-sm font-bold text-[#111827] tabular-nums">
                    {formatINR(Math.max(0, metrics.currentBalance))}
                  </p>
                </div>
                <div className="text-right">
                  {metrics.nextDueCycle ? (
                    <CycleStatusPill status={metrics.nextDueCycle.status} />
                  ) : (
                    <CycleStatusPill status={metrics.currentCycle.status} />
                  )}
                  <p className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#6C47FF] group-hover:underline">
                    View cycle <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Combined Top Expenses & Recent Activity */}
      <TopExpensesBar
        transactions={transactions}
        tags={tags}
        selectedTagId={selectedTagId}
        onSelectTag={setSelectedTagId}
        title="Top Expenses (All Cards)"
        subtitle="Click any tag to filter recent transactions below"
      />

      <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.03)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#F3F4F6] px-5 py-4">
          <h2 className="text-base font-semibold text-[#111827]">
            Recent Activity
          </h2>
          <button
            type="button"
            onClick={() => onAddTransaction()}
            className="inline-flex items-center gap-1 rounded-xl bg-[#6C47FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5A36EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add ₹
          </button>
        </div>
        {recentTxns.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6B7280]">
            No recent transactions yet.
          </div>
        ) : (
          recentTxns.map((t) => {
            const c = cardMap.get(t.cardId);
            return (
              <TransactionRow
                key={t.id}
                transaction={t}
                tagMap={tagMap}
                cardLabel={c ? `${c.name} · ${c.last4}` : undefined}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
              />
            );
          })
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon,
  iconBg,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  iconBg: string;
}) {
  return (
    <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#6B7280]">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${iconBg}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-2 text-xl font-bold text-[#111827] tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#6B7280]">{hint}</p>
    </div>
  );
}
