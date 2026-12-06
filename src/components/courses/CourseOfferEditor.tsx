import React from "react";
import { CalendarClock, Lock, Tag, Timer, Users, Zap } from "lucide-react";
import { Input } from "../ui/Input";
import { formatCurrency, formatCurrencyDecimal } from "../../utils/currency";
import {
  CourseOfferFormState,
  OFFER_LABEL_MAX,
  OfferableOption,
  fromDateTimeLocal,
  offerKey,
  optionLabel,
  savingPercent,
  toDateTimeLocal,
} from "./courseOffer";

interface CourseOfferEditorProps {
  value: CourseOfferFormState;
  onChange: (next: CourseOfferFormState) => void;
  /** The course's priced options and their main prices */
  options: OfferableOption[];
  currencyCode: string;
  /** Errors from validateOffer */
  errors?: Record<string, string>;
  /** Prefix for input ids, so two editors on one page never collide */
  idPrefix?: string;
  /** A running offer: its start is fixed; label, end and prices can change */
  runningLock?: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const QUICK_LENGTHS = [
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
];

const toggleBase = "flex-1 px-3 py-2 rounded-lg border text-xs font-semibold transition-all";
const toggleOn = "border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 ring-1 ring-amber-500";
const toggleOff =
  "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600";

export function CourseOfferEditor({
  value,
  onChange,
  options,
  currencyCode,
  errors = {},
  idPrefix = "offer",
  runningLock = false,
}: CourseOfferEditorProps) {
  function setPrice(key: string, patch: Partial<{ enabled: boolean; price: string }>) {
    onChange({ ...value, prices: { ...value.prices, [key]: { ...value.prices[key], ...patch } } });
  }

  /** Set the end a fixed length after the start (or after now) */
  function setLength(days: number) {
    const startIso = value.startMode === "LATER" ? fromDateTimeLocal(value.startsAt) : null;
    const start = startIso ? new Date(startIso) : new Date();
    onChange({ ...value, endsAt: toDateTimeLocal(new Date(start.getTime() + days * DAY_MS)) });
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Category */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Offer type</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, offerType: "EARLY_BIRD", label: value.label === "Limited Seats" || !value.label ? "Early Bird" : value.label })}
            className={`${toggleBase} ${value.offerType === "EARLY_BIRD" ? toggleOn : toggleOff}`}
          >
            <Timer className="w-3.5 h-3.5 inline mr-1" />
            Early bird
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, offerType: "SEAT_LIMITED", label: value.label === "Early Bird" || !value.label ? "Limited Seats" : value.label })}
            className={`${toggleBase} ${value.offerType === "SEAT_LIMITED" ? toggleOn : toggleOff}`}
          >
            <Users className="w-3.5 h-3.5 inline mr-1" />
            Seat limited
          </button>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {value.offerType === "EARLY_BIRD"
            ? "The offer price applies until the end date."
            : "The offer price applies to the first students who pay, until the seats are taken or the end date passes."}
        </span>
        {value.offerType === "SEAT_LIMITED" && (
          <Input
            id={`${idPrefix}-seats`}
            label="Seats"
            type="text"
            inputMode="numeric"
            value={value.seatLimit}
            onChange={(e) => /^\d*$/.test(e.target.value) && onChange({ ...value, seatLimit: e.target.value })}
            error={errors.seatLimit}
            helperText="A seat is taken when a student pays at the offer price."
          />
        )}
        <label className="mt-1 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={value.fullPaymentOnly}
            onChange={(e) => onChange({ ...value, fullPaymentOnly: e.target.checked })}
            className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
          />
          Only for students who pay the full fee at once (installment plans pay the main price)
        </label>
      </div>

      <Input
        id={`${idPrefix}-label`}
        label="Offer name (optional)"
        placeholder="e.g. Early Bird"
        maxLength={OFFER_LABEL_MAX}
        value={value.label}
        onChange={(e) => onChange({ ...value, label: e.target.value })}
        error={errors.label}
        helperText="Shown on the website next to the offer price."
      />

      {/* Start */}
      {!runningLock && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Starts</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...value, startMode: "NOW" })}
              className={`${toggleBase} ${value.startMode === "NOW" ? toggleOn : toggleOff}`}
            >
              <Zap className="w-3.5 h-3.5 inline mr-1" />
              Start now
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...value, startMode: "LATER" })}
              className={`${toggleBase} ${value.startMode === "LATER" ? toggleOn : toggleOff}`}
            >
              <CalendarClock className="w-3.5 h-3.5 inline mr-1" />
              Schedule
            </button>
          </div>
          {value.startMode === "LATER" && (
            <Input
              id={`${idPrefix}-starts`}
              type="datetime-local"
              aria-label="Offer start"
              value={value.startsAt}
              min={toDateTimeLocal(new Date())}
              onChange={(e) => onChange({ ...value, startsAt: e.target.value })}
              error={errors.startsAt}
            />
          )}
        </div>
      )}

      {/* End */}
      <div className="flex flex-col gap-1.5">
        <Input
          id={`${idPrefix}-ends`}
          type="datetime-local"
          label="Ends"
          required
          value={value.endsAt}
          min={toDateTimeLocal(new Date())}
          onChange={(e) => onChange({ ...value, endsAt: e.target.value })}
          error={errors.endsAt}
          helperText="Students must start paying before this moment to keep the offer price."
        />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_LENGTHS.map((q) => (
            <button
              key={q.days}
              type="button"
              onClick={() => setLength(q.days)}
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Prices */}
      <div className="flex flex-col gap-2 p-3 bg-amber-50/40 dark:bg-amber-950/10 border border-amber-200/80 dark:border-amber-900/50 rounded-xl">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
          <Tag className="w-3.5 h-3.5 text-amber-600" />
          Offer prices
          {runningLock && (
            <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              <Lock className="w-3 h-3" /> New prices apply to new registrations
            </span>
          )}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Each price must be lower than the main price. Formats you leave unticked keep their main price.
        </span>
        {errors.prices && <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.prices}</div>}

        {options.length === 0 ? (
          <div className="text-[11px] text-slate-500 dark:text-slate-400 italic">
            Set the course&apos;s prices first; an offer discounts them.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
            {options.map((o) => {
              const key = offerKey(o.format, o.mode);
              const entry = value.prices[key] ?? { enabled: false, price: "" };
              const saving = entry.price ? savingPercent(Number(entry.price), o.price) : null;
              return (
                <div
                  key={key}
                  className={`p-3 rounded-lg border transition-all ${
                    entry.enabled
                      ? "border-amber-400 bg-white dark:bg-slate-900"
                      : "border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-800 opacity-70"
                  }`}
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={entry.enabled}
                      onChange={(e) => setPrice(key, { enabled: e.target.checked })}
                      className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{optionLabel(o.format, o.mode)}</span>
                    <span className="ml-auto text-[11px] text-slate-400 line-through">{formatCurrency(o.price, currencyCode)}</span>
                  </label>
                  {entry.enabled && (
                    <div className="mt-2 flex items-start gap-2">
                      <div className="flex-1">
                        <Input
                          id={`${idPrefix}-${key}`.toLowerCase().replace(".", "-")}
                          aria-label={`${optionLabel(o.format, o.mode)} offer price (${currencyCode})`}
                          type="text"
                          inputMode="decimal"
                          placeholder={(o.price * 0.8).toFixed(2)}
                          value={entry.price}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "" || /^\d*\.?\d*$/.test(val)) setPrice(key, { price: val });
                          }}
                          onBlur={() => {
                            if (entry.price !== "") setPrice(key, { price: formatCurrencyDecimal(entry.price) });
                          }}
                          error={errors[key]}
                        />
                      </div>
                      {saving !== null && (
                        <span className="mt-2 shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                          -{saving}%
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
