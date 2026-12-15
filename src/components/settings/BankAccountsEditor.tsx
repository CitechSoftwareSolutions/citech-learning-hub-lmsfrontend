"use client";

import React from "react";
import { ArrowDown, ArrowUp, Landmark, Plus, Trash2 } from "lucide-react";
import type { BankAccount } from "@/lib/admin-settings-api";

const inputClass =
  "w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500";

const FIELDS: [keyof BankAccount, string, string, number, boolean][] = [
  ["bankName", "Bank", "e.g. Commercial Bank of Ceylon", 120, true],
  ["bankBranch", "Branch", "e.g. Colombo Fort", 120, false],
  ["accountName", "Account name", "e.g. CITECH Learning Hub (Pvt) Ltd", 120, false],
  ["accountNumber", "Account number", "e.g. 1000 1234 5678", 40, true],
  ["label", "Label (optional)", "e.g. Main account, USD account", 60, false],
];

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `acc-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Add, change, reorder or remove the bank accounts students pay into. The first account is
 * the main one; every account is shown on the website, in the LMS and in payment emails.
 */
export function BankAccountsEditor({ accounts, onChange }: { accounts: BankAccount[]; onChange: (next: BankAccount[]) => void }) {
  const update = (index: number, patch: Partial<BankAccount>) =>
    onChange(accounts.map((a, i) => (i === index ? { ...a, ...patch } : a)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...accounts];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {accounts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
          <Landmark className="mx-auto h-6 w-6 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">No bank account yet</p>
          <p className="text-xs text-slate-500">Add the account students should pay into.</p>
        </div>
      )}

      {accounts.map((account, index) => (
        <div key={account.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {account.label || account.bankName || `Account ${index + 1}`}
              {index === 0 && (
                <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                  Main
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                title="Move up"
                aria-label="Move account up"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === accounts.length - 1}
                title="Move down"
                aria-label="Move account down"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange(accounts.filter((_, i) => i !== index))}
                title="Remove this account"
                aria-label={`Remove ${account.bankName || "this account"}`}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FIELDS.map(([key, label, placeholder, max, required]) => (
              <label key={key} className="block">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  {label}
                  {required && <span className="text-rose-500"> *</span>}
                </span>
                <input
                  value={(account[key] as string | undefined) ?? ""}
                  onChange={(e) => update(index, { [key]: e.target.value })}
                  placeholder={placeholder}
                  maxLength={max}
                  required={required}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...accounts, { id: newId(), bankName: "", bankBranch: "", accountName: "", accountNumber: "", label: "" }])}
        disabled={accounts.length >= 10}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
      >
        <Plus className="w-4 h-4" /> Add bank account
      </button>
    </div>
  );
}
