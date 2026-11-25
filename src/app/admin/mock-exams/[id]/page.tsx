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
import { MockExamFormModal } from "@/components/mock-exams/MockExamFormModal";
import {
  BookingStatusBadge,
  MockExamStatusBadge,
  FeaturedBadge,
  SlotMeter,
  formatDateTimeShort,
  formatExamDate,
  formatExamTime,
  formatFee,
} from "@/components/mock-exams/mockExamDisplay";
import {
  deleteMockExam,
  getMockExam,
  getMockExamBookings,
  posterSrc,
  removeMockExamPoster,
  resendBookingConfirmation,
  sendBookingPaymentLink,
  deactivateBookingPass,
  reactivateBookingPass,
  updateMockExam,
  sendMockExamGroupLink,
  uploadMockExamPoster,
} from "@/services/mockExam.service";
import { SessionPassCell } from "@/components/events/SessionPassCell";
import { WhatsAppGroupPanel } from "@/components/common/WhatsAppGroupPanel";
import { OnlineExamPanel } from "@/components/mock-exams/OnlineExamPanel";
import type { AdminMockExam, AdminMockExamBooking, MockExamBookingStatus, MockExamStatus } from "@/types/mockExam.types";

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

export default function AdminMockExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const mockExamId = Number(id);
  const router = useRouter();

  const [exam, setExam] = useState<AdminMockExam | null>(null);
  const [examError, setExamError] = useState<string | null>(null);
  const [bookingsState, setBookingsState] = useState<{ key: string; bookings: AdminMockExamBooking[] | null } | null>(null);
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
    getMockExam(mockExamId).then(
      (data) => !cancelled && (setExam(data), setExamError(null)),
      (err: unknown) => !cancelled && setExamError(errorText(err))
    );
    return () => {
      cancelled = true;
    };
  }, [mockExamId, reloadToken]);

  const bookingsKey = `${mockExamId}|${bookingFilter}|${debouncedSearch}|${reloadToken}`;

  // Each result is tagged with its request, so "loading" is derived and the
  // previous rows stay on screen while a new list loads.
  useEffect(() => {
    let cancelled = false;
    getMockExamBookings(mockExamId, {
      status: bookingFilter === "ALL" ? undefined : (bookingFilter as MockExamBookingStatus),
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
  }, [bookingsKey, mockExamId, bookingFilter, debouncedSearch, addToast]);

  const bookings = bookingsState?.bookings ?? null;
  const loadingBookings = bookingsState?.key !== bookingsKey;
  const setBookings = (update: (prev: AdminMockExamBooking[] | null) => AdminMockExamBooking[] | null) =>
    setBookingsState((prev) => (prev ? { ...prev, bookings: update(prev.bookings) } : prev));

  const reload = () => setReloadToken((t) => t + 1);

  const changeStatus = async (status: MockExamStatus) => {
    if (!exam) return;
    setBusy("status");
    try {
      const updated = await updateMockExam(exam.mockExamId, { status });
      setExam((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast(
        "success",
        status === "PUBLISHED" ? "Bookings are open on the website and in the student portal." : status === "CLOSED" ? "No new bookings will be taken." : "The exam is hidden.",
        status === "PUBLISHED" ? "Published" : status === "CLOSED" ? "Bookings closed" : "Moved to drafts"
      );
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const toggleFeatured = async () => {
    if (!exam) return;
    const isFeatured = !exam.isFeatured;
    setBusy("featured");
    try {
      const updated = await updateMockExam(exam.mockExamId, { isFeatured });
      setExam((prev) => (prev ? { ...prev, ...updated } : updated));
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
    if (!exam) return;
    const keepPublicAfterDate = !exam.keepPublicAfterDate;
    setBusy("keepPublic");
    try {
      const updated = await updateMockExam(exam.mockExamId, { keepPublicAfterDate });
      setExam((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast(
        "success",
        keepPublicAfterDate
          ? exam.status === "PUBLISHED"
            ? "The exam is public again on the website and in the student portal, and bookings are open."
            : "Saved. Publish the exam for it to appear on the website and in the student portal."
          : "The exam is hidden again now that its date has passed.",
        keepPublicAfterDate ? "Kept public" : "No longer kept public"
      );
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!exam) return;
    setBusy("delete");
    try {
      await deleteMockExam(exam.mockExamId);
      router.push("/admin/mock-exams");
    } catch (err) {
      addToast("error", errorText(err), "Cannot delete");
      setConfirmDelete(false);
      setBusy(null);
    }
  };

  const handlePosterChosen = async (file: File | undefined) => {
    if (!exam || !file) return;
    setBusy("poster");
    try {
      const updated = await uploadMockExamPoster(exam.mockExamId, file);
      setExam((prev) => (prev ? { ...prev, ...updated } : updated));
      addToast("success", "The poster is shown on the website and in the student portal.", "Poster updated");
    } catch (err) {
      addToast("error", errorText(err), "Poster not uploaded");
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const handleRemovePoster = async () => {
    if (!exam) return;
    setBusy("poster");
    try {
      const updated = await removeMockExamPoster(exam.mockExamId);
      setExam((prev) => (prev ? { ...prev, ...updated } : updated));
    } catch (err) {
      addToast("error", errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const handleResend = async (booking: AdminMockExamBooking) => {
    setBusy(`resend-${booking.bookingId}`);
    try {
      const updated = await resendBookingConfirmation(mockExamId, booking.bookingId);
      setBookings((prev) => prev?.map((b) => (b.bookingId === updated.bookingId ? updated : b)) ?? prev);
      addToast("success", `Sent to ${booking.email}`, "Confirmation email sent");
    } catch (err) {
      addToast("error", errorText(err), "Email not sent");
    } finally {
      setBusy(null);
    }
  };

  const handlePassSwitch = async (booking: AdminMockExamBooking, on: boolean) => {
    setBusy(`pass-${booking.bookingId}`);
    try {
      const updated = await (on ? reactivateBookingPass : deactivateBookingPass)(mockExamId, booking.bookingId);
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

  const handleSendPaymentLink = async (booking: AdminMockExamBooking) => {
    setBusy(`link-${booking.bookingId}`);
    try {
      await sendBookingPaymentLink(mockExamId, booking.bookingId);
      addToast("success", `Sent to ${booking.email}`, "Payment link sent");
    } catch (err) {
      addToast("error", errorText(err), "Email not sent");
    } finally {
      setBusy(null);
    }
  };

  if (examError && !exam) {
    return (
      <div className="max-w-md mx-auto mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <AlertCircleIcon className="w-8 h-8 text-rose-500 mx-auto mb-3" />
        <h1 className="text-base font-bold text-slate-900 dark:text-white mb-1">Mock exam unavailable</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">{examError}</p>
        <Link href="/admin/mock-exams" className="text-xs font-semibold text-primary hover:underline">
          Back to mock exams
        </Link>
      </div>
    );
  }

  if (!exam) {
    return <div className="p-10 text-center text-xs text-slate-500">Loading mock exam…</div>;
  }

  const counts = exam.bookingCounts ?? { PAID: exam.bookedSlots, PENDING: 0, FAILED: 0 };
  const poster = posterSrc(exam);
  const isPast = new Date(exam.examDate) <= new Date();

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={(tid) => setToasts((prev) => prev.filter((t) => t.id !== tid))} />

      <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link href="/admin/mock-exams" className="hover:text-primary">
          Mock Exams
        </Link>
        <ChevronRightIcon className="w-3.5 h-3.5" />
        <span className="text-slate-700 dark:text-slate-200 font-medium truncate">{exam.title}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{exam.title}</h1>
            <MockExamStatusBadge status={exam.status} />
            {exam.isFeatured && <FeaturedBadge />}
            {exam.isOnline && <Badge variant="info">Online</Badge>}
            {exam.onlineExam && <Badge variant="purple">Online exam</Badge>}
            {isPast && <Badge variant="neutral">Past</Badge>}
            {exam.keepPublicAfterDate && <Badge variant="success">Kept public</Badge>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-400" /> {formatExamDate(exam.examDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="w-3.5 h-3.5 text-slate-400" /> {formatExamTime(exam.examDate)}
              {exam.endsAt && ` – ${formatExamTime(exam.endsAt)}`}
            </span>
            <span>{exam.venue}</span>
            {exam.joinUrl && (
              <a href={exam.joinUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                Join link
              </a>
            )}
            <span className="font-semibold">{formatFee(exam.price, exam.currencyCode)} per slot</span>
          </div>
          {exam.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-3xl leading-relaxed whitespace-pre-line">
              {exam.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" onClick={reload} leftIcon={<RefreshCwIcon className="w-4 h-4" />}>
            Refresh
          </Button>
          <Button
            variant={exam.isFeatured ? "secondary" : "outline"}
            onClick={toggleFeatured}
            isLoading={busy === "featured"}
            title="Featured mock exams are listed first and shown in the website's home slideshow"
            leftIcon={<StarIcon className="w-4 h-4" filled={exam.isFeatured} />}
          >
            {exam.isFeatured ? "Unfeature" : "Feature"}
          </Button>
          <Button variant="outline" onClick={() => setEditOpen(true)} leftIcon={<EditIcon className="w-4 h-4" />}>
            Edit
          </Button>
          {exam.status !== "PUBLISHED" ? (
            <Button onClick={() => changeStatus("PUBLISHED")} isLoading={busy === "status"}>
              Publish
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => changeStatus("CLOSED")} isLoading={busy === "status"}>
              Close bookings
            </Button>
          )}
          {(isPast || exam.keepPublicAfterDate) && (
            <Button
              variant={exam.keepPublicAfterDate ? "outline" : "secondary"}
              onClick={toggleKeepPublic}
              isLoading={busy === "keepPublic"}
              title="Past exams are hidden automatically. Keep it public to show it and take bookings as normal."
            >
              {exam.keepPublicAfterDate ? "Stop keeping public" : "Make public again"}
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => setConfirmDelete(true)}
            disabled={exam.bookedSlots > 0}
            title={exam.bookedSlots > 0 ? "Exams with paid bookings cannot be deleted. Close it instead." : undefined}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Slots */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total slots" value={exam.totalSlots} />
        <StatCard label="Booked (paid)" value={exam.bookedSlots} tone="good" />
        <StatCard label="Available" value={exam.availableSlots} tone={exam.availableSlots === 0 ? "bad" : "default"} />
        <StatCard label="Awaiting payment" value={counts.PENDING} tone="warn" />
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
        <SlotMeter booked={exam.bookedSlots} total={exam.totalSlots} />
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

      {/* Online exam: the question paper and the candidates' results */}
      {exam.onlineExam && <OnlineExamPanel exam={exam} onChanged={reload} onToast={addToast} />}

      <WhatsAppGroupPanel
        key={exam.whatsappGroupUrl ?? ""}
        url={exam.whatsappGroupUrl ?? null}
        audience="everyone with a confirmed seat"
        onSave={async (url) => {
          const updated = await updateMockExam(mockExamId, { whatsappGroupUrl: url });
          setExam((prev) => (prev ? { ...prev, ...updated } : updated));
        }}
        onSend={() => sendMockExamGroupLink(mockExamId)}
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
                  {f.value !== "ALL" && ` (${counts[f.value as MockExamBookingStatus] ?? 0})`}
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
                      {b.status !== "PAID" && exam.isBookable && (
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

      <MockExamFormModal
        isOpen={editOpen}
        exam={exam}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setEditOpen(false);
          setExam((prev) => (prev ? { ...prev, ...updated } : updated));
          addToast("success", "Changes saved.", "Mock exam updated");
        }}
      />

      <ConfirmationModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete mock exam?"
        message={`"${exam.title}" and its unpaid booking attempts will be deleted. This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={busy === "delete"}
      />
    </div>
  );
}
