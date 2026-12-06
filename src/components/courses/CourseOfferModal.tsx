"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, History, Plus, Tag, Trash2, Users, XCircle } from "lucide-react";
import { Course, CourseOffer } from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { CourseOfferEditor } from "./CourseOfferEditor";
import {
  CourseOfferFormState,
  buildOfferInput,
  defaultOfferState,
  fromDateTimeLocal,
  offerStateFromOffer,
  offerableOptions,
  optionLabel,
  timeUntil,
  toDateTimeLocal,
  validateOffer,
} from "./courseOffer";
import {
  createCourseOffer,
  deleteCourseOffer,
  endCourseOffer,
  getCourseOffers,
  updateCourseOffer,
} from "../../services/course.service";
import { formatCurrency } from "../../utils/currency";

interface CourseOfferModalProps {
  isOpen: boolean;
  course: Course | null;
  onClose: () => void;
  /** Called after any change so the course list can refresh its badges */
  onChanged: () => void;
  onNotify: (type: "success" | "error" | "info" | "warning", message: string, title?: string) => void;
}

type Mode = "view" | "create" | "edit";

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/**
 * Manage a course's limited-time offer from the Courses tab.
 *
 * At most one offer is running or scheduled at a time. A scheduled offer can be edited or deleted;
 * a running one can be renamed, extended / shortened, re-priced (for new registrations) or ended now.
 * Ended offers are listed as history.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

export function CourseOfferModal({ isOpen, course, onClose, onChanged, onNotify }: CourseOfferModalProps) {
  const [offers, setOffers] = useState<CourseOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("view");
  const [form, setForm] = useState<CourseOfferFormState | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirm, setConfirm] = useState<"end" | "delete" | null>(null);

  const options = offerableOptions(course?.deliveryOptions ?? []);
  const currency = course?.currencyCode || "GBP";
  const current = offers.find((o) => o.status === "RUNNING" || o.status === "SCHEDULED" || o.status === "FULL") ?? null;
  const history = offers.filter((o) => o.status === "ENDED");
  const isRunningEdit = mode === "edit" && current?.status === "RUNNING";

  // Bumped to fetch the offers again (after a change, or Retry)
  const [reloadToken, setReloadToken] = useState(0);

  const loadOffers = useCallback(() => {
    setIsLoading(true);
    setLoadError(null);
    setReloadToken((t) => t + 1);
  }, []);

  // The page keys this modal by course, so each course opens with fresh state
  useEffect(() => {
    if (!isOpen || !course) return;
    let ignore = false;
    getCourseOffers(course.courseId)
      .then((data) => {
        if (!ignore) setOffers(data);
      })
      .catch((err) => {
        if (!ignore) setLoadError(err instanceof Error ? err.message : "Could not load offers.");
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [isOpen, course, reloadToken]);

  function startCreate() {
    setForm(defaultOfferState(options));
    setErrors({});
    setApiError(null);
    setMode("create");
  }

  /** Run an earlier offer again: same type, seats, payment rule and prices, new dates */
  function startReuse(offer: CourseOffer) {
    const length = Math.max(DAY_MS, new Date(offer.endsAt).getTime() - new Date(offer.startsAt).getTime());
    const base = offerStateFromOffer(offer, options);
    setForm({
      ...base,
      startMode: "NOW",
      startsAt: toDateTimeLocal(new Date(Date.now() + DAY_MS)),
      endsAt: toDateTimeLocal(new Date(Date.now() + length)),
    });
    setErrors({});
    setApiError(null);
    setMode("create");
  }

  function startEdit() {
    if (!current) return;
    setForm(offerStateFromOffer(current, options));
    setErrors({});
    setApiError(null);
    setMode("edit");
  }

  async function afterChange(message: string, title: string) {
    onNotify("success", message, title);
    setMode("view");
    setForm(null);
    loadOffers();
    onChanged();
  }

  async function handleSave() {
    if (!course || !form) return;
    const errs = validateOffer(form, options, { onlyEndAndLabel: isRunningEdit });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSaving(true);
    setApiError(null);
    try {
      if (mode === "create") {
        await createCourseOffer(course.courseId, buildOfferInput(form, options));
        await afterChange(`A limited-time offer was added to "${course.courseName}".`, "Offer Created");
      } else if (current && isRunningEdit) {
        await updateCourseOffer(course.courseId, current.offerId, {
          label: form.label.trim() || null,
          endsAt: fromDateTimeLocal(form.endsAt) as string,
          prices: buildOfferInput(form, options).prices,
          offerType: form.offerType,
          seatLimit: form.offerType === "SEAT_LIMITED" ? Number(form.seatLimit) : null,
          fullPaymentOnly: form.fullPaymentOnly,
        });
        await afterChange("The running offer was updated.", "Offer Updated");
      } else if (current) {
        await updateCourseOffer(course.courseId, current.offerId, buildOfferInput(form, options));
        await afterChange("The scheduled offer was updated.", "Offer Updated");
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Could not save the offer.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirm() {
    if (!course || !current || !confirm) return;
    setIsSaving(true);
    try {
      if (confirm === "end") {
        await endCourseOffer(course.courseId, current.offerId);
        await afterChange("The offer has ended. New registrations pay the main price.", "Offer Ended");
      } else {
        await deleteCourseOffer(course.courseId, current.offerId);
        await afterChange("The scheduled offer was deleted.", "Offer Deleted");
      }
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "The action failed.", "Offer");
    } finally {
      setIsSaving(false);
      setConfirm(null);
    }
  }

  if (!course) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Limited-Time Offer"
        subtitle={course.courseName}
        maxWidth="lg"
      >
        <div className="flex flex-col gap-4">
          {course.isFree ? (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
              This is a free course, so it has no prices to discount.
            </div>
          ) : isLoading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading offers…</div>
          ) : loadError ? (
            <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800 flex items-center justify-between gap-3">
              <span>{loadError}</span>
              <Button size="sm" variant="outline" onClick={loadOffers}>
                Retry
              </Button>
            </div>
          ) : mode !== "view" && form ? (
            /* ── Create / edit ─────────────────────────────────────── */
            <>
              {isRunningEdit && (
                <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                  This offer is running, so its start date is fixed. You can rename it, move its end date or change its
                  prices. Students who already registered keep the price they got; new prices apply to new registrations.
                </div>
              )}
              <CourseOfferEditor
                value={form}
                onChange={(next) => {
                  setForm(next);
                  if (Object.keys(errors).length) setErrors({});
                }}
                options={options}
                currencyCode={currency}
                errors={errors}
                idPrefix="manage-offer"
                runningLock={isRunningEdit}
              />
              {apiError && (
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300">
                  {apiError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" onClick={() => setMode("view")} disabled={isSaving}>
                  Cancel
                </Button>
                <Button onClick={handleSave} isLoading={isSaving}>
                  {mode === "create" ? "Create Offer" : "Save Changes"}
                </Button>
              </div>
            </>
          ) : (
            /* ── Overview ──────────────────────────────────────────── */
            <>
              {current ? (
                <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-gradient-to-br from-rose-50 via-white to-amber-50 dark:from-rose-950/30 dark:via-slate-900 dark:to-amber-950/20">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag className="w-4 h-4 text-rose-500" />
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {current.label || "Limited-time offer"}
                    </span>
                    <Badge variant="neutral" size="sm">
                      {current.offerType === "SEAT_LIMITED" ? `Seat limited · ${current.seatsTaken}/${current.seatLimit} taken` : "Early bird"}
                    </Badge>
                    {current.status === "FULL" ? (
                      <Badge variant="warning" size="sm">
                        All seats taken
                      </Badge>
                    ) : current.status === "RUNNING" ? (
                      <Badge variant="danger" size="sm" dot>
                        Running · ends in {timeUntil(current.endsAt)}
                      </Badge>
                    ) : (
                      <Badge variant="info" size="sm">
                        Scheduled · starts in {timeUntil(current.startsAt)}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {formatWhen(current.startsAt)} → {formatWhen(current.endsAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {current.enrollmentCount} registered at offer price
                    </span>
                    <span>{current.fullPaymentOnly ? "Full payment only" : "Also for installment plans"}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {current.prices.map((p) => (
                      <div
                        key={`${p.format}.${p.mode}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700"
                      >
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {optionLabel(p.format, p.mode)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {p.listPrice !== null && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatCurrency(p.listPrice, currency)}
                            </span>
                          )}
                          <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                            {formatCurrency(p.offerPrice, currency)}
                          </span>
                          {p.savingPercent !== null && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                              -{p.savingPercent}%
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 flex flex-wrap justify-end gap-2">
                    {current.status === "SCHEDULED" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setConfirm("delete")}
                      >
                        Delete
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
                      onClick={() => setConfirm("end")}
                    >
                      {current.status === "SCHEDULED" ? "Cancel Offer" : "End Now"}
                    </Button>
                    <Button size="sm" onClick={startEdit}>
                      Edit Offer
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center flex flex-col items-center gap-2">
                  <Tag className="w-6 h-6 text-slate-300" />
                  <span className="text-sm font-bold text-slate-800 dark:text-white">No offer running</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                    Add an early-bird or seat-limited offer to lower this course&apos;s prices. It is highlighted on
                    the CITECH website while it runs. You can also reuse a past offer below.
                  </span>
                  <Button
                    size="sm"
                    className="mt-1"
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                    onClick={startCreate}
                    disabled={options.length === 0}
                  >
                    Create Offer
                  </Button>
                  {options.length === 0 && (
                    <span className="text-[11px] text-slate-400">Set the course&apos;s prices first.</span>
                  )}
                </div>
              )}

              {history.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <History className="w-3.5 h-3.5" /> Past offers
                  </span>
                  {history.map((o) => (
                    <div
                      key={o.offerId}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[11px] text-slate-600 dark:text-slate-300"
                    >
                      <span className="font-semibold">
                        {o.label || "Limited-time offer"}
                        <span className="ml-1.5 font-normal text-slate-400">
                          {o.offerType === "SEAT_LIMITED" ? `${o.seatLimit} seats` : "early bird"}
                        </span>
                      </span>
                      <span>
                        {formatWhen(o.startsAt)} → {formatWhen(o.cancelledAt ?? o.endsAt)}
                        {o.cancelledAt && " (ended early)"}
                      </span>
                      <span>{o.enrollmentCount} registered</span>
                      {!current && (
                        <button
                          type="button"
                          onClick={() => startReuse(o)}
                          disabled={options.length === 0}
                          className="font-semibold text-brand-700 hover:underline disabled:opacity-50 dark:text-brand-300"
                        >
                          Reuse
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      <ConfirmationModal
        isOpen={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={handleConfirm}
        title={confirm === "delete" ? "Delete this scheduled offer?" : "End this offer now?"}
        message={
          confirm === "delete"
            ? "The offer has not started, so nobody has used it. It will be removed."
            : "New registrations will pay the main price from now on. Students who already started paying keep the offer price; those who have not paid yet move to the main price."
        }
        confirmText={confirm === "delete" ? "Delete Offer" : "End Offer"}
        variant="danger"
        isLoading={isSaving}
      />
    </>
  );
}
