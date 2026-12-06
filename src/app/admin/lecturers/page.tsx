"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import {
  createLecturer,
  getLecturers,
  getLiveBatches,
  setLecturerBatches,
  updateLecturer,
  type Lecturer,
  type LiveBatch,
} from "@/services/live.service";
import { describeRate } from "@/services/lecturerPay.service";

export default function AdminLecturersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Lecturers</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add lecturers, choose the batches they teach and set how they are paid. Lecturers sign in to the LMS with
          their email and the password you set.
        </p>
      </div>
      <LecturersList />
    </div>
  );
}

const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>;
}

function LecturersList() {
  const [lecturers, setLecturers] = useState<Lecturer[] | null>(null);
  const [batches, setBatches] = useState<LiveBatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [l, b] = await Promise.all([getLecturers(), getLiveBatches()]);
      setLecturers(l);
      setBatches(b);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load lecturers.");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const replace = (l: Lecturer) => setLecturers((prev) => prev?.map((x) => (x.instructorId === l.instructorId ? l : x)) ?? null);

  return (
    <div className="space-y-4">
      <ErrorNote message={error} />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <UserPlus className="h-4 w-4" /> Add lecturer
        </button>
      </div>
      {showForm && (
        <NewLecturerForm
          onCreated={(l) => {
            setLecturers((prev) => [...(prev || []), l]);
            setShowForm(false);
          }}
        />
      )}
      {!lecturers ? (
        <p className="text-sm text-slate-500">Loading lecturers…</p>
      ) : lecturers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          No lecturers yet. Add one, then choose the batches they teach. Lecturers sign in to the LMS with their email
          and the password you set, and can start their own classes.
        </p>
      ) : (
        <ul className="grid gap-3">
          {lecturers.map((l) => (
            <li key={l.instructorId} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {l.fullName}
                    {l.status !== "ACTIVE" && <span className="ml-2 text-xs font-semibold text-red-600">Inactive</span>}
                  </p>
                  <p className="text-sm text-slate-500">
                    {l.email}
                    {l.specialization && ` · ${l.specialization}`}
                  </p>
                  <p className="mt-1 text-sm">
                    <span className={l.currentRate ? "font-semibold text-emerald-700 dark:text-emerald-400" : "font-semibold text-amber-600"}>
                      {describeRate(l.currentRate ?? null)}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {l.courses.length || l.batches.length
                      ? `Teaches: ${[
                          ...l.courses.map((c) => `${c.courseName} (all batches)`),
                          ...l.batches.map((b) => `${b.courseName ? b.courseName + " – " : ""}${b.batchName}`),
                        ].join(", ")}`
                      : "Not assigned yet. Choose courses on the course form, or batches below."}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/admin/lecturer-earnings/${l.instructorId}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Pay &amp; earnings
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEditing(editing === l.instructorId ? null : l.instructorId)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {editing === l.instructorId ? "Close" : "Manage"}
                  </button>
                </div>
              </div>
              {editing === l.instructorId && <ManageLecturer lecturer={l} batches={batches} onSaved={replace} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewLecturerForm({ onCreated }: { onCreated: (l: Lecturer) => void }) {
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", specialization: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onCreated(await createLecturer(form));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the lecturer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Full name
        <input className={`${input} mt-1`} value={form.fullName} onChange={set("fullName")} required />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Email (used to sign in)
        <input className={`${input} mt-1`} type="email" value={form.email} onChange={set("email")} required />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Phone
        <input className={`${input} mt-1`} value={form.phone} onChange={set("phone")} />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Subject
        <input className={`${input} mt-1`} value={form.specialization} onChange={set("specialization")} />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
        Password (at least 8 characters; give it to the lecturer)
        <input className={`${input} mt-1`} type="text" autoComplete="new-password" value={form.password} onChange={set("password")} required minLength={8} />
      </label>
      <div className="sm:col-span-2">
        <ErrorNote message={error} />
      </div>
      <div className="sm:col-span-2 flex justify-end">
        <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {saving ? "Adding…" : "Add lecturer"}
        </button>
      </div>
    </form>
  );
}

function ManageLecturer({ lecturer, batches, onSaved }: { lecturer: Lecturer; batches: LiveBatch[]; onSaved: (l: Lecturer) => void }) {
  const [selected, setSelected] = useState<number[]>(lecturer.batches.map((b) => b.batchId));
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const run = async (fn: () => Promise<Lecturer>, done: string) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      onSaved(await fn());
      setMessage(done);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Batches this lecturer teaches</p>
        <div className="grid max-h-60 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {batches.map((b) => (
            <label key={b.batchId} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={selected.includes(b.batchId)}
                onChange={(e) =>
                  setSelected((prev) => (e.target.checked ? [...prev, b.batchId] : prev.filter((id) => id !== b.batchId)))
                }
              />
              {b.courseName ? `${b.courseName} – ` : ""}
              {b.batchName}
            </label>
          ))}
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => run(() => setLecturerBatches(lecturer.instructorId, selected), "Batches saved")}
          className="mt-3 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          Save batches
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          New password
          <input className={`${input} mt-1 w-60`} type="text" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button
          type="button"
          disabled={saving || password.length < 8}
          onClick={() => run(() => updateLecturer(lecturer.instructorId, { password }), "Password changed").then(() => setPassword(""))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
        >
          Set password
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            run(
              () => updateLecturer(lecturer.instructorId, { status: lecturer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }),
              lecturer.status === "ACTIVE" ? "Lecturer deactivated" : "Lecturer activated"
            )
          }
          className="ml-auto rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          {lecturer.status === "ACTIVE" ? "Deactivate" : "Activate"}
        </button>
      </div>
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      <ErrorNote message={error} />
    </div>
  );
}
