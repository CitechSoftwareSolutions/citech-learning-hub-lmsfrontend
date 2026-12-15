"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Package, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { getCourses } from "@/services/course.service";
import type { Course } from "@/types/course.types";
import {
  createBundle,
  deleteBundle,
  endBundle,
  getBundles,
  updateBundle,
  type Bundle,
  type BundleDiscount,
  type BundleDiscountInput,
  type BundleDiscountType,
  type BundleInput,
  type BundleStatus,
} from "@/services/bundle.service";
import { formatCurrency } from "@/utils/currency";
import { fromDateTimeLocal, toDateTimeLocal } from "@/components/courses/courseOffer";

const STATUS_BADGE: Record<BundleStatus, { label: string; variant: "success" | "info" | "neutral" }> = {
  RUNNING: { label: "Running", variant: "success" },
  SCHEDULED: { label: "Scheduled", variant: "info" },
  ENDED: { label: "Ended", variant: "neutral" },
};

const PLAN_LABELS: Record<string, string> = { TWO_INSTALLMENTS: "2 installments", MONTHLY: "Monthly" };

const formatWhen = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const describeDiscount = (d: { discountType: BundleDiscountType; discountValue: number }, currency: string) =>
  d.discountType === "PERCENT" ? `${d.discountValue}% off` : `${formatCurrency(d.discountValue, currency)} off`;

export default function AdminBundlesPage() {
  const [bundles, setBundles] = useState<Bundle[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<Bundle | "new" | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "end" | "delete"; bundle: Bundle } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setBundles(await getBundles());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the bundle offers.");
      setBundles([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === "end") {
        await endBundle(confirm.bundle.bundleId);
        setNotice(`${confirm.bundle.title} was ended. Students who already registered keep their price.`);
      } else {
        await deleteBundle(confirm.bundle.bundleId);
        setNotice(`${confirm.bundle.title} was deleted.`);
      }
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Bundle Offers</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Sell two or more courses together for less. Set one discount for students who pay in full and another for
            installments, each with its own dates. Running bundles appear on the website&rsquo;s Courses page, and one
            approved bank slip enrols the student in every course of the bundle.
          </p>
        </div>
        <Button onClick={() => setEditing("new")} leftIcon={<Plus className="h-4 w-4" />}>
          New bundle
        </Button>
      </div>

      {notice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>
      )}
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {bundles === null ? (
        <p className="text-sm text-slate-500">Loading bundle offers…</p>
      ) : bundles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Package className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">No bundle offers yet</p>
          <p className="mt-1 text-sm text-slate-500">Create one by choosing the courses and the discount.</p>
        </div>
      ) : (
        <ul className="grid gap-4">
          {bundles.map((b) => (
            <BundleCard
              key={b.bundleId}
              bundle={b}
              onEdit={() => setEditing(b)}
              onEnd={() => setConfirm({ kind: "end", bundle: b })}
              onDelete={() => setConfirm({ kind: "delete", bundle: b })}
            />
          ))}
        </ul>
      )}

      {editing && (
        <BundleFormModal
          bundle={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async (saved, isNew) => {
            setEditing(null);
            setError(null);
            setNotice(isNew ? `${saved.title} was created.` : `${saved.title} was saved.`);
            await load();
          }}
        />
      )}

      <ConfirmationModal
        isOpen={confirm !== null}
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
        isLoading={busy}
        variant="danger"
        title={confirm?.kind === "end" ? "End this bundle now?" : "Delete this bundle?"}
        message={
          confirm?.kind === "end"
            ? "Both discounts stop now and the bundle leaves the website. Students who already registered keep their price."
            : "The bundle is removed for good. Nobody has registered for it."
        }
        confirmText={confirm?.kind === "end" ? "End bundle" : "Delete"}
      />
    </div>
  );
}

function DiscountLine({ title, discount, currency }: { title: string; discount: BundleDiscount | null; currency: string }) {
  if (!discount) {
    return (
      <p className="text-sm text-slate-400">
        <span className="font-semibold text-slate-500">{title}:</span> no discount
      </p>
    );
  }
  const badge = STATUS_BADGE[discount.status];
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
      <span className="font-semibold text-slate-700 dark:text-slate-200">{title}:</span>
      {describeDiscount(discount, currency)}
      <span className="text-slate-400">
        {formatWhen(discount.startsAt)} → {formatWhen(discount.effectiveEnd)}
      </span>
      <Badge variant={badge.variant} size="sm">
        {badge.label}
      </Badge>
    </p>
  );
}

