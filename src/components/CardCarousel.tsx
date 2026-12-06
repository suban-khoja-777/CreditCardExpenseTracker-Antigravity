"use client";

import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { VirtualCard } from "@/components/VirtualCard";
import type { CreditCard } from "@/types/expense";

interface CardCarouselProps {
  cards: CreditCard[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onAddCard: () => void;
}

export function CardCarousel({
  cards,
  selectedIndex,
  onSelectIndex,
  onAddCard,
}: CardCarouselProps) {
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  if (cards.length === 0) {
    return (
      <button
        type="button"
        onClick={onAddCard}
        className="flex h-48 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D1D5DB] bg-white/70 p-6 text-center transition hover:border-[#6C47FF] hover:bg-[#F2EEFF]/40"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EEFF] text-[#6C47FF]">
          <Plus className="h-5 w-5" />
        </span>
        <span className="text-sm font-semibold text-[#111827]">
          Add your first credit card
        </span>
        <span className="text-xs text-[#6B7280]">
          Choose bank, last 4 digits, color theme, limit &amp; billing cycle
        </span>
      </button>
    );
  }

  const safeIndex = Math.max(0, Math.min(selectedIndex, cards.length - 1));
  const activeCard = cards[safeIndex];

  const goPrev = () => {
    if (safeIndex > 0) onSelectIndex(safeIndex - 1);
  };

  const goNext = () => {
    if (safeIndex < cards.length - 1) onSelectIndex(safeIndex + 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;
    const threshold = 42;
    if (touchDeltaX.current < -threshold && safeIndex < cards.length - 1) {
      onSelectIndex(safeIndex + 1);
    } else if (touchDeltaX.current > threshold && safeIndex > 0) {
      onSelectIndex(safeIndex - 1);
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div className="space-y-3" onKeyDown={handleKeyDown} tabIndex={0}>
      {/* Swipeable Card Viewport */}
      <div
        className="relative overflow-hidden rounded-2xl touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {cards.map((card) => (
            <div key={card.id} className="w-full shrink-0 px-0.5">
              <VirtualCard
                name={card.name}
                bank={card.bank}
                last4={card.last4}
                network={card.network}
                colorTheme={card.colorTheme}
                customColor={card.customColor}
                statementDay={card.statementDay}
              />
            </div>
          ))}
        </div>

        {/* Desktop Arrow Navigation Overlay */}
        {cards.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex === 0}
              aria-label="Previous card"
              className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#111827] shadow-sm backdrop-blur-xs transition hover:bg-white disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={safeIndex === cards.length - 1}
              aria-label="Next card"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#111827] shadow-sm backdrop-blur-xs transition hover:bg-white disabled:pointer-events-none disabled:opacity-0"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Pagination Dots + Quick Card Switcher Pills */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {cards.map((card, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? "bg-[#F2EEFF] text-[#6C47FF]"
                    : "bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]"
                }`}
              >
                {card.name} · {card.last4}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddCard}
          title={`Active: ${activeCard.name}. Click to add another card`}
          className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#374151] transition hover:border-[#6C47FF] hover:text-[#6C47FF]"
        >
          <Plus className="h-3.5 w-3.5" />
          Card
        </button>
      </div>
    </div>
  );
}
