"use client";

import React from "react";
import type { CycleStatus, TransactionType } from "@/types/expense";

const CYCLE_STATUS_STYLES: Record<CycleStatus, string> = {
  Unbilled: "bg-[#F2EEFF] text-[#6C47FF]",
  Paid: "bg-[#ECFDF5] text-[#059669]",
  "Partially Paid": "bg-[#FFFBEB] text-[#D97706]",
  "Due Soon": "bg-[#FFFBEB] text-[#D97706]",
  Overdue: "bg-[#FEF2F2] text-[#DC2626]",
  "Statement Generated": "bg-[#EFF6FF] text-[#2563EB]",
  "No Spend": "bg-[#F3F4F6] text-[#6B7280]",
};

export function CycleStatusPill({ status }: { status: CycleStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${CYCLE_STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

const TXN_TYPE_STYLES: Record<TransactionType, { label: string; cls: string }> = {
  expense: { label: "Expense", cls: "bg-[#F3F4F6] text-[#374151]" },
  payment: { label: "Bill Paid", cls: "bg-[#ECFDF5] text-[#059669]" },
  refund: { label: "Refund", cls: "bg-[#EFF6FF] text-[#2563EB]" },
};

export function TransactionTypePill({ type }: { type: TransactionType }) {
  const cfg = TXN_TYPE_STYLES[type];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}
