"use client";

import React, { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import {
  AlertCircleIcon,
  CalendarIcon,
  ChevronRightIcon,
  ClockIcon,
  EditIcon,
  ImageIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  UsersIcon,
  StarIcon,
} from "@/components/ui/Icons";
import { WhatsAppGroupPanel } from "@/components/common/WhatsAppGroupPanel";
import { WorkshopFormModal } from "@/components/workshops/WorkshopFormModal";
import {
  BookingStatusBadge,
  WorkshopStatusBadge,
  FeaturedBadge,
  SlotMeter,
  formatDateTimeShort,
  formatWorkshopDate,
  formatWorkshopTime,
  formatFee,
} from "@/components/workshops/workshopDisplay";
import {
  deleteWorkshop,
  getWorkshop,
  getWorkshopBookings,
  posterSrc,
  removeWorkshopPoster,
  resendBookingConfirmation,
  sendBookingPaymentLink,
  deactivateBookingPass,
  reactivateBookingPass,
  updateWorkshop,
  sendWorkshopGroupLink,
  uploadWorkshopPoster,
} from "@/services/workshop.service";
import { SessionPassCell } from "@/components/events/SessionPassCell";
import type { AdminWorkshop, AdminWorkshopBooking, WorkshopBookingStatus, WorkshopStatus } from "@/types/workshop.types";

type BookingFilter = "PAID" | "PENDING" | "FAILED" | "ALL";

const BOOKING_FILTERS: { value: BookingFilter; label: string }[] = [
  { value: "PAID", label: "Confirmed" },
  { value: "PENDING", label: "Awaiting payment" },
  { value: "FAILED", label: "Failed" },
  { value: "ALL", label: "All" },
];

function StatCard({ label, value, tone = "default" }: { label: string; value: number; tone?: "default" | "good" | "warn" | "bad" }) {
  const colour = {
    default: "text-slate-900 dark:text-white",
    good: "text-primary",
    warn: "text-amber-600 dark:text-amber-400",
    bad: "text-rose-600 dark:text-rose-400",
  }[tone];
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${colour}`}>{value.toLocaleString("en-US")}</p>
    </div>
  );
}

export default function AdminWorkshopDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const workshopId = Number(id);
  const router = useRouter();

  const [workshop, setWorkshop] = useState<AdminWorkshop | null>(null);
  const [workshopError, setWorkshopError] = useState<string | null>(null);
  const [bookingsState, setBookingsState] = useState<{ key: string; bookings: AdminWorkshopBooking[] | null } | null>(null);
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>("PAID");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const toastId = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id: toastId, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toastId)), 5000);
  }, []);
  const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    getWorkshop(workshopId).then(
      (data) => !cancelled && (setWorkshop(data), setWorkshopError(null)),
      (err: unknown) => !cancelled && setWorkshopError(errorText(err))
    );
    return () => {
      cancelled = true;
    };
  }, [workshopId, reloadToken]);

  const bookingsKey = `${workshopId}|${bookingFilter}|${debouncedSearch}|${reloadToken}`;

  // Each result is tagged with its request, so "loading" is derived and the
  // previous rows stay on screen while a new list loads.
  useEffect(() => {
    let cancelled = false;
    getWorkshopBookings(workshopId, {
      status: bookingFilter === "ALL" ? undefined : (bookingFilter as WorkshopBookingStatus),
      search: debouncedSearch,
    }).then(
      (data) => !cancelled && setBookingsState({ key: bookingsKey, bookings: data }),
      (err: unknown) => {
        if (cancelled) return;
        setBookingsState((prev) => ({ key: bookingsKey, bookings: prev?.bookings ?? [] }));
        addToast("error", errorText(err), "Could not load bookings");
      }
    );
    return () => {
      cancelled = true;
    };
  }, [bookingsKey, workshopId, bookingFilter, debouncedSearch, addToast]);

  const bookings = bookingsState?.bookings ?? null;
  const loadingBookings = bookingsState?.key !== bookingsKey;
  const setBookings = (update: (prev: AdminWorkshopBooking[] | null) => AdminWorkshopBooking[] | null) =>
    setBookingsState((prev) => (prev ? { ...prev, bookings: update(prev.bookings) } : prev));

  const reload = () => setReloadToken((t) => t + 1);

  const changeStatus = async (status: WorkshopStatus) => {
    if (!workshop) return;
    setBusy("status");
    try {
      const updated = await updateWorkshop(workshop.workshopId, { status });
      setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast(
        "success",
        status === "PUBLISHED" ? "Bookings are open on the website and in the student portal." : status === "CLOSED" ? "No new bookings will be taken." : "The workshop is hidden.",
        status === "PUBLISHED" ? "Published" : status === "CLOSED" ? "Bookings closed" : "Moved to drafts"
      );
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const toggleFeatured = async () => {
    if (!workshop) return;
    const isFeatured = !workshop.isFeatured;
    setBusy("featured");
    try {
      const updated = await updateWorkshop(workshop.workshopId, { isFeatured });
      setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast(
        "success",
        isFeatured
          ? "Featured: it is listed first and shown in the website's home slideshow while it is published and open."
          : "No longer featured.",
        isFeatured ? "Featured" : "Removed from featured"
      );
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const toggleKeepPublic = async () => {
    if (!workshop) return;
    const keepPublicAfterDate = !workshop.keepPublicAfterDate;
    setBusy("keepPublic");
    try {
      const updated = await updateWorkshop(workshop.workshopId, { keepPublicAfterDate });
      setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast(
        "success",
        keepPublicAfterDate
          ? workshop.status === "PUBLISHED"
            ? "The workshop is public again on the website and in the student portal, and bookings are open."
            : "Saved. Publish the workshop for it to appear on the website and in the student portal."
          : "The workshop is hidden again now that its date has passed.",
        keepPublicAfterDate ? "Kept public" : "No longer kept public"
      );
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!workshop) return;
    setBusy("delete");
    try {
      await deleteWorkshop(workshop.workshopId);
      router.push("/admin/workshops");
    } catch (err) {
      addToast("error", errorText(err), "Cannot delete");
      setConfirmDelete(false);
      setBusy(null);
    }
  };

  const handlePosterChosen = async (file: File | undefined) => {
    if (!workshop || !file) return;
    setBusy("poster");
    try {
      const updated = await uploadWorkshopPoster(workshop.workshopId, file);
      setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast("success", "The poster is shown on the website and in the student portal.", "Poster updated");
    } catch (err) {
      addToast("error", errorText(err), "Poster not uploaded");
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const handleRemovePoster = async () => {
    if (!workshop) return;
    setBusy("poster");
    try {
      const updated = await removeWorkshopPoster(workshop.workshopId);
      setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const handleResend = async (booking: AdminWorkshopBooking) => {
    setBusy(`resend-${booking.bookingId}`);
    try {
      const updated = await resendBookingConfirmation(workshopId, booking.bookingId);
      setBookings((prev) => prev?.map((b) => (b.bookingId === updated.bookingId ? updated : b)) ?? prev);
      addToast("success", `Sent to ${booking.email}`, "Confirmation email sent");
    } catch (err) {
      addToast("error", errorText(err), "Email not sent");
    } finally {
      setBusy(null);
    }
  };

  const handlePassSwitch = async (booking: AdminWorkshopBooking, on: boolean) => {
    setBusy(`pass-${booking.bookingId}`);
    try {
      const updated = await (on ? reactivateBookingPass : deactivateBookingPass)(workshopId, booking.bookingId);
      setBookings((prev) => prev?.map((b) => (b.bookingId === updated.bookingId ? updated : b)) ?? prev);
      addToast(
        "success",
        on ? `${booking.email} can open their session link again.` : `${booking.email}'s link no longer works. It is kept and can be switched back on.`,
        on ? "Session link switched on" : "Session link switched off"
      );
    } catch (err) {
      addToast("error", errorText(err), "Could not change the link");
    } finally {
      setBusy(null);
    }
  };

  const handleSendPaymentLink = async (booking: AdminWorkshopBooking) => {
    setBusy(`link-${booking.bookingId}`);
    try {
      await sendBookingPaymentLink(workshopId, booking.bookingId);
      addToast("success", `Sent to ${booking.email}`, "Payment link sent");
    } catch (err) {
      addToast("error", errorText(err), "Email not sent");
    } finally {
      setBusy(null);
    }
  };

  if (workshopError && !workshop) {
    return (
      <div className="max-w-md mx-auto mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <AlertCircleIcon className="w-8 h-8 text-rose-500 mx-auto mb-3" />
        <h1 className="text-base font-bold text-slate-900 dark:text-white mb-1">Workshop unavailable</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">{workshopError}</p>
        <Link href="/admin/workshops" className="text-xs font-semibold text-primary hover:underline">
          Back to workshops
        </Link>
      </div>
    );
  }

  if (!workshop) {
    return <div className="p-10 text-center text-xs text-slate-500">Loading workshop…</div>;
  }

  const counts = workshop.bookingCounts ?? { PAID: workshop.bookedSlots, PENDING: 0, FAILED: 0 };
  const poster = posterSrc(workshop);
  const isPast = new Date(workshop.startsAt) <= new Date();

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={(tid) => setToasts((prev) => prev.filter((t) => t.id !== tid))} />

      <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link href="/admin/workshops" className="hover:text-primary">
          Workshops
        </Link>
        <ChevronRightIcon className="w-3.5 h-3.5" />
        <span className="text-slate-700 dark:text-slate-200 font-medium truncate">{workshop.title}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{workshop.title}</h1>
            <WorkshopStatusBadge status={workshop.status} />
            {workshop.isFeatured && <FeaturedBadge />}
            {workshop.isOnline && <Badge variant="info">Online</Badge>}
            {isPast && <Badge variant="neutral">Past</Badge>}
            {workshop.keepPublicAfterDate && <Badge variant="success">Kept public</Badge>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-400" /> {formatWorkshopDate(workshop.startsAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="w-3.5 h-3.5 text-slate-400" /> {formatWorkshopTime(workshop.startsAt)}
              {workshop.endsAt && ` – ${formatWorkshopTime(workshop.endsAt)}`}
            </span>
            <span>{workshop.venue}</span>
            {workshop.joinUrl && (
              <a href={workshop.joinUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                Join link
              </a>
            )}
            <span className="font-semibold">{formatFee(workshop.price, workshop.currencyCode)} per slot</span>
          </div>
          {workshop.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-3xl leading-relaxed whitespace-pre-line">
              {workshop.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" onClick={reload} leftIcon={<RefreshCwIcon className="w-4 h-4" />}>
            Refresh
          </Button>
          <Button
            variant={workshop.isFeatured ? "secondary" : "outline"}
            onClick={toggleFeatured}
            isLoading={busy === "featured"}
            title="Featured workshops are listed first and shown in the website's home slideshow"
            leftIcon={<StarIcon className="w-4 h-4" filled={workshop.isFeatured} />}
          >
            {workshop.isFeatured ? "Unfeature" : "Feature"}
          </Button>
          <Button variant="outline" onClick={() => setEditOpen(true)} leftIcon={<EditIcon className="w-4 h-4" />}>
            Edit
          </Button>
          {workshop.status !== "PUBLISHED" ? (
            <Button onClick={() => changeStatus("PUBLISHED")} isLoading={busy === "status"}>
              Publish
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => changeStatus("CLOSED")} isLoading={busy === "status"}>
              Close bookings
            </Button>
          )}
          {(isPast || workshop.keepPublicAfterDate) && (
            <Button
              variant={workshop.keepPublicAfterDate ? "outline" : "secondary"}
              onClick={toggleKeepPublic}
              isLoading={busy === "keepPublic"}
              title="Past workshops are hidden automatically. Keep it public to show it and take bookings as normal."
            >
              {workshop.keepPublicAfterDate ? "Stop keeping public" : "Make public again"}
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => setConfirmDelete(true)}
            disabled={workshop.bookedSlots > 0}
            title={workshop.bookedSlots > 0 ? "Workshops with paid bookings cannot be deleted. Close it instead." : undefined}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Slots */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total slots" value={workshop.totalSlots} />
        <StatCard label="Booked (paid)" value={workshop.bookedSlots} tone="good" />
        <StatCard label="Available" value={workshop.availableSlots} tone={workshop.availableSlots === 0 ? "bad" : "default"} />
        <StatCard label="Awaiting payment" value={counts.PENDING} tone="warn" />
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
        <SlotMeter booked={workshop.bookedSlots} total={workshop.totalSlots} />
        <div className="flex items-center gap-3">
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="" className="h-14 w-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <ImageIcon className="w-5 h-5" />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handlePosterChosen(e.target.files?.[0])}
            />
            <Button size="sm" variant="outline" onClick={() => fileInput.current?.click()} isLoading={busy === "poster"}>
              {poster ? "Replace poster" : "Upload poster"}
            </Button>
            {poster && (
              <button type="button" onClick={handleRemovePoster} className="text-[11px] text-rose-600 hover:underline cursor-pointer text-left">
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      <WhatsAppGroupPanel
        key={workshop.whatsappGroupUrl ?? ""}
        url={workshop.whatsappGroupUrl ?? null}
        audience="everyone with a confirmed seat"
        onSave={async (url) => {
          const updated = await updateWorkshop(workshopId, { whatsappGroupUrl: url });
          setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
        }}
        onSend={() => sendWorkshopGroupLink(workshopId)}
        onToast={addToast}
      />

      {/* Bookings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <UsersIcon className="w-4 h-4 text-slate-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Registered candidates</h2>
            <span className="text-xs text-slate-500">({counts.PAID} confirmed)</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter bookings">
              {BOOKING_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="tab"
                  aria-selected={bookingFilter === f.value}
                  onClick={() => setBookingFilter(f.value)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                    bookingFilter === f.value
                      ? "bg-primary text-white border-primary"
                      : "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {f.label}
                  {f.value !== "ALL" && ` (${counts[f.value as WorkshopBookingStatus] ?? 0})`}
                </button>
              ))}
            </div>
            <div className="relative">
              <SearchIcon className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, email or phone"
                className="w-full sm:w-56 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg h-8 pl-8 pr-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {bookings === null || (loadingBookings && bookings.length === 0) ? (
          <p className="p-8 text-center text-xs text-slate-500">Loading bookings…</p>
        ) : bookings.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-500">
            {debouncedSearch ? "No bookings match your search." : "No bookings in this list yet."}
          </p>
        ) : (
          <div className={`overflow-x-auto ${loadingBookings ? "opacity-50" : ""}`}>
            <table className="w-full text-sm min-w-[860px]">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-semibold px-4 py-2.5 w-16">Slot</th>
                  <th className="text-left font-semibold px-4 py-2.5">Candidate</th>
                  <th className="text-left font-semibold px-4 py-2.5">Contact</th>
                  <th className="text-left font-semibold px-4 py-2.5">Booked via</th>
                  <th className="text-left font-semibold px-4 py-2.5">Status</th>
                  <th className="text-left font-semibold px-4 py-2.5">Paid</th>
                  <th className="text-left font-semibold px-4 py-2.5">Session link</th>
                  <th className="text-right font-semibold px-4 py-2.5">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bookings.map((b) => (
                  <tr key={b.bookingId}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{b.slotNumber ? `#${b.slotNumber}` : "—"}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {[b.firstName, b.lastName].filter(Boolean).join(" ")}
                      </span>
                      <span className="block text-[11px] text-slate-400 font-mono">{b.reference.slice(0, 8)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {b.email}
                      {b.phone && <span className="block text-slate-400">{b.phone}</span>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {b.source === "LMS" ? (
                        <Badge variant="info">LMS{b.studentCode ? ` · ${b.studentCode}` : ""}</Badge>
                      ) : (
                        <Badge variant="purple">Website</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <BookingStatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {b.status === "PAID" ? (
                        <>
                          {formatFee(b.amount, b.currencyCode)}
                          <span className="block text-slate-400">{formatDateTimeShort(b.paidAt)}</span>
                        </>
                      ) : (
                        <span className="text-slate-400">Started {formatDateTimeShort(b.createdAt)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <SessionPassCell
                        pass={b.pass}
                        busy={busy === `pass-${b.bookingId}`}
                        onDeactivate={() => handlePassSwitch(b, false)}
                        onReactivate={() => handlePassSwitch(b, true)}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.status !== "PAID" && workshop.isBookable && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSendPaymentLink(b)}
                          isLoading={busy === `link-${b.bookingId}`}
                          title="Email this candidate a link to complete their payment"
                        >
                          Send payment link
                        </Button>
                      )}
                      {b.status === "PAID" && (
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-[11px] ${b.emailSentAt ? "text-slate-500" : "text-amber-600"}`}>
                            {b.emailSentAt ? `Sent ${formatDateTimeShort(b.emailSentAt)}` : "Not sent"}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleResend(b)}
                            isLoading={busy === `resend-${b.bookingId}`}
                            title={
                              b.pass.eligible
                                ? "Email the confirmation with a new personal session link. The guest's old link stops working."
                                : undefined
                            }
                          >
                            {b.pass.eligible ? "Send link" : "Resend"}
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <WorkshopFormModal
        isOpen={editOpen}
        workshop={workshop}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setEditOpen(false);
          setWorkshop((prev) => (prev ? { ...prev, ...updated } : updated));
          addToast("success", "Changes saved.", "Workshop updated");
        }}
      />

      <ConfirmationModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete workshop?"
        message={`"${workshop.title}" and its unpaid booking attempts will be deleted. This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={busy === "delete"}
      />
    </div>
  );
}
