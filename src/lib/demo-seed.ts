import type { CreditCard, ExpenseTag, QuickPreset, Transaction } from "@/types/expense";
import { getCycleKeyForDate } from "@/lib/billing-cycle";
import { DEFAULT_TAGS } from "@/lib/default-tags";

export function createDemoSeedData(userId: string): {
  cards: CreditCard[];
  transactions: Transaction[];
  tags: ExpenseTag[];
  presets: QuickPreset[];
} {
  const now = new Date();
  const isoNow = now.toISOString();

  const daysAgo = (days: number, hour = 13, min = 30) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hour, min, 0, 0);
    return d;
  };

  const cards: CreditCard[] = [
    {
      id: "demo-card-1",
      userId,
      name: "Regalia Gold",
      bank: "HDFC Bank",
      last4: "3456",
      network: "Mastercard",
      colorTheme: "pearl",
      creditLimit: 300000,
      statementDay: 15,
      dueDayOffset: 20,
      order: 0,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "demo-card-2",
      userId,
      name: "Amazon Pay",
      bank: "ICICI Bank",
      last4: "8912",
      network: "Visa",
      colorTheme: "obsidian",
      creditLimit: 150000,
      statementDay: 20,
      dueDayOffset: 18,
      order: 1,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
    {
      id: "demo-card-3",
      userId,
      name: "Ace RuPay",
      bank: "Axis Bank",
      last4: "4409",
      network: "RuPay",
      colorTheme: "violet",
      creditLimit: 100000,
      statementDay: 10,
      dueDayOffset: 20,
      order: 2,
      createdAt: isoNow,
      updatedAt: isoNow,
    },
  ];

  const makeTxn = (
    id: string,
    card: CreditCard,
    type: Transaction["type"],
    amount: number,
    title: string,
    notes: string,
    tags: string[],
    dateObj: Date,
    isRecurring = false
  ): Transaction => ({
    id,
    userId,
    cardId: card.id,
    type,
    amount,
    title,
    notes,
    tags,
    date: dateObj.toISOString(),
    cycleKey: getCycleKeyForDate(dateObj, card.statementDay),
    isRecurring,
    createdAt: dateObj.toISOString(),
    updatedAt: dateObj.toISOString(),
  });

  const [c1, c2, c3] = cards;

  const transactions: Transaction[] = [
    // Card 1 - Current cycle
    makeTxn("t-101", c1, "expense", 4250, "Swiggy Instamart", "Weekly groceries & snacks", ["groceries", "food"], daysAgo(1, 19, 15)),
    makeTxn("t-102", c1, "expense", 649, "Netflix India", "4K Family monthly plan", ["subscription"], daysAgo(3, 10, 5), true),
    makeTxn("t-103", c1, "expense", 18490, "Amazon India", "Noise cancelling headphones", ["shopping"], daysAgo(5, 16, 40)),
    makeTxn("t-104", c1, "expense", 2150, "Airtel Black", "Fiber + Postpaid bill", ["bills"], daysAgo(7, 11, 0), true),
    makeTxn("t-105", c1, "expense", 890, "Uber Premier", "Airport drop ride", ["commuting"], daysAgo(9, 7, 45)),
    makeTxn("t-106", c1, "refund", 1499, "Amazon Refund", "Returned USB-C hub", ["shopping"], daysAgo(4, 14, 20)),

    // Card 1 - 1 cycle ago (~32-45 days ago)
    makeTxn("t-107", c1, "expense", 14200, "IndiGo Airlines", "Bengaluru round trip ticket", ["travel"], daysAgo(32, 15, 10)),
    makeTxn("t-108", c1, "expense", 3450, "Third Wave Coffee & Dinner", "Team catchup", ["food"], daysAgo(38, 20, 30)),
    makeTxn("t-109", c1, "expense", 5600, "Bescom Electricity", "Monthly power bill", ["bills"], daysAgo(41, 12, 0)),
    makeTxn("t-110", c1, "payment", 15000, "Bill Payment (HDFC NetBanking)", "Partial payment for Nov statement", [], daysAgo(24, 11, 20)),

    // Card 1 - 2 cycles ago (~64-75 days ago)
    makeTxn("t-111", c1, "expense", 9800, "Myntra", "Festive wardrobe order", ["shopping"], daysAgo(66, 18, 0)),
    makeTxn("t-112", c1, "expense", 2400, "Apollo Pharmacy", "Annual wellness check", ["health"], daysAgo(71, 10, 15)),
    makeTxn("t-113", c1, "payment", 12200, "Bill Payment (UPI AutoPay)", "Settled Oct statement in full", [], daysAgo(54, 9, 0)),

    // Card 2 - Amazon Pay ICICI
    makeTxn("t-201", c2, "expense", 3299, "Amazon Fresh", "Monthly pantry stock-up", ["groceries"], daysAgo(2, 17, 10)),
    makeTxn("t-202", c2, "expense", 1199, "Apple One", "Cloud + Music bundle", ["subscription"], daysAgo(6, 9, 0), true),
    makeTxn("t-203", c2, "expense", 7850, "Zomato Dining", "Family weekend dinner", ["food"], daysAgo(36, 21, 30)),
    makeTxn("t-204", c2, "payment", 7850, "ICICI iMobile Payment", "Paid in full", [], daysAgo(22, 10, 0)),

    // Card 3 - Axis Ace RuPay
    makeTxn("t-301", c3, "expense", 1250, "Metro Smart Card", "UPI RuPay recharge", ["commuting"], daysAgo(2, 8, 45)),
    makeTxn("t-302", c3, "expense", 1850, "ACT Fibernet", "Home broadband bill", ["bills"], daysAgo(8, 12, 30), true),
    makeTxn("t-303", c3, "expense", 6400, "Blue Tokai & Dining", "Client coffee & lunch", ["food"], daysAgo(39, 13, 15)),
  ];

  const tags: ExpenseTag[] = DEFAULT_TAGS.map((t) => ({
    ...t,
    userId,
  }));

  const presets: QuickPreset[] = [
    {
      id: "preset-1",
      userId,
      title: "Netflix India",
      defaultAmount: 649,
      cardId: c1.id,
      tags: ["subscription"],
      notes: "Monthly 4K subscription",
      isRecurring: true,
      recurringDay: 3,
      createdAt: isoNow,
    },
    {
      id: "preset-2",
      userId,
      title: "Airtel Black Bill",
      defaultAmount: 2150,
      cardId: c1.id,
      tags: ["bills"],
      notes: "Broadband + Postpaid",
      isRecurring: true,
      recurringDay: 10,
      createdAt: isoNow,
    },
    {
      id: "preset-3",
      userId,
      title: "Metro Recharge",
      defaultAmount: 500,
      cardId: c3.id,
      tags: ["commuting"],
      notes: "Daily commute card top-up",
      isRecurring: false,
      createdAt: isoNow,
    },
    {
      id: "preset-4",
      userId,
      title: "Morning Coffee",
      defaultAmount: 240,
      cardId: c1.id,
      tags: ["food"],
      notes: "Cafe coffee",
      isRecurring: false,
      createdAt: isoNow,
    },
  ];

  return { cards, transactions, tags, presets };
}
