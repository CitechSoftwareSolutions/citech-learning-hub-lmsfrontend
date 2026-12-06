import { apiRequest } from "./api";

interface Envelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type PayType = "HOURLY" | "REVENUE_SHARE";
/** Amounts by currency code, e.g. { LKR: 3500 } */
export type Money = Record<string, number>;

export interface PayRate {
  rateId: number;
  payType: PayType;
  hourlyRate: number | null;
  revenuePercent: number | null;
  currencyCode: string;
  /** null = applies from the beginning */
  effectiveFrom: string | null;
  note?: string | null;
  createdAt: string;
}

export interface HourlyClass {
  sessionId: number;
  batchId: number;
  batchName: string | null;
  courseName: string | null;
  sessionNumber: number;
  title: string | null;
  startAt: string;
  hours: number;
  endAt: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  hourlyRate: number;
  amount: number;
  currencyCode: string;
  reason: "CHOSEN" | "STARTED" | "HOSTED" | "ONLY_LECTURER";
}

export interface RevenueShareBatch {
  batchId: number;
  batchName: string | null;
  courseName: string | null;
  currencyCode: string;
  collected: number;
  payments: number;
  percents: number[];
  amount: number;
}

export interface Payout {
  payoutId: number;
  amount: number;
  currencyCode: string;
  paidOn: string;
  method: string | null;
  reference: string | null;
  note?: string | null;
}

export interface Statement {
  instructorId: number;
  fullName: string;
  email: string;
  status: string;
  currentRate: PayRate | null;
  hasFutureRate: boolean;
  hours: number;
  hourly: HourlyClass[];
  revenueShare: RevenueShareBatch[];
  earned: Money;
  paidOut: Money;
  earnedAllTime: Money;
  paidAllTime: Money;
  balance: Money;
  missingRate: { classes: number; payments: number };
  rates: PayRate[];
  payouts: Payout[];
}

export interface UnassignedClass {
  sessionId: number;
  batchId: number;
  batchName: string | null;
  courseName: string | null;
  sessionNumber: number;
  title: string | null;
  startAt: string;
  hours: number;
}

export interface ClassMissingTimes {
  sessionId: number;
  batchId: number;
  batchName: string | null;
  courseName: string | null;
  sessionNumber: number;
  title: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  actualStartAt: string | null;
  actualEndAt: string | null;
  problem: "NOT_STARTED" | "NOT_ENDED";
}

export interface PaySummary {
  lecturers: {
    instructorId: number;
    fullName: string;
    email: string;
    status: string;
    currentRate: PayRate | null;
    hours: number;
    classes: number;
    earned: Money;
    paidOut: Money;
    balance: Money;
    missingRate: { classes: number; payments: number };
  }[];
  totals: { earned: Money; paidOut: Money; balance: Money };
  unassignedClasses: UnassignedClass[];
  classesMissingTimes: ClassMissingTimes[];
}

export interface Period {
  from?: string;
  to?: string;
}

const qs = (p: Period) => {
  const q = new URLSearchParams();
  if (p.from) q.set("from", p.from);
  if (p.to) q.set("to", p.to);
  const s = q.toString();
  return s ? `?${s}` : "";
};

const BASE = "/api/admin/lecturer-pay";

export async function getPaySummary(period: Period): Promise<PaySummary> {
  return (await apiRequest<Envelope<PaySummary>>(`${BASE}/summary${qs(period)}`)).data;
}

export async function getLecturerStatement(instructorId: number, period: Period): Promise<Statement> {
  return (await apiRequest<Envelope<Statement>>(`${BASE}/lecturers/${instructorId}${qs(period)}`)).data;
}

export async function getMyEarnings(period: Period): Promise<Statement> {
  return (await apiRequest<Envelope<Statement>>(`/api/lecturer/earnings${qs(period)}`)).data;
}

export async function addPayRate(
  instructorId: number,
  input: { payType: PayType; hourlyRate?: number; revenuePercent?: number; effectiveFrom?: string; note?: string }
): Promise<PayRate> {
  return (await apiRequest<Envelope<PayRate>>(`${BASE}/lecturers/${instructorId}/rates`, { method: "POST", body: JSON.stringify(input) })).data;
}

export async function deletePayRate(rateId: number): Promise<void> {
  await apiRequest(`${BASE}/rates/${rateId}`, { method: "DELETE" });
}

export async function addPayout(
  instructorId: number,
  input: { amount: number; paidOn?: string; method?: string; reference?: string; note?: string }
): Promise<void> {
  await apiRequest(`${BASE}/lecturers/${instructorId}/payouts`, { method: "POST", body: JSON.stringify(input) });
}

export async function deletePayout(payoutId: number): Promise<void> {
  await apiRequest(`${BASE}/payouts/${payoutId}`, { method: "DELETE" });
}

export async function setClassLecturer(sessionId: number, instructorId: number | null): Promise<void> {
  await apiRequest(`${BASE}/classes/${sessionId}/lecturer`, { method: "PATCH", body: JSON.stringify({ instructorId }) });
}

/** Record or correct when a class really started and ended (both null clears them) */
export async function setClassTimes(sessionId: number, times: { actualStartAt: string | null; actualEndAt: string | null }): Promise<void> {
  await apiRequest(`${BASE}/classes/${sessionId}/times`, { method: "PATCH", body: JSON.stringify(times) });
}

// ── Display helpers ─────────────────────────────────────────────────────────

export function formatMoney(money: Money | undefined, fallbackCurrency = "LKR"): string {
  const entries = Object.entries(money || {}).filter(([, v]) => v !== 0);
  if (entries.length === 0) return `${fallbackCurrency} 0.00`;
  return entries
    .map(([c, v]) => `${c} ${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
    .join(" + ");
}

export function formatAmount(amount: number, currency: string): string {
  return formatMoney({ [currency]: amount }, currency);
}

export function describeRate(rate: PayRate | null): string {
  if (!rate) return "Pay not set";
  return rate.payType === "HOURLY"
    ? `${formatAmount(rate.hourlyRate || 0, rate.currencyCode)} per hour`
    : `${rate.revenuePercent}% of batch revenue`;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export type PeriodKey = "this-month" | "last-month" | "this-year" | "all" | "custom";

export function periodFor(key: PeriodKey, now = new Date()): Period {
  if (key === "this-month") return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
  if (key === "last-month") return { from: ymd(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: ymd(new Date(now.getFullYear(), now.getMonth(), 0)) };
  if (key === "this-year") return { from: ymd(new Date(now.getFullYear(), 0, 1)), to: ymd(new Date(now.getFullYear(), 11, 31)) };
  return {};
}
