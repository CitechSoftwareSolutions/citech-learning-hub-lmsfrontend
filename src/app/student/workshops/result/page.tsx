"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { startStudentCheckout, verifyStudentBooking } from "@/services/workshop.service";
import { showMpgsPaymentPage } from "@/lib/mpgsCheckout";
import { formatWorkshopDate, formatWorkshopTime, formatFee } from "@/components/workshops/workshopDisplay";
import type { WorkshopBooking } from "@/types/workshop.types";

/** Where the payment gateway sends the student back after paying for a seat */
function BookingResult() {
  const reference = useSearchParams().get("ref");
  const [booking, setBooking] = useState<WorkshopBooking | null>(null);
  const [error, setError] = useState<string | null>(reference ? null : "This page needs a booking reference.");
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    verifyStudentBooking(reference).then(
      (result) => !cancelled && setBooking(result),
      (err: unknown) => !cancelled && setError(err instanceof Error ? err.message : "Could not check your payment")
    );
    return () => {
      cancelled = true;
    };
  }, [reference]);

  const retry = async () => {
    if (!reference) return;
    setRetrying(true);
    try {
      const checkout = await startStudentCheckout(reference, `${window.location.origin}/student/workshops/result`);
      await showMpgsPaymentPage(checkout.checkoutScriptUrl, checkout.sessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restart the payment");
      setRetrying(false);
    }
  };

  const card = "max-w-lg mx-auto mt-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-2xs";

  if (error) {
    return (
      <div className={card}>
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h1 className="text-lg font-bold text-slate-900 dark:text-white mb-1">We couldn&apos;t confirm your booking</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{error}</p>
        <Link href="/student/workshops" className="text-sm font-semibold text-primary hover:underline">
          Back to workshop bookings
        </Link>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className={card}>
        <Loader2 className="w-8 h-8 text-primary mx-auto mb-3 animate-spin" />
        <p className="text-sm text-slate-600 dark:text-slate-300">Confirming your payment with the bank…</p>
      </div>
    );
  }

  if (booking.status === "PAID") {
    return (
      <div className={card}>
        <CheckCircle2 className="w-12 h-12 text-brand-500 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Your seat is booked</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          A confirmation has been emailed to <strong>{booking.email}</strong>.
        </p>
        <div className="rounded-2xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900/60 p-5 text-left text-sm space-y-2 mb-6">
          <div className="flex justify-between"><span className="text-slate-500">Seat number</span><span className="text-lg font-extrabold text-brand-700 dark:text-brand-300">#{booking.slotNumber}</span></div>
          <div className="flex justify-between gap-4"><span className="text-slate-500">Workshop</span><span className="font-semibold text-right">{booking.workshop?.title}</span></div>
          {booking.workshop && (
            <>
              <div className="flex justify-between gap-4"><span className="text-slate-500">Date</span><span className="font-semibold text-right">{formatWorkshopDate(booking.workshop.startsAt)} · {formatWorkshopTime(booking.workshop.startsAt)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-slate-500">Venue</span><span className="font-semibold text-right">{booking.workshop.venue}</span></div>
            </>
          )}
          <div className="flex justify-between"><span className="text-slate-500">Paid</span><span className="font-semibold">{formatFee(booking.amount, booking.currencyCode)}</span></div>
        </div>
        {booking.joinUrl && (
          <a
            href={booking.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-3 block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
          >
            Join the workshop
          </a>
        )}
        <Link href="/student/workshops" className="inline-block px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
          Back to workshop bookings
        </Link>
      </div>
    );
  }

  const pending = booking.status === "PENDING";
  return (
    <div className={card}>
      {pending ? <Clock className="w-10 h-10 text-amber-500 mx-auto mb-3" /> : <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />}
      <h1 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
        {pending ? "Payment not completed" : "Payment was not successful"}
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        {pending
          ? "We have not received a payment for this booking yet. If you closed the payment page, you can try again."
          : "Your card was not charged. You can try again with the same or a different card."}
      </p>
      <div className="flex flex-col sm:flex-row gap-2 justify-center">
        <button type="button" onClick={retry} disabled={retrying} className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-50 cursor-pointer">
          {retrying ? "Opening payment…" : "Try payment again"}
        </button>
        <Link href="/student/workshops" className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">
          Back to workshop bookings
        </Link>
      </div>
    </div>
  );
}

export default function StudentWorkshopBookingResultPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-sm text-slate-500">Loading…</p>}>
      <BookingResult />
    </Suspense>
  );
}
