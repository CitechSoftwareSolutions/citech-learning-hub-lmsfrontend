"use client";

import React, { useEffect, useState } from "react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { changeLecturerPassword, getLecturerOverview, type LecturerOverview } from "@/services/lecturer.service";

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

export default function LecturerProfilePage() {
  const [data, setData] = useState<LecturerOverview | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getLecturerOverview().then(setData, () => undefined);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    if (next.length < 8) return setError("The new password must be at least 8 characters long.");
    if (next !== confirm) return setError("The new passwords do not match.");
    setSaving(true);
    try {
      await changeLecturerPassword(current, next);
      setMessage("Your password has been changed.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the password.");
    } finally {
      setSaving(false);
    }
  };

  if (!data) return <div className="py-20 text-center"><LearningLoader text="Loading your profile…" /></div>;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
      <dl className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
        {[
          ["Name", data.lecturer.fullName],
          ["Email", data.lecturer.email],
          ["Phone", data.lecturer.phone || "—"],
          ["Subject", data.lecturer.specialization || "—"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
            <dd className="mt-1 text-slate-800 dark:text-slate-100">{v}</dd>
          </div>
        ))}
        <p className="text-xs text-slate-500 sm:col-span-2">To change these details, please contact the administrator.</p>
      </dl>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-semibold text-slate-900 dark:text-white">Change password</h2>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          Current password
          <input type="password" autoComplete="current-password" className={input} value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          New password
          <input type="password" autoComplete="new-password" className={input} value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
        </label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          Confirm new password
          <input type="password" autoComplete="new-password" className={input} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
        <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {saving ? "Saving…" : "Change password"}
        </button>
      </form>
    </div>
  );
}
