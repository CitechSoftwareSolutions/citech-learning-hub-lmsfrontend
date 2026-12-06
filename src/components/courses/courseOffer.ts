import {
  Course,
  CourseFormat,
  CourseOfferInput,
  CourseOfferRow,
  DeliveryMode,
  OfferStatus,
  OfferType,
} from "../../types/course.types";
import { COURSE_FORMAT_LABELS } from "../../utils/course";

/**
 * Form state and rules for a limited-time offer: an end date (and optionally a later start),
 * an optional public label, and an offer price for any of the course's format x mode options.
 * The same rules are enforced by the API; checking here only gives the admin faster feedback.
 */

export interface OfferPriceState {
  enabled: boolean;
  price: string;
}

export interface CourseOfferFormState {
  label: string;
  offerType: OfferType;
  /** Text input for a seat-limited offer */
  seatLimit: string;
  fullPaymentOnly: boolean;
  /** NOW: starts when saved; LATER: starts at startsAt */
  startMode: "NOW" | "LATER";
  /** datetime-local values (the admin's local time) */
  startsAt: string;
  endsAt: string;
  /** Keyed by offerKey(format, mode) */
  prices: Record<string, OfferPriceState>;
}

/** A course option the offer can discount, with its main price */
export interface OfferableOption {
  format: CourseFormat;
  mode: DeliveryMode;
  price: number;
}

export const OFFER_LABEL_MAX = 60;
export const MAX_OFFER_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONEY = /^\d+(\.\d{1,2})?$/;

export const offerKey = (format: CourseFormat, mode: DeliveryMode) => `${format}.${mode}`;

export const optionLabel = (format: CourseFormat, mode: DeliveryMode) =>
  `${COURSE_FORMAT_LABELS[format]} ${mode === "INDIVIDUAL" ? "Individual" : "Group"}`;

/** "2026-10-13T14:30" in the browser's local time */
export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

/** A datetime-local value (local time) as an ISO instant, or null when empty / invalid */
export function fromDateTimeLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** The options an offer can cover: the course's priced options */
export function offerableOptions(options: Array<{ format?: CourseFormat; mode: DeliveryMode; price: number | string; isActive?: boolean }>): OfferableOption[] {
  return options
    .filter((o) => o.isActive !== false && Number(o.price) > 0)
    .map((o) => ({ format: o.format ?? "ONLINE", mode: o.mode, price: Number(o.price) }));
}

/** New offer: starts now, runs for a week, every option ticked with an empty price */
export function defaultOfferState(options: OfferableOption[], now: Date = new Date()): CourseOfferFormState {
  const prices: Record<string, OfferPriceState> = {};
  for (const o of options) prices[offerKey(o.format, o.mode)] = { enabled: true, price: "" };
  return {
    label: "Early Bird",
    offerType: "EARLY_BIRD",
    seatLimit: "10",
    fullPaymentOnly: true,
    startMode: "NOW",
    startsAt: toDateTimeLocal(new Date(now.getTime() + DAY_MS)),
    endsAt: toDateTimeLocal(new Date(now.getTime() + 7 * DAY_MS)),
    prices,
  };
}

/** Keep the price entries in step with the course's options (e.g. after the admin edits pricing) */
export function syncOfferPrices(state: CourseOfferFormState, options: OfferableOption[]): CourseOfferFormState {
  const prices: Record<string, OfferPriceState> = {};
  for (const o of options) {
    const key = offerKey(o.format, o.mode);
    prices[key] = state.prices[key] ?? { enabled: true, price: "" };
  }
  return { ...state, prices };
}

/** Rebuild the form from a saved offer */
export function offerStateFromOffer(
  offer: {
    label: string | null;
    startsAt: string;
    endsAt: string;
    offerType?: OfferType;
    seatLimit?: number | null;
    fullPaymentOnly?: boolean;
    prices: Array<{ format: CourseFormat; mode: DeliveryMode; offerPrice: number | string }>;
  },
  options: OfferableOption[]
): CourseOfferFormState {
  const prices: Record<string, OfferPriceState> = {};
  for (const o of options) {
    const saved = offer.prices.find((p) => p.format === o.format && p.mode === o.mode);
    prices[offerKey(o.format, o.mode)] = saved
      ? { enabled: true, price: Number(saved.offerPrice).toFixed(2) }
      : { enabled: false, price: "" };
  }
  const startsInFuture = new Date(offer.startsAt).getTime() > Date.now();
  return {
    label: offer.label ?? "",
    offerType: offer.offerType ?? "EARLY_BIRD",
    seatLimit: offer.seatLimit ? String(offer.seatLimit) : "10",
    fullPaymentOnly: offer.fullPaymentOnly !== false,
    startMode: startsInFuture ? "LATER" : "NOW",
    startsAt: toDateTimeLocal(new Date(offer.startsAt)),
    endsAt: toDateTimeLocal(new Date(offer.endsAt)),
    prices,
  };
}

