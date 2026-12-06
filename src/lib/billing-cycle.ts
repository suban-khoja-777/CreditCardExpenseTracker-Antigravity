import type {
  BillingCycleSummary,
  CardComputedMetrics,
  CreditCard,
  CycleStatus,
  Transaction,
} from "@/types/expense";
import { formatCycleRange } from "@/lib/format";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function clampDay(year: number, monthIndex0: number, day: number): number {
  const safeDay = Math.max(1, Math.min(31, Math.floor(day)));
  return Math.min(safeDay, daysInMonth(year, monthIndex0));
}

export function formatCycleKey(year: number, month1To12: number): string {
  return `${year}-${String(month1To12).padStart(2, "0")}`;
}

export function parseCycleKey(cycleKey: string): { year: number; month1To12: number } {
  const [yStr, mStr] = cycleKey.split("-");
  const year = Number(yStr);
  const month1To12 = Number(mStr);
  if (!Number.isFinite(year) || !Number.isFinite(month1To12) || month1To12 < 1 || month1To12 > 12) {
    const now = new Date();
    return { year: now.getFullYear(), month1To12: now.getMonth() + 1 };
  }
  return { year, month1To12 };
}

/**
 * Given a transaction date and card's statementDay (closing day of month),
 * returns the cycleKey ("YYYY-MM") of the statement period this date belongs to.
 */
export function getCycleKeyForDate(dateInput: Date | string, statementDay: number): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month0 = d.getMonth();
  const day = d.getDate();

  const closingDayThisMonth = clampDay(year, month0, statementDay);
  if (day <= closingDayThisMonth) {
    return formatCycleKey(year, month0 + 1);
  }
  const nextMonthDate = new Date(year, month0 + 1, 1);
  return formatCycleKey(nextMonthDate.getFullYear(), nextMonthDate.getMonth() + 1);
}

export function getCycleWindow(
  cycleKey: string,
  statementDay: number,
  dueDayOffset: number
): { startDate: Date; endDate: Date; dueDate: Date; label: string; rangeLabel: string } {
  const { year, month1To12 } = parseCycleKey(cycleKey);
  const month0 = month1To12 - 1;

  const endDay = clampDay(year, month0, statementDay);
  const endDate = new Date(year, month0, endDay, 23, 59, 59, 999);

  const prevMonthAnchor = new Date(year, month0 - 1, 1);
  const prevCloseDay = clampDay(
    prevMonthAnchor.getFullYear(),
    prevMonthAnchor.getMonth(),
    statementDay
  );
  const startDate = new Date(
    prevMonthAnchor.getFullYear(),
    prevMonthAnchor.getMonth(),
    prevCloseDay + 1,
    0,
    0,
    0,
    0
  );

  const safeOffset = Math.max(1, Math.min(45, Math.floor(dueDayOffset || 20)));
  const dueDate = new Date(year, month0, endDay + safeOffset, 23, 59, 59, 999);

  const label = endDate.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
  });
  const rangeLabel = formatCycleRange(startDate, endDate);

  return { startDate, endDate, dueDate, label, rangeLabel };
}

function diffDaysCeil(from: Date, to: Date): number {
  const startOfFrom = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const startOfTo = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((startOfTo - startOfFrom) / (1000 * 60 * 60 * 24));
}

