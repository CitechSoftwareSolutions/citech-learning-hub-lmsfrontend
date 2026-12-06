"use client";

import React, { useRef, useState } from "react";
import { Clock, Upload, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { BankDetailsCard } from "@/components/payments/BankDetailsCard";
import { uploadStudentWorkshopSlip } from "@/services/workshop.service";
import type { WorkshopBooking } from "@/types/workshop.types";
import { formatFee } from "./workshopDisplay";

const MAX_BYTES = 8 * 1024 * 1024;

/** Pay for a workshop seat by bank transfer and upload the slip; an admin approves it */
export function WorkshopSlipModal({
  booking,
  onClose,
  onUploaded,
}: {
  booking: WorkshopBooking | null;
  onClose: () => void;
  onUploaded: (booking: WorkshopBooking) => void;
}) {
  if (!booking) return null;
  return <SlipForm key={booking.reference} booking={booking} onClose={onClose} onUploaded={onUploaded} />;
}

function SlipForm({ booking, onClose, onUploaded }: { booking: WorkshopBooking; onClose: () => void; onUploaded: (b: WorkshopBooking) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const waiting = booking.slip?.status === "PENDING";

  const pick = (f: File | null | undefined) => {
    setError(null);
    if (!f) return;
    if (!/\.(jpe?g|png|webp|pdf)$/i.test(f.name)) return setError("Choose a JPG, PNG, WEBP or PDF file.");
    if (f.size > MAX_BYTES) return setError("The file is too large. The limit is 8MB.");
    setFile(f);
  };

  const submit = async () => {
    if (!file) return setError("Choose the slip first.");
    setBusy(true);
    setError(null);
    try {
      onUploaded(await uploadStudentWorkshopSlip(booking.reference, file, note));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The slip could not be uploaded.");
      setBusy(false);
    }
  };

  return (
    <Modal isOpen onClose={busy ? () => undefined : onClose} title="Pay for your seat" subtitle={booking.workshop?.title} maxWidth="md">
      <div className="space-y-4">
        {waiting ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-5 text-center dark:border-brand-900 dark:bg-brand-950/40">
            <Clock className="mx-auto h-8 w-8 text-brand-600" />
            <p className="mt-2 font-semibold text-slate-900 dark:text-white">Slip received, waiting for approval</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">You will get an email with your seat number once it is approved.</p>
          </div>
        ) : (
          <>
            {booking.slip?.status === "REJECTED" && (
              <div role="alert" className="flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div>
                  <p className="font-semibold">Your previous slip was not accepted</p>
                  {booking.slip.reviewNote && <p className="mt-0.5">Reason: {booking.slip.reviewNote}</p>}
                </div>
              </div>
            )}
            <BankDetailsCard amountLabel={formatFee(booking.amount, booking.currencyCode)} reference={booking.reference.slice(0, 8).toUpperCase()} />
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                pick(e.dataTransfer.files?.[0]);
              }}
              className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                dragOver ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40" : "border-slate-300 bg-slate-50 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <Upload className="h-6 w-6 text-brand-600" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{file ? file.name : "Drag the bank slip here, or click to choose"}</span>
              <span className="text-xs text-slate-500">JPG, PNG, WEBP or PDF, up to 8MB</span>
              <input
                ref={inputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                className="hidden"
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Note (optional)
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </label>
            {error && <p className="text-sm text-rose-600">{error}</p>}
          </>
        )}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {waiting ? "Close" : "Pay later"}
          </Button>
          {!waiting && (
            <Button onClick={submit} isLoading={busy} disabled={!file}>
              Send bank slip
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
