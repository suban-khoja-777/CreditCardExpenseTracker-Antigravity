"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
import { createDemoSeedData } from "@/lib/demo-seed";
import { DEFAULT_TAGS } from "@/lib/default-tags";
import { getCycleKeyForDate } from "@/lib/billing-cycle";
import type {
  CreditCard,
  ExpenseTag,
  QuickPreset,
  Transaction,
} from "@/types/expense";

export type AppMode = "loading" | "auth" | "cloud" | "demo";

interface DemoStore {
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
  presets: QuickPreset[];
}

const DEMO_STORAGE_KEY = "cardpulse_demo_store_v1";

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as T;
}

function toFirestoreDoc<T extends { id?: string }>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k !== "id" && v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface ExpenseContextValue {
  mode: AppMode;
  firebaseReady: boolean;
  user: User | null;
  authError: string | null;
  syncError: string | null;
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
  presets: QuickPreset[];

  // Auth actions
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  enterDemoMode: () => void;
  resetDemoData: () => void;
  seedSampleDataToCloud: () => Promise<void>;
  clearAuthError: () => void;

  // CRUD actions
  saveCard: (
    input: Omit<CreditCard, "id" | "userId" | "createdAt" | "updatedAt" | "order"> & {
      id?: string;
      order?: number;
    }
  ) => Promise<CreditCard>;
  deleteCard: (cardId: string) => Promise<void>;
  reorderCards: (orderedIds: string[]) => Promise<void>;

  saveTransaction: (
    input: Omit<Transaction, "id" | "userId" | "createdAt" | "updatedAt" | "cycleKey"> & {
      id?: string;
      cycleKey?: string;
    }
  ) => Promise<Transaction>;
  deleteTransaction: (transactionId: string) => Promise<void>;

  saveTag: (input: { id?: string; name: string; color: string }) => Promise<ExpenseTag>;
  deleteTag: (tagId: string) => Promise<void>;

  savePreset: (
    input: Omit<QuickPreset, "id" | "userId" | "createdAt"> & { id?: string }
  ) => Promise<QuickPreset>;
  deletePreset: (presetId: string) => Promise<void>;
}