/**
 * Validation errors keyed "label", "startsAt", "endsAt", "prices" or "<FORMAT>.<MODE>".
 * With `onlyEndAndLabel` (a running offer) the start is not checked; it cannot change.
 */
export function validateOffer(
  state: CourseOfferFormState,
  options: OfferableOption[],
  { onlyEndAndLabel = false, now = new Date() }: { onlyEndAndLabel?: boolean; now?: Date } = {}
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (state.label.trim().length > OFFER_LABEL_MAX) {
    errors.label = `Label must be ${OFFER_LABEL_MAX} characters or fewer.`;
  }

  const start = !onlyEndAndLabel && state.startMode === "LATER" ? fromDateTimeLocal(state.startsAt) : now.toISOString();
  if (!start) errors.startsAt = "Choose when the offer starts.";

  const end = fromDateTimeLocal(state.endsAt);
  if (!end) {
    errors.endsAt = "Choose when the offer ends.";
  } else if (new Date(end) <= now) {
    errors.endsAt = "The end must be in the future.";
  } else if (start && new Date(end) <= new Date(start)) {
    errors.endsAt = "The offer must end after it starts.";
  } else if (start && new Date(end).getTime() - new Date(start).getTime() > MAX_OFFER_DAYS * DAY_MS) {
    errors.endsAt = `An offer can run for at most ${MAX_OFFER_DAYS} days.`;
  }

  if (state.offerType === "SEAT_LIMITED") {
    const seats = Number(state.seatLimit);
    if (!Number.isInteger(seats) || seats < 1 || seats > 10000) errors.seatLimit = "Enter how many seats (1 to 10,000).";
  }

  const enabled = options.filter((o) => state.prices[offerKey(o.format, o.mode)]?.enabled);
  if (enabled.length === 0) {
    errors.prices = "Give at least one format an offer price.";
  }
  for (const o of enabled) {
    const key = offerKey(o.format, o.mode);
    const raw = state.prices[key].price.trim();
    if (!MONEY.test(raw) || Number(raw) <= 0) {
      errors[key] = "Enter an offer price above 0.";
    } else if (Number(raw) >= o.price) {
      errors[key] = `Must be lower than the main price (${o.price.toFixed(2)}).`;
    }
  }
  return errors;
}

/** The offer to send to the API */
export function buildOfferInput(state: CourseOfferFormState, options: OfferableOption[]): CourseOfferInput {
  const startsAt = state.startMode === "LATER" ? fromDateTimeLocal(state.startsAt) : null;
  return {
    label: state.label.trim() || null,
    offerType: state.offerType,
    seatLimit: state.offerType === "SEAT_LIMITED" ? Number(state.seatLimit) : null,
    fullPaymentOnly: state.fullPaymentOnly,
    ...(startsAt ? { startsAt } : {}),
    endsAt: fromDateTimeLocal(state.endsAt) as string,
    prices: options
      .filter((o) => state.prices[offerKey(o.format, o.mode)]?.enabled)
      .map((o) => ({ format: o.format, mode: o.mode, offerPrice: Number(state.prices[offerKey(o.format, o.mode)].price) })),
  };
}

/** Saving in percent, e.g. 20 for 80 of 100 */
export function savingPercent(offerPrice: number, mainPrice: number): number | null {
  if (!(mainPrice > 0) || !(offerPrice > 0) || offerPrice >= mainPrice) return null;
  return Math.round((1 - offerPrice / mainPrice) * 100);
}

// ── Status of an offer embedded in a course row ────────────────────────────

/** Status of a raw offer row, worked out the same way as the server */
export function offerRowStatus(offer: Pick<CourseOfferRow, "startsAt" | "endsAt" | "cancelledAt">, now: Date = new Date()): OfferStatus {
  if (offer.cancelledAt) return "ENDED";
  if (now < new Date(offer.startsAt)) return "SCHEDULED";
  if (now < new Date(offer.endsAt)) return "RUNNING";
  return "ENDED";
}

/** The course's running or upcoming offer, if any */
export function currentCourseOffer(course: Pick<Course, "offers">, now: Date = new Date()): (CourseOfferRow & { status: OfferStatus }) | null {
  const offer = course.offers?.[0];
  if (!offer) return null;
  const status = offerRowStatus(offer, now);
  return status === "ENDED" ? null : { ...offer, status };
}

/** "3d 4h", "5h 20m", "12m" until the given moment */
export function timeUntil(iso: string, now: Date = new Date()): string {
  const ms = new Date(iso).getTime() - now.getTime();
  if (ms <= 0) return "now";
  const minutes = Math.floor(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}
