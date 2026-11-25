"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAdminDashboardApi,
  AdminDashboardResponse,
  ChartSeriesPoint,
  RecentPaymentItem,
  OverdueInstallmentItem,
  DueSoonInstallmentItem,
  TrendingCourseItem,
  BatchOverviewItem,
  UpcomingEventItem,
  RecentActivityItem,
  AttentionRequiredItem,
} from "@/lib/admin-dashboard-api";
import {
  LayoutDashboard,
  DollarSign,
  Users,
  GraduationCap,
  Layers,
  FileCheck2,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Calendar,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  FileText,
  HelpCircle,
  ShieldAlert,
  ArrowRight,
  CreditCard,
  Building2,
  UserCheck,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Star,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";
import { LearningLoader } from "@/components/common/LearningLoader";
import {
  fetchAdminFeedbackStats,
  fetchAdminFeedbacks,
  FeedbackStats,
  StudentFeedbackItem,
} from "@/lib/feedback-api";

type TimeRangeFilter = "today" | "week" | "month" | "6months" | "year";

const PAYMENTS_PER_PAGE = 5;

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { formatDate, formatDateTime } = useSystemDateFormat();
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("month");
  const [hoveredChartPoint, setHoveredChartPoint] = useState<ChartSeriesPoint | null>(null);
  const [paymentsPage, setPaymentsPage] = useState(1);
  const [feedbackStats, setFeedbackStats] = useState<FeedbackStats | null>(null);
  const [recentFeedbacks, setRecentFeedbacks] = useState<StudentFeedbackItem[]>([]);

  const loadDashboardData = useCallback(
    async () => {
      try {
        setLoading(true);
        setError(null);

        const [dashboardRes, fbStatsRes, fbListRes] = await Promise.allSettled([
          fetchAdminDashboardApi(timeRange),
          fetchAdminFeedbackStats(),
          fetchAdminFeedbacks({ page: 1, limit: 3 }),
        ]);

        if (dashboardRes.status === "fulfilled") {
          setData(dashboardRes.value);
        } else {
          setError(dashboardRes.reason?.message || "Failed to load dashboard data. Please try again.");
        }

        if (fbStatsRes.status === "fulfilled") {
          setFeedbackStats(fbStatsRes.value);
        }

        if (fbListRes.status === "fulfilled") {
          setRecentFeedbacks(fbListRes.value.items || []);
        }
      } catch (err: any) {
        setError(err.message || "Failed to load dashboard data. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [timeRange]
  );

  useEffect(() => {
    setPaymentsPage(1);
    loadDashboardData();
  }, [loadDashboardData]);

  // Format currency helpers
  const formatCurrency = (val: number | undefined | null) => {
    if (val === undefined || val === null) return "Rs. 0";
    return `Rs. ${Number(val).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };

  const getTimeRangeContextLabel = (short = false) => {
    switch (timeRange) {
      case "today":
        return short ? "Today" : "Today (24h Live)";
      case "week":
        return short ? "7 Days" : "Last 7 Days";
      case "month":
        return short ? "30 Days" : "Last 30 Days";
      case "6months":
        return short ? "6 Mo" : "Last 6 Months";
      case "year":
        return short ? "Year" : "Year 2026";
      default:
        return short ? "Period" : "Selected Period";
    }
  };

  if (loading && !data) {
    return (
      <div className="flex-1 min-h-[70vh] flex items-center justify-center p-6">
        <LearningLoader
          size={64}
          speed={2.2}
          text="Loading Admin Dashboard..."
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 sm:space-y-8 font-sans">
      {/* Top Header with Professional Time Filter Bar */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2.5 bg-brand-600 text-white rounded-xl shadow-xs">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Admin Dashboard
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">
            Welcome back, <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.fullName || "Administrator"}</span>. Real-time institutional performance & metrics.
          </p>
        </div>

        <div className="flex items-center shrink-0">
          {/* Professional Elevated Time Range Selector */}
          <div className="inline-flex items-center p-0.5 sm:p-1 bg-slate-100/90 dark:bg-slate-800/90 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/70 shadow-2xs shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-0.5 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider border-r border-slate-200 dark:border-slate-700/60 mr-0.5 shrink-0 select-none">
              <Calendar className="w-3 h-3 text-brand-600 dark:text-brand-400" />
              <span>Period</span>
            </div>

            {(
              [
                { id: "today", label: "Today", shortLabel: "Today" },
                { id: "week", label: "Week", shortLabel: "Week" },
                { id: "month", label: "Month", shortLabel: "Month" },
                { id: "6months", label: "6 Months", shortLabel: "6M" },
                { id: "year", label: "Year", shortLabel: "Year" },
              ] as const
            ).map((filter) => {
              const isActive = timeRange === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setTimeRange(filter.id)}
                  className={`relative px-2.5 sm:px-3.5 py-1 sm:py-1.2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all duration-150 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 select-none ${
                    isActive
                      ? "bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-400 shadow-xs ring-1 ring-slate-900/5 dark:ring-white/10"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-700/40"
                  }`}
                >
                  {loading && isActive && (
                    <Loader2 className="w-3 h-3 animate-spin text-brand-600 dark:text-brand-400 shrink-0" />
                  )}
                  <span className="hidden sm:inline">{filter.label}</span>
                  <span className="inline sm:hidden">{filter.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 text-xs md:text-sm flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadDashboardData()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0"
          >
            Try Again
          </button>
        </div>
      )}

      {/* KPI Summary Cards Grid */}
      <section aria-label="KPI Summary Cards">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4 sm:gap-5">
          {/* 1. Period & Total Revenue */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Revenue in Period">
                {timeRange === "today" ? "Today's Revenue" : timeRange === "week" ? "Weekly Revenue" : timeRange === "month" ? "30-Day Revenue" : timeRange === "6months" ? "6-Mo Revenue" : "Annual Revenue"}
              </span>
              <div className="p-2 bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 rounded-xl shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {formatCurrency(data?.revenueAnalytics.totalPeriodRevenue ?? data?.summaryMetrics.periodRevenue)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold flex items-center gap-0.5 truncate" title={`Total Lifetime: ${formatCurrency(data?.summaryMetrics.totalRevenue)}`}>
                    <CheckCircle2 className="w-3 h-3 shrink-0" /> Total: {formatCurrency(data?.summaryMetrics.totalRevenue)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. Registered Students */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Registered Students">
                Registered Students
              </span>
              <div className="p-2 bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {data?.summaryMetrics.totalStudents ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold truncate" title={`${data?.summaryMetrics.periodStudents ?? 0} registered in ${getTimeRangeContextLabel(true)}`}>
                    +{data?.summaryMetrics.periodStudents ?? 0} new in {getTimeRangeContextLabel(true)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Active Courses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Active Courses">
                Active Courses
              </span>
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {data?.summaryMetrics.activeCourses ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-slate-500 font-semibold truncate">
                    of {data?.summaryMetrics.totalCourses ?? 0} total curriculum
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 4. Active Batches */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Active Batches">
                Active Batches
              </span>
              <div className="p-2 bg-purple-50 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400 rounded-xl shrink-0">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {data?.summaryMetrics.activeBatches ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold truncate">
                    {data?.summaryMetrics.totalBatches ?? 0} total cohorts
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 5. Total Enrollments */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Enrollments">
                Enrollments
              </span>
              <div className="p-2 bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 rounded-xl shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {data?.summaryMetrics.totalEnrollments ?? 0}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold truncate" title={`+${data?.summaryMetrics.periodEnrollments ?? 0} in ${getTimeRangeContextLabel(true)} • ${data?.summaryMetrics.activeEnrollments ?? 0} active total`}>
                    +{data?.summaryMetrics.periodEnrollments ?? 0} in {getTimeRangeContextLabel(true)} ({data?.summaryMetrics.activeEnrollments ?? 0} active)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 6. Overdue / Tasks Required */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate" title="Overdue / Tasks">
                Overdue / Tasks
              </span>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 rounded-xl shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            {loading ? (
              <div className="h-8 w-20 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div>
                <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                  {(data?.summaryMetrics.overdueInstallmentsCount ?? 0) + (data?.summaryMetrics.pendingGradingCount ?? 0)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`text-[11px] font-semibold truncate ${
                      (data?.summaryMetrics.overdueInstallmentsCount ?? 0) > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-slate-500"
                    }`}
                  >
                    {formatCurrency(data?.summaryMetrics.overduePayments)} overdue
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Grid: Financial Analytics & System Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Cols: Revenue Chart, Payment Breakdown & Recent Payments */}
        <div className="lg:col-span-7 space-y-8">
          {/* Revenue Analytics Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-brand-600" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Revenue & Financial Overview
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Gross revenue collections across {getTimeRangeContextLabel(false)}
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block font-medium">Period Revenue</span>
                <span className="text-lg font-black text-brand-600 dark:text-brand-400">
                  {formatCurrency(data?.revenueAnalytics.totalPeriodRevenue)}
                </span>
              </div>
            </div>

            {/* SVG Interactive Area / Line Chart */}
            <div className="pt-2">
              {loading ? (
                <div className="h-64 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse flex items-center justify-center">
                  <p className="text-xs font-semibold text-slate-400">Loading revenue chart...</p>
                </div>
              ) : (data?.revenueAnalytics.chartSeries.length ?? 0) === 0 ? (
                <div className="h-64 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <DollarSign className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No revenue data for this range</p>
                  <p className="text-[11px] text-slate-400">Payments recorded will display here dynamically.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* SVG Line / Area visualization */}
                  <div className="relative h-56 w-full pt-4">
                    {(() => {
                      const series = data?.revenueAnalytics.chartSeries || [];
                      const maxRevenue = Math.max(...series.map((s) => s.revenue), 1000);
                      const chartHeight = 180;
                      const chartWidth = 600;

                      // Generate polyline points
                      const points = series
                        .map((pt, idx) => {
                          const x = (idx / Math.max(series.length - 1, 1)) * chartWidth;
                          const y = chartHeight - (pt.revenue / maxRevenue) * (chartHeight - 30);
                          return `${x},${y}`;
                        })
                        .join(" ");

                      const areaPoints = `0,${chartHeight} ${points} ${chartWidth},${chartHeight}`;

                      return (
                        <div className="relative w-full h-full">
                          <svg
                            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                            className="w-full h-full overflow-visible"
                            preserveAspectRatio="none"
                          >
                            <defs>
                              <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
                                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>

                            {/* Horizontal Grid lines */}
                            {[0, 0.33, 0.66, 1].map((ratio, i) => {
                              const y = chartHeight - ratio * (chartHeight - 30);
                              return (
                                <line
                                  key={i}
                                  x1="0"
                                  y1={y}
                                  x2={chartWidth}
                                  y2={y}
                                  stroke="currentColor"
                                  className="text-slate-100 dark:text-slate-800"
                                  strokeWidth="1"
                                  strokeDasharray="4 4"
                                />
                              );
                            })}

                            {/* Area Fill */}
                            <polygon points={areaPoints} fill="url(#revGradient)" />

                            {/* Main Stroke Line */}
                            <polyline
                              fill="none"
                              stroke="#2563eb"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={points}
                            />

                            {/* Interactive Data Points */}
                            {series.map((pt, idx) => {
                              const x = (idx / Math.max(series.length - 1, 1)) * chartWidth;
                              const y = chartHeight - (pt.revenue / maxRevenue) * (chartHeight - 30);
                              const isHovered = hoveredChartPoint?.label === pt.label;

                              return (
                                <g key={idx} className="cursor-pointer">
                                  <circle
                                    cx={x}
                                    cy={y}
                                    r={isHovered ? 6 : 3.5}
                                    className={`transition-all ${
                                      isHovered
                                        ? "fill-brand-600 stroke-white dark:stroke-slate-900 stroke-2"
                                        : "fill-brand-500"
                                    }`}
                                    onMouseEnter={() => setHoveredChartPoint(pt)}
                                    onMouseLeave={() => setHoveredChartPoint(null)}
                                  />
                                </g>
                              );
                            })}
                          </svg>

                          {/* Hover tooltip */}
                          {hoveredChartPoint && (
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-slate-900 text-white text-[11px] rounded-lg shadow-lg pointer-events-none z-10 flex items-center gap-2">
                              <span className="font-semibold">{hoveredChartPoint.label}:</span>
                              <span className="font-bold text-brand-400">
                                {formatCurrency(hoveredChartPoint.revenue)}
                              </span>
                              <span className="text-slate-400">({hoveredChartPoint.count} txns)</span>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Time Range X-Axis Labels */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium px-1">
                    <span>{data?.revenueAnalytics.chartSeries[0]?.label || "Start"}</span>
                    <span>
                      {data?.revenueAnalytics.chartSeries[
                        Math.floor((data?.revenueAnalytics.chartSeries.length || 0) / 2)
                      ]?.label || "Mid"}
                    </span>
                    <span>
                      {data?.revenueAnalytics.chartSeries[
                        (data?.revenueAnalytics.chartSeries.length || 1) - 1
                      ]?.label || "End"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Where the period's revenue came from */}
            {data?.revenueAnalytics.revenueBySource && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {data.revenueAnalytics.revenueBySource.map((item) => (
                  <div
                    key={item.source}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1"
                  >
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{item.label}</span>
                    <span className="block text-base font-black text-slate-900 dark:text-white">
                      {formatCurrency(item.revenue)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {item.count} {item.source === "COURSE" ? "payment" : "booking"}
                      {item.count === 1 ? "" : "s"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Payment Status Breakdown Cards */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Paid */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-500" />
                    Paid
                  </span>
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.paid.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.paid.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.paid.count} payments collected
                </p>
              </div>

              {/* Pending */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Pending
                  </span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.pending.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.pending.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.pending.count} installments upcoming
                </p>
              </div>

              {/* Overdue */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    Overdue
                  </span>
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {data?.revenueAnalytics.paymentStatusBreakdown.overdue.pct}%
                  </span>
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(data?.revenueAnalytics.paymentStatusBreakdown.overdue.amount)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {data?.revenueAnalytics.paymentStatusBreakdown.overdue.count} past due payments
                </p>
              </div>
            </div>
          </div>

          {/* Recent Payments Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Payments</h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                {data?.recentPayments ? `${data.recentPayments.length} recorded` : "Latest transactions"}
              </span>
            </div>

            {loading ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (data?.recentPayments.length ?? 0) === 0 ? (
              <div className="py-10 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <CreditCard className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No payment transactions recorded yet</p>
                <p className="text-[11px] text-slate-400">Student course fee payments will be listed here.</p>
              </div>
            ) : (
              (() => {
                const paymentsList = data?.recentPayments || [];
                const totalPaymentPages = Math.max(1, Math.ceil(paymentsList.length / PAYMENTS_PER_PAGE));
                const currentPayments = paymentsList.slice(
                  (paymentsPage - 1) * PAYMENTS_PER_PAGE,
                  paymentsPage * PAYMENTS_PER_PAGE
                );

                return (
                  <div className="space-y-3">
                    <div className="overflow-x-auto -mx-2 px-2">
                      <table className="w-full min-w-[560px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                            <th className="pb-3 pl-1 pr-3 whitespace-nowrap">Student</th>
                            <th className="pb-3 px-3 whitespace-nowrap">Course / Batch</th>
                            <th className="pb-3 px-3 whitespace-nowrap">Amount</th>
                            <th className="pb-3 px-3 whitespace-nowrap">Method</th>
                            <th className="pb-3 px-3 whitespace-nowrap">Status</th>
                            <th className="pb-3 text-right pr-1 pl-3 whitespace-nowrap">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {currentPayments.map((p) => (
                            <tr key={p.paymentId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="py-3 pl-1 pr-3 whitespace-nowrap">
                                <p className="font-bold text-slate-900 dark:text-white leading-snug">{p.student.fullName}</p>
                                <p className="text-[10px] text-slate-400">{p.student.studentCode || p.student.email}</p>
                              </td>
                              <td className="py-3 px-3 min-w-[140px] max-w-[200px]">
                                <p className="font-medium text-slate-800 dark:text-slate-200 truncate" title={p.course.courseName}>
                                  {p.course.courseName}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate" title={p.batch.batchName}>
                                  {p.source === "WORKSHOP" ? "Workshop" : p.source === "MOCK_EXAM" ? "Mock exam" : p.batch.batchName}
                                </p>
                              </td>
                              <td className="py-3 px-3 font-bold text-brand-600 dark:text-brand-400 whitespace-nowrap">
                                {formatCurrency(p.amount)}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                                  {p.paymentMethod}
                                </span>
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
                                    p.status === "SUCCESS"
                                      ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800"
                                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800"
                                  }`}
                                >
                                  {p.status}
                                </span>
                              </td>
                              <td className="py-3 text-right pr-1 pl-3 text-slate-400 font-medium whitespace-nowrap">
                                {formatDate(p.paidAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Bar */}
                    {paymentsList.length > PAYMENTS_PER_PAGE && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Showing <span className="font-semibold text-slate-800 dark:text-slate-200">{(paymentsPage - 1) * PAYMENTS_PER_PAGE + 1}</span>–
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {Math.min(paymentsPage * PAYMENTS_PER_PAGE, paymentsList.length)}
                          </span>{" "}
                          of <span className="font-semibold text-slate-800 dark:text-slate-200">{paymentsList.length}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={paymentsPage <= 1}
                            onClick={() => setPaymentsPage((p) => Math.max(1, p - 1))}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:cursor-not-allowed"
                            title="Previous page"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[11px] font-bold px-1.5">
                            {paymentsPage} / {totalPaymentPages}
                          </span>
                          <button
                            type="button"
                            disabled={paymentsPage >= totalPaymentPages}
                            onClick={() => setPaymentsPage((p) => Math.min(totalPaymentPages, p + 1))}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:cursor-not-allowed"
                            title="Next page"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>

        {/* Right 5 Cols: Attention Required & Live Recent Activities */}
        <div className="lg:col-span-5 space-y-8">
          {/* Attention Required Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Attention Required
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800">
                {data?.attentionRequired.length ?? 0} items
              </span>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.attentionRequired.length ?? 0) === 0 ? (
              <div className="p-4 rounded-2xl bg-brand-50/50 dark:bg-brand-950/20 border border-brand-200/60 dark:border-brand-900/40 text-brand-800 dark:text-brand-300 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold">System Status Healthy</p>
                  <p className="text-[11px] text-brand-700/80 dark:text-brand-400">
                    No critical administrative alerts or overdue tasks pending.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {data?.attentionRequired.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      alert.severity === "CRITICAL"
                        ? "bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200"
                        : alert.severity === "WARNING"
                        ? "bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200"
                        : "bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/60 text-blue-900 dark:text-blue-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold">{alert.title}</p>
                        <p className="text-[11px] opacity-80 mt-0.5">{alert.description}</p>
                      </div>
                      <Link
                        href={alert.actionHref}
                        className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-xs transition-all shrink-0 cursor-pointer"
                        title={alert.actionLabel}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent System Activity Feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent LMS Activities
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                Live feed
              </span>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (data?.recentActivities.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No recent activities recorded</p>
                <p className="text-[11px] text-slate-400">Actions in the platform will populate here in real time.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1 divide-y divide-slate-100 dark:divide-slate-800/60">
                {data?.recentActivities.map((act) => {
                  return (
                    <div key={act.id} className="pt-3 first:pt-0 flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5">
                        {act.iconType === "USER" && <Users className="w-3.5 h-3.5 text-blue-500" />}
                        {act.iconType === "GRADUATION" && <GraduationCap className="w-3.5 h-3.5 text-brand-500" />}
                        {act.iconType === "PAYMENT" && <DollarSign className="w-3.5 h-3.5 text-brand-600" />}
                        {act.iconType === "FILE" && <FileText className="w-3.5 h-3.5 text-indigo-500" />}
                        {act.iconType === "EXAM" && <HelpCircle className="w-3.5 h-3.5 text-purple-500" />}
                        {act.iconType === "CHECK" && <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {act.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">{act.relativeTime}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {act.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Academic & Operational Intelligence Section (2 Columns) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Trending Courses & Batch Overview */}
        <div className="space-y-8">
          {/* Trending / Most Enrolled Courses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Trending & Popular Courses
                </h2>
              </div>
              <Link
                href="/admin/courses"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer"
              >
                View all ({data?.summaryMetrics.totalCourses ?? 0}) <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.trendingCourses.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <BookOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No courses available</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {data?.trendingCourses.map((course, idx) => (
                  <div
                    key={course.courseId}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-4 hover:shadow-xs transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-400 text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {course.courseName}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {course.activeBatchesCount} active {course.activeBatchesCount === 1 ? "batch" : "batches"} · {course.durationWeeks} weeks
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/70 border border-brand-200/60 dark:border-brand-800 text-brand-700 dark:text-brand-300 font-extrabold text-xs">
                        {course.totalEnrollments} students
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Batch Overview & Capacity */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Active Batches & Cohort Fill
                </h2>
              </div>
              <Link
                href="/admin/batches"
                className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer"
              >
                Manage ({data?.summaryMetrics.activeBatches ?? 0}) <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.batchOverview.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Layers className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No active cohorts</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {data?.batchOverview.map((batch) => (
                  <div
                    key={batch.batchId}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {batch.batchName}
                          </p>
                          {batch.isStartingSoon && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                              Starts Soon
                            </span>
                          )}
                          {batch.isNearlyFull && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400">
                              Near Full
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">{batch.courseName}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                          {batch.enrolledCount} / {batch.capacity}
                        </span>
                        <span className="text-[10px] text-slate-400 block">seats filled ({batch.capacityPct}%)</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          batch.capacityPct >= 90
                            ? "bg-rose-500"
                            : batch.capacityPct >= 75
                            ? "bg-amber-500"
                            : "bg-brand-500"
                        }`}
                        style={{ width: `${batch.capacityPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Upcoming Events & Platform Health Matrix */}
        <div className="space-y-8">
          {/* Upcoming Events Timeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Upcoming Events & Milestones
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                {data?.upcomingEvents ? `${data.upcomingEvents.length} scheduled` : "Chronological"}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (data?.upcomingEvents.length ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <Calendar className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No scheduled upcoming events</p>
                <p className="text-[11px] text-slate-400">Exams, assignments, and batch dates will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {data?.upcomingEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2 rounded-xl bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0 mt-0.5">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {evt.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {evt.courseName} {evt.batchName ? `(${evt.batchName})` : ""}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1 font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(evt.date)}
                        </p>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 shadow-xs shrink-0">
                      {evt.badgeText}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* LMS System Health / Platform Summary Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  LMS Inventory & System Overview
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400">Active metrics</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Courses</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalCourses ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Batches</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalBatches ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Materials</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalMaterials ?? 0}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 text-center">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Exams</span>
                <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">
                  {data?.summaryMetrics.totalExams ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Student Feedback & Satisfaction Intelligence */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Student Feedback & Satisfaction
                </h2>
              </div>
              <Link
                href="/admin/feedback"
                className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center gap-1 cursor-pointer"
              >
                Feedback Hub ({feedbackStats?.totalCount ?? 0}) <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 py-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (feedbackStats?.totalCount ?? 0) === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <MessageSquare className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">No feedback submissions yet</p>
                <p className="text-[11px] text-slate-400">Student evaluations and course feedback will appear here in real time.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 3 Key Real-time Metrics Grid */}
                <div className="grid grid-cols-3 gap-3">
                  {/* Average Rating */}
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/20 text-center">
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider block">
                      Avg Rating
                    </span>
                    <div className="flex items-center justify-center gap-1.5 mt-1">
                      <span className="text-xl font-black text-slate-900 dark:text-white font-sans">
                        {feedbackStats?.averageRating ?? "5.0"}
                      </span>
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-0.5">out of 5.0</span>
                  </div>

                  {/* Pending Action */}
                  <div className="p-3.5 rounded-2xl bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500/20 text-center">
                    <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300 uppercase tracking-wider block">
                      Pending Action
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-white mt-1 block font-sans">
                      {feedbackStats?.pendingCount ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">needs review</span>
                  </div>

                  {/* Resolved */}
                  <div className="p-3.5 rounded-2xl bg-brand-500/10 dark:bg-brand-950/40 border border-brand-500/20 text-center">
                    <span className="text-[10px] font-bold text-brand-700 dark:text-brand-300 uppercase tracking-wider block">
                      Resolved
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-white mt-1 block font-sans">
                      {feedbackStats?.resolvedCount ?? 0}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">addressed</span>
                  </div>
                </div>

                {/* Latest Student Feedback Preview */}
                {recentFeedbacks.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Recent Submissions</span>
                      <Link href="/admin/feedback" className="text-brand-600 dark:text-brand-400 hover:underline font-bold">
                        Review all
                      </Link>
                    </div>

                    <div className="space-y-2">
                      {recentFeedbacks.slice(0, 2).map((item) => (
                        <Link
                          key={item.feedbackId}
                          href={`/admin/feedback/${item.feedbackId}`}
                          className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-3 transition-colors group cursor-pointer block"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate">
                                {item.isAnonymous ? "Anonymous Student" : (item.student?.user?.fullName || "Student")}
                              </p>
                              {item.category && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                                  {item.category}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {item.subject ? `${item.subject}: ` : ""}{item.comment}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 font-bold text-xs">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{item.rating}.0</span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
