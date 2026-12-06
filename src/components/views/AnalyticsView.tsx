"use client";

import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { TopExpensesBar } from "@/components/TopExpensesBar";
import { computeCardCycles } from "@/lib/billing-cycle";
import { exportTransactionsToCsv } from "@/lib/export-csv";
import { formatINR } from "@/lib/format";
import type { CreditCard, ExpenseTag, Transaction } from "@/types/expense";

interface AnalyticsViewProps {
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
}

export function AnalyticsView({
  cards,
  transactions,
  tags,
}: AnalyticsViewProps) {
  const [cardFilter, setCardFilter] = useState<string>("all");
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);

  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const scopedTransactions = useMemo(
    () =>
      cardFilter === "all"
        ? transactions
        : transactions.filter((t) => t.cardId === cardFilter),
    [transactions, cardFilter]
  );

  // Last 6 months spend trend
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; label: string; spend: number; payments: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      buckets.push({ key, label, spend: 0, payments: 0 });
    }

    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const t of scopedTransactions) {
      const d = new Date(t.date);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = bucketMap.get(key);
      if (!b) continue;
      if (t.type === "expense") b.spend += t.amount;
      else if (t.type === "payment") b.payments += t.amount;
    }

    const maxVal = Math.max(
      1,
      ...buckets.map((b) => Math.max(b.spend, b.payments))
    );
    return { buckets, maxVal };
  }, [scopedTransactions]);

  // Tag-wise breakdown
  const tagBreakdown = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    let total = 0;

    for (const t of scopedTransactions) {
      if (t.type !== "expense") continue;
      total += t.amount;
      const list = t.tags.length > 0 ? t.tags : ["untagged"];
      for (const tid of list) {
        const cur = map.get(tid) ?? { amount: 0, count: 0 };
        cur.amount += t.amount;
        cur.count += 1;
        map.set(tid, cur);
      }
    }

    return Array.from(map.entries())
      .map(([tid, stats]) => {
        const meta = tagMap.get(tid);
        return {
          id: tid,
          name: meta?.name ?? (tid === "untagged" ? "Untagged" : tid),
          color: meta?.color ?? "#9CA3AF",
          amount: stats.amount,
          count: stats.count,
          pct: total > 0 ? Math.round((stats.amount / total) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [scopedTransactions, tagMap]);

  const cardBreakdown = useMemo(
    () =>
      cards.map((card) => ({
        card,
        metrics: computeCardCycles(card, transactions),
      })),
    [cards, transactions]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Tag &amp; Card Analytics
          </h1>
          <p className="text-xs text-[#6B7280]">
            Track monthly INR spending trends, tag shares, and card utilization
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={cardFilter}
            onChange={(e) => setCardFilter(e.target.value)}
            className="rounded-xl border border-[#EAECF0] bg-white px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#6C47FF] focus:outline-none"
          >
            <option value="all">All Cards</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.last4}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              exportTransactionsToCsv(
                scopedTransactions,
                cards,
                tags,
                "cardpulse-analytics.csv"
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      <TopExpensesBar
        transactions={scopedTransactions}
        tags={tags}
        selectedTagId={selectedTagId}
        onSelectTag={setSelectedTagId}
        title="Spending Distribution"
      />

      {/* 6-Month Spend vs Payments Bar Chart */}
      <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              6-Month Spend vs. Bill Payments
            </h2>
            <p className="text-xs text-[#6B7280]">Monthly totals in INR</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#374151]">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#6C47FF]" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#374151]">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" />
              Payments
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-4 pt-4">
          {monthlyTrend.buckets.map((b) => {
            const spendH = Math.round((b.spend / monthlyTrend.maxVal) * 140);
            const payH = Math.round((b.payments / monthlyTrend.maxVal) * 140);
            return (
              <div key={b.key} className="flex flex-col items-center gap-2">
                <div className="flex h-[150px] items-end gap-1.5">
                  <div
                    title={`Spend: ${formatINR(b.spend)}`}
                    style={{ height: `${Math.max(4, spendH)}px` }}
                    className="w-4 sm:w-6 rounded-t-md bg-[#6C47FF] transition-all duration-300"
                  />
                  <div
                    title={`Payments: ${formatINR(b.payments)}`}
                    style={{ height: `${Math.max(4, payH)}px` }}
                    className="w-4 sm:w-6 rounded-t-md bg-[#10B981] transition-all duration-300"
                  />
                </div>
                <div className="text-center">
                  <p className="text-xs font-semibold text-[#374151]">
                    {b.label}
                  </p>
                  <p className="text-[10px] text-[#6B7280] tabular-nums">
                    {formatINR(b.spend, { showDecimals: false })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Column Breakdown: Tags & Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <h2 className="mb-4 text-base font-semibold text-[#111827]">
            Tag Breakdown
          </h2>
          {tagBreakdown.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No tagged expenses yet.</p>
          ) : (
            <div className="space-y-3.5">
              {tagBreakdown.map((item) => (
                <div key={item.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#111827]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                      <span className="font-normal text-[#6B7280]">
                        ({item.count})
                      </span>
                    </span>
                    <span className="font-bold text-[#111827] tabular-nums">
                      {formatINR(item.amount)} · {item.pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, item.pct)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <h2 className="mb-4 text-base font-semibold text-[#111827]">
            Card Utilization &amp; Outstanding
          </h2>
          <div className="space-y-4">
            {cardBreakdown.map(({ card, metrics }) => (
              <div
                key={card.id}
                className="rounded-xl border border-[#F3F4F6] bg-[#FAFAFC] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">
                      {card.name} · {card.last4}
                    </p>
                    <p className="text-xs text-[#6B7280]">{card.bank}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#111827] tabular-nums">
                      {formatINR(Math.max(0, metrics.currentBalance))}
                    </p>
                    <p className="text-[11px] text-[#6B7280] tabular-nums">
                      of {formatINR(card.creditLimit, { showDecimals: false })} (
                      {metrics.utilizationPct}%)
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                  <div
                    className={`h-full rounded-full ${
                      metrics.utilizationPct > 70
                        ? "bg-[#EF4444]"
                        : metrics.utilizationPct > 30
                        ? "bg-[#F59E0B]"
                        : "bg-[#10B981]"
                    }`}
                    style={{
                      width: `${Math.min(100, metrics.utilizationPct)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
