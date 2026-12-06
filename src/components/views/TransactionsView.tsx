"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Printer, Search } from "lucide-react";
import { TransactionRow } from "@/components/TransactionRow";
import { exportTransactionsToCsv } from "@/lib/export-csv";
import { formatINR } from "@/lib/format";
import type {
  CreditCard,
  ExpenseTag,
  Transaction,
  TransactionType,
} from "@/types/expense";

interface TransactionsViewProps {
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
  onAddTransaction: () => void;
  onEditTransaction: (txn: Transaction) => void;
  onDeleteTransaction: (txnId: string) => void;
}

export function TransactionsView({
  cards,
  transactions,
  tags,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionsViewProps) {
  const [search, setSearch] = useState("");
  const [cardFilter, setCardFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [tagFilter, setTagFilter] = useState<string>("all");

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (cardFilter !== "all" && t.cardId !== cardFilter) return false;
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (tagFilter !== "all" && !t.tags.includes(tagFilter)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q) ||
        t.cycleKey.includes(q)
      );
    });
  }, [transactions, cardFilter, typeFilter, tagFilter, search]);

  const summary = useMemo(() => {
    let expenses = 0;
    let payments = 0;
    let refunds = 0;
    for (const t of filtered) {
      if (t.type === "expense") expenses += t.amount;
      else if (t.type === "payment") payments += t.amount;
      else refunds += t.amount;
    }
    return { expenses, payments, refunds };
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Header & Exports */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            All Transactions
          </h1>
          <p className="text-xs text-[#6B7280]">
            Filter by card, type, or tag and export statements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(filtered, cards, tags)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] transition hover:bg-[#F9FAFB]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] transition hover:bg-[#F9FAFB]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={onAddTransaction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6C47FF] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#5A36EB]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add ₹
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-[#EAECF0] bg-white p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] no-print">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant, notes, cycle..."
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] py-2 pl-8 pr-3 text-xs text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={cardFilter}
            onChange={(e) => setCardFilter(e.target.value)}
            className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#6C47FF] focus:outline-none"
          >
            <option value="all">All Cards</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.last4}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as TransactionType | "all")
            }
            className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#6C47FF] focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses</option>
            <option value="payment">Bill Payments</option>
            <option value="refund">Refunds</option>
          </select>

          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#111827] focus:border-[#6C47FF] focus:outline-none"
          >
            <option value="all">All Tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#F3F4F6] pt-3 text-xs text-[#6B7280]">
          <span>
            Showing <strong className="text-[#111827]">{filtered.length}</strong>{" "}
            entries
          </span>
          <span>
            Expenses:{" "}
            <strong className="text-[#111827] tabular-nums">
              {formatINR(summary.expenses)}
            </strong>
          </span>
          <span>
            Bill Payments:{" "}
            <strong className="text-[#059669] tabular-nums">
              {formatINR(summary.payments)}
            </strong>
          </span>
          {summary.refunds > 0 && (
            <span>
              Refunds:{" "}
              <strong className="text-[#2563EB] tabular-nums">
                {formatINR(summary.refunds)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Results List */}
      <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.03)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#6B7280]">
            No transactions match your filters.
          </div>
        ) : (
          filtered.map((t) => {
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
