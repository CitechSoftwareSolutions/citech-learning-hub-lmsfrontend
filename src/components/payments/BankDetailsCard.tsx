"use client";

import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2, Copy } from "lucide-react";
import { API_ORIGIN } from "@/services/api";

export interface BankDetails {
  bankName: string;
  bankBranch: string;
  accountName: string;
  accountNumber: string;
  instructions: string;
  configured: boolean;
}

/** The academy's bank account (set by an admin in Settings → Payments), for bank transfers */
export function useBankDetails() {
  const [bank, setBank] = useState<BankDetails | null>(null);
  useEffect(() => {
    fetch(`${API_ORIGIN}/api/public/bank-details`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setBank(d?.data ?? null))
      .catch(() => setBank(null));
  }, []);
  return bank;
}

/** Where to pay: amount, bank, account and a reference, each easy to copy */
export function BankDetailsCard({ amountLabel, reference }: { amountLabel?: string; reference?: string }) {
  const bank = useBankDetails();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const row = (label: string, value: string | undefined, copyable = false) =>
    value ? (
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="flex items-center gap-1.5 text-right text-sm font-semibold text-slate-900 dark:text-white">
          {value}
          {copyable && (
            <button
              type="button"
              onClick={() => copy(label, value)}
              aria-label={`Copy ${label}`}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
            >
              {copied === label ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
        </dd>
      </div>
    ) : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <Building2 className="h-4 w-4 text-brand-600" />
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Pay by bank transfer</span>
      </div>
      <dl className="divide-y divide-slate-100 dark:divide-slate-800">
        {row("Amount", amountLabel)}
        {bank?.configured ? (
          <>
            {row("Bank", bank.bankName)}
            {row("Branch", bank.bankBranch)}
            {row("Account name", bank.accountName, true)}
            {row("Account number", bank.accountNumber, true)}
          </>
        ) : (
          <p className="px-4 py-2.5 text-xs text-slate-500">
            {bank === null ? "Loading bank details…" : "Bank details are not set yet. Please contact the academy for them."}
          </p>
        )}
        {row("Payment reference", reference, true)}
      </dl>
      {bank?.instructions && <p className="px-4 pb-3 text-xs text-slate-500">{bank.instructions}</p>}
    </div>
  );
}
