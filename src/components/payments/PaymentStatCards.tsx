import React from "react";
import { OutstandingSnapshot, PaymentKpis } from "../../types/payment.types";
import { formatMoneyCard, formatPercent } from "../../utils/paymentAnalytics";
import {
  AlertCircleIcon,
  BarChartIcon,
  ClockIcon,
  CreditCardIcon,
  FileTextIcon,
  LayersIcon,
} from "../ui/Icons";

export type OutstandingState = "loading" | "ready" | "error";

interface PaymentStatCardsProps {
  kpis: PaymentKpis;
  isLoading: boolean;
  outstanding: OutstandingSnapshot | null;
  outstandingState: OutstandingState;
  symbol: string;
}

interface CardProps {
  label: string;
  icon: React.ReactNode;
  chipClass: string;
  value: string;
  sub: string;
  isLoading: boolean;
}

function StatCard({ label, icon, chipClass, value, sub, isLoading }: CardProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>
        <div className={`p-2 rounded-xl shrink-0 ${chipClass}`}>{icon}</div>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          <div className="h-7 w-28 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
        </div>
      ) : (
        <div className="min-w-0">
          <p className="text-xl md:text-[22px] font-bold text-slate-900 dark:text-white leading-tight truncate" title={value}>
            {value}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{sub}</p>
        </div>
      )}
    </div>
  );
}

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

export function PaymentStatCards({
  kpis,
  isLoading,
  outstanding,
  outstandingState,
  symbol,
}: PaymentStatCardsProps) {
  const outstandingLoading = outstandingState === "loading";
  const snapshot = outstandingState === "ready" ? outstanding : null;

  return (
    <section aria-label="Payment summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <StatCard
        label="Total collected"
        icon={<CreditCardIcon className="w-4 h-4" />}
        chipClass="bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400"
        value={formatMoneyCard(kpis.collected, symbol)}
        sub={`From ${plural(kpis.successCount, "successful payment")}`}
        isLoading={isLoading}
      />
      <StatCard
        label="Transactions"
        icon={<FileTextIcon className="w-4 h-4" />}
        chipClass="bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400"
        value={kpis.totalCount.toLocaleString("en-US")}
        sub={`${formatPercent(kpis.successRate)} success · ${kpis.pendingCount} pending · ${kpis.failedCount} failed`}
        isLoading={isLoading}
      />
      <StatCard
        label="Average payment"
        icon={<BarChartIcon className="w-4 h-4" />}
        chipClass="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
        value={formatMoneyCard(kpis.averagePayment, symbol)}
        sub={`Largest ${formatMoneyCard(kpis.largestPayment, symbol)}`}
        isLoading={isLoading}
      />
      <StatCard
        label="Discounts given"
        icon={<LayersIcon className="w-4 h-4" />}
        chipClass="bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400"
        value={formatMoneyCard(kpis.discountTotal, symbol)}
        sub={`On ${plural(kpis.discountCount, "payment")}`}
        isLoading={isLoading}
      />
      <StatCard
        label="Upcoming dues"
        icon={<ClockIcon className="w-4 h-4" />}
        chipClass="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
        value={snapshot ? formatMoneyCard(snapshot.upcomingAmount, symbol) : "—"}
        sub={
          snapshot
            ? `${plural(snapshot.upcomingCount, "installment")} · as of today`
            : "Unavailable right now"
        }
        isLoading={outstandingLoading}
      />
      <StatCard
        label="Overdue"
        icon={<AlertCircleIcon className="w-4 h-4" />}
        chipClass="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
        value={snapshot ? formatMoneyCard(snapshot.overdueAmount, symbol) : "—"}
        sub={
          snapshot
            ? `${plural(snapshot.overdueCount, "installment")} · as of today`
            : "Unavailable right now"
        }
        isLoading={outstandingLoading}
      />
    </section>
  );
}