export function computeCardCycles(
  card: CreditCard,
  allTransactions: Transaction[],
  referenceDate: Date = new Date()
): CardComputedMetrics {
  const cardTxns = allTransactions.filter((t) => t.cardId === card.id);
  const currentCycleKey = getCycleKeyForDate(referenceDate, card.statementDay);

  const cycleKeys = new Set<string>([currentCycleKey]);
  for (const txn of cardTxns) {
    const derivedKey = txn.cycleKey || getCycleKeyForDate(txn.date, card.statementDay);
    cycleKeys.add(derivedKey);
    if (txn.targetCycleKey) {
      cycleKeys.add(txn.targetCycleKey);
    }
  }

  // Sort ascending (oldest first) for FIFO payment allocation
  const sortedKeysAsc = Array.from(cycleKeys).sort((a, b) => a.localeCompare(b));

  const cycleMap = new Map<string, BillingCycleSummary>();

  for (const key of sortedKeysAsc) {
    const win = getCycleWindow(key, card.statementDay, card.dueDayOffset);
    const isCurrent = key === currentCycleKey;
    cycleMap.set(key, {
      cycleKey: key,
      label: win.label,
      rangeLabel: win.rangeLabel,
      startDate: win.startDate,
      endDate: win.endDate,
      dueDate: win.dueDate,
      isCurrent,
      totalSpend: 0,
      totalRefunds: 0,
      netStatementAmount: 0,
      totalPaymentsApplied: 0,
      remainingDue: 0,
      status: isCurrent ? "Unbilled" : "No Spend",
      daysUntilClose: diffDaysCeil(referenceDate, win.endDate),
      daysUntilDue: diffDaysCeil(referenceDate, win.dueDate),
      transactions: [],
      payments: [],
    });
  }

  const paymentTxns: Transaction[] = [];

  for (const txn of cardTxns) {
    const key = txn.cycleKey || getCycleKeyForDate(txn.date, card.statementDay);
    if (txn.type === "payment") {
      paymentTxns.push(txn);
      continue;
    }
    const bucket = cycleMap.get(key);
    if (!bucket) continue;

    bucket.transactions.push(txn);
    if (txn.type === "expense") {
      bucket.totalSpend = round2(bucket.totalSpend + txn.amount);
    } else if (txn.type === "refund") {
      bucket.totalRefunds = round2(bucket.totalRefunds + txn.amount);
    }
  }

  // Initialize netStatementAmount and remainingDue before payment allocation
  let excessRefundPool = 0;
  for (const key of sortedKeysAsc) {
    const bucket = cycleMap.get(key)!;
    bucket.transactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const rawNet = round2(bucket.totalSpend - bucket.totalRefunds);
    if (rawNet >= 0) {
      bucket.netStatementAmount = rawNet;
      bucket.remainingDue = rawNet;
    } else {
      bucket.netStatementAmount = 0;
      bucket.remainingDue = 0;
      excessRefundPool = round2(excessRefundPool + Math.abs(rawNet));
    }
  }

  // Sort payments chronologically (oldest first) for predictable allocation
  paymentTxns.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let fifoPool = excessRefundPool;

  // Step 1: Apply payments that explicitly target a specific cycle
  for (const pmt of paymentTxns) {
    if (pmt.targetCycleKey && cycleMap.has(pmt.targetCycleKey)) {
      const target = cycleMap.get(pmt.targetCycleKey)!;
      target.payments.push(pmt);
      const applied = Math.min(pmt.amount, target.remainingDue);
      target.totalPaymentsApplied = round2(target.totalPaymentsApplied + applied);
      target.remainingDue = round2(target.remainingDue - applied);
      const leftover = round2(pmt.amount - applied);
      if (leftover > 0) {
        fifoPool = round2(fifoPool + leftover);
      }
    } else {
      fifoPool = round2(fifoPool + pmt.amount);
    }
  }

  // Step 2: Apply unallocated/surplus payments FIFO across oldest cycles first
  for (const key of sortedKeysAsc) {
    if (fifoPool <= 0) break;
    const bucket = cycleMap.get(key)!;
    if (bucket.remainingDue > 0) {
      const applied = Math.min(fifoPool, bucket.remainingDue);
      bucket.totalPaymentsApplied = round2(bucket.totalPaymentsApplied + applied);
      bucket.remainingDue = round2(bucket.remainingDue - applied);
      fifoPool = round2(fifoPool - applied);
    }
  }

  // Attach un-targeted payments to the cycle matching their payment date for visibility
  for (const pmt of paymentTxns) {
    if (!pmt.targetCycleKey || !cycleMap.has(pmt.targetCycleKey)) {
      const pKey = pmt.cycleKey || getCycleKeyForDate(pmt.date, card.statementDay);
      const bucket = cycleMap.get(pKey) ?? cycleMap.get(currentCycleKey);
      if (bucket) {
        bucket.payments.push(pmt);
      }
    }
  }

  // Step 3: Compute status for every cycle
  for (const key of sortedKeysAsc) {
    const bucket = cycleMap.get(key)!;
    bucket.payments.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    bucket.status = deriveCycleStatus(bucket);
  }

  const currentCycle = cycleMap.get(currentCycleKey)!;
  const pastCycles = sortedKeysAsc
    .filter((k) => k < currentCycleKey)
    .reverse()
    .map((k) => cycleMap.get(k)!)
    // Keep past cycles that have at least one expense, refund, or payment
    .filter(
      (c) =>
        c.transactions.length > 0 ||
        c.payments.length > 0 ||
        c.netStatementAmount > 0
    );

  const allCycles = [currentCycle, ...pastCycles];

  const totalSpendAll = round2(
    cardTxns
      .filter((t) => t.type === "expense")
      .reduce((acc, t) => acc + t.amount, 0)
  );
  const totalRefundAll = round2(
    cardTxns
      .filter((t) => t.type === "refund")
      .reduce((acc, t) => acc + t.amount, 0)
  );
  const totalPayAll = round2(
    cardTxns
      .filter((t) => t.type === "payment")
      .reduce((acc, t) => acc + t.amount, 0)
  );

  const currentBalance = round2(totalSpendAll - totalRefundAll - totalPayAll);
  const remainingCredit = round2(card.creditLimit - Math.max(0, currentBalance));
  const utilizationPct =
    card.creditLimit > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((Math.max(0, currentBalance) / card.creditLimit) * 1000) / 10)
        )
      : 0;

  const totalUnpaidStatements = round2(
    pastCycles.reduce((acc, c) => acc + c.remainingDue, 0)
  );

  const unpaidPastOldestFirst = [...pastCycles]
    .reverse()
    .filter((c) => c.remainingDue > 0.01);
  const nextDueCycle = unpaidPastOldestFirst[0] ?? null;

  return {
    currentCycle,
    pastCycles,
    allCycles,
    currentBalance,
    remainingCredit,
    utilizationPct,
    totalUnpaidStatements,
    nextDueCycle,
  };
}

function deriveCycleStatus(cycle: BillingCycleSummary): CycleStatus {
  if (cycle.isCurrent) {
    return "Unbilled";
  }
  if (cycle.netStatementAmount <= 0 && cycle.totalSpend <= 0) {
    return "No Spend";
  }
  if (cycle.remainingDue <= 0.01) {
    return "Paid";
  }
  if (cycle.daysUntilDue < 0) {
    return "Overdue";
  }
  if (cycle.totalPaymentsApplied > 0.01) {
    return "Partially Paid";
  }
  if (cycle.daysUntilDue <= 5) {
    return "Due Soon";
  }
  return "Statement Generated";
}
