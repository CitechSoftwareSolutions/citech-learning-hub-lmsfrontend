"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PeriodPicker, StatementView } from "@/components/lecturer/EarningsStatement";
import { getMyEarnings, periodFor, type Period, type Statement } from "@/services/lecturerPay.service";

export default function MyEarningsPage() {
  const [period, setPeriod] = useState<Period>(() => periodFor("this-month"));
  const [statement, setStatement] = useState<Statement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setStatement(await getMyEarnings(period));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your earnings.");
    }
  }, [period]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Earnings</h1>
        <p className="mt-1 text-sm text-slate-500">
          What you have earned for your classes and batches, and the payments CITECH has made to you. Questions about
          your pay? Contact the administrator.
        </p>
      </div>
      <PeriodPicker onChange={setPeriod} />
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!statement ? !error && <p className="text-sm text-slate-500">Loading…</p> : <StatementView statement={statement} />}
    </div>
  );
}