function BundleCard({
  bundle,
  onEdit,
  onEnd,
  onDelete,
}: {
  bundle: Bundle;
  onEdit: () => void;
  onEnd: () => void;
  onDelete: () => void;
}) {
  const badge = STATUS_BADGE[bundle.status];
  const currency = bundle.currencyCode;
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-white">
            {bundle.title}
            <Badge variant={badge.variant} size="sm" dot>
              {badge.label}
            </Badge>
          </p>
          <p className="mt-0.5 text-sm text-slate-500">{describeCourses(bundle)}</p>
          {bundle.description && <p className="mt-1 text-sm text-slate-500">{bundle.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={onEdit} leftIcon={<Pencil className="h-3.5 w-3.5" />}>
            Edit
          </Button>
          {bundle.status !== "ENDED" && (
            <Button size="sm" variant="outline" onClick={onEnd} leftIcon={<XCircle className="h-3.5 w-3.5" />}>
              End now
            </Button>
          )}
          {bundle.registrationCount === 0 && (
            <Button size="sm" variant="ghost" onClick={onDelete} leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-1">
        <DiscountLine title="Paying in full" discount={bundle.full} currency={currency} />
        <DiscountLine title="Installments" discount={bundle.installment} currency={currency} />
        {bundle.installment && bundle.plans.length > 0 && (
          <p className="text-xs text-slate-400">Plans: {bundle.plans.map((p) => PLAN_LABELS[p] ?? p).join(", ")}</p>
        )}
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wide text-slate-400">
              <th className="py-1.5 pr-3 font-semibold">Study option</th>
              <th className="py-1.5 pr-3 font-semibold">Courses separately</th>
              <th className="py-1.5 pr-3 font-semibold">Bundle, paid in full</th>
              <th className="py-1.5 font-semibold">Bundle, installments</th>
            </tr>
          </thead>
          <tbody className="text-slate-700 dark:text-slate-200">
            {bundle.options.map((o) => (
              <tr key={o.feeKey} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5 pr-3">{o.label}</td>
                <td className="py-1.5 pr-3 text-slate-400 line-through decoration-slate-300">{formatCurrency(o.listTotal, currency)}</td>
                <td className="py-1.5 pr-3 font-semibold">{o.fullTotal !== null ? formatCurrency(o.fullTotal, currency) : "—"}</td>
                <td className="py-1.5 font-semibold">
                  {o.installmentTotal !== null ? formatCurrency(o.installmentTotal, currency) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {bundle.registrationCount === 0
          ? "No registrations yet"
          : `${bundle.registrationCount} course registration${bundle.registrationCount === 1 ? "" : "s"} (one per course per student)`}
      </p>
    </li>
  );
}

// ── Form ─────────────────────────────────────────────────────────────────────

interface DiscountForm {
  enabled: boolean;
  discountType: BundleDiscountType;
  discountValue: string;
  startsAt: string;
  endsAt: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function discountForm(d: BundleDiscount | null, enabledByDefault: boolean): DiscountForm {
  if (d) {
    return {
      enabled: true,
      discountType: d.discountType,
      discountValue: String(d.discountValue),
      startsAt: toDateTimeLocal(new Date(d.startsAt)),
      endsAt: toDateTimeLocal(new Date(d.endsAt)),
    };
  }
  const now = new Date();
  now.setSeconds(0, 0);
  return {
    enabled: enabledByDefault,
    discountType: "AMOUNT",
    discountValue: "",
    startsAt: toDateTimeLocal(now),
    endsAt: toDateTimeLocal(new Date(now.getTime() + 30 * DAY_MS)),
  };
}

/** "Mathematics + Programming (C or Python)" */
function describeCourses(bundle: Bundle) {
  const groups = new Map<string, string[]>();
  const parts: string[] = [];
  for (const c of bundle.courses) {
    const g = (c.choiceGroup || "").trim();
    if (!g) parts.push(c.courseName);
    else groups.set(g, [...(groups.get(g) || []), c.courseName]);
  }
  for (const [g, names] of groups) parts.push(`${g}: ${names.join(" or ")}`);
  return parts.join(" + ");
}

/** The courses a student gets by default: every course outside a group, plus the first (by name) of each group */
function defaultPick(courses: Course[], groups: Record<number, string>) {
  const seen = new Set<string>();
  return [...courses]
    .sort((a, b) => a.courseName.localeCompare(b.courseName))
    .filter((c) => {
      const key = (groups[c.courseId] || "").trim().toLowerCase();
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** The study options every chosen course offers, with the combined price of the default choice */
function previewOptions(courses: Course[], groups: Record<number, string> = {}) {
  if (courses.length === 0) return [];
  const picked = defaultPick(courses, groups);
  const priceOf = (c: Course, key: string) => {
    const o = (c.deliveryOptions || []).find((d) => `${d.format || "ONLINE"}_${d.mode}` === key && d.isActive !== false);
    return o && Number(o.price) > 0 ? Number(o.price) : null;
  };
  const keys = (courses[0].deliveryOptions || [])
    .filter((d) => d.isActive !== false && Number(d.price) > 0)
    .map((d) => `${d.format || "ONLINE"}_${d.mode}`);
  return [...new Set(keys)]
    .filter((key) => courses.every((c) => priceOf(c, key) !== null))
    .map((key) => {
      const [format, mode] = key.split("_");
      const label = `${format === "PHYSICAL" ? "Physical" : "Online"} · ${mode === "INDIVIDUAL" ? "Individual" : "Group"}`;
      return { key, label, listTotal: picked.reduce((sum, c) => sum + (priceOf(c, key) || 0), 0) };
    });
}

function applyDiscount(listTotal: number, d: DiscountForm): number | null {
  const value = Number(d.discountValue);
  if (!d.enabled || !(value > 0)) return null;
  const off = d.discountType === "PERCENT" ? (listTotal * value) / 100 : value;
  return Math.round((listTotal - off) * 100) / 100;
}

function toInput(d: DiscountForm, name: string): BundleDiscountInput | null {
  if (!d.enabled) return null;
  const startsAt = fromDateTimeLocal(d.startsAt);
  const endsAt = fromDateTimeLocal(d.endsAt);
  if (!startsAt || !endsAt) throw new Error(`Set the start and end of the ${name} discount`);
  return { discountType: d.discountType, discountValue: Number(d.discountValue), startsAt, endsAt };
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

function BundleFormModal({
  bundle,
  onClose,
  onSaved,
}: {
  bundle: Bundle | null;
  onClose: () => void;
  onSaved: (b: Bundle, isNew: boolean) => void;
}) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [title, setTitle] = useState(bundle?.title ?? "");
  const [description, setDescription] = useState(bundle?.description ?? "");
  const [courseIds, setCourseIds] = useState<number[]>(bundle?.courses.map((c) => c.courseId) ?? []);
  // "Choose one" groups: courses with the same name are alternatives (e.g. Programming: C or Python)
  const [choiceGroups, setChoiceGroups] = useState<Record<number, string>>(() =>
    Object.fromEntries((bundle?.courses ?? []).filter((c) => c.choiceGroup).map((c) => [c.courseId, c.choiceGroup as string]))
  );
  const [full, setFull] = useState<DiscountForm>(() => discountForm(bundle?.full ?? null, !bundle));
  const [installment, setInstallment] = useState<DiscountForm>(() => discountForm(bundle?.installment ?? null, false));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const coursesLocked = Boolean(bundle && bundle.registrationCount > 0);

  useEffect(() => {
    getCourses({ status: "ACTIVE" })
      .then((list) => setCourses(list.filter((c) => !c.isFree)))
      .catch(() => setCourses([]));
  }, []);

  const chosen = useMemo(() => (courses || []).filter((c) => courseIds.includes(c.courseId)), [courses, courseIds]);
  const options = useMemo(() => previewOptions(chosen, choiceGroups), [chosen, choiceGroups]);
  const groupNames = useMemo(
    () => [...new Set(chosen.map((c) => (choiceGroups[c.courseId] || "").trim()).filter(Boolean))],
    [chosen, choiceGroups]
  );
  const currency = chosen[0]?.currencyCode || bundle?.currencyCode || "LKR";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let input: BundleInput;
    try {
      input = {
        title: title.trim(),
        description: description.trim() || null,
        courseIds,
        choiceGroups: Object.fromEntries(courseIds.map((id) => [id, (choiceGroups[id] || "").trim() || null])),
        full: toInput(full, "full payment"),
        installment: toInput(installment, "installment"),
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the form");
      return;
    }
    setSaving(true);
    try {
      const saved = bundle ? await updateBundle(bundle.bundleId, input) : await createBundle(input);
      onSaved(saved, !bundle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the bundle.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={bundle ? "Edit bundle offer" : "New bundle offer"}
      subtitle="Students choose one study option for every course in the bundle."
      maxWidth="lg"
    >
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
            Title (shown on the website)
            <input className={`${inputClass} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
            Description (optional)
            <textarea
              className={`${inputClass} mt-1`}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-slate-700 dark:text-slate-200">Courses in the bundle (at least 2)</legend>
          {coursesLocked && (
            <p className="mt-1 text-xs text-amber-700">Students have registered for this bundle, so its courses can no longer change.</p>
          )}
          {courses === null ? (
            <p className="mt-2 text-sm text-slate-500">Loading courses…</p>
          ) : (
            <div className="mt-2 grid max-h-52 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-700">
              {courses.map((c) => (
                <label key={c.courseId} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    disabled={coursesLocked}
                    checked={courseIds.includes(c.courseId)}
                    onChange={(e) =>
                      setCourseIds((prev) => (e.target.checked ? [...prev, c.courseId] : prev.filter((id) => id !== c.courseId)))
                    }
                  />
                  {c.courseName}
                </label>
              ))}
            </div>
          )}
          {chosen.length >= 2 && (
            <div className="mt-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Choose-one groups (optional)</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Give courses the same group name to make them alternatives: the student picks one of them. For example,
                put Programming (C) and Programming (Python) in a group called &quot;Programming&quot;. Leave it empty for
                courses every student takes.
              </p>
              <div className="mt-2 space-y-1.5">
                {chosen.map((c) => (
                  <label key={c.courseId} className="grid grid-cols-1 items-center gap-1 text-sm text-slate-700 sm:grid-cols-2 sm:gap-3 dark:text-slate-200">
                    <span className="truncate">{c.courseName}</span>
                    <input
                      className={inputClass}
                      placeholder="No group (always included)"
                      list="bundle-choice-groups"
                      disabled={coursesLocked}
                      value={choiceGroups[c.courseId] ?? ""}
                      maxLength={60}
                      onChange={(e) => setChoiceGroups((prev) => ({ ...prev, [c.courseId]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>
              <datalist id="bundle-choice-groups">
                {groupNames.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
              {groupNames.length > 0 && (
                <p className="mt-2 text-xs text-slate-500">Prices below are for the first course of each group.</p>
              )}
            </div>
          )}
          {chosen.length >= 2 && options.length === 0 && (
            <p className="mt-2 text-xs text-red-600">
              These courses have no study option in common (for example all Online · Group), so they cannot be bundled.
            </p>
          )}
        </fieldset>

        <DiscountFields
          title="Discount for paying in full"
          hint="One payment for the whole bundle."
          value={full}
          onChange={setFull}
          currency={currency}
        />
        <DiscountFields
          title="Discount for paying in installments"
          hint="2 installments or monthly, when every course in the bundle allows it."
          value={installment}
          onChange={setInstallment}
          currency={currency}
        />

        {options.length > 0 && chosen.length >= 2 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/40">
            <p className="mb-2 font-semibold text-slate-700 dark:text-slate-200">Price preview</p>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
              {options.map((o) => {
                const fullPrice = applyDiscount(o.listTotal, full);
                const instPrice = applyDiscount(o.listTotal, installment);
                return (
                  <li key={o.key} className="flex flex-wrap gap-x-3">
                    <span className="font-medium">{o.label}:</span>
                    <span className="text-slate-400 line-through">{formatCurrency(o.listTotal, currency)}</span>
                    {fullPrice !== null && <span>in full {formatCurrency(fullPrice, currency)}</span>}
                    {instPrice !== null && <span>installments {formatCurrency(instPrice, currency)}</span>}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-slate-400">
              Each course gets its share of the discount in proportion to its fee, so the student&rsquo;s Payments page shows a
              price per course.
            </p>
          </div>
        )}

        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {bundle ? "Save bundle" : "Create bundle"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DiscountFields({
  title,
  hint,
  value,
  onChange,
  currency,
}: {
  title: string;
  hint: string;
  value: DiscountForm;
  onChange: (v: DiscountForm) => void;
  currency: string;
}) {
  const set = (patch: Partial<DiscountForm>) => onChange({ ...value, ...patch });
  return (
    <fieldset className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        <input type="checkbox" checked={value.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        {title}
      </label>
      <p className="ml-6 text-xs text-slate-400">{hint}</p>
      {value.enabled && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
            Discount
            <div className="mt-1 grid grid-cols-2 gap-3">
              <select
                className={inputClass}
                value={value.discountType}
                onChange={(e) => set({ discountType: e.target.value as BundleDiscountType })}
              >
                <option value="AMOUNT">Amount ({currency})</option>
                <option value="PERCENT">Percent (%)</option>
              </select>
              <input
                className={inputClass}
                type="number"
                min="0.01"
                step="0.01"
                max={value.discountType === "PERCENT" ? 99.99 : undefined}
                value={value.discountValue}
                onChange={(e) => set({ discountValue: e.target.value })}
                placeholder={value.discountType === "PERCENT" ? "e.g. 15" : "e.g. 5000"}
                required
              />
            </div>
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Starts
            <input
              className={`${inputClass} mt-1`}
              type="datetime-local"
              value={value.startsAt}
              onChange={(e) => set({ startsAt: e.target.value })}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Ends
            <input
              className={`${inputClass} mt-1`}
              type="datetime-local"
              value={value.endsAt}
              onChange={(e) => set({ endsAt: e.target.value })}
              required
            />
          </label>
        </div>
      )}
    </fieldset>
  );
}
