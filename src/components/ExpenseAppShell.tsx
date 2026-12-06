"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CreditCard as CardIcon,
  LayoutDashboard,
  ListOrdered,
  Plus,
  Settings,
} from "lucide-react";
import { AuthScreen } from "@/components/AuthScreen";
import { BillingCyclesSection } from "@/components/BillingCyclesSection";
import { CardCarousel } from "@/components/CardCarousel";
import { CardDetailsPanel } from "@/components/CardDetailsPanel";
import { TopExpensesBar } from "@/components/TopExpensesBar";
import { CardModal } from "@/components/modals/CardModal";
import { PayBillModal } from "@/components/modals/PayBillModal";
import { TransactionModal } from "@/components/modals/TransactionModal";
import { AnalyticsView } from "@/components/views/AnalyticsView";
import { OverviewView } from "@/components/views/OverviewView";
import { SettingsView } from "@/components/views/SettingsView";
import { TransactionsView } from "@/components/views/TransactionsView";
import { useExpenseStore } from "@/context/ExpenseProvider";
import { computeCardCycles, getCycleKeyForDate } from "@/lib/billing-cycle";
import type { CreditCard, QuickPreset, Transaction } from "@/types/expense";

type NavTab = "overview" | "cards" | "transactions" | "analytics" | "settings";

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "cards", label: "Cards", icon: <CardIcon className="h-4 w-4" /> },
  { id: "transactions", label: "Transactions", icon: <ListOrdered className="h-4 w-4" /> },
  { id: "analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];

export function ExpenseAppShell() {
  const store = useExpenseStore();
  const [activeTab, setActiveTab] = useState<NavTab>("cards");
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);

  // Modals state
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);

  const [txnModalOpen, setTxnModalOpen] = useState(false);
  const [txnDefaultCardId, setTxnDefaultCardId] = useState<string | undefined>(undefined);
  const [editingTxn, setEditingTxn] = useState<Transaction | null>(null);

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payDefaultCardId, setPayDefaultCardId] = useState<string | undefined>(undefined);
  const [payDefaultCycleKey, setPayDefaultCycleKey] = useState<string | undefined>(undefined);
  const [payDefaultAmount, setPayDefaultAmount] = useState<number | undefined>(undefined);

  const safeCardIndex =
    store.cards.length > 0
      ? Math.max(0, Math.min(selectedCardIdx, store.cards.length - 1))
      : 0;
  const activeCard = store.cards[safeCardIndex] ?? null;

  const activeCardMetrics = useMemo(() => {
    if (!activeCard) return null;
    return computeCardCycles(activeCard, store.transactions);
  }, [activeCard, store.transactions]);

  const activeCardTransactions = useMemo(() => {
    if (!activeCard) return [];
    return store.transactions.filter((t) => t.cardId === activeCard.id);
  }, [activeCard, store.transactions]);

  if (store.mode === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA]">
        <div className="flex items-center gap-3 rounded-2xl border border-[#EAECF0] bg-white px-5 py-3 shadow-xs">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#6C47FF] border-t-transparent" />
          <span className="text-sm font-medium text-[#374151]">
            Loading CardPulse...
          </span>
        </div>
      </div>
    );
  }

  if (store.mode === "auth") {
    return (
      <AuthScreen
        authError={store.authError}
        onClearError={store.clearAuthError}
        onEmailSignIn={store.signInWithEmail}
        onEnterDemo={store.enterDemoMode}
      />
    );
  }

  const openAddCard = () => {
    setEditingCard(null);
    setCardModalOpen(true);
  };

  const openEditCard = (card: CreditCard) => {
    setEditingCard(card);
    setCardModalOpen(true);
  };

  const handleDeleteCard = async (card: CreditCard) => {
    const ok = window.confirm(
      `Delete "${card.name} (••${card.last4})"? This also deletes all transactions logged on this card.`
    );
    if (!ok) return;
    await store.deleteCard(card.id);
    setSelectedCardIdx((prev) => Math.max(0, prev - 1));
  };

  const openAddTxn = (cardId?: string) => {
    setEditingTxn(null);
    setTxnDefaultCardId(cardId ?? activeCard?.id);
    setTxnModalOpen(true);
  };

  const openEditTxn = (txn: Transaction) => {
    setEditingTxn(txn);
    setTxnDefaultCardId(txn.cardId);
    setTxnModalOpen(true);
  };

  const handleDeleteTxn = async (txnId: string) => {
    const ok = window.confirm("Delete this transaction?");
    if (!ok) return;
    await store.deleteTransaction(txnId);
  };

  const openPayBill = (
    cardId?: string,
    targetCycleKey?: string,
    amount?: number
  ) => {
    setPayDefaultCardId(cardId ?? activeCard?.id);
    setPayDefaultCycleKey(targetCycleKey);
    setPayDefaultAmount(amount);
    setPayModalOpen(true);
  };

  const handleQuickLogPreset = async (preset: QuickPreset) => {
    const targetCard =
      store.cards.find((c) => c.id === preset.cardId) ?? activeCard ?? store.cards[0];
    if (!targetCard) return;
    const nowIso = new Date().toISOString();
    await store.saveTransaction({
      cardId: targetCard.id,
      type: "expense",
      amount: preset.defaultAmount ?? 100,
      title: preset.title,
      notes: preset.notes ?? "",
      tags: preset.tags,
      date: nowIso,
      cycleKey: getCycleKeyForDate(nowIso, targetCard.statementDay),
      isRecurring: preset.isRecurring,
      presetId: preset.id,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-24 md:pb-10">
      {/* Top Navigation Bar matching Wee Bank design */}
      <header className="sticky top-0 z-30 border-b border-[#EAECF0] bg-white/95 backdrop-blur-md no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab("cards")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6C47FF] text-white font-bold shadow-xs">
              ₹
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-[#111827]">
                CardPulse
              </span>
            </div>
          </button>

          {/* Center Tabs (Desktop) */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[#F2EEFF] font-semibold text-[#6C47FF]"
                      : "text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                store.mode === "cloud"
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : "bg-[#F2EEFF] text-[#6C47FF]"
              }`}
            >
              {store.mode === "cloud" ? "Cloud Synced" : "Demo Mode"}
            </span>

            {store.cards.length > 0 && (
              <button
                type="button"
                onClick={() => openAddTxn()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6C47FF] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5A36EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Add Expense</span>
                <span className="sm:hidden">Add ₹</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              title={store.user?.email ?? "Settings"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EAECF0] bg-[#F2EEFF] text-xs font-bold text-[#6C47FF]"
            >
              {(store.user?.displayName || store.user?.email || "C")
                .charAt(0)
                .toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      {store.syncError && (
        <div className="mx-auto mt-3 max-w-7xl px-4 sm:px-6">
          <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs text-[#DC2626]">
            Sync notice: {store.syncError}
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === "cards" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Left Column: Swipeable Card Deck + Card Details */}
            <aside className="lg:col-span-4 rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_2px_10px_rgba(17,24,39,0.03)] space-y-5">
              <CardCarousel
                cards={store.cards}
                selectedIndex={safeCardIndex}
                onSelectIndex={(idx) => {
                  setSelectedCardIdx(idx);
                  setSelectedTagId(null);
                }}
                onAddCard={openAddCard}
              />

              {activeCard && activeCardMetrics && (
                <CardDetailsPanel
                  card={activeCard}
                  metrics={activeCardMetrics}
                  onEditCard={() => openEditCard(activeCard)}
                  onDeleteCard={() => handleDeleteCard(activeCard)}
                  onAddTransaction={() => openAddTxn(activeCard.id)}
                  onPayBill={() =>
                    openPayBill(
                      activeCard.id,
                      activeCardMetrics.nextDueCycle?.cycleKey,
                      activeCardMetrics.nextDueCycle?.remainingDue ??
                        (activeCardMetrics.currentBalance > 0
                          ? activeCardMetrics.currentBalance
                          : undefined)
                    )
                  }
                />
              )}
            </aside>

            {/* Right Column: Top Expenses + Current Billing Cycle + Past Collapsible Cycles */}
            <div className="lg:col-span-8 space-y-6">
              {activeCard && activeCardMetrics ? (
                <>
                  <TopExpensesBar
                    transactions={activeCardTransactions}
                    tags={store.tags}
                    selectedTagId={selectedTagId}
                    onSelectTag={setSelectedTagId}
                    title={`Top Expenses · ${activeCard.name}`}
                    subtitle="Tap any tag segment to filter transactions below"
                  />

                  <BillingCyclesSection
                    metrics={activeCardMetrics}
                    tags={store.tags}
                    selectedTagId={selectedTagId}
                    onSelectTag={setSelectedTagId}
                    onAddTransaction={() => openAddTxn(activeCard.id)}
                    onEditTransaction={openEditTxn}
                    onDeleteTransaction={handleDeleteTxn}
                    onPayBill={(cycleKey, amt) =>
                      openPayBill(activeCard.id, cycleKey, amt)
                    }
                  />
                </>
              ) : (
                <div className="rounded-2xl border border-[#EAECF0] bg-white p-10 text-center">
                  <h2 className="text-base font-bold text-[#111827]">
                    Welcome to CardPulse
                  </h2>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Add your first credit card on the left to start tracking INR
                    expenses, billing cycles, and bill payments.
                  </p>
                  <button
                    type="button"
                    onClick={openAddCard}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#6C47FF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5A36EB]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Credit Card
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "overview" && (
          <OverviewView
            cards={store.cards}
            transactions={store.transactions}
            tags={store.tags}
            presets={store.presets}
            onSelectCardAndNavigate={(idx) => {
              setSelectedCardIdx(idx);
              setActiveTab("cards");
            }}
            onAddCard={openAddCard}
            onAddTransaction={openAddTxn}
            onPayBill={(cid, cycleKey, amt) => openPayBill(cid, cycleKey, amt)}
            onEditTransaction={openEditTxn}
            onDeleteTransaction={handleDeleteTxn}
            onQuickLogPreset={handleQuickLogPreset}
          />
        )}

        {activeTab === "transactions" && (
          <TransactionsView
            cards={store.cards}
            transactions={store.transactions}
            tags={store.tags}
            onAddTransaction={() => openAddTxn()}
            onEditTransaction={openEditTxn}
            onDeleteTransaction={handleDeleteTxn}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsView
            cards={store.cards}
            transactions={store.transactions}
            tags={store.tags}
          />
        )}

        {activeTab === "settings" && (
          <SettingsView
            mode={store.mode}
            firebaseReady={store.firebaseReady}
            userEmail={store.user?.email}
            cards={store.cards}
            tags={store.tags}
            presets={store.presets}
            onSaveTag={store.saveTag}
            onDeleteTag={store.deleteTag}
            onSavePreset={store.savePreset}
            onDeletePreset={store.deletePreset}
            onResetDemo={store.resetDemoData}
            onSeedCloud={store.seedSampleDataToCloud}
            onLogout={store.logout}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#EAECF0] bg-white/95 px-2 py-2 backdrop-blur-md md:hidden no-print">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium transition ${
                active ? "text-[#6C47FF]" : "text-[#6B7280]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {cardModalOpen && (
        <CardModal
          key={editingCard?.id ?? "new-card"}
          open={cardModalOpen}
          onClose={() => setCardModalOpen(false)}
          editingCard={editingCard}
          onSave={async (input) => {
            const saved = await store.saveCard(input);
            if (!input.id) {
              setSelectedCardIdx(store.cards.length);
            } else {
              const idx = store.cards.findIndex((c) => c.id === saved.id);
              if (idx >= 0) setSelectedCardIdx(idx);
            }
          }}
        />
      )}

      {txnModalOpen && (
        <TransactionModal
          key={editingTxn?.id ?? `new-txn-${txnDefaultCardId ?? "none"}`}
          open={txnModalOpen}
          onClose={() => setTxnModalOpen(false)}
          cards={store.cards}
          tags={store.tags}
          presets={store.presets}
          defaultCardId={txnDefaultCardId}
          editingTransaction={editingTxn}
          onSaveTransaction={async (input) => {
            await store.saveTransaction(input);
          }}
          onCreateTag={store.saveTag}
          onCreatePreset={store.savePreset}
        />
      )}

      {payModalOpen && (
        <PayBillModal
          key={`pay-${payDefaultCardId ?? "none"}-${payDefaultCycleKey ?? "auto"}`}
          open={payModalOpen}
          onClose={() => setPayModalOpen(false)}
          cards={store.cards}
          transactions={store.transactions}
          defaultCardId={payDefaultCardId}
          defaultTargetCycleKey={payDefaultCycleKey}
          defaultAmount={payDefaultAmount}
          onLogPayment={async (input) => {
            await store.saveTransaction(input);
          }}
        />
      )}
    </div>
  );
}
