"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { PaymentManagementHeader } from "@/components/payments/PaymentManagementHeader";
import { PaymentFilterBar, FilterOptionsStatus } from "@/components/payments/PaymentFilterBar";
import { PaymentStatCards, OutstandingState } from "@/components/payments/PaymentStatCards";
import { ChartCard } from "@/components/payments/ChartCard";
import { SegmentedControl } from "@/components/payments/SegmentedControl";
import { PaymentTrendChart, TrendTable } from "@/components/payments/PaymentTrendChart";
import { DonutChart, DonutSegment } from "@/components/payments/DonutChart";
import { BreakdownBars } from "@/components/payments/BreakdownBars";
import { BatchOverviewTable } from "@/components/payments/BatchOverviewTable";
import { OverdueToolbar, OverdueSortKey } from "@/components/payments/OverdueToolbar";
import { OverdueInstallmentsTable, OverdueCardsMobile } from "@/components/payments/OverdueInstallmentsTable";
import { PaymentRecordsToolbar } from "@/components/payments/PaymentRecordsToolbar";
import { PaymentTable, PaymentCardsMobile } from "@/components/payments/PaymentTable";
import { PaymentPaginationBar } from "@/components/payments/PaymentPaginationBar";
import { PaymentDetailDrawer } from "@/components/payments/PaymentDetailDrawer";
import { GenerateReportDrawer } from "@/components/payments/GenerateReportDrawer";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "@/components/ui/Icons";
import {
  getAllPayments,
  getBatchSummary,
  getEventRevenue,
  getOverdueInstallments,
  getPaymentMethods,
  getPaymentSummary,
} from "@/services/payment.service";
import { EventRevenueSection } from "@/components/payments/EventRevenueSection";
import { PaymentSourceCards } from "@/components/payments/PaymentSourceCards";
import { getPaymentSlips } from "@/services/paymentSlip.service";
import { getCourses } from "@/services/course.service";
import { getBatches } from "@/services/batch.service";
import { ApiError } from "@/services/api";
import { fetchSystemSettings } from "@/lib/admin-settings-api";
import { useSystemDateFormat } from "@/lib/date-utils";
import type { Course } from "@/types/course.types";
import type { Batch } from "@/types/batch.types";
import {
  BatchFinancialRow,
  DateRange,
  FilterOption,
  OutstandingSnapshot,
  OverdueInstallmentRow,
  OverdueSummary,
  PaymentMethodOption,
  PaymentPagination,
  PaymentRecord,
  PaymentSourceFilter,
  PaymentStatus,
  PaymentStatusFilter,
  RangePreset,
  RangeState,
  TrendChartType,
  TrendGranularity,
} from "@/types/payment.types";
import {
  DEFAULT_CURRENCY_SYMBOL,
  PaymentSortKey,
  buildBreakdown,
  buildStatusBreakdown,
  buildTrendSeries,
  computeKpis,
  filterByMethod,
  formatCompact,
  formatMoney,
  getPresetRange,
  isValidRange,
  parseDateKey,
  rangeDayCount,
  rangeToApiParams,
  searchPayments,
  sortPayments,
} from "@/utils/paymentAnalytics";
import { buildReport, downloadTextFile, reportToCsv } from "@/utils/paymentReports";

const DEFAULT_PRESET: Exclude<RangePreset, "custom"> = "30d";
const EMPTY_PAYMENTS: PaymentRecord[] = [];
/** Daily bars stop being readable past this many days, so monthly takes over */
const MAX_DAILY_DAYS = 120;
const AUTO_MONTHLY_AFTER_DAYS = 62;

// Fixed status meaning, always paired with an icon and a label in the legend
const STATUS_COLORS: Record<PaymentStatus, string> = {
  SUCCESS: "#2563eb",
  PENDING: "#d97706",
  FAILED: "#e11d48",
};
const STATUS_ICONS: Record<PaymentStatus, DonutSegment["icon"]> = {
  SUCCESS: "success",
  PENDING: "pending",
  FAILED: "alert",
};

interface PaymentsLoadState {
  /** Identifies the request this result answers (range, course, batch, reload counter) */
  key: string;
  payments: PaymentRecord[] | null;
  truncated: boolean;
  error: string | null;
}

interface SummaryLoadState {
  key: string;
  snapshot: OutstandingSnapshot | null;
  failed: boolean;
}

interface BatchLoadState {
  key: string;
  rows: BatchFinancialRow[] | null;
  error: string | null;
}

interface OverdueLoadState {
  key: string;
  installments: OverdueInstallmentRow[] | null;
  summary: OverdueSummary | null;
  pagination: PaymentPagination | null;
  error: string | null;
}

