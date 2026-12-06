import type { ExpenseTag } from "@/types/expense";

export const DEFAULT_TAGS: Array<Omit<ExpenseTag, "userId">> = [
  { id: "food", name: "Food", color: "#F59E0B" },
  { id: "bills", name: "Bills", color: "#6C47FF" },
  { id: "commuting", name: "Commuting", color: "#FB923C" },
  { id: "subscription", name: "Subscription", color: "#38BDF8" },
  { id: "shopping", name: "Shopping", color: "#F43F5E" },
  { id: "travel", name: "Travel", color: "#10B981" },
  { id: "health", name: "Health", color: "#EC4899" },
  { id: "groceries", name: "Groceries", color: "#84CC16" },
];

export const TAG_COLOR_PALETTE = [
  "#6C47FF",
  "#F59E0B",
  "#FB923C",
  "#38BDF8",
  "#F43F5E",
  "#10B981",
  "#EC4899",
  "#84CC16",
  "#6366F1",
  "#14B8A6",
];
