"use client";

import React, { useState } from "react";
import { Plus, Repeat, Sparkles } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { getCycleKeyForDate } from "@/lib/billing-cycle";
import { TAG_COLOR_PALETTE } from "@/lib/default-tags";
import { formatINR, toLocalDateTimeInputValue } from "@/lib/format";
import type {
  CreditCard,
  ExpenseTag,
  QuickPreset,
  Transaction,
  TransactionType,
} from "@/types/expense";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  cards: CreditCard[];
  tags: ExpenseTag[];
  presets: QuickPreset[];
  defaultCardId?: string;
  editingTransaction?: Transaction | null;
  onSaveTransaction: (input: {
    id?: string;
    cardId: string;
    type: TransactionType;
    amount: number;
    title: string;
    notes: string;
    tags: string[];
    date: string;
    cycleKey: string;
    isRecurring?: boolean;
    presetId?: string;
  }) => Promise<void>;
  onCreateTag: (input: { name: string; color: string }) => Promise<ExpenseTag>;
  onCreatePreset: (input: {
    title: string;
    defaultAmount?: number;
    cardId?: string;
    tags: string[];
    notes?: string;
    isRecurring?: boolean;
    recurringDay?: number;
  }) => Promise<QuickPreset>;
}

export function TransactionModal({
  open,
  onClose,
  cards,
  tags,
  presets,
  defaultCardId,
  editingTransaction,
  onSaveTransaction,
  onCreateTag,
  onCreatePreset,
}: TransactionModalProps) {
  const [cardId, setCardId] = useState(
    editingTransaction?.cardId ?? defaultCardId ?? cards[0]?.id ?? ""
  );
  const [type, setType] = useState<"expense" | "refund">(
    editingTransaction?.type === "refund" ? "refund" : "expense"
  );
  const [amount, setAmount] = useState(
    editingTransaction ? String(editingTransaction.amount) : ""
  );
  const [title, setTitle] = useState(editingTransaction?.title ?? "");
  const [notes, setNotes] = useState(editingTransaction?.notes ?? "");
  const [selectedTags, setSelectedTags] = useState<string[]>(
    editingTransaction?.tags ?? []
  );
  const [dateValue, setDateValue] = useState(() =>
    editingTransaction
      ? toLocalDateTimeInputValue(new Date(editingTransaction.date))
      : toLocalDateTimeInputValue(new Date())
  );
  const [isRecurring, setIsRecurring] = useState(
    Boolean(editingTransaction?.isRecurring)
  );
  const [saveAsPreset, setSaveAsPreset] = useState(false);

  // Inline new tag
  const [showNewTag, setShowNewTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState(TAG_COLOR_PALETTE[0]);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const applyPreset = (preset: QuickPreset) => {
    setTitle(preset.title);
    if (preset.defaultAmount !== undefined) {
      setAmount(String(preset.defaultAmount));
    }
    if (preset.cardId && cards.some((c) => c.id === preset.cardId)) {
      setCardId(preset.cardId);
    }
    setSelectedTags(preset.tags);
    setNotes(preset.notes ?? "");
    setIsRecurring(Boolean(preset.isRecurring));
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleAddNewTag = async () => {
    if (!newTagName.trim()) return;
    const created = await onCreateTag({
      name: newTagName.trim(),
      color: newTagColor,
    });
    setSelectedTags((prev) =>
      prev.includes(created.id) ? prev : [...prev, created.id]
    );
    setNewTagName("");
    setShowNewTag(false);
  };

  const selectedCard = cards.find((c) => c.id === cardId);
  const parsedDate = dateValue ? new Date(dateValue) : new Date();
  const previewCycleKey = selectedCard
    ? getCycleKeyForDate(
        Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
        selectedCard.statementDay
      )
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardId) {
      setError("Please select a credit card.");
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Please enter a valid amount in ₹.");
      return;
    }
    if (!title.trim()) {
      setError("Please enter a merchant or description.");
      return;
    }

    const txnDate = dateValue ? new Date(dateValue) : new Date();
    if (Number.isNaN(txnDate.getTime())) {
      setError("Please choose a valid date and time.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const cycleKey = getCycleKeyForDate(
        txnDate,
        selectedCard?.statementDay ?? 15
      );
      await onSaveTransaction({
        id: editingTransaction?.id,
        cardId,
        type,
        amount: amt,
        title: title.trim(),
        notes: notes.trim(),
        tags: selectedTags,
        date: txnDate.toISOString(),
        cycleKey,
        isRecurring,
      });

      if (saveAsPreset && !editingTransaction) {
        await onCreatePreset({
          title: title.trim(),
          defaultAmount: amt,
          cardId,
          tags: selectedTags,
          notes: notes.trim() || undefined,
          isRecurring,
          recurringDay: isRecurring ? txnDate.getDate() : undefined,
        });
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingTransaction ? "Edit Transaction" : "Quick Add Transaction"}
      subtitle="Log spends or refunds in Indian Rupees (₹)"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick-Add Presets Strip */}
        {!editingTransaction && presets.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              <Sparkles className="h-3 w-3 text-[#6C47FF]" />
              Quick Presets
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="shrink-0 rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-3 py-1.5 text-xs font-medium text-[#374151] transition hover:border-[#6C47FF] hover:bg-[#F2EEFF] hover:text-[#6C47FF]"
                >
                  {p.title}
                  {p.defaultAmount !== undefined
                    ? ` · ${formatINR(p.defaultAmount, { showDecimals: false })}`
                    : ""}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Type + Amount */}
        <div className="flex items-center gap-2 rounded-xl bg-[#F3F4F6] p-1">
          {(["expense", "refund"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setType(opt)}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold capitalize transition ${
                type === opt
                  ? "bg-white text-[#111827] shadow-xs"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {opt === "expense" ? "Expense (-₹)" : "Refund / Credit (+₹)"}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Amount (INR)
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-2xl font-bold text-[#6C47FF]">₹</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-transparent text-2xl font-bold text-[#111827] tabular-nums placeholder:text-[#9CA3AF] focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Card & Date */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Card
            </label>
            <select
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            >
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.last4} ({c.bank})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Date &amp; Time
            </label>
            <input
              type="datetime-local"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
            {previewCycleKey && (
              <p className="mt-1 text-[11px] text-[#6B7280]">
                Cycle: <span className="font-medium">{previewCycleKey}</span>
              </p>
            )}
          </div>
        </div>

        {/* Title / Merchant */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#374151]">
            Merchant / Description
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Swiggy, Amazon India, Uber"
            className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
            required
          />
        </div>

        {/* Notes */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#374151]">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add context, invoice ref, or split note..."
            className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Tags */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#374151]">Tags</label>
            <button
              type="button"
              onClick={() => setShowNewTag((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C47FF] hover:underline"
            >
              <Plus className="h-3 w-3" />
              New Tag
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => {
              const selected = selectedTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  style={
                    selected
                      ? {
                          backgroundColor: `${tag.color}20`,
                          color: tag.color,
                          borderColor: tag.color,
                        }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    selected
                      ? "font-semibold"
                      : "border-[#EAECF0] bg-[#F9FAFB] text-[#4B5563] hover:bg-[#F3F4F6]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  />
                  {tag.name}
                </button>
              );
            })}
          </div>

          {showNewTag && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-2.5">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tag name"
                className="flex-1 min-w-[120px] rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs focus:border-[#6C47FF] focus:outline-none"
              />
              <div className="flex items-center gap-1">
                {TAG_COLOR_PALETTE.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewTagColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-5 w-5 rounded-full ${
                      newTagColor === c ? "ring-2 ring-[#111827] ring-offset-1" : ""
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddNewTag}
                className="rounded-lg bg-[#6C47FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5A36EB]"
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* Recurring / Save Preset Toggles */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#4B5563]">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 rounded accent-[#6C47FF]"
            />
            <Repeat className="h-3.5 w-3.5 text-[#6C47FF]" />
            Recurring monthly
          </label>

          {!editingTransaction && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#4B5563]">
              <input
                type="checkbox"
                checked={saveAsPreset}
                onChange={(e) => setSaveAsPreset(e.target.checked)}
                className="h-4 w-4 rounded accent-[#6C47FF]"
              />
              Save as Quick Preset
            </label>
          )}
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
            className="rounded-xl bg-[#6C47FF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5A36EB] disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : editingTransaction
              ? "Save Changes"
              : "Log Transaction"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