interface OptionsLoadState {
  courses: Course[];
  batches: Batch[];
  methods: PaymentMethodOption[];
  failed: boolean;
}

function describeLoadError(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.statusCode === 401) {
    return "Authentication required. Please sign in again to view payments.";
  }
  if (err instanceof ApiError && err.statusCode === 403) {
    return "You do not have permission to view payments.";
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

function ChartPlaceholder({ message }: { message: string }) {
  return (
    <div className="h-66 flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center px-6">
      {message}
    </div>
  );
}

function ChartSkeleton({ height = "h-66" }: { height?: string }) {
  return <div className={`${height} rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse`} />;
}

export default function AdminPaymentsPage() {
  const { formatDate } = useSystemDateFormat();

  // ── Data ────────────────────────────────────────────────────────────
  const [loadState, setLoadState] = useState<PaymentsLoadState | null>(null);
  const [summaryLoad, setSummaryLoad] = useState<SummaryLoadState | null>(null);
  const [batchLoad, setBatchLoad] = useState<BatchLoadState | null>(null);
  const [overdueLoad, setOverdueLoad] = useState<OverdueLoadState | null>(null);
  const [optionsLoad, setOptionsLoad] = useState<OptionsLoadState | null>(null);
  const [pendingSlips, setPendingSlips] = useState<number | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [optionsToken, setOptionsToken] = useState(0);
  const [symbol, setSymbol] = useState(DEFAULT_CURRENCY_SYMBOL);
  /** Paid workshop and mock exam bookings, merged into the same list as course payments */
  const [eventState, setEventState] = useState<{
    key: string;
    payments: PaymentRecord[];
    error: string | null;
  } | null>(null);

  // ── Page-level filters (scope stat cards, charts, table and reports) ─
  const [range, setRange] = useState<RangeState>(() => ({
    preset: DEFAULT_PRESET,
    ...getPresetRange(DEFAULT_PRESET),
  }));
  /** Course / batch ids as strings so they can be used directly by the selects ("" = all) */
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [method, setMethod] = useState("");
  /** Courses / Workshops / Mock exams, chosen with the category cards */
  const [sourceFilter, setSourceFilter] = useState<PaymentSourceFilter>("ALL");

  // ── Chart controls ──────────────────────────────────────────────────
  const [chartType, setChartType] = useState<TrendChartType>("bar");
  const [granularityChoice, setGranularityChoice] = useState<TrendGranularity | null>(null);
  const [statusMeasure, setStatusMeasure] = useState<"count" | "amount">("count");

  // ── Records table ───────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<PaymentSortKey>("date-desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // ── Overdue installments (server-side search/sort/pagination) ───────
  const [overdueSearchInput, setOverdueSearchInput] = useState("");
  const [overdueSearch, setOverdueSearch] = useState("");
  const [overdueSort, setOverdueSort] = useState<OverdueSortKey>("dueDate-asc");
  const [overduePage, setOverduePage] = useState(1);
  const [overdueLimit, setOverdueLimit] = useState(20);

  // Debounce the overdue search box before it becomes a server request
  useEffect(() => {
    const t = setTimeout(() => {
      setOverdueSearch(overdueSearchInput.trim());
      setOverduePage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [overdueSearchInput]);

  // ── Overlays & toasts ───────────────────────────────────────────────
  const [detailPayment, setDetailPayment] = useState<PaymentRecord | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: ToastMessage["type"], message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
    },
    []
  );
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ── Range validation ────────────────────────────────────────────────
  const rangeError = useMemo(() => {
    if (range.preset !== "custom") return null;
    if (!range.from || !range.to) return "Choose both a start date and an end date.";
    if (!isValidRange({ from: range.from, to: range.to })) {
      return "The start date must be on or before the end date.";
    }
    return null;
  }, [range]);

  const courseIdNum = courseId ? Number(courseId) : undefined;
  const batchIdNum = batchId ? Number(batchId) : undefined;

  // ── Loading ─────────────────────────────────────────────────────────
  // Each result is tagged with the request it answers, so "loading" is derived
  // (no result for the current key yet) and the previous data stays on screen.

  // Filter lists come from the server, never from whatever payments happen to be loaded
  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([getCourses(), getBatches(), getPaymentMethods()]).then(([c, b, m]) => {
      if (cancelled) return;
      setOptionsLoad({
        courses: c.status === "fulfilled" ? c.value : [],
        batches: b.status === "fulfilled" ? b.value : [],
        methods: m.status === "fulfilled" ? m.value : [],
        failed: c.status === "rejected" || b.status === "rejected" || m.status === "rejected",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [optionsToken]);

  // The payments in range; course and batch are filtered by the server (by id)
  const requestKey = `${range.from}|${range.to}|${courseId}|${batchId}|${reloadToken}`;
  useEffect(() => {
    if (rangeError) return;
    let cancelled = false;
    getAllPayments({
      ...rangeToApiParams({ from: range.from, to: range.to }),
      courseId: courseIdNum,
      batchId: batchIdNum,
    }).then(
      (result) => {
        if (cancelled) return;
        setLoadState({ key: requestKey, payments: result.payments, truncated: result.truncated, error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setLoadState((prev) => ({
          key: requestKey,
          payments: prev?.payments ?? null,
          truncated: prev?.truncated ?? false,
          error: describeLoadError(err, "Unable to load payments. Please verify the backend is available."),
        }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey, rangeError, range.from, range.to, courseIdNum, batchIdNum]);

  // Paid workshop and mock exam bookings for the same range. They live in their own booking
  // tables, so they are fetched separately and merged into the list above.
  const eventKey = `${range.from}|${range.to}|${reloadToken}`;
  useEffect(() => {
    if (rangeError) return;
    let cancelled = false;
    getEventRevenue(rangeToApiParams({ from: range.from, to: range.to })).then(
      (data) => {
        if (cancelled) return;
        setEventState({ key: eventKey, payments: data.payments ?? [], error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setEventState((prev) => ({
          key: eventKey,
          payments: prev?.payments ?? [],
          error: err instanceof Error ? err.message : "Unable to load workshop and mock exam payments.",
        }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [eventKey, rangeError, range.from, range.to]);

  // Collected / upcoming / overdue snapshot for the chosen course and batch
  const summaryKey = `${courseId}|${batchId}|${reloadToken}`;
  useEffect(() => {
    let cancelled = false;
    getPaymentSummary({ courseId: courseIdNum, batchId: batchIdNum }).then(
      (summary) => {
        if (cancelled) return;
        setSummaryLoad({
          key: summaryKey,
          failed: false,
          snapshot: {
            collectedAllTime: summary.collected.amount,
            upcomingAmount: summary.upcoming.amount,
            upcomingCount: summary.upcoming.count,
            overdueAmount: summary.overdue.amount,
            overdueCount: summary.overdue.count,
          },
        });
      },
      () => {
        if (cancelled) return;
        setSummaryLoad((prev) => ({ key: summaryKey, snapshot: prev?.snapshot ?? null, failed: true }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [summaryKey, courseIdNum, batchIdNum]);

  // Per-batch figures: the whole course's batches, with collected limited to the period
  const batchKey = `${courseId}|${range.from}|${range.to}|${reloadToken}`;
  useEffect(() => {
    if (rangeError) return;
    let cancelled = false;
    getBatchSummary({ courseId: courseIdNum, ...rangeToApiParams({ from: range.from, to: range.to }) }).then(
      (result) => {
        if (cancelled) return;
        setBatchLoad({ key: batchKey, rows: result.batches, error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setBatchLoad((prev) => ({
          key: batchKey,
          rows: prev?.rows ?? null,
          error: describeLoadError(err, "Unable to load the batch overview."),
        }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [batchKey, rangeError, range.from, range.to, courseIdNum]);

  // Overdue installments: one row per installment, scoped by the same course/batch filters
  const [overdueSortBy, overdueSortOrder] = overdueSort.split("-") as ["dueDate" | "amountDue", "asc" | "desc"];
  const overdueKey = `${courseId}|${batchId}|${overdueSearch}|${overdueSort}|${overduePage}|${overdueLimit}|${reloadToken}`;
  useEffect(() => {
    let cancelled = false;
    getOverdueInstallments({
      courseId: courseIdNum,
      batchId: batchIdNum,
      search: overdueSearch || undefined,
      sortBy: overdueSortBy,
      sortOrder: overdueSortOrder,
      page: overduePage,
      limit: overdueLimit,
    }).then(
      (result) => {
        if (cancelled) return;
        setOverdueLoad({
          key: overdueKey,
          installments: result.installments,
          summary: result.summary,
          pagination: result.pagination,
          error: null,
        });
      },
      (err: unknown) => {
        if (cancelled) return;
        setOverdueLoad((prev) => ({
          key: overdueKey,
          installments: prev?.installments ?? null,
          summary: prev?.summary ?? null,
          pagination: prev?.pagination ?? null,
          error: describeLoadError(err, "Unable to load overdue installments."),
        }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [overdueKey, courseIdNum, batchIdNum, overdueSearch, overdueSortBy, overdueSortOrder, overduePage, overdueLimit]);

  // How many bank slips are waiting for approval (a shortcut badge; ignored if unavailable)
  useEffect(() => {
    let cancelled = false;
    getPaymentSlips({ status: "PENDING", limit: 1 }).then(
      (result) => {
        if (!cancelled) setPendingSlips(result.counts.PENDING);
      },
      () => {
        if (!cancelled) setPendingSlips(null);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  // Use the currency configured in Settings → Payment Settings when available
  useEffect(() => {
    let cancelled = false;
    fetchSystemSettings()
      .then((settings) => {
        const configured = settings?.payment?.currencySymbol;
        if (!cancelled && typeof configured === "string" && configured.trim()) {
          setSymbol(configured.trim());
        }
      })
      .catch(() => {
        /* keep the default symbol */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = () => setReloadToken((t) => t + 1);

  // ── Derived data ────────────────────────────────────────────────────
  const payments = loadState?.payments ?? null;
  const coursePayments = payments ?? EMPTY_PAYMENTS;
  const eventsLoaded = eventState?.key === eventKey;
  const eventPayments = eventsLoaded ? eventState!.payments : EMPTY_PAYMENTS;
  const eventPaymentsLoading = !eventsLoaded;
  const eventPaymentsError = eventsLoaded ? eventState!.error : null;
  /**
   * Course payments and event bookings as one list. A workshop or mock exam belongs to no
   * course or batch, so those rows drop out while a course / batch filter is applied.
   */
  const eventsApply = !courseId && !batchId;
  const allPayments = useMemo(
    () => (eventsApply ? [...coursePayments, ...eventPayments] : coursePayments),
    [eventsApply, coursePayments, eventPayments]
  );
  const hasLoaded = payments !== null;
  const isFetching = !rangeError && loadState?.key !== requestKey;
  const fetchError = loadState?.key === requestKey ? loadState.error : null;
  const truncated = loadState?.truncated ?? false;
  const isInitialLoad = !hasLoaded && isFetching;
  const isRefreshing = hasLoaded && isFetching;

  const outstanding = summaryLoad?.snapshot ?? null;
  const outstandingState: OutstandingState =
    summaryLoad === null ? "loading" : summaryLoad.failed ? "error" : "ready";

  const batchRows = batchLoad?.rows ?? null;
  const batchError = batchLoad?.key === batchKey ? batchLoad.error : null;
  const batchesLoading = !rangeError && batchLoad?.key !== batchKey;

  const overdueRows = overdueLoad?.installments ?? null;
  const overdueHasLoaded = overdueRows !== null;
  const overdueIsFetching = overdueLoad?.key !== overdueKey;
  const overdueInitialLoad = !overdueHasLoaded && overdueIsFetching;
  const overdueIsRefreshing = overdueHasLoaded && overdueIsFetching;
  const overdueError = overdueLoad?.key === overdueKey ? overdueLoad.error : null;

  // Filter dropdown options, all from the backend
  const optionsStatus: FilterOptionsStatus =
    optionsLoad === null ? "loading" : optionsLoad.failed ? "error" : "ready";
  const courseOptions: FilterOption[] = useMemo(
    () => (optionsLoad?.courses ?? []).map((c) => ({ value: String(c.courseId), label: c.courseName })),
    [optionsLoad]
  );
  const batchOptions: FilterOption[] = useMemo(() => {
    const all = optionsLoad?.batches ?? [];
    const inCourse = courseId ? all.filter((b) => String(b.courseId) === courseId) : all;
    return inCourse.map((b) => ({
      value: String(b.batchId),
      // Batch names repeat across courses, so name the course when none is chosen
      label: courseId ? b.batchName : `${b.batchName} · ${b.course?.courseName ?? "Course"}`,
    }));
  }, [optionsLoad, courseId]);
  const methodOptions: FilterOption[] = useMemo(
    () => (optionsLoad?.methods ?? []).map((m) => ({ value: m.value, label: m.label })),
    [optionsLoad]
  );

  const selectedCourseName = courseOptions.find((o) => o.value === courseId)?.label ?? "";
  const selectedBatchName = (optionsLoad?.batches ?? []).find((b) => String(b.batchId) === batchId)?.batchName ?? "";

  const periodPayments = useMemo(() => filterByMethod(allPayments, method), [allPayments, method]);
  const scoped = useMemo(
    () =>
      sourceFilter === "ALL"
        ? periodPayments
        : periodPayments.filter((p) => (p.source ?? "COURSE") === sourceFilter),
    [periodPayments, sourceFilter]
  );
  const kpis = useMemo(() => computeKpis(scoped), [scoped]);

  const dayCount = rangeDayCount({ from: range.from, to: range.to });
  const granularity: TrendGranularity =
    dayCount > MAX_DAILY_DAYS
      ? "month"
      : granularityChoice ?? (dayCount > AUTO_MONTHLY_AFTER_DAYS ? "month" : "day");

  const trend = useMemo(
    () => buildTrendSeries(scoped, { from: range.from, to: range.to }, granularity),
    [scoped, range.from, range.to, granularity]
  );
  const hasCollections = trend.some((p) => p.amount > 0);
  const peak = useMemo(
    () => trend.reduce<(typeof trend)[number] | null>((best, p) => (p.amount > (best?.amount ?? 0) ? p : best), null),
    [trend]
  );

  const statusBreakdown = useMemo(() => buildStatusBreakdown(scoped), [scoped]);
  const byMethod = useMemo(() => buildBreakdown(scoped, "method"), [scoped]);
  const byCourse = useMemo(() => buildBreakdown(scoped, "course"), [scoped]);
  const byBatch = useMemo(() => buildBreakdown(scoped, "batch", 6, { withCourse: !courseId }), [scoped, courseId]);

  const money = useCallback((amount: number) => formatMoney(amount, symbol), [symbol]);

  const rangeLabel = useMemo(() => {
    if (!isValidRange({ from: range.from, to: range.to })) return "";
    if (range.from === range.to) return range.preset === "today" ? "Today" : formatDate(parseDateKey(range.from));
    return `${formatDate(parseDateKey(range.from))} – ${formatDate(parseDateKey(range.to))}`;
  }, [range, formatDate]);

  // What the charts are scoped to, in words
  const scopeLabel = selectedBatchName
    ? `${selectedBatchName}${selectedCourseName ? ` · ${selectedCourseName}` : ""}`
    : selectedCourseName;

  const statusSegments: DonutSegment[] = statusBreakdown.map((s) => ({
    key: s.status,
    label: s.label,
    value: statusMeasure === "count" ? s.count : s.amount,
    color: STATUS_COLORS[s.status],
    icon: STATUS_ICONS[s.status],
    detail:
      statusMeasure === "count"
        ? formatMoney(s.amount, symbol)
        : `${s.count.toLocaleString("en-US")} payment${s.count === 1 ? "" : "s"}`,
  }));
  const statusTotal = statusSegments.reduce((sum, s) => sum + s.value, 0);

  const dueSegments: DonutSegment[] = outstanding
    ? [
        {
          key: "collected",
          label: "Collected",
          value: outstanding.collectedAllTime,
          color: STATUS_COLORS.SUCCESS,
          icon: "success",
          detail: "Successful payments to date",
        },
        {
          key: "upcoming",
          label: "Upcoming dues",
          value: outstanding.upcomingAmount,
          color: STATUS_COLORS.PENDING,
          icon: "pending",
          detail: `${outstanding.upcomingCount.toLocaleString("en-US")} installments not yet due`,
        },
        {
          key: "overdue",
          label: "Overdue",
          value: outstanding.overdueAmount,
          color: STATUS_COLORS.FAILED,
          icon: "alert",
          detail: `${outstanding.overdueCount.toLocaleString("en-US")} installments past due`,
        },
      ]
    : [];
  const dueTotal = dueSegments.reduce((sum, s) => sum + s.value, 0);

  // ── Records table (adds status + search on top of the page filters) ─
  const tableRows = useMemo(() => {
    const byStatus = statusFilter === "ALL" ? scoped : scoped.filter((p) => p.status === statusFilter);
    return sortPayments(searchPayments(byStatus, search), sort);
  }, [scoped, statusFilter, search, sort]);

  const statusCounts: Record<PaymentStatusFilter, number> = {
    ALL: scoped.length,
    SUCCESS: kpis.successCount,
    PENDING: kpis.pendingCount,
    FAILED: kpis.failedCount,
  };

  const totalPages = Math.max(1, Math.ceil(tableRows.length / limit));
  const safePage = Math.min(page, totalPages);
  const pageRows = tableRows.slice((safePage - 1) * limit, safePage * limit);
  const isFilteringTable =
    statusFilter !== "ALL" ||
    search.trim().length > 0 ||
    Boolean(courseId) ||
    Boolean(batchId) ||
    Boolean(method) ||
    sourceFilter !== "ALL";

  // ── Handlers ────────────────────────────────────────────────────────
  const handlePresetChange = (preset: RangePreset) => {
    setPage(1);
    if (preset === "custom") {
      setRange((prev) => ({ preset: "custom", from: prev.from, to: prev.to }));
      return;
    }
    setRange({ preset, ...getPresetRange(preset) });
  };

  const handleCustomRange = (next: DateRange) => {
    setPage(1);
    setRange({ preset: "custom", ...next });
  };

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setPage(1);
    setOverduePage(1);
    // Events belong to no course, so a category that would show none is cleared
    if (value) setSourceFilter("ALL");
    // A batch from another course no longer applies
    if (value && batchId) {
      const batch = (optionsLoad?.batches ?? []).find((b) => String(b.batchId) === batchId);
      if (batch && String(batch.courseId) !== value) setBatchId("");
    }
  };

  const handleBatchChange = (value: string) => {
    setBatchId(value);
    setPage(1);
    setOverduePage(1);
    if (value) setSourceFilter("ALL");
    // Choosing a batch also selects its course so the two filters never disagree
    if (value) {
      const batch = (optionsLoad?.batches ?? []).find((b) => String(b.batchId) === value);
      if (batch) setCourseId(String(batch.courseId));
    }
  };

  const canReset =
    range.preset !== DEFAULT_PRESET || Boolean(courseId) || Boolean(batchId) || Boolean(method) || sourceFilter !== "ALL";
  const handleReset = () => {
    setRange({ preset: DEFAULT_PRESET, ...getPresetRange(DEFAULT_PRESET) });
    setCourseId("");
    setBatchId("");
    setMethod("");
    setSourceFilter("ALL");
    setPage(1);
    setOverdueSearchInput("");
    setOverdueSort("dueDate-asc");
    setOverduePage(1);
  };

  const handleExportRows = () => {
    const report = buildReport("ledger", tableRows, symbol);
    downloadTextFile(`citech-payments-filtered-${range.from}_to_${range.to}.csv`, reportToCsv(report));
    addToast(
      "success",
      `${tableRows.length.toLocaleString("en-US")} row${tableRows.length === 1 ? "" : "s"} saved as CSV.`,
      "Export complete"
    );
  };

  // ── Error-only view: nothing trustworthy to chart yet ───────────────
  if (fetchError && !hasLoaded) {
    return (
      <div className="space-y-5">
        <PaymentManagementHeader
          onGenerateReport={() => undefined}
          onRefresh={handleRefresh}
          isRefreshing={isFetching}
          canGenerateReport={false}
        />
        <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Failed to load payments</span>
            <span className="text-rose-700">{fetchError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="text-rose-800 border-rose-300 hover:bg-rose-100"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const periodSubtitle = (prefix: string) =>
    [prefix, rangeLabel, scopeLabel].filter(Boolean).join(" · ");

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <PaymentManagementHeader
        onGenerateReport={() => setIsReportOpen(true)}
        onRefresh={handleRefresh}
        isRefreshing={isFetching}
        canGenerateReport={hasLoaded && !rangeError}
        pendingSlips={pendingSlips}
      />

      <PaymentFilterBar
        range={range}
        rangeError={rangeError}
        onPresetChange={handlePresetChange}
        onCustomRangeChange={handleCustomRange}
        course={courseId}
        batch={batchId}
        method={method}
        courseOptions={courseOptions}
        batchOptions={batchOptions}
        methodOptions={methodOptions}
        optionsStatus={optionsStatus}
        onRetryOptions={() => setOptionsToken((t) => t + 1)}
        onCourseChange={handleCourseChange}
        onBatchChange={handleBatchChange}
        onMethodChange={(value) => {
          setMethod(value);
          setPage(1);
        }}
        onReset={handleReset}
        canReset={canReset}
      />

      {fetchError && hasLoaded && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not refresh payments</span>
            <span className="text-rose-700 dark:text-rose-400">{fetchError} Showing the last data that loaded.</span>
          </div>
          <Button variant="outline" size="sm" onClick={handleRefresh} className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/40">
            Retry
          </Button>
        </div>
      )}

      {truncated && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>
            This range contains more payments than can be loaded at once, so the most recent 10,000 are shown.
            Narrow the date range for complete figures.
          </span>
        </div>
      )}

      <PaymentStatCards
        kpis={kpis}
        isLoading={isInitialLoad}
        outstanding={outstanding}
        outstandingState={outstandingState}
        symbol={symbol}
      />

      <PaymentSourceCards
        payments={periodPayments}
        sourceFilter={sourceFilter}
        onSelect={setSourceFilter}
        symbol={symbol}
        isLoading={isInitialLoad || eventPaymentsLoading}
        eventsHiddenNote={
          !eventsApply
            ? "Workshop and mock exam payments are not shown while a course or batch filter is applied."
            : eventPaymentsError
              ? `Workshop and mock exam payments could not be loaded: ${eventPaymentsError}`
              : null
        }
      />

      {/* Charts: collections over time + payment status */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <ChartCard
          className="xl:col-span-2"
          title="Collections over time"
          isRefreshing={isRefreshing}
          subtitle={
            <>
              {periodSubtitle(`Successful payments per ${granularity === "day" ? "day" : "month"}`)}
              {peak && peak.amount > 0 ? (
                <>
                  {" "}
                  · Peak <strong className="text-slate-700 dark:text-slate-300">{money(peak.amount)}</strong> on {peak.fullLabel}
                </>
              ) : null}
            </>
          }
          controls={
            <>
              <SegmentedControl
                ariaLabel="Chart type"
                value={chartType}
                onChange={setChartType}
                options={[
                  { value: "bar", label: "Bar" },
                  { value: "line", label: "Line" },
                ]}
              />
              <SegmentedControl
                ariaLabel="Group by"
                value={granularity}
                onChange={setGranularityChoice}
                options={[
                  {
                    value: "day",
                    label: "Daily",
                    disabled: dayCount > MAX_DAILY_DAYS,
                    title:
                      dayCount > MAX_DAILY_DAYS
                        ? `Daily view is limited to ${MAX_DAILY_DAYS} days. Choose a shorter range.`
                        : undefined,
                  },
                  { value: "month", label: "Monthly" },
                ]}
              />
            </>
          }
          table={
            hasCollections ? <TrendTable points={trend} granularity={granularity} formatMoney={money} /> : undefined
          }
        >
          {isInitialLoad ? (
            <ChartSkeleton />
          ) : hasCollections ? (
            <PaymentTrendChart points={trend} chartType={chartType} granularity={granularity} formatMoney={money} />
          ) : (
            <ChartPlaceholder message="No successful payments were collected in this period." />
          )}
        </ChartCard>

        <ChartCard
          title="Payment status"
          isRefreshing={isRefreshing}
          subtitle={periodSubtitle("Payment records")}
          controls={
            <SegmentedControl
              ariaLabel="Measure"
              value={statusMeasure}
              onChange={setStatusMeasure}
              options={[
                { value: "count", label: "Count" },
                { value: "amount", label: "Amount" },
              ]}
            />
          }
        >
          {isInitialLoad ? (
            <ChartSkeleton />
          ) : (
            <DonutChart
              segments={statusSegments}
              centerValue={
                statusMeasure === "count"
                  ? statusTotal.toLocaleString("en-US")
                  : `${symbol} ${formatCompact(statusTotal)}`
              }
              centerLabel={statusMeasure === "count" ? "payments" : "total value"}
              formatValue={(v) => (statusMeasure === "count" ? v.toLocaleString("en-US") : money(v))}
              emptyText="No payments in this period. Choose Today or This month above to check a single day or month."
              ariaLabel="Donut chart of payments by status: successful, pending and failed"
            />
          )}
        </ChartCard>
      </div>

      {/* Charts: collected vs due + breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Collected vs due"
          subtitle={`${scopeLabel ? `${scopeLabel} · ` : "All students · "}as of today. Not affected by the date range.`}
        >
          {outstandingState === "loading" ? (
            <ChartSkeleton />
          ) : outstandingState === "error" || !outstanding ? (
            <ChartPlaceholder message="Installment data is unavailable right now. Use Refresh to try again." />
          ) : (
            <DonutChart
              segments={dueSegments}
              centerValue={`${symbol} ${formatCompact(dueTotal)}`}
              centerLabel="total value"
              formatValue={money}
              emptyText="No collected or scheduled amounts yet."
              ariaLabel="Donut chart splitting collected, upcoming and overdue amounts"
            />
          )}
        </ChartCard>

        <ChartCard
          title="Collected by payment method"
          isRefreshing={isRefreshing}
          subtitle={periodSubtitle("Successful payments")}
        >
          {isInitialLoad ? (
            <ChartSkeleton />
          ) : (
            <BreakdownBars items={byMethod} formatMoney={money} emptyText="No successful payments in this period." />
          )}
        </ChartCard>

        {/* A single-bar chart says nothing, so course / batch charts drop out once that filter is set */}
        {!courseId && (
          <ChartCard
            title="Collected by course & event"
            isRefreshing={isRefreshing}
            subtitle={periodSubtitle("Successful payments")}
          >
            {isInitialLoad ? (
              <ChartSkeleton />
            ) : (
              <BreakdownBars items={byCourse} formatMoney={money} emptyText="No successful payments in this period." />
            )}
          </ChartCard>
        )}

        {!batchId && (
          <ChartCard
            title="Collected by batch & event"
            isRefreshing={isRefreshing}
            subtitle={periodSubtitle("Successful payments")}
          >
            {isInitialLoad ? (
              <ChartSkeleton />
            ) : (
              <BreakdownBars items={byBatch} formatMoney={money} emptyText="No successful payments in this period." />
            )}
          </ChartCard>
        )}
      </div>

      {/* Workshops and mock exams are paid through their own bookings */}
      {!rangeError && eventsApply && sourceFilter !== "COURSE" && (
        <EventRevenueSection
          startDate={rangeToApiParams({ from: range.from, to: range.to }).startDate}
          endDate={rangeToApiParams({ from: range.from, to: range.to }).endDate}
          reloadToken={reloadToken}
          formatMoney={money}
        />
      )}

      {/* Batch-wise view */}
      <BatchOverviewTable
        rows={batchRows ?? []}
        isLoading={batchRows === null && batchesLoading}
        isRefreshing={batchRows !== null && batchesLoading}
        error={batchError}
        selectedBatchId={batchId}
        symbol={symbol}
        onSelectBatch={handleBatchChange}
        onRetry={handleRefresh}
      />

      {/* Overdue installments: who owes what, most overdue first */}
      <section aria-label="Overdue installments" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Overdue installments</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {periodSubtitle("Students with an installment past its due date")}. Not affected by the date range.
          </p>
        </div>

        <OverdueToolbar
          summary={overdueLoad?.summary ?? null}
          isLoading={overdueInitialLoad}
          symbol={symbol}
          search={overdueSearchInput}
          onSearchChange={setOverdueSearchInput}
          sort={overdueSort}
          onSortChange={(value) => {
            setOverdueSort(value);
            setOverduePage(1);
          }}
        />

        {overdueError && overdueHasLoaded && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{overdueError} Showing the last data that loaded.</span>
          </div>
        )}

        <div className={`space-y-4 transition-opacity duration-200 ${overdueIsRefreshing ? "opacity-50" : ""}`}>
          <OverdueInstallmentsTable
            rows={overdueRows ?? []}
            isLoading={overdueInitialLoad}
            isFiltering={Boolean(overdueSearch)}
            error={!overdueHasLoaded ? overdueError : null}
            symbol={symbol}
          />
          <OverdueCardsMobile
            rows={overdueRows ?? []}
            isLoading={overdueInitialLoad}
            isFiltering={Boolean(overdueSearch)}
            error={!overdueHasLoaded ? overdueError : null}
            symbol={symbol}
          />
        </div>

        {(overdueLoad?.pagination?.total ?? 0) > 0 && (
          <PaymentPaginationBar
            page={overduePage}
            limit={overdueLimit}
            total={overdueLoad?.pagination?.total ?? 0}
            onPageChange={setOverduePage}
            onLimitChange={(value) => {
              setOverdueLimit(value);
              setOverduePage(1);
            }}
            noun="overdue installments"
          />
        )}
      </section>

      {/* Records */}
      <section aria-label="Payment records" className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Payment records</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every payment in the selected period. Select a row to see the student, enrollment and installments it
            settled.
          </p>
        </div>

        <PaymentRecordsToolbar
          statusFilter={statusFilter}
          counts={statusCounts}
          onStatusChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(value) => {
            setSort(value);
            setPage(1);
          }}
          onExport={handleExportRows}
          canExport={tableRows.length > 0}
        />

        <div className={`space-y-4 transition-opacity duration-200 ${isRefreshing ? "opacity-50" : ""}`}>
          <PaymentTable
            payments={pageRows}
            isLoading={isInitialLoad}
            isFiltering={isFilteringTable}
            symbol={symbol}
            onView={setDetailPayment}
          />
          <PaymentCardsMobile
            payments={pageRows}
            isLoading={isInitialLoad}
            isFiltering={isFilteringTable}
            symbol={symbol}
            onView={setDetailPayment}
          />
        </div>

        {tableRows.length > 0 && (
          <PaymentPaginationBar
            page={safePage}
            limit={limit}
            total={tableRows.length}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        )}
      </section>

      <PaymentDetailDrawer payment={detailPayment} symbol={symbol} onClose={() => setDetailPayment(null)} />

      <GenerateReportDrawer
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        payments={scoped}
        range={{ from: range.from, to: range.to }}
        course={selectedCourseName}
        batch={selectedBatchName}
        method={method}
        symbol={symbol}
        onNotify={(type, title, message) => addToast(type, message, title)}
      />
    </div>
  );
}
