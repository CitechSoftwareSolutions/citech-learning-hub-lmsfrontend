"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, X } from "lucide-react";
import { getLecturers, type Lecturer } from "@/services/live.service";

interface LecturerPickerProps {
  /** Selected lecturer ids */
  value: number[];
  onChange: (ids: number[], names: string[]) => void;
  label?: string;
  helperText?: string;
}

/**
 * Choose the course's lecturers from the registered lecturer accounts
 * (Admin → Live Classroom → Lecturers) instead of typing a name.
 */
export function LecturerPicker({ value, onChange, label = "Lecturers", helperText }: LecturerPickerProps) {
  const [lecturers, setLecturers] = useState<Lecturer[] | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getLecturers()
      .then((list) => setLecturers(list.filter((l) => l.status === "ACTIVE" || value.includes(l.instructorId))))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load lecturers"));
    // Loaded once; the list of accounts does not change while the form is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const byId = new Map((lecturers || []).map((l) => [l.instructorId, l]));
  const emit = (ids: number[]) => onChange(ids, ids.map((id) => byId.get(id)?.fullName).filter(Boolean) as string[]);
  const toggle = (id: number) => emit(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="flex flex-col gap-1.5" ref={boxRef}>
      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-9.5 w-full flex-wrap items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-left text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          {value.length === 0 && <span className="text-slate-400">Select lecturers…</span>}
          {value.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-950 dark:text-brand-300"
            >
              {byId.get(id)?.fullName ?? `Lecturer #${id}`}
              <span
                role="button"
                tabIndex={0}
                aria-label="Remove"
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    toggle(id);
                  }
                }}
                className="cursor-pointer rounded hover:bg-brand-100 dark:hover:bg-brand-900"
              >
                <X className="h-3 w-3" />
              </span>
            </span>
          ))}
          <ChevronDown className="ml-auto h-4 w-4 text-slate-400" />
        </button>
        {open && (
          <div
            role="listbox"
            aria-multiselectable="true"
            className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {lecturers === null && !error && <p className="px-3 py-2 text-sm text-slate-500">Loading…</p>}
            {error && <p className="px-3 py-2 text-sm text-red-600">{error}</p>}
            {lecturers && lecturers.length === 0 && (
              <p className="px-3 py-2 text-sm text-slate-500">
                No lecturers yet.{" "}
                <Link href="/admin/live" className="font-semibold text-brand-600 hover:underline">
                  Add lecturers
                </Link>
              </p>
            )}
            {lecturers?.map((l) => {
              const selected = value.includes(l.instructorId);
              return (
                <button
                  key={l.instructorId}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => toggle(l.instructorId)}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      selected ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-800 dark:text-slate-100">{l.fullName}</span>
                    {l.specialization && <span className="block text-xs text-slate-500">{l.specialization}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {helperText && <p className="text-[11px] text-slate-500 dark:text-slate-400">{helperText}</p>}
    </div>
  );
}
