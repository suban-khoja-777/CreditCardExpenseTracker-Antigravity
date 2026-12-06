"use client";

import React from "react";
import {
  ArrowDownLeft,
  Pencil,
  Repeat,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { TransactionTypePill } from "@/components/StatusPill";
import { formatDateTime, formatINR } from "@/lib/format";
import type { ExpenseTag, Transaction } from "@/types/expense";

interface TransactionRowProps {
  transaction: Transaction;
  tagMap: Map<string, ExpenseTag>;
  cardLabel?: string;
  onEdit: (txn: Transaction) => void;
  onDelete: (txnId: string) => void;
}

export function TransactionRow({
  transaction,
  tagMap,
  cardLabel,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const primaryTag = transaction.tags[0]
    ? tagMap.get(transaction.tags[0])
    : undefined;

  const isCredit =
    transaction.type === "payment" || transaction.type === "refund";

  const avatarBg =
    transaction.type === "payment"
      ? "#ECFDF5"
      : transaction.type === "refund"
      ? "#EFF6FF"
      : primaryTag
      ? `${primaryTag.color}18`
      : "#F3F4F6";

  const avatarColor =
    transaction.type === "payment"
      ? "#059669"
      : transaction.type === "refund"
      ? "#2563EB"
      : primaryTag?.color ?? "#4B5563";

  return (
    <div className="group flex flex-col gap-3 border-b border-[#F3F4F6] px-4 py-3.5 last:border-b-0 transition hover:bg-[#FAFAFC] sm:flex-row sm:items-center sm:justify-between sm:px-5">
      {/* Left: Avatar + Merchant + Notes + Tags */}
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div
          style={{ backgroundColor: avatarBg, color: avatarColor }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
        >
          {transaction.type === "payment" ? (
            <ArrowDownLeft className="h-4 w-4" />
          ) : transaction.type === "refund" ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            (transaction.title.charAt(0) || "₹").toUpperCase()
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-[#111827]">
              {transaction.title}
            </p>
            {transaction.isRecurring && (
              <span
                title="Recurring expense"
                className="inline-flex items-center gap-0.5 rounded-full bg-[#F2EEFF] px-1.5 py-0.5 text-[10px] font-semibold text-[#6C47FF]"
              >
                <Repeat className="h-2.5 w-2.5" />
                Recurring
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
            <span>{formatDateTime(transaction.date)}</span>
            {cardLabel && (
              <>
                <span>·</span>
                <span className="font-medium text-[#4B5563]">{cardLabel}</span>
              </>
            )}
            {transaction.notes && (
              <>
                <span>·</span>
                <span className="truncate max-w-[260px] text-[#6B7280]">
                  {transaction.notes}
                </span>
              </>
            )}
          </div>

          {transaction.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {transaction.tags.map((tid) => {
                const tag = tagMap.get(tid);
                const color = tag?.color ?? "#6B7280";
                return (
                  <span
                    key={tid}
                    style={{
                      backgroundColor: `${color}15`,
                      color,
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {tag?.name ?? tid}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Amount + Status + Actions */}
      <div className="flex items-center justify-between gap-3 pl-13 sm:justify-end sm:pl-0">
        <div className="text-left sm:text-right">
          <p
            className={`text-sm font-bold tabular-nums ${
              isCredit ? "text-[#059669]" : "text-[#111827]"
            }`}
          >
            {formatINR(transaction.amount, {
              showSign: true,
              type: transaction.type,
            })}
          </p>
        </div>

        <TransactionTypePill type={transaction.type} />

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onEdit(transaction)}
            aria-label="Edit transaction"
            className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(transaction.id)}
            aria-label="Delete transaction"
            className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
