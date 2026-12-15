import { apiRequest } from "./api";

/** Bundle offers: two or more courses bought together for less (Admin → Bundle Offers) */

export type BundleDiscountType = "AMOUNT" | "PERCENT";
export type BundleStatus = "SCHEDULED" | "RUNNING" | "ENDED";

export interface BundleDiscount {
  discountType: BundleDiscountType;
  discountValue: number;
  startsAt: string;
  endsAt: string;
  /** The end date, or earlier when the bundle was ended */
  effectiveEnd: string;
  status: BundleStatus;
}

export interface BundleOptionPrice {
  feeKey: string;
  label: string;
  listTotal: number | null;
  fullTotal: number | null;
  installmentTotal: number | null;
}

export interface Bundle {
  bundleId: number;
  title: string;
  description: string | null;
  status: BundleStatus;
  cancelledAt: string | null;
  currencyCode: string;
  /** choiceGroup: courses sharing one are alternatives (the student picks one) */
  courses: { courseId: number; courseName: string; status: string; choiceGroup?: string | null }[];
  full: BundleDiscount | null;
  installment: BundleDiscount | null;
  /** Installment plans every course allows */
  plans: ("TWO_INSTALLMENTS" | "MONTHLY")[];
  options: BundleOptionPrice[];
  registrationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BundleDiscountInput {
  discountType: BundleDiscountType;
  discountValue: number;
  startsAt: string;
  endsAt: string;
}

export interface BundleInput {
  title: string;
  description?: string | null;
  courseIds: number[];
  /** Course id -> choice group name (null = always included) */
  choiceGroups?: Record<number, string | null>;
  full: BundleDiscountInput | null;
  installment: BundleDiscountInput | null;
}

interface Envelope<T> {
  success: boolean;
  data: T;
}

export async function getBundles(): Promise<Bundle[]> {
  return (await apiRequest<Envelope<Bundle[]>>("/api/admin/bundles")).data || [];
}

export async function createBundle(input: BundleInput): Promise<Bundle> {
  return (await apiRequest<Envelope<Bundle>>("/api/admin/bundles", { method: "POST", body: JSON.stringify(input) })).data;
}

export async function updateBundle(bundleId: number, input: BundleInput): Promise<Bundle> {
  return (
    await apiRequest<Envelope<Bundle>>(`/api/admin/bundles/${bundleId}`, { method: "PUT", body: JSON.stringify(input) })
  ).data;
}

export async function endBundle(bundleId: number): Promise<Bundle> {
  return (await apiRequest<Envelope<Bundle>>(`/api/admin/bundles/${bundleId}/end`, { method: "POST" })).data;
}

export async function deleteBundle(bundleId: number): Promise<void> {
  await apiRequest<Envelope<{ bundleId: number }>>(`/api/admin/bundles/${bundleId}`, { method: "DELETE" });
}
