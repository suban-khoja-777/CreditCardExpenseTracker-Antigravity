"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { computeCardCycles, getCycleKeyForDate } from "@/lib/billing-cycle";
import { formatINR, toLocalDateTimeInputValue } from "@/lib/format";
import type { CreditCard, Transaction } from "@/types/expense";

interface PayBillModalProps {
  open: boolean;
  onClose: () => void;
  cards: CreditCard[];
  transactions: Transaction[];
  defaultCardId?: string;
  defaultTargetCycleKey?: string;
  defaultAmount?: number;
  onLogPayment: (input: {
    cardId: string;
    type: "payment";
    amount: number;
    title: string;
    notes: string;
    tags: string[];
    date: string;
    cycleKey: string;
    targetCycleKey?: string;
  }) => Promise<void>;
}

export function PayBillModal({
  open,
  onClose,
  cards,
  transactions,
  defaultCardId,
  defaultTargetCycleKey,
  defaultAmount,
  onLogPayment,
}: PayBillModalProps) {
  const initialCardId = defaultCardId || cards[0]?.id || "";
  const [cardId, setCardId] = useState(initialCardId);
  const [amount, setAmount] = useState(() => {
    if (defaultAmount !== undefined && defaultAmount > 0) {
      return String(defaultAmount);
    }
    const c = cards.find((item) => item.id === initialCardId);
    if (!c) return "";
    const m = computeCardCycles(c, transactions);
    const suggested =
      m.totalUnpaidStatements > 0
        ? m.totalUnpaidStatements
        : Math.max(0, m.currentBalance);
    return suggested > 0 ? String(suggested) : "";
  });
  const [targetCycleKey, setTargetCycleKey] = useState(
    defaultTargetCycleKey ?? ""
  );
  const [dateValue, setDateValue] = useState(() =>
    toLocalDateTimeInputValue(new Date())
  );
  const [methodTitle, setMethodTitle] = useState(
    "Bill Payment (UPI / NetBanking)"
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedCard = cards.find((c) => c.id === cardId);

  const metrics = useMemo(() => {
    if (!selectedCard) return null;
    return computeCardCycles(selectedCard, transactions);
  }, [selectedCard, transactions]);

  const unpaidPastCycles = useMemo(
    () => (metrics ? metrics.pastCycles.filter((c) => c.remainingDue > 0.01) : []),
    [metrics]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) {
      setError("Please select a card.");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Please enter a valid payment amount in ₹.");
      return;
    }
    const pDate = dateValue ? new Date(dateValue) : new Date();
    if (Number.isNaN(pDate.getTime())) {
      setError("Please choose a valid payment date.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onLogPayment({
        cardId: selectedCard.id,
        type: "payment",
        amount: amt,
        title: methodTitle.trim() || "Credit Card Bill Payment",
        notes: notes.trim(),
        tags: [],
        date: pDate.toISOString(),
        cycleKey: getCycleKeyForDate(pDate, selectedCard.statementDay),
        targetCycleKey: targetCycleKey || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record payment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Log Credit Card Bill Payment"
      subtitle="Payments restore your remaining credit and update statement statuses"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#374151]">
            Credit Card
          </label>
          <select
            value={cardId}
            onChange={(e) => {
              const nextId = e.target.value;
              setCardId(nextId);
              setTargetCycleKey("");
              const c = cards.find((item) => item.id === nextId);
              if (c) {
                const m = computeCardCycles(c, transactions);
                const suggested =
                  m.totalUnpaidStatements > 0
                    ? m.totalUnpaidStatements
                    : Math.max(0, m.currentBalance);
                setAmount(suggested > 0 ? String(suggested) : "");
              }
            }}
            className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
          >
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.last4} ({c.bank})
              </option>
            ))}
          </select>
        </div>

        {/* Quick-Fill Chips */}
        {metrics && (
          <div className="flex flex-wrap gap-2">
            {metrics.totalUnpaidStatements > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(metrics.totalUnpaidStatements))}
                className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#059669] hover:bg-[#D1FAE5]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Unpaid Statements: {formatINR(metrics.totalUnpaidStatements)}
              </button>
            )}
            {metrics.currentBalance > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(metrics.currentBalance))}
                className="rounded-full bg-[#F2EEFF] px-3 py-1.5 text-xs font-semibold text-[#6C47FF] hover:bg-[#E7E0FF]"
              >
                Total Outstanding: {formatINR(metrics.currentBalance)}
              </button>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Payment Amount (INR)
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl font-bold text-[#059669]">₹</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-2xl font-bold text-[#111827] tabular-nums placeholder:text-[#9CA3AF] focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Apply Payment To
            </label>
            <select
              value={targetCycleKey}
              onChange={(e) => {
                const key = e.target.value;
                setTargetCycleKey(key);
                const chosen = unpaidPastCycles.find((c) => c.cycleKey === key);
                if (chosen) setAmount(String(chosen.remainingDue));
              }}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
            >
              <option value="">Auto (Oldest Unpaid Statement First)</option>
              {unpaidPastCycles.map((c) => (
                <option key={c.cycleKey} value={c.cycleKey}>
                  {c.rangeLabel} — Due {formatINR(c.remainingDue)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Payment Date
            </label>
            <input
              type="datetime-local"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#374151]">
            Payment Label / Channel
          </label>
          <input
            type="text"
            value={methodTitle}
            onChange={(e) => setMethodTitle(e.target.value)}
            placeholder="e.g. HDFC NetBanking / CRED UPI"
            className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#374151]">
            Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Reference number or remark..."
            className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#DC2626]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#EAECF0] bg-white px-4 py-2.5 text-sm font-medium text-[#374151] transition hover:bg-[#F9FAFB]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#047857] disabled:opacity-60"
          >
            {saving ? "Recording..." : "Record Payment"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
