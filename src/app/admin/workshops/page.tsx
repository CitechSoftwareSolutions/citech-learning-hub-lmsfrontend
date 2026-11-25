"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { AlertCircleIcon, CalendarIcon, PlusIcon, RefreshCwIcon } from "@/components/ui/Icons";
import { WorkshopFormModal } from "@/components/workshops/WorkshopFormModal";
import {
  WorkshopStatusBadge,
  FeaturedBadge,
  SlotMeter,
  formatWorkshopDate,
  formatWorkshopTime,
  formatFee,
} from "@/components/workshops/workshopDisplay";
import { getWorkshops } from "@/services/workshop.service";
import type { AdminWorkshop, WorkshopStatus } from "@/types/workshop.types";

type StatusFilter = "ALL" | WorkshopStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "CLOSED", label: "Closed" },
];

interface LoadState {
  key: string;
  workshops: AdminWorkshop[] | null;
  error: string | null;
}

export default function AdminWorkshopsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const requestKey = `${filter}|${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    getWorkshops(filter === "ALL" ? undefined : filter).then(
      (workshops) => !cancelled && setState({ key: requestKey, workshops, error: null }),
      (err: unknown) =>
        !cancelled &&
        setState((prev) => ({
          key: requestKey,
          workshops: prev?.workshops ?? null,
          error: err instanceof Error ? err.message : "Unable to load workshops",
        }))
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey, filter]);

  const isFetching = state?.key !== requestKey;
  const workshops = state?.workshops ?? null;
  const loadError = state?.key === requestKey ? state.error : null;

  const handleSaved = (workshop: AdminWorkshop) => {
    setFormOpen(false);
    addToast("success", `"${workshop.title}" was created.`, "Workshop created");
    router.push(`/admin/workshops/${workshop.workshopId}`);
  };

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-600 text-white rounded-xl shadow-xs">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Workshops</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Workshops (online or in person) that candidates book a seat for on citech.example or in the student portal. Seats are
            numbered in payment order and confirmed by email.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Button
            variant="outline"
            onClick={() => setReloadToken((t) => t + 1)}
            disabled={isFetching}
            leftIcon={<RefreshCwIcon className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>
          <Button onClick={() => setFormOpen(true)} leftIcon={<PlusIcon className="w-4 h-4" />}>
            New Workshop
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              filter === f.value
                ? "bg-primary text-white border-primary"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loadError && (
        <div role="alert" className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Failed to load workshops</span>
            {loadError}
          </div>
          <Button variant="outline" size="sm" onClick={() => setReloadToken((t) => t + 1)}>
            Retry
          </Button>
        </div>
      )}

      {workshops === null ? (
        !loadError && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
            Loading workshops…
          </div>
        )
      ) : workshops.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            {filter === "ALL" ? "No workshops yet" : "No workshops with this status"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5">
            Create a workshop with its date, venue, fee and number of seats, then publish it to open bookings.
          </p>
          {filter === "ALL" && (
            <Button onClick={() => setFormOpen(true)} leftIcon={<PlusIcon className="w-4 h-4" />}>
              New Workshop
            </Button>
          )}
        </div>
      ) : (
        <div className={`transition-opacity ${isFetching ? "opacity-50" : ""}`}>
          {/* Desktop table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Workshop</th>
                  <th className="text-left font-semibold px-4 py-3">Date</th>
                  <th className="text-left font-semibold px-4 py-3">Venue</th>
                  <th className="text-right font-semibold px-4 py-3">Fee</th>
                  <th className="text-left font-semibold px-4 py-3 w-48">Slots</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {workshops.map((workshop) => (
                  <tr
                    key={workshop.workshopId}
                    onClick={() => router.push(`/admin/workshops/${workshop.workshopId}`)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/workshops/${workshop.workshopId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-slate-900 dark:text-white hover:text-primary"
                      >
                        {workshop.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatWorkshopDate(workshop.startsAt)}
                      <span className="block text-[11px] text-slate-400">{formatWorkshopTime(workshop.startsAt)}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[220px] truncate" title={workshop.venue}>
                      {workshop.venue}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-medium text-slate-700 dark:text-slate-200">
                      {formatFee(workshop.price, workshop.currencyCode)}
                    </td>
                    <td className="px-4 py-3">
                      <SlotMeter booked={workshop.bookedSlots} total={workshop.totalSlots} compact />
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex flex-wrap items-center gap-1.5"><WorkshopStatusBadge status={workshop.status} />{workshop.isFeatured && <FeaturedBadge />}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {workshops.map((workshop) => (
              <Link
                key={workshop.workshopId}
                href={`/admin/workshops/${workshop.workshopId}`}
                className="block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{workshop.title}</h3>
                  <span className="inline-flex flex-wrap items-center gap-1.5"><WorkshopStatusBadge status={workshop.status} />{workshop.isFeatured && <FeaturedBadge />}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatWorkshopDate(workshop.startsAt)} · {formatWorkshopTime(workshop.startsAt)} · {workshop.venue}
                </p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {formatFee(workshop.price, workshop.currencyCode)}
                </p>
                <SlotMeter booked={workshop.bookedSlots} total={workshop.totalSlots} />
              </Link>
            ))}
          </div>
        </div>
      )}

      <WorkshopFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
