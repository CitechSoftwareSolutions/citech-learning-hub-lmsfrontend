import { Course, CourseFormat, DeliveryMode, DeliveryOptionInput } from "../../types/course.types";
import { COURSE_FORMATS, COURSE_FORMAT_LABELS, deliveryOptionFormat } from "../../utils/course";
import { formatCurrencyDecimal } from "../../utils/currency";

/**
 * Form state for a course's pricing: free or paid, and for a paid course which
 * formats (Online / Physical) it runs in, each with its own Individual and Group
 * prices. Any combination is allowed as long as something is priced.
 */
export interface ModePriceState {
  enabled: boolean;
  price: string;
}

export interface FormatPricingState {
  enabled: boolean;
  INDIVIDUAL: ModePriceState;
  GROUP: ModePriceState;
}

export interface CoursePricingState {
  isFree: boolean;
  formats: Record<CourseFormat, FormatPricingState>;
  /** Venue of the physical classes; used only while the Physical format is on */
  physicalVenue: string;
}

export const MAX_VENUE_LENGTH = 500;

export const DELIVERY_MODES: DeliveryMode[] = ["INDIVIDUAL", "GROUP"];

function emptyFormat(enabled: boolean): FormatPricingState {
  return {
    enabled,
    INDIVIDUAL: { enabled: true, price: "00.00" },
    GROUP: { enabled: true, price: "00.00" },
  };
}

/** New course: paid, online only, both modes on (the previous default) */
export function defaultPricingState(): CoursePricingState {
  return {
    isFree: false,
    formats: { ONLINE: emptyFormat(true), PHYSICAL: emptyFormat(false) },
    physicalVenue: "",
  };
}

/** Rebuild the form state from a saved course */
export function pricingStateFromCourse(course: Course): CoursePricingState {
  const state = defaultPricingState();
  state.isFree = Boolean(course.isFree);
  state.physicalVenue = course.physicalVenue ?? "";
  const options = course.deliveryOptions ?? [];

  if (options.length === 0) {
    // Legacy course without delivery options: online, both modes at the base price
    if (!state.isFree && course.price !== undefined) {
      const base = formatCurrencyDecimal(course.price);
      state.formats.ONLINE.INDIVIDUAL.price = base;
      state.formats.ONLINE.GROUP.price = base;
    }
    return state;
  }

  for (const format of COURSE_FORMATS) {
    const ofFormat = options.filter((o) => deliveryOptionFormat(o) === format);
    if (ofFormat.length === 0) {
      state.formats[format] = emptyFormat(false);
      continue;
    }
    const formatState = emptyFormat(true);
    for (const mode of DELIVERY_MODES) {
      const opt = ofFormat.find((o) => o.mode === mode);
      formatState[mode] = opt
        ? { enabled: true, price: formatCurrencyDecimal(opt.price) }
        : { enabled: false, price: "00.00" };
    }
    state.formats[format] = formatState;
  }
  return state;
}

/**
 * Validation errors keyed "formats", "<FORMAT>" or "<FORMAT>.<MODE>".
 * A free course is always valid: it carries no prices.
 */
export function validatePricing(state: CoursePricingState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (state.isFree) return errors;

  const enabledFormats = COURSE_FORMATS.filter((f) => state.formats[f].enabled);
  if (enabledFormats.length === 0) {
    errors.formats = "Select at least one course format (Online or Physical).";
    return errors;
  }

  for (const format of enabledFormats) {
    const formatState = state.formats[format];
    const enabledModes = DELIVERY_MODES.filter((m) => formatState[m].enabled);
    if (enabledModes.length === 0) {
      errors[format] = `Select Individual, Group or both for the ${COURSE_FORMAT_LABELS[format]} format.`;
      continue;
    }
    if (format === "PHYSICAL") {
      const venue = state.physicalVenue.trim();
      if (!venue) {
        errors["PHYSICAL.venue"] = "Venue is required for a physical course.";
      } else if (venue.length > MAX_VENUE_LENGTH) {
        errors["PHYSICAL.venue"] = `Venue must be ${MAX_VENUE_LENGTH} characters or fewer.`;
      }
    }
    for (const mode of enabledModes) {
      const raw = formatState[mode].price;
      if (raw === "" || isNaN(Number(raw))) {
        errors[`${format}.${mode}`] = "Price is required.";
      } else if (Number(raw) < 0) {
        errors[`${format}.${mode}`] = "Price cannot be negative.";
      }
    }
  }
  return errors;
}

/** The delivery options to send to the API (none for a free course) */
export function buildDeliveryOptions(state: CoursePricingState): DeliveryOptionInput[] {
  if (state.isFree) return [];
  const options: DeliveryOptionInput[] = [];
  for (const format of COURSE_FORMATS) {
    const formatState = state.formats[format];
    if (!formatState.enabled) continue;
    for (const mode of DELIVERY_MODES) {
      if (formatState[mode].enabled) {
        options.push({ format, mode, price: Number(formatState[mode].price) });
      }
    }
  }
  return options;
}

/** The venue to send to the API: null unless the course is paid and offered physically */
export function buildPhysicalVenue(state: CoursePricingState): string | null {
  if (state.isFree || !state.formats.PHYSICAL.enabled) return null;
  const venue = state.physicalVenue.trim();
  return venue.length > 0 ? venue : null;
}

/**
 * The single legacy price, chosen the same way the backend does: online group,
 * else any group, else the first option. Free courses are 0.
 */
export function legacyPrice(state: CoursePricingState): number {
  const options = buildDeliveryOptions(state);
  if (options.length === 0) return 0;
  const onlineGroup = options.find((o) => o.format === "ONLINE" && o.mode === "GROUP");
  if (onlineGroup) return onlineGroup.price;
  const anyGroup = options.find((o) => o.mode === "GROUP");
  return anyGroup ? anyGroup.price : options[0].price;
}
