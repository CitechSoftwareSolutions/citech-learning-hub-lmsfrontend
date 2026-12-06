"use client";

import Link from "next/link";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CalendarCheck, CheckCircle2, Clock, MapPin, RefreshCw, Ticket, Upload } from "lucide-react";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { LearningLoader } from "@/components/common/LearningLoader";
import { BookingFormModal } from "@/components/workshops/BookingFormModal";
import { SlotMeter, formatWorkshopDate, formatWorkshopTime, formatFee } from "@/components/workshops/workshopDisplay";
import { WorkshopSlipModal } from "@/components/workshops/WorkshopSlipModal";
import { getStudentWorkshops, posterSrc, StudentWorkshops } from "@/services/workshop.service";
import type { WorkshopBooking, PublicWorkshop } from "@/types/workshop.types";

type LoadState = StudentWorkshops;

export default function StudentWorkshopBookingsPage() {
  return (
    <Suspense fallback={null}>
      <WorkshopBookings />
    </Suspense>
  );
}

function WorkshopBookings() {
  // Set when the student follows the "Pay now" link in their registration email
  const payReference = useSearchParams().get("pay");
  const [paying, setPaying] = useState<WorkshopBooking | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<{ key: number; data: LoadState | null; error: string | null } | null>(null);
  const [selected, setSelected] = useState<PublicWorkshop | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6000);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getStudentWorkshops().then(
      (data) => !cancelled && setResult({ key: reloadToken, data, error: null }),
      (err: unknown) =>
        !cancelled &&
        setResult((prev) => ({
          key: reloadToken,
          data: prev?.data ?? null,
          error: err instanceof Error ? err.message : "Unable to load workshops",
        }))
    );
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const data = result?.data ?? null;
  const error = result?.error ?? null;
  const loading = result?.key !== reloadToken;

  const reload = () => setReloadToken((t) => t + 1);

  // Followed the "upload your slip" link in the registration email: open that booking
  const [openedFromLink, setOpenedFromLink] = useState(false);
  useEffect(() => {
    if (openedFromLink || !payReference || !data) return;
    const match = data.pendingBookings.find((b) => b.reference === payReference);
    if (match) setPaying(match);
    setOpenedFromLink(true);
  }, [data, payReference, openedFromLink]);
  const bookedByWorkshop = new Map((data?.myBookings ?? []).map((b) => [b.workshop?.workshopId, b]));
  const pendingByWorkshop = new Map((data?.pendingBookings ?? []).map((b) => [b.workshop?.workshopId, b]));

  const payNow = (booking: WorkshopBooking) => setPaying(booking);

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Workshop Bookings</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Book your seat at an upcoming workshop, online or in person. Paid workshops are paid by bank transfer: upload the
            slip and, once it is approved, your seat number, date and venue (and the join link) are emailed to you.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {!data && loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-16 flex items-center justify-center">
          <LearningLoader size={56} speed={2.2} text="Loading workshops..." />
        </div>
      ) : !data ? (
        <div role="alert" className="bg-white dark:bg-slate-900 max-w-md mx-auto p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Workshops unavailable</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{error}</p>
          <button type="button" onClick={reload} className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-xl cursor-pointer">
            Try again
          </button>
        </div>
      ) : (
        <>
          {data.pendingBookings.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Awaiting payment</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1">
                You are registered, but your seat is only reserved once your bank slip is approved.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.pendingBookings.map((b) => {
                  const canPay = Boolean(b.workshop?.isBookable);
                  const highlighted = b.reference === payReference;
                  return (
                    <div
                      key={b.reference}
                      className={`flex flex-col sm:flex-row sm:items-center gap-4 bg-amber-50/70 dark:bg-amber-950/20 border rounded-2xl p-4 ${
                        highlighted ? "border-amber-400 ring-2 ring-amber-300/60" : "border-amber-200 dark:border-amber-900/60"
                      }`}
                    >
                      <div className="min-w-0 flex-1 text-xs space-y-0.5">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{b.workshop?.title}</p>
                        {b.workshop && (
                          <p className="text-slate-600 dark:text-slate-300">
                            {formatWorkshopDate(b.workshop.startsAt)} · {formatWorkshopTime(b.workshop.startsAt)} · {b.workshop.venue}
                          </p>
                        )}
                        <p className="font-semibold text-amber-800 dark:text-amber-300">
                          {formatFee(b.amount, b.currencyCode)} due
                          {b.slip?.status === "PENDING" && " · slip waiting for approval"}
                          {b.slip?.status === "REJECTED" && " · slip not accepted, please send a new one"}
                        </p>
                        {!canPay && (
                          <p className="text-rose-600 dark:text-rose-400">
                            {b.workshop?.availableSlots === 0 ? "This workshop is now fully booked." : "Bookings for this workshop are closed."}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canPay}
                        onClick={() => payNow(b)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {b.slip?.status === "PENDING" ? "View" : "Pay by bank slip"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {data.myBookings.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Your confirmed seats</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.myBookings.map((b) => (
                  <div key={b.reference} className="flex items-center gap-4 bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900/60 rounded-2xl p-4">
                    <div className="shrink-0 w-16 h-16 rounded-xl bg-white dark:bg-slate-900 border border-brand-200 dark:border-brand-900 flex flex-col items-center justify-center">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">Seat</span>
                      <span className="text-xl font-extrabold text-brand-700 dark:text-brand-300">#{b.slotNumber}</span>
                    </div>
                    <div className="min-w-0 text-xs space-y-0.5">
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{b.workshop?.title}</p>
                      {b.workshop && (
                        <>
                          <p className="text-slate-600 dark:text-slate-300">
                            {formatWorkshopDate(b.workshop.startsAt)} · {formatWorkshopTime(b.workshop.startsAt)}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 truncate">{b.workshop.venue}</p>
                        </>
                      )}
                      {b.joinUrl && (
                        <a
                          href={b.joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 pt-1 font-semibold text-brand-700 dark:text-brand-300 hover:underline"
                        >
                          Join the workshop
                        </a>
                      )}
                      {b.liveRoom && (
                        <Link
                          href="/student/live"
                          className="inline-flex items-center gap-1 pt-1 font-semibold text-brand-700 dark:text-brand-300 hover:underline"
                        >
                          Join from Live Classes
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming workshops</h2>
            {data.workshops.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-12 text-center">
                <Ticket className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">No workshops open for booking</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">New workshops will appear here as soon as they are announced.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {data.workshops.map((workshop) => {
                  const mine = bookedByWorkshop.get(workshop.workshopId);
                  const unpaid = pendingByWorkshop.get(workshop.workshopId);
                  const poster = posterSrc(workshop);
                  return (
                    <article key={workshop.workshopId} className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                      {poster && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={poster} alt="" className="w-full h-44 object-cover" />
                      )}
                      <div className="flex flex-col flex-1 p-5 gap-3">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{workshop.title}</h3>
                        {workshop.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3">{workshop.description}</p>
                        )}
                        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <p className="flex items-center gap-2">
                            <CalendarCheck className="w-3.5 h-3.5 text-primary shrink-0" /> {formatWorkshopDate(workshop.startsAt)}
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-primary shrink-0" /> {formatWorkshopTime(workshop.startsAt)}
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" /> {workshop.venue}
                          </p>
                        </div>
                        <SlotMeter booked={workshop.bookedSlots} total={workshop.totalSlots} />
                        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                          <div>
                            <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400">Fee</span>
                            <span className="text-base font-bold text-primary">{formatFee(workshop.price, workshop.currencyCode)}</span>
                          </div>
                          {mine ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 dark:text-brand-400">
                              <CheckCircle2 className="w-4 h-4" /> Booked · Slot #{mine.slotNumber}
                            </span>
                          ) : unpaid ? (
                            <button
                              type="button"
                              disabled={!workshop.isBookable}
                              onClick={() => payNow(unpaid)}
                              className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {unpaid.slip?.status === "PENDING" ? "Slip sent" : "Pay"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!workshop.isBookable}
                              onClick={() => setSelected(workshop)}
                              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {workshop.availableSlots === 0 ? "Fully booked" : "Register"}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <BookingFormModal
        workshop={selected}
        onClose={() => {
          setSelected(null);
          // A registration may have been made before the payment step was left
          reload();
        }}
        onConfirmed={(booking) => {
          setSelected(null);
          addToast("success", `Slot #${booking.slotNumber} is yours. A confirmation email is on its way.`, "Booking confirmed");
          reload();
        }}
        onRegistered={(booking) => {
          setSelected(null);
          setPaying({ ...booking, workshop: booking.workshop ?? selected ?? undefined });
          reload();
        }}
      />

      <WorkshopSlipModal
        booking={paying}
        onClose={() => setPaying(null)}
        onUploaded={() => {
          setPaying(null);
          addToast("success", "We received your bank slip. You will get an email once it is approved.", "Slip sent");
          reload();
        }}
      />
    </div>
  );
}
