"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  IndianRupee,
  Plus,
  Search,
} from "lucide-react";
import { CycleStatusPill } from "@/components/StatusPill";
import { TransactionRow } from "@/components/TransactionRow";
import { formatDateShort, formatINR } from "@/lib/format";
import type {
  BillingCycleSummary,
  CardComputedMetrics,
  ExpenseTag,
  Transaction,
} from "@/types/expense";

interface BillingCyclesSectionProps {
  metrics: CardComputedMetrics;
  tags: ExpenseTag[];
  selectedTagId: string | null;
  onSelectTag: (tagId: string | null) => void;
  onAddTransaction: () => void;
  onEditTransaction: (txn: Transaction) => void;
  onDeleteTransaction: (txnId: string) => void;
  onPayBill: (targetCycleKey?: string, suggestedAmount?: number) => void;
}

export function BillingCyclesSection({
  metrics,
  tags,
  selectedTagId,
  onSelectTag,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onPayBill,
}: BillingCyclesSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedPastCycles, setExpandedPastCycles] = useState<Record<string, boolean>>({});

  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const filterTransactions = (list: Transaction[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((t) => {
      if (selectedTagId) {
        if (selectedTagId === "untagged") {
          if (t.tags.length > 0) return false;
        } else if (!t.tags.includes(selectedTagId)) {
          return false;
        }
      }
      if (!q) return true;
      const matchesTitle = t.title.toLowerCase().includes(q);
      const matchesNotes = t.notes.toLowerCase().includes(q);
      const matchesTag = t.tags.some((tid) =>
        (tagMap.get(tid)?.name ?? tid).toLowerCase().includes(q)
      );
      return matchesTitle || matchesNotes || matchesTag;
    });
  };

  const currentItems = useMemo(() => {
    // Combine current cycle expenses/refunds + payments applied/recorded in current cycle
    const combined = [
      ...metrics.currentCycle.transactions,
      ...metrics.currentCycle.payments,
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return filterTransactions(combined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.currentCycle, searchQuery, selectedTagId, tagMap]);

  const toggleCycle = (key: string) => {
    setExpandedPastCycles((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="space-y-6">
      {/* CURRENT BILLING CYCLE CARD */}
      <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.03)] overflow-hidden">
        <div className="border-b border-[#F3F4F6] p-5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#111827]">
                  Current Billing Cycle
                </h2>
                <CycleStatusPill status={metrics.currentCycle.status} />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7280]">
                <Calendar className="h-3.5 w-3.5" />
                <span>{metrics.currentCycle.rangeLabel}</span>
                <span>·</span>
                <span>
                  {metrics.currentCycle.daysUntilClose >= 0
                    ? `Closes in ${metrics.currentCycle.daysUntilClose}d`
                    : "Closing today"}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#6B7280]">Cycle Spend</p>
                <p className="text-lg font-bold text-[#111827] tabular-nums">
                  {formatINR(metrics.currentCycle.netStatementAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={onAddTransaction}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6C47FF] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#5A36EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                Quick Add
              </button>
            </div>
          </div>

          {/* Search & Tag Filters */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search merchant, note, tag..."
                className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] py-1.5 pl-8 pr-3 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => onSelectTag(null)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  selectedTagId === null
                    ? "bg-[#111827] text-white"
                    : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]"
                }`}
              >
                All Tags
              </button>
              {tags.map((tag) => {
                const active = selectedTagId === tag.id;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectTag(active ? null : tag.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#F2EEFF] text-[#6C47FF] ring-1 ring-[#6C47FF]/30"
                        : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column Header matching Wee Bank Table */}
        {currentItems.length > 0 && (
          <div className="hidden sm:flex items-center justify-between bg-[#F9FAFB] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] border-b border-[#F3F4F6]">
            <span>Transaction &amp; Tags</span>
            <div className="flex items-center gap-12 pr-14">
              <span>Amount (INR)</span>
              <span>Type</span>
            </div>
          </div>
        )}

        <div>
          {currentItems.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-medium text-[#374151]">
                {searchQuery || selectedTagId
                  ? "No transactions match your current filter."
                  : "No transactions in this billing cycle yet."}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Log an expense in ₹ with notes and tags to track your statement.
              </p>
            </div>
          ) : (
            currentItems.map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                tagMap={tagMap}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
              />
            ))
          )}
        </div>
      </section>

      {/* COLLAPSIBLE PAST BILLING CYCLES */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Past Billing Cycles
            </h2>
            <p className="text-xs text-[#6B7280]">
              Tap any closed statement period to inspect its transactions &amp; payments
            </p>
          </div>
          {metrics.totalUnpaidStatements > 0 && (
            <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626] tabular-nums">
              Total Past Due: {formatINR(metrics.totalUnpaidStatements)}
            </span>
          )}
        </div>

        {metrics.pastCycles.length === 0 ? (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 text-center text-xs text-[#6B7280]">
            No past billing cycles recorded for this card yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {metrics.pastCycles.map((cycle) => {
              const isOpen = Boolean(expandedPastCycles[cycle.cycleKey]);
              return (
                <PastCycleAccordion
                  key={cycle.cycleKey}
                  cycle={cycle}
                  isOpen={isOpen}
                  onToggle={() => toggleCycle(cycle.cycleKey)}
                  tagMap={tagMap}
                  filteredTransactions={filterTransactions([
                    ...cycle.transactions,
                    ...cycle.payments,
                  ].sort(
                    (a, b) =>
                      new Date(b.date).getTime() - new Date(a.date).getTime()
                  ))}
                  onEditTransaction={onEditTransaction}
                  onDeleteTransaction={onDeleteTransaction}
                  onPayCycle={() =>
                    onPayBill(cycle.cycleKey, cycle.remainingDue)
                  }
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function PastCycleAccordion({
  cycle,
  isOpen,
  onToggle,
  tagMap,
  filteredTransactions,
  onEditTransaction,
  onDeleteTransaction,
  onPayCycle,
}: {
  cycle: BillingCycleSummary;
  isOpen: boolean;
  onToggle: () => void;
  tagMap: Map<string, ExpenseTag>;
  filteredTransactions: Transaction[];
  onEditTransaction: (txn: Transaction) => void;
  onDeleteTransaction: (txnId: string) => void;
  onPayCycle: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#EAECF0] bg-white shadow-[0_1px_6px_rgba(17,24,39,0.03)] overflow-hidden">
      {/* Collapsible Header with Amount and Status on Top */}
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 hover:bg-[#FAFAFC] transition">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F3F4F6] text-[#4B5563]">
            {isOpen ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#111827]">
                {cycle.rangeLabel}
              </span>
              <CycleStatusPill status={cycle.status} />
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {cycle.transactions.length} txn
              {cycle.transactions.length === 1 ? "" : "s"} · Due{" "}
              {formatDateShort(cycle.dueDate)}
              {cycle.totalPaymentsApplied > 0 && cycle.remainingDue > 0.01 && (
                <span>
                  {" "}
                  · Paid {formatINR(cycle.totalPaymentsApplied)}
                </span>
              )}
            </p>
          </div>
        </button>

        <div className="flex items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
          <div className="text-left sm:text-right">
            <p className="text-sm font-bold text-[#111827] tabular-nums">
              {formatINR(cycle.netStatementAmount)}
            </p>
            {cycle.remainingDue > 0.01 ? (
              <p className="text-[11px] font-semibold text-[#DC2626] tabular-nums">
                Due {formatINR(cycle.remainingDue)}
              </p>
            ) : (
              <p className="text-[11px] font-medium text-[#059669]">Settled</p>
            )}
          </div>

          {cycle.remainingDue > 0.01 && (
            <button
              type="button"
              onClick={onPayCycle}
              className="inline-flex items-center gap-1 rounded-xl bg-[#F2EEFF] px-3 py-1.5 text-xs font-semibold text-[#6C47FF] transition hover:bg-[#E7E0FF]"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              Pay
            </button>
          )}
        </div>
      </div>

      {/* Expanded Transactions List */}
      {isOpen && (
        <div className="border-t border-[#F3F4F6] bg-[#FCFCFD]">
          {filteredTransactions.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-[#6B7280]">
              No transactions match your active filter in this billing cycle.
            </div>
          ) : (
            filteredTransactions.map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                tagMap={tagMap}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
