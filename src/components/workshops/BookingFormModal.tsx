"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { createStudentBooking, startStudentCheckout } from "@/services/workshop.service";
import { showMpgsPaymentPage } from "@/lib/mpgsCheckout";
import type { BookingFormInput, WorkshopBooking, PublicWorkshop } from "@/types/workshop.types";
import { formatWorkshopDate, formatWorkshopTime, formatFee } from "./workshopDisplay";

interface BookingFormModalProps {
  workshop: PublicWorkshop | null;
  onClose: () => void;
  /** Called when a free workshop is confirmed without going to the payment page */
  onConfirmed: (booking: WorkshopBooking) => void;
}

/**
 * The workshop registration form, the same one the website shows. It is a
 * separate registration from the student's course enrolment, so it is always
 * filled in; the student's profile only provides the starting values.
 */
export function BookingFormModal(props: BookingFormModalProps) {
  if (!props.workshop) return null;
  return <BookingForm key={props.workshop.workshopId} {...props} workshop={props.workshop} />;
}

function splitName(fullName: string | undefined): { firstName: string; lastName: string } {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

function BookingForm({ workshop, onClose, onConfirmed }: BookingFormModalProps & { workshop: PublicWorkshop }) {
  const { user } = useAuth();
  const [form, setForm] = useState<BookingFormInput>(() => ({
    ...splitName(user?.fullName),
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  }));
  const [errors, setErrors] = useState<Partial<Record<keyof BookingFormInput | "form", string>>>({});
  const [step, setStep] = useState<"form" | "saving" | "redirecting">("form");

  const set = (key: keyof BookingFormInput, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email";
    if (!form.phone.trim()) e.phone = "Phone number is required";
    else if (!/^[+\d][\d\s()-]{5,}$/.test(form.phone.trim())) e.phone = "Enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setStep("saving");
    try {
      const booking = await createStudentBooking(workshop.workshopId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      if (booking.status === "PAID") {
        onConfirmed(booking);
        return;
      }
      const returnUrl = `${window.location.origin}/student/workshops/result`;
      const checkout = await startStudentCheckout(booking.reference, returnUrl);
      setStep("redirecting");
      await showMpgsPaymentPage(checkout.checkoutScriptUrl, checkout.sessionId);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not start the booking" });
      setStep("form");
    }
  };

  const busy = step !== "form";

  return (
    <Modal isOpen onClose={busy ? () => {} : onClose} title="Workshop Registration" subtitle={workshop.title} maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Date</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100 text-right">
              {formatWorkshopDate(workshop.startsAt)} · {formatWorkshopTime(workshop.startsAt)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Venue</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100 text-right">{workshop.venue}</span>
          </div>
          <div className="flex justify-between gap-3 pt-1.5 border-t border-slate-200 dark:border-slate-700">
            <span className="text-slate-700 dark:text-slate-200 font-semibold">Fee</span>
            <span className="font-bold text-primary">{formatFee(workshop.price, workshop.currencyCode)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="First name" required value={form.firstName} onChange={(e) => set("firstName", e.target.value)} error={errors.firstName} maxLength={100} disabled={busy} />
          <Input label="Last name" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} maxLength={100} disabled={busy} />
        </div>
        <Input
          label="Email"
          required
          type="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          error={errors.email}
          helperText="Your slot number, date and venue will be emailed here."
          maxLength={200}
          disabled={busy}
        />
        <Input
          label="Phone"
          required
          type="tel"
          placeholder="+94 71 123 4567"
          value={form.phone}
          onChange={(e) => set("phone", e.target.value)}
          error={errors.phone}
          maxLength={30}
          disabled={busy}
        />

        {errors.form && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {errors.form}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {workshop.price > 0 ? "Secure card payment by Commercial Bank (Visa / Mastercard)." : "This workshop is free; your slot is confirmed at once."}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              {step === "redirecting" ? "Opening payment…" : workshop.price > 0 ? "Register & Pay" : "Register"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
