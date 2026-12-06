import type { CreditCard, ExpenseTag, Transaction } from "@/types/expense";
import { formatDateTime } from "@/lib/format";

function escapeCsv(val: string | number | undefined): string {
  const str = String(val ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  cards: CreditCard[],
  tags: ExpenseTag[],
  filename = "cardpulse-transactions.csv"
): void {
  const cardMap = new Map(cards.map((c) => [c.id, c]));
  const tagMap = new Map(tags.map((t) => [t.id, t.name]));

  const headers = [
    "Date",
    "Card",
    "Bank",
    "Last 4",
    "Type",
    "Title",
    "Amount (INR)",
    "Billing Cycle",
    "Tags",
    "Notes",
  ];

  const rows = transactions.map((t) => {
    const card = cardMap.get(t.cardId);
    const tagNames = t.tags.map((id) => tagMap.get(id) ?? id).join("; ");
    return [
      escapeCsv(formatDateTime(t.date)),
      escapeCsv(card?.name ?? "Unknown Card"),
      escapeCsv(card?.bank ?? ""),
      escapeCsv(card?.last4 ?? ""),
      escapeCsv(t.type.toUpperCase()),
      escapeCsv(t.title),
      escapeCsv(t.type === "expense" ? -t.amount : t.amount),
      escapeCsv(t.cycleKey),
      escapeCsv(tagNames),
      escapeCsv(t.notes),
    ].join(",");
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
