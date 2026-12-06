export type CardNetwork = "Visa" | "Mastercard" | "RuPay" | "Amex";

export type CardThemePreset =
  | "pearl"
  | "violet"
  | "obsidian"
  | "emerald"
  | "ocean"
  | "coral"
  | "gold"
  | "custom";

export interface CreditCard {
  id: string;
  userId: string;
  name: string;
  bank: string;
  last4: string;
  network: CardNetwork;
  colorTheme: CardThemePreset;
  customColor?: string;
  creditLimit: number;
  statementDay: number; // 1..31 (clamped to month length)
  dueDayOffset: number; // days after statement close (e.g. 20)
  order: number;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType = "expense" | "payment" | "refund";

export interface Transaction {
  id: string;
  userId: string;
  cardId: string;
  type: TransactionType;
  amount: number; // positive INR amount
  title: string;
  notes: string;
  tags: string[];
  date: string; // ISO string
  cycleKey: string; // YYYY-MM (statement closing month)
  targetCycleKey?: string; // optional explicit cycle for bill payment
  isRecurring?: boolean;
  presetId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseTag {
  id: string;
  userId: string;
  name: string;
  color: string;
}

export interface QuickPreset {
  id: string;
  userId: string;
  title: string;
  defaultAmount?: number;
  cardId?: string;
  tags: string[];
  notes?: string;
  isRecurring?: boolean;
  recurringDay?: number;
  createdAt: string;
}

export type CycleStatus =
  | "Unbilled"
  | "Paid"
  | "Partially Paid"
  | "Due Soon"
  | "Overdue"
  | "Statement Generated"
  | "No Spend";

export interface BillingCycleSummary {
  cycleKey: string;
  label: string;
  rangeLabel: string;
  startDate: Date;
  endDate: Date;
  dueDate: Date;
  isCurrent: boolean;
  totalSpend: number;
  totalRefunds: number;
  netStatementAmount: number;
  totalPaymentsApplied: number;
  remainingDue: number;
  status: CycleStatus;
  daysUntilClose: number;
  daysUntilDue: number;
  transactions: Transaction[]; // expenses & refunds in this cycle (sorted newest first)
  payments: Transaction[]; // payments allocated to or recorded in this cycle
}

export interface CardComputedMetrics {
  currentCycle: BillingCycleSummary;
  pastCycles: BillingCycleSummary[];
  allCycles: BillingCycleSummary[];
  currentBalance: number;
  remainingCredit: number;
  utilizationPct: number;
  totalUnpaidStatements: number;
  nextDueCycle: BillingCycleSummary | null;
}