const ExpenseContext = createContext<ExpenseContextValue | null>(null);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppMode>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [cards, setCards] = useState<CreditCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [tags, setTags] = useState<ExpenseTag[]>([]);
  const [presets, setPresets] = useState<QuickPreset[]>([]);

  const loadDemoStore = useCallback((): DemoStore => {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoStore;
        if (Array.isArray(parsed.cards) && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupt storage
    }
    const seeded = createDemoSeedData("demo-user");
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // ignore quota errors
    }
    return seeded;
  }, []);

  const persistDemoStore = useCallback((next: DemoStore) => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }, []);

  const enterDemoMode = useCallback(() => {
    const store = loadDemoStore();
    setCards(store.cards);
    setTransactions(store.transactions);
    setTags(store.tags);
    setPresets(store.presets);
    setAuthError(null);
    setSyncError(null);
    setMode("demo");
  }, [loadDemoStore]);

  const resetDemoData = useCallback(() => {
    const seeded = createDemoSeedData("demo-user");
    persistDemoStore(seeded);
    setCards(seeded.cards);
    setTransactions(seeded.transactions);
    setTags(seeded.tags);
    setPresets(seeded.presets);
  }, [persistDemoStore]);

  // Listen to Firebase Auth state on mount
  useEffect(() => {
    const services = getFirebaseServices();
    if (!services) {
      // Firebase env vars not configured yet -> start smoothly in Demo / Local Preview mode
      const timer = setTimeout(() => {
        enterDemoMode();
      }, 0);
      return () => clearTimeout(timer);
    }

    const unsub = onAuthStateChanged(services.auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        setMode("cloud");
      } else {
        setUser(null);
        setCards([]);
        setTransactions([]);
        setTags([]);
        setPresets([]);
        setMode("auth");
      }
    });

    return () => unsub();
  }, [enterDemoMode]);

  // Subscribe to Firestore collections when in cloud mode
  useEffect(() => {
    if (mode !== "cloud" || !user) return;
    const services = getFirebaseServices();
    if (!services) return;

    const { db } = services;
    const uid = user.uid;

    // Ensure user profile doc exists with immutable createdAt
    const userRef = doc(db, "users", uid);
    const nowIso = new Date().toISOString();
    getDoc(userRef)
      .then((snap) => {
        if (!snap.exists()) {
          return setDoc(
            userRef,
            stripUndefined({
              email: user.email ?? "",
              displayName: user.displayName ?? "CardPulse User",
              createdAt: nowIso,
              updatedAt: nowIso,
            })
          );
        }
        return updateDoc(userRef, {
          email: user.email ?? "",
          displayName: user.displayName ?? "CardPulse User",
          updatedAt: nowIso,
        });
      })
      .catch(() => {
        // non-fatal
      });

    const unsubCards = onSnapshot(
      query(collection(db, "users", uid, "cards"), orderBy("order", "asc")),
      (snap) => {
        setCards(snap.docs.map((d) => ({ ...(d.data() as CreditCard), id: d.id })));
        setSyncError(null);
      },
      (err) => setSyncError(err.message)
    );

    const unsubTxns = onSnapshot(
      query(collection(db, "users", uid, "transactions"), orderBy("date", "desc")),
      (snap) => {
        setTransactions(
          snap.docs.map((d) => ({ ...(d.data() as Transaction), id: d.id }))
        );
      },
      (err) => setSyncError(err.message)
    );

    const unsubTags = onSnapshot(
      collection(db, "users", uid, "tags"),
      async (snap) => {
        if (snap.empty) {
          // Seed default tags on first sign-in
          try {
            const batch = writeBatch(db);
            for (const tag of DEFAULT_TAGS) {
              batch.set(doc(db, "users", uid, "tags", tag.id), {
                userId: uid,
                name: tag.name,
                color: tag.color,
              });
            }
            await batch.commit();
          } catch {
            // ignore
          }
          return;
        }
        setTags(snap.docs.map((d) => ({ ...(d.data() as ExpenseTag), id: d.id })));
      },
      (err) => setSyncError(err.message)
    );

    const unsubPresets = onSnapshot(
      collection(db, "users", uid, "presets"),
      (snap) => {
        setPresets(snap.docs.map((d) => ({ ...(d.data() as QuickPreset), id: d.id })));
      },
      (err) => setSyncError(err.message)
    );

    return () => {
      unsubCards();
      unsubTxns();
      unsubTags();
      unsubPresets();
    };
  }, [mode, user]);

  // Keep localStorage in sync whenever demo store mutates
  useEffect(() => {
    if (mode === "demo") {
      persistDemoStore({ cards, transactions, tags, presets });
    }
  }, [mode, cards, transactions, tags, presets, persistDemoStore]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const services = getFirebaseServices();
    if (!services) return;
    try {
      await signInWithPopup(services.auth, services.googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Google sign-in failed.");
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const services = getFirebaseServices();
    if (!services) return;
    try {
      await signInWithEmailAndPassword(services.auth, email.trim(), password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      setAuthError(null);
      const services = getFirebaseServices();
      if (!services) return;
      try {
        const cred = await createUserWithEmailAndPassword(
          services.auth,
          email.trim(),
          password
        );
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : "Account creation failed.");
      }
    },
    []
  );

  const logout = useCallback(async () => {
    const services = getFirebaseServices();
    if (mode === "demo") {
      if (services) {
        setMode("auth");
      } else {
        resetDemoData();
      }
      return;
    }
    if (services) {
      await signOut(services.auth);
    }
  }, [mode, resetDemoData]);

  const seedSampleDataToCloud = useCallback(async () => {
    if (mode !== "cloud" || !user) return;
    const services = getFirebaseServices();
    if (!services) return;
    const { db } = services;
    const seeded = createDemoSeedData(user.uid);
    const batch = writeBatch(db);

    for (const c of seeded.cards) {
      batch.set(doc(db, "users", user.uid, "cards", c.id), toFirestoreDoc(c));
    }
    for (const t of seeded.transactions) {
      batch.set(doc(db, "users", user.uid, "transactions", t.id), toFirestoreDoc(t));
    }
    for (const tag of seeded.tags) {
      batch.set(doc(db, "users", user.uid, "tags", tag.id), toFirestoreDoc(tag));
    }
    for (const p of seeded.presets) {
      batch.set(doc(db, "users", user.uid, "presets", p.id), toFirestoreDoc(p));
    }
    await batch.commit();
  }, [mode, user]);

  const saveCard: ExpenseContextValue["saveCard"] = useCallback(
    async (input) => {
      const nowIso = new Date().toISOString();
      const uid = user?.uid ?? "demo-user";
      const existing = input.id ? cards.find((c) => c.id === input.id) : undefined;
      const id = existing?.id ?? makeId("card");

      const card: CreditCard = stripUndefined({
        id,
        userId: uid,
        name: input.name.trim(),
        bank: input.bank.trim(),
        last4: input.last4.replace(/\D/g, "").slice(-4).padStart(4, "0"),
        network: input.network,
        colorTheme: input.colorTheme,
        customColor: input.colorTheme === "custom" ? input.customColor : undefined,
        creditLimit: Number(input.creditLimit) || 0,
        statementDay: Math.max(1, Math.min(31, Math.floor(input.statementDay))),
        dueDayOffset: Math.max(1, Math.min(45, Math.floor(input.dueDayOffset))),
        order: input.order ?? existing?.order ?? cards.length,
        isArchived: input.isArchived ?? existing?.isArchived ?? false,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });

      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await setDoc(
            doc(services.db, "users", user.uid, "cards", id),
            toFirestoreDoc(card)
          );
        }
      } else {
        setCards((prev) => {
          const idx = prev.findIndex((c) => c.id === id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = card;
            return copy;
          }
          return [...prev, card];
        });
      }
      return card;
    },
    [cards, mode, user]
  );

  const deleteCard = useCallback(
    async (cardId: string) => {
      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          const batch = writeBatch(services.db);
          batch.delete(doc(services.db, "users", user.uid, "cards", cardId));
          for (const txn of transactions.filter((t) => t.cardId === cardId)) {
            batch.delete(
              doc(services.db, "users", user.uid, "transactions", txn.id)
            );
          }
          await batch.commit();
        }
      } else {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
        setTransactions((prev) => prev.filter((t) => t.cardId !== cardId));
      }
    },
    [mode, transactions, user]
  );

  const reorderCards = useCallback(
    async (orderedIds: string[]) => {
      const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          const batch = writeBatch(services.db);
          for (const [id, ord] of orderMap.entries()) {
            batch.set(
              doc(services.db, "users", user.uid, "cards", id),
              { order: ord, updatedAt: new Date().toISOString() },
              { merge: true }
            );
          }
          await batch.commit();
        }
      } else {
        setCards((prev) =>
          [...prev]
            .map((c) => ({ ...c, order: orderMap.get(c.id) ?? c.order }))
            .sort((a, b) => a.order - b.order)
        );
      }
    },
    [mode, user]
  );

  const saveTransaction: ExpenseContextValue["saveTransaction"] = useCallback(
    async (input) => {
      const nowIso = new Date().toISOString();
      const uid = user?.uid ?? "demo-user";
      const existing = input.id
        ? transactions.find((t) => t.id === input.id)
        : undefined;
      const id = existing?.id ?? makeId("txn");
      const card = cards.find((c) => c.id === input.cardId);
      const statementDay = card?.statementDay ?? 15;
      const computedCycleKey =
        input.cycleKey || getCycleKeyForDate(input.date, statementDay);

      const txn: Transaction = stripUndefined({
        id,
        userId: uid,
        cardId: input.cardId,
        type: input.type,
        amount: Math.abs(Number(input.amount)) || 0,
        title: input.title.trim(),
        notes: (input.notes ?? "").trim(),
        tags: input.tags ?? [],
        date: input.date,
        cycleKey: computedCycleKey,
        targetCycleKey: input.targetCycleKey || undefined,
        isRecurring: input.isRecurring ?? false,
        presetId: input.presetId || undefined,
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      });

      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await setDoc(
            doc(services.db, "users", user.uid, "transactions", id),
            toFirestoreDoc(txn)
          );
        }
      } else {
        setTransactions((prev) => {
          const idx = prev.findIndex((t) => t.id === id);
          const next = idx >= 0 ? prev.map((t) => (t.id === id ? txn : t)) : [txn, ...prev];
          return next.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
        });
      }
      return txn;
    },
    [cards, mode, transactions, user]
  );

  const deleteTransaction = useCallback(
    async (transactionId: string) => {
      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await deleteDoc(
            doc(services.db, "users", user.uid, "transactions", transactionId)
          );
        }
      } else {
        setTransactions((prev) => prev.filter((t) => t.id !== transactionId));
      }
    },
    [mode, user]
  );

  const saveTag: ExpenseContextValue["saveTag"] = useCallback(
    async (input) => {
      const uid = user?.uid ?? "demo-user";
      const slug =
        input.id ??
        (input.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || makeId("tag"));
      const tag: ExpenseTag = {
        id: slug,
        userId: uid,
        name: input.name.trim(),
        color: input.color,
      };

      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await setDoc(
            doc(services.db, "users", user.uid, "tags", slug),
            toFirestoreDoc(tag)
          );
        }
      } else {
        setTags((prev) => {
          const exists = prev.some((t) => t.id === slug);
          return exists
            ? prev.map((t) => (t.id === slug ? tag : t))
            : [...prev, tag];
        });
      }
      return tag;
    },
    [mode, user]
  );

  const deleteTag = useCallback(
    async (tagId: string) => {
      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await deleteDoc(doc(services.db, "users", user.uid, "tags", tagId));
        }
      } else {
        setTags((prev) => prev.filter((t) => t.id !== tagId));
      }
    },
    [mode, user]
  );

  const savePreset: ExpenseContextValue["savePreset"] = useCallback(
    async (input) => {
      const uid = user?.uid ?? "demo-user";
      const id = input.id ?? makeId("preset");
      const existing = input.id ? presets.find((p) => p.id === input.id) : undefined;
      const preset: QuickPreset = stripUndefined({
        id,
        userId: uid,
        title: input.title.trim(),
        defaultAmount:
          input.defaultAmount !== undefined ? Number(input.defaultAmount) : undefined,
        cardId: input.cardId || undefined,
        tags: input.tags ?? [],
        notes: input.notes?.trim() || undefined,
        isRecurring: input.isRecurring ?? false,
        recurringDay:
          input.recurringDay !== undefined
            ? Math.max(1, Math.min(31, Math.floor(input.recurringDay)))
            : undefined,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      });

      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await setDoc(
            doc(services.db, "users", user.uid, "presets", id),
            toFirestoreDoc(preset)
          );
        }
      } else {
        setPresets((prev) => {
          const exists = prev.some((p) => p.id === id);
          return exists
            ? prev.map((p) => (p.id === id ? preset : p))
            : [...prev, preset];
        });
      }
      return preset;
    },
    [mode, presets, user]
  );

  const deletePreset = useCallback(
    async (presetId: string) => {
      if (mode === "cloud" && user) {
        const services = getFirebaseServices();
        if (services) {
          await deleteDoc(doc(services.db, "users", user.uid, "presets", presetId));
        }
      } else {
        setPresets((prev) => prev.filter((p) => p.id !== presetId));
      }
    },
    [mode, user]
  );

  const value = useMemo<ExpenseContextValue>(
    () => ({
      mode,
      firebaseReady: isFirebaseConfigured,
      user,
      authError,
      syncError,
      cards: [...cards].sort((a, b) => a.order - b.order),
      transactions,
      tags,
      presets,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      logout,
      enterDemoMode,
      resetDemoData,
      seedSampleDataToCloud,
      clearAuthError: () => setAuthError(null),
      saveCard,
      deleteCard,
      reorderCards,
      saveTransaction,
      deleteTransaction,
      saveTag,
      deleteTag,
      savePreset,
      deletePreset,
    }),
    [
      mode,
      user,
      authError,
      syncError,
      cards,
      transactions,
      tags,
      presets,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      logout,
      enterDemoMode,
      resetDemoData,
      seedSampleDataToCloud,
      saveCard,
      deleteCard,
      reorderCards,
      saveTransaction,
      deleteTransaction,
      saveTag,
      deleteTag,
      savePreset,
      deletePreset,
    ]
  );

  return (
    <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>
  );
}

export function useExpenseStore(): ExpenseContextValue {
  const ctx = useContext(ExpenseContext);
  if (!ctx) {
    throw new Error("useExpenseStore must be used inside ExpenseProvider");
  }
  return ctx;
}
