"use client";

import React, { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { ExpenseTag, Transaction } from "@/types/expense";

interface TopExpensesBarProps {
  transactions: Transaction[];
  tags: ExpenseTag[];
  selectedTagId: string | null;
  onSelectTag: (tagId: string | null) => void;
  title?: string;
  subtitle?: string;
}

export function TopExpensesBar({
  transactions,
  tags,
  selectedTagId,
  onSelectTag,
  title = "Top Expenses",
  subtitle,
}: TopExpensesBarProps) {
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const breakdown = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;

    for (const txn of transactions) {
      if (txn.type !== "expense") continue;
      grandTotal += txn.amount;
      if (txn.tags.length === 0) {
        totals.set("untagged", (totals.get("untagged") ?? 0) + txn.amount);
      } else {
        // Attribute full spend to primary tag for clean non-inflated segmented bar
        const primary = txn.tags[0];
        totals.set(primary, (totals.get(primary) ?? 0) + txn.amount);
      }
    }

    const items = Array.from(totals.entries())
      .map(([tagId, amount]) => {
        const meta = tagMap.get(tagId);
        return {
          tagId,
          name: meta?.name ?? (tagId === "untagged" ? "Other" : tagId),
          color: meta?.color ?? "#9CA3AF",
          amount,
          pct: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { items: items.slice(0, 5), grandTotal };
  }, [transactions, tagMap]);

  return (
    <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">{title}</h2>
          {subtitle && <p className="text-xs text-[#6B7280] mt-0.5">{subtitle}</p>}
        </div>
        {selectedTagId && (
          <button
            type="button"
            onClick={() => onSelectTag(null)}
            className="rounded-full bg-[#F2EEFF] px-2.5 py-1 text-xs font-medium text-[#6C47FF] transition hover:bg-[#E7E0FF]"
          >
            Clear filter
          </button>
        )}
      </div>

      {breakdown.items.length === 0 ? (
        <div className="rounded-xl bg-[#F9FAFB] px-4 py-5 text-center text-xs text-[#6B7280]">
          No expenses recorded in this view yet. Add a spend in ₹ to see tag distribution.
        </div>
      ) : (
        <>
          {/* Segmented Horizontal Progress Bar matching Wee Bank reference */}
          <div className="mb-5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
            {breakdown.items.map((seg, idx) => (
              <button
                key={seg.tagId}
                type="button"
                title={`${seg.name}: ${formatINR(seg.amount)}`}
                onClick={() =>
                  onSelectTag(selectedTagId === seg.tagId ? null : seg.tagId)
                }
                style={{
                  width: `${Math.max(4, seg.pct)}%`,
                  backgroundColor: seg.color,
                  opacity:
                    selectedTagId && selectedTagId !== seg.tagId ? 0.32 : 1,
                }}
                className={`h-full transition-all duration-200 hover:brightness-95 ${
                  idx > 0 ? "border-l border-white/70" : ""
                }`}
              />
            ))}
          </div>

          {/* Tag Breakdown Legend */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {breakdown.items.map((item) => {
              const isSelected = selectedTagId === item.tagId;
              return (
                <button
                  key={item.tagId}
                  type="button"
                  onClick={() =>
                    onSelectTag(isSelected ? null : item.tagId)
                  }
                  className={`rounded-xl px-2.5 py-2 text-left transition ${
                    isSelected
                      ? "bg-[#F2EEFF] ring-1 ring-[#6C47FF]/30"
                      : "hover:bg-[#F9FAFB]"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-xs font-medium text-[#6B7280]">
                      {item.name}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="text-sm font-bold text-[#111827] tabular-nums">
                      {formatINR(item.amount, { showDecimals: false })}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#10B981]" />
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
