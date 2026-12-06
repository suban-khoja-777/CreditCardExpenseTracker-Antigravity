"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { ModalShell } from "@/components/modals/ModalShell";
import { VirtualCard } from "@/components/VirtualCard";
import { CARD_THEMES } from "@/lib/card-themes";
import type { CardNetwork, CardThemePreset, CreditCard } from "@/types/expense";

interface CardModalProps {
  open: boolean;
  onClose: () => void;
  editingCard?: CreditCard | null;
  onSave: (input: {
    id?: string;
    name: string;
    bank: string;
    last4: string;
    network: CardNetwork;
    colorTheme: CardThemePreset;
    customColor?: string;
    creditLimit: number;
    statementDay: number;
    dueDayOffset: number;
  }) => Promise<void>;
}

const NETWORKS: CardNetwork[] = ["Mastercard", "Visa", "RuPay", "Amex"];

export function CardModal({
  open,
  onClose,
  editingCard,
  onSave,
}: CardModalProps) {
  const [name, setName] = useState(editingCard?.name ?? "");
  const [bank, setBank] = useState(editingCard?.bank ?? "");
  const [last4, setLast4] = useState(editingCard?.last4 ?? "");
  const [network, setNetwork] = useState<CardNetwork>(
    editingCard?.network ?? "Mastercard"
  );
  const [colorTheme, setColorTheme] = useState<CardThemePreset>(
    editingCard?.colorTheme ?? "pearl"
  );
  const [customColor, setCustomColor] = useState(
    editingCard?.customColor ?? "#6C47FF"
  );
  const [creditLimit, setCreditLimit] = useState(
    editingCard ? String(editingCard.creditLimit) : "200000"
  );
  const [statementDay, setStatementDay] = useState(
    editingCard ? String(editingCard.statementDay) : "15"
  );
  const [dueDayOffset, setDueDayOffset] = useState(
    editingCard ? String(editingCard.dueDayOffset) : "20"
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLast4 = last4.replace(/\D/g, "");
    if (!name.trim()) {
      setError("Please enter a card name.");
      return;
    }
    if (!bank.trim()) {
      setError("Please enter the bank name.");
      return;
    }
    if (cleanLast4.length !== 4) {
      setError("Please enter exact last 4 digits.");
      return;
    }
    const limitNum = Number(creditLimit);
    if (!Number.isFinite(limitNum) || limitNum < 0) {
      setError("Please enter a valid credit limit.");
      return;
    }
    const stmtNum = Number(statementDay);
    if (!Number.isInteger(stmtNum) || stmtNum < 1 || stmtNum > 31) {
      setError("Billing cycle closing day must be between 1 and 31.");
      return;
    }
    const dueNum = Number(dueDayOffset);
    if (!Number.isInteger(dueNum) || dueNum < 1 || dueNum > 45) {
      setError("Payment due window must be between 1 and 45 days.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: editingCard?.id,
        name: name.trim(),
        bank: bank.trim(),
        last4: cleanLast4,
        network,
        colorTheme,
        customColor: colorTheme === "custom" ? customColor : undefined,
        creditLimit: limitNum,
        statementDay: stmtNum,
        dueDayOffset: dueNum,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save card.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingCard ? "Edit Credit Card" : "Add Credit Card"}
      subtitle="No CVV or expiry date is collected or stored"
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Live Virtual Card Preview */}
        <VirtualCard
          name={name || "Regalia Gold"}
          bank={bank || "HDFC Bank"}
          last4={last4.replace(/\D/g, "").padStart(4, "•")}
          network={network}
          colorTheme={colorTheme}
          customColor={customColor}
          statementDay={Number(statementDay) || 15}
          compact
        />

        {/* Color Theme Picker */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-[#374151]">
            Card Color &amp; Finish
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {Object.values(CARD_THEMES).map((theme) => {
              const selected = colorTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  title={theme.name}
                  onClick={() => setColorTheme(theme.id)}
                  style={{ background: theme.background }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition ${
                    selected
                      ? "ring-2 ring-[#6C47FF] ring-offset-2 border-transparent scale-105"
                      : "border-[#D1D5DB] hover:scale-105"
                  }`}
                >
                  {selected && (
                    <Check
                      className={`h-4 w-4 ${
                        theme.isLight ? "text-[#111827]" : "text-white"
                      }`}
                    />
                  )}
                </button>
              );
            })}

            {/* Custom Color Swatch */}
            <label
              title="Custom color"
              className={`relative flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                colorTheme === "custom"
                  ? "border-[#6C47FF] bg-[#F2EEFF] text-[#6C47FF]"
                  : "border-[#EAECF0] bg-[#F9FAFB] text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  setColorTheme("custom");
                }}
                className="h-4 w-4 cursor-pointer rounded-full border-0 bg-transparent p-0"
              />
              Custom
            </label>
          </div>
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Card Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Regalia Gold"
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Bank Name
            </label>
            <input
              type="text"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              placeholder="e.g. HDFC Bank"
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Last 4 + Network */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Last 4 Digits
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="3456"
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 font-mono text-sm tracking-widest text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Card Network
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {NETWORKS.map((net) => (
                <button
                  key={net}
                  type="button"
                  onClick={() => setNetwork(net)}
                  className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                    network === net
                      ? "bg-[#6C47FF] text-white"
                      : "bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]"
                  }`}
                >
                  {net === "Mastercard" ? "MC" : net}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Credit Limit & Billing Cycle */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Credit Limit (₹)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm font-semibold text-[#111827] tabular-nums focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Cycle Close Day
            </label>
            <input
              type="number"
              min="1"
              max="31"
              value={statementDay}
              onChange={(e) => setStatementDay(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] tabular-nums focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
            <p className="mt-1 text-[11px] text-[#6B7280]">Day of month (1–31)</p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Due Grace (Days)
            </label>
            <input
              type="number"
              min="1"
              max="45"
              value={dueDayOffset}
              onChange={(e) => setDueDayOffset(e.target.value)}
              className="w-full rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] tabular-nums focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              required
            />
            <p className="mt-1 text-[11px] text-[#6B7280]">After statement close</p>
          </div>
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
            {saving ? "Saving..." : editingCard ? "Save Changes" : "Add Card"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
