import { describe, expect, it } from "vitest";
import {
  clampDay,
  computeCardCycles,
  getCycleKeyForDate,
  getCycleWindow,
} from "../billing-cycle";
import { formatINR } from "../format";
import type { CreditCard, Transaction } from "@/types/expense";

const sampleCard: CreditCard = {
  id: "card-1",
  userId: "user-1",
  name: "Regalia Gold",
  bank: "HDFC Bank",
  last4: "3456",
  network: "Mastercard",
  colorTheme: "pearl",
  creditLimit: 200000,
  statementDay: 15,
  dueDayOffset: 20,
  order: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function makeTxn(partial: Partial<Transaction> & Pick<Transaction, "id" | "type" | "amount" | "date">): Transaction {
  return {
    userId: "user-1",
    cardId: "card-1",
    title: "Merchant",
    notes: "",
    tags: [],
    cycleKey: getCycleKeyForDate(partial.date, sampleCard.statementDay),
    createdAt: partial.date,
    updatedAt: partial.date,
    ...partial,
  };
}

describe("formatINR", () => {
  it("formats Indian numbering system with ₹ symbol", () => {
    expect(formatINR(125450.5)).toBe("₹1,25,450.50");
    expect(formatINR(125000, { showDecimals: false })).toBe("₹1,25,000");
    expect(formatINR(450, { showSign: true, type: "expense" })).toBe("-₹450.00");
    expect(formatINR(10000, { showSign: true, type: "payment" })).toBe("+₹10,000.00");
  });
});

describe("billing cycle calculations", () => {
  it("clamps statement days safely across short months and leap years", () => {
    expect(clampDay(2026, 1, 31)).toBe(28); // Feb 2026
    expect(clampDay(2024, 1, 31)).toBe(29); // Feb 2024 leap year
    expect(clampDay(2026, 3, 31)).toBe(30); // April
  });

  it("maps dates on or before statementDay to current month cycle, and after to next month", () => {
    expect(getCycleKeyForDate(new Date(2026, 10, 15, 22, 0), 15)).toBe("2026-11");
    expect(getCycleKeyForDate(new Date(2026, 10, 16, 8, 0), 15)).toBe("2026-12");
    expect(getCycleKeyForDate(new Date(2026, 11, 20, 10, 0), 15)).toBe("2027-01");
  });

  it("computes accurate start, end, and due dates for cycle windows", () => {
    const win = getCycleWindow("2026-12", 15, 20);
    expect(win.startDate.getFullYear()).toBe(2026);
    expect(win.startDate.getMonth()).toBe(10); // Nov
    expect(win.startDate.getDate()).toBe(16);
    expect(win.endDate.getMonth()).toBe(11); // Dec
    expect(win.endDate.getDate()).toBe(15);
    expect(win.dueDate.getFullYear()).toBe(2027);
    expect(win.dueDate.getMonth()).toBe(0); // Jan
    expect(win.dueDate.getDate()).toBe(4);
  });

  it("allocates payments FIFO across oldest unpaid past cycles and tracks statuses", () => {
    const refDate = new Date(2026, 11, 6, 12, 0); // Dec 6, 2026 -> current cycle is 2026-12 (Nov 16 - Dec 15)
    const txns: Transaction[] = [
      // Oct cycle (Sep 16 - Oct 15, due Nov 4 -> overdue if unpaid)
      makeTxn({ id: "t1", type: "expense", amount: 10000, date: new Date(2026, 9, 10).toISOString() }),
      // Nov cycle (Oct 16 - Nov 15, due Dec 5 -> overdue as of Dec 6 if unpaid)
      makeTxn({ id: "t2", type: "expense", amount: 15000, date: new Date(2026, 10, 1).toISOString() }),
      makeTxn({ id: "t3", type: "refund", amount: 2000, date: new Date(2026, 10, 5).toISOString() }),
      // Payment of 15,000 -> settles Oct (10,000) + 5,000 of Nov (13,000 net -> 8,000 remaining)
      makeTxn({ id: "p1", type: "payment", amount: 15000, date: new Date(2026, 10, 25).toISOString() }),
      // Current Dec cycle (Nov 16 - Dec 15)
      makeTxn({ id: "t4", type: "expense", amount: 4500, date: new Date(2026, 11, 2).toISOString() }),
    ];

    const metrics = computeCardCycles(sampleCard, txns, refDate);

    expect(metrics.currentCycle.cycleKey).toBe("2026-12");
    expect(metrics.currentCycle.status).toBe("Unbilled");
    expect(metrics.currentCycle.netStatementAmount).toBe(4500);

    // Past cycles newest first: 2026-11, 2026-10
    expect(metrics.pastCycles.map((c) => c.cycleKey)).toEqual(["2026-11", "2026-10"]);

    const oct = metrics.pastCycles[1];
    expect(oct.netStatementAmount).toBe(10000);
    expect(oct.totalPaymentsApplied).toBe(10000);
    expect(oct.remainingDue).toBe(0);
    expect(oct.status).toBe("Paid");

    const nov = metrics.pastCycles[0];
    expect(nov.netStatementAmount).toBe(13000);
    expect(nov.totalPaymentsApplied).toBe(5000);
    expect(nov.remainingDue).toBe(8000);
    expect(nov.status).toBe("Overdue");

    expect(metrics.currentBalance).toBe(12500); // 10k + 15k - 2k - 15k + 4.5k = 12,500
    expect(metrics.remainingCredit).toBe(187500);
    expect(metrics.utilizationPct).toBe(6.3);
  });

  it("supports Partially Paid status when due date has not passed yet", () => {
    const refDate = new Date(2026, 11, 1, 12, 0); // Dec 1, 2026 -> Nov cycle due Dec 5 (not overdue yet)
    const txns: Transaction[] = [
      makeTxn({ id: "t1", type: "expense", amount: 12000, date: new Date(2026, 10, 10).toISOString() }),
      makeTxn({ id: "p1", type: "payment", amount: 4000, date: new Date(2026, 10, 22).toISOString() }),
    ];

    const metrics = computeCardCycles(sampleCard, txns, refDate);
    expect(metrics.pastCycles[0].status).toBe("Partially Paid");
    expect(metrics.pastCycles[0].remainingDue).toBe(8000);
  });
});
