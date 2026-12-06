"use client";

import React, { useState } from "react";
import {
  Cloud,
  Database,
  LogOut,
  Plus,
  RefreshCw,
  Repeat,
  Tag as TagIcon,
  Trash2,
} from "lucide-react";
import { TAG_COLOR_PALETTE } from "@/lib/default-tags";
import { formatINR } from "@/lib/format";
import type { AppMode } from "@/context/ExpenseProvider";
import type { CreditCard, ExpenseTag, QuickPreset } from "@/types/expense";

interface SettingsViewProps {
  mode: AppMode;
  firebaseReady: boolean;
  userEmail?: string | null;
  cards: CreditCard[];
  tags: ExpenseTag[];
  presets: QuickPreset[];
  onSaveTag: (input: { name: string; color: string }) => Promise<unknown>;
  onDeleteTag: (tagId: string) => Promise<void>;
  onSavePreset: (input: {
    title: string;
    defaultAmount?: number;
    cardId?: string;
    tags: string[];
    isRecurring?: boolean;
  }) => Promise<unknown>;
  onDeletePreset: (presetId: string) => Promise<void>;
  onResetDemo: () => void;
  onSeedCloud: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function SettingsView({
  mode,
  firebaseReady,
  userEmail,
  cards,
  tags,
  presets,
  onSaveTag,
  onDeleteTag,
  onSavePreset,
  onDeletePreset,
  onResetDemo,
  onSeedCloud,
  onLogout,
}: SettingsViewProps) {
  const [tagName, setTagName] = useState("");
  const [tagColor, setTagColor] = useState(TAG_COLOR_PALETTE[0]);

  const [presetTitle, setPresetTitle] = useState("");
  const [presetAmount, setPresetAmount] = useState("");
  const [presetCardId, setPresetCardId] = useState(cards[0]?.id ?? "");
  const [presetTagId, setPresetTagId] = useState(tags[0]?.id ?? "");
  const [presetRecurring, setPresetRecurring] = useState(false);

  const [seeding, setSeeding] = useState(false);

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    await onSaveTag({ name: tagName.trim(), color: tagColor });
    setTagName("");
  };

  const handleAddPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetTitle.trim()) return;
    await onSavePreset({
      title: presetTitle.trim(),
      defaultAmount: presetAmount ? Number(presetAmount) : undefined,
      cardId: presetCardId || undefined,
      tags: presetTagId ? [presetTagId] : [],
      isRecurring: presetRecurring,
    });
    setPresetTitle("");
    setPresetAmount("");
    setPresetRecurring(false);
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await onSeedCloud();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Settings</h1>
        <p className="text-xs text-[#6B7280]">
          Customize tags, quick-add presets, recurring subscriptions, and cloud sync
        </p>
      </div>

      {/* Cloud Sync & Account Card */}
      <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                mode === "cloud"
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : "bg-[#F2EEFF] text-[#6C47FF]"
              }`}
            >
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                {mode === "cloud"
                  ? "Firebase Cloud Sync Active"
                  : "Local Browser Preview Mode"}
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                {mode === "cloud"
                  ? `Signed in as ${userEmail || "Authenticated User"}. Your cards & expenses sync automatically across devices.`
                  : firebaseReady
                  ? "Currently using local demo storage. Sign out to log into your Firebase account."
                  : "Add NEXT_PUBLIC_FIREBASE_* keys to .env.local to enable Google/Email login and real-time Cloud Firestore sync."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "cloud" ? (
              <button
                type="button"
                onClick={handleSeedCloud}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-60"
              >
                <Database className="h-3.5 w-3.5" />
                {seeding ? "Loading..." : "Load Sample Cards"}
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3.5 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            )}

            {(mode === "cloud" || firebaseReady) && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
              >
                <LogOut className="h-3.5 w-3.5" />
                {mode === "cloud" ? "Sign Out" : "Go to Sign In"}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Manage Tags */}
        <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <div className="mb-4 flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-[#6C47FF]" />
            <h2 className="text-base font-semibold text-[#111827]">
              Expense Tags
            </h2>
          </div>

          <form onSubmit={handleAddTag} className="mb-4 flex flex-wrap gap-2">
            <input
              type="text"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="New tag name (e.g. Dining)"
              className="flex-1 min-w-[160px] rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
            />
            <div className="flex items-center gap-1">
              {TAG_COLOR_PALETTE.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTagColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-6 w-6 rounded-full ${
                    tagColor === c ? "ring-2 ring-[#111827] ring-offset-1" : ""
                  }`}
                />
              ))}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#6C47FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5A36EB]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <div
                key={tag.id}
                style={{
                  backgroundColor: `${tag.color}15`,
                  color: tag.color,
                }}
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                <span>{tag.name}</span>
                <button
                  type="button"
                  onClick={() => onDeleteTag(tag.id)}
                  aria-label={`Delete ${tag.name}`}
                  className="rounded-full p-0.5 hover:bg-black/10"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Manage Quick Presets & Recurring */}
        <section className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <div className="mb-4 flex items-center gap-2">
            <Repeat className="h-4 w-4 text-[#6C47FF]" />
            <h2 className="text-base font-semibold text-[#111827]">
              Quick Presets &amp; Recurring Bills
            </h2>
          </div>

          <form onSubmit={handleAddPreset} className="mb-4 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={presetTitle}
                onChange={(e) => setPresetTitle(e.target.value)}
                placeholder="Preset title (e.g. Spotify)"
                className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min="0"
                step="1"
                value={presetAmount}
                onChange={(e) => setPresetAmount(e.target.value)}
                placeholder="Default ₹ amount (optional)"
                className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs text-[#111827] focus:border-[#6C47FF] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={presetCardId}
                onChange={(e) => setPresetCardId(e.target.value)}
                className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-1.5 text-xs text-[#111827]"
              >
                <option value="">Any Card</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.last4}
                  </option>
                ))}
              </select>

              <select
                value={presetTagId}
                onChange={(e) => setPresetTagId(e.target.value)}
                className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-1.5 text-xs text-[#111827]"
              >
                <option value="">No Tag</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5563]">
                <input
                  type="checkbox"
                  checked={presetRecurring}
                  onChange={(e) => setPresetRecurring(e.target.checked)}
                  className="accent-[#6C47FF]"
                />
                Monthly
              </label>

              <button
                type="submit"
                className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#6C47FF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5A36EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {presets.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No presets saved yet.</p>
            ) : (
              presets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#F3F4F6] bg-[#FAFAFC] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#111827]">
                      {p.title}
                    </span>
                    {p.defaultAmount !== undefined && (
                      <span className="ml-2 font-medium text-[#6C47FF] tabular-nums">
                        {formatINR(p.defaultAmount, { showDecimals: false })}
                      </span>
                    )}
                    {p.isRecurring && (
                      <span className="ml-2 rounded-full bg-[#F2EEFF] px-2 py-0.5 text-[10px] font-semibold text-[#6C47FF]">
                        Monthly
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="rounded-lg p-1 text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
