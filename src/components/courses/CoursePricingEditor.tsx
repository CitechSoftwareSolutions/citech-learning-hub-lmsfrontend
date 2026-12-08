import React from "react";
import { Gift, MapPin, Monitor } from "lucide-react";
import { CourseFormat, DeliveryMode } from "../../types/course.types";
import { Input } from "../ui/Input";
import { formatCurrencyDecimal } from "../../utils/currency";
import { COURSE_FORMATS, COURSE_FORMAT_LABELS, DELIVERY_MODE_LABELS } from "../../utils/course";
import { CoursePricingState, DELIVERY_MODES, MAX_VENUE_LENGTH } from "./coursePricing";

interface CoursePricingEditorProps {
  value: CoursePricingState;
  onChange: (next: CoursePricingState) => void;
  currencyCode: string;
  /** Errors from validatePricing */
  errors?: Record<string, string>;
  /** Prefix for input ids, so two editors on one page never collide */
  idPrefix?: string;
  /** Extra guidance under the venue field, e.g. that editing it notifies students */
  venueNote?: string;
}

const FORMAT_DETAILS: Record<CourseFormat, { icon: React.ReactNode; hint: string }> = {
  ONLINE: { icon: <Monitor className="w-4 h-4" />, hint: "Live online classes and LMS access." },
  PHYSICAL: { icon: <MapPin className="w-4 h-4" />, hint: "In-person classes at a venue." },
};

const cardBase = "p-3 rounded-lg border text-left transition-all";
const cardOn =
  "border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-brand-950 dark:text-brand-200 ring-1 ring-brand-600";
const cardOff =
  "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300";

export function CoursePricingEditor({
  value,
  onChange,
  currencyCode,
  errors = {},
  idPrefix = "pricing",
  venueNote,
}: CoursePricingEditorProps) {
  function setIsFree(isFree: boolean) {
    onChange({ ...value, isFree });
  }

  function setFormatEnabled(format: CourseFormat, enabled: boolean) {
    onChange({ ...value, formats: { ...value.formats, [format]: { ...value.formats[format], enabled } } });
  }

  function setMode(format: CourseFormat, mode: DeliveryMode, patch: Partial<{ enabled: boolean; price: string }>) {
    const formatState = value.formats[format];
    onChange({
      ...value,
      formats: {
        ...value.formats,
        [format]: { ...formatState, [mode]: { ...formatState[mode], ...patch } },
      },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Paid or free */}
      <div className="flex flex-col gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">Course Access</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button type="button" onClick={() => setIsFree(false)} className={`${cardBase} ${!value.isFree ? cardOn : cardOff}`}>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">Paid Course</span>
              {!value.isFree && (
                <span className="text-[10px] font-semibold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">Selected</span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
              Priced per format (Online / Physical) and per mode (Individual / Group).
            </div>
          </button>
          <button type="button" onClick={() => setIsFree(true)} className={`${cardBase} ${value.isFree ? cardOn : cardOff}`}>
            <div className="flex items-center gap-2">
              <Gift className="w-3.5 h-3.5" />
              <span className="text-xs font-bold">Free Course</span>
              {value.isFree && (
                <span className="text-[10px] font-semibold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">Selected</span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
              No fees. Anyone can open it from the public link, without logging in.
            </div>
          </button>
        </div>
      </div>

      {value.isFree ? (
        <div className="p-3.5 rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/60 dark:bg-brand-950/30 text-[11px] text-brand-900 dark:text-brand-200 leading-relaxed">
          <span className="font-bold block text-xs mb-0.5">No pricing needed</span>
          Free courses have no Individual/Group prices and no payment plans. Once the course is{" "}
          <strong>Active</strong>, it appears on the public free-courses page, and you can send all students a
          notification with a copyable message and link to share with others.
        </div>
      ) : (
        <div className="flex flex-col gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
          <span className="text-xs font-semibold text-slate-900 dark:text-white">Course Formats &amp; Pricing</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Offer the course Online, Physical, or both at once. Each format has its own Individual and Group prices;
            enable one or both modes per format.
          </span>

          {errors.formats && <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.formats}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            {COURSE_FORMATS.map((format) => {
              const formatState = value.formats[format];
              return (
                <div
                  key={format}
                  className={`p-3 rounded-lg border transition-all ${
                    formatState.enabled
                      ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/30"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 opacity-70"
                  }`}
                >
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formatState.enabled}
                      onChange={(e) => setFormatEnabled(format, e.target.checked)}
                      className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                    />
                    <span className="flex flex-col">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                        {FORMAT_DETAILS[format].icon}
                        {COURSE_FORMAT_LABELS[format]} Course
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">{FORMAT_DETAILS[format].hint}</span>
                    </span>
                  </label>

                  {formatState.enabled && (
                    <div className="flex flex-col gap-2.5 mt-3 pt-3 border-t border-brand-200/70 dark:border-brand-900/60">
                      {format === "PHYSICAL" && (
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor={`${idPrefix}-physical-venue`}
                            className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            Venue <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            id={`${idPrefix}-physical-venue`}
                            rows={2}
                            maxLength={MAX_VENUE_LENGTH}
                            placeholder={"e.g. Lecture Hall 2, CITECH Learning Hub\n12 Main Street, Colombo 07"}
                            value={value.physicalVenue}
                            onChange={(e) => onChange({ ...value, physicalVenue: e.target.value })}
                            className={`w-full text-xs rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 ${
                              errors["PHYSICAL.venue"] ? "border-rose-400" : "border-slate-300 dark:border-slate-700"
                            }`}
                          />
                          {errors["PHYSICAL.venue"] ? (
                            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                              {errors["PHYSICAL.venue"]}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              {venueNote || "Where the in-person classes are held. Shown to enrolled students."}
                            </span>
                          )}
                        </div>
                      )}
                      {errors[format] && (
                        <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{errors[format]}</div>
                      )}
                      {DELIVERY_MODES.map((mode) => {
                        const modeState = formatState[mode];
                        const inputId = `${idPrefix}-${format}-${mode}`.toLowerCase();
                        return (
                          <div key={mode} className="flex flex-col gap-1.5">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={modeState.enabled}
                                onChange={(e) => setMode(format, mode, { enabled: e.target.checked })}
                                className="rounded text-brand-600 focus:ring-brand-500 w-3.5 h-3.5"
                              />
                              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                {DELIVERY_MODE_LABELS[mode]}
                              </span>
                            </label>
                            {modeState.enabled && (
                              <Input
                                id={inputId}
                                label={`${COURSE_FORMAT_LABELS[format]} ${mode === "INDIVIDUAL" ? "Individual" : "Group"} Price (${currencyCode})`}
                                type="text"
                                inputMode="decimal"
                                required
                                placeholder={mode === "INDIVIDUAL" ? "650.00" : "450.00"}
                                value={modeState.price}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === "" || /^\d*\.?\d*$/.test(val)) {
                                    setMode(format, mode, { price: val });
                                  }
                                }}
                                onBlur={() => {
                                  if (modeState.price !== "") {
                                    setMode(format, mode, { price: formatCurrencyDecimal(modeState.price) });
                                  }
                                }}
                                error={errors[`${format}.${mode}`]}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
