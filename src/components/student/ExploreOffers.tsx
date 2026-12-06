"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck, GraduationCap, MapPin, Presentation, Sparkles } from "lucide-react";
import { API_ORIGIN } from "@/services/api";
import { getStudentWorkshops, posterSrc } from "@/services/workshop.service";
import { formatFee, formatWorkshopDate, formatWorkshopTime } from "@/components/workshops/workshopDisplay";
import type { PublicWorkshop } from "@/types/workshop.types";

/** The public website, where new course registrations are made */
export const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "http://localhost:3100").replace(/\/$/, "");

interface PublicCourse {
  courseId: number;
  courseName: string;
  synopsis: string;
  level: string | null;
  deliveryModes: string[];
  durationWeeks: number;
  isFree: boolean;
  isFeatured: boolean;
  currencyCode: string | null;
  coverImageKey: string | null;
  offer: { label: string; endsAt: string } | null;
  deliveryOptions: { price: number; originalPrice?: number; offerPrice?: number | null }[];
}

const money = (amount: number, currency: string | null) =>
  `${currency || "LKR"} ${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function useOffers() {
  const [courses, setCourses] = useState<PublicCourse[] | null>(null);
  const [workshops, setWorkshops] = useState<{ open: PublicWorkshop[]; mine: Set<number> } | null>(null);
  useEffect(() => {
    fetch(`${API_ORIGIN}/api/public/courses`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCourses(Array.isArray(d?.data) ? d.data : []))
      .catch(() => setCourses([]));
    getStudentWorkshops().then(
      (d) =>
        setWorkshops({
          open: d.workshops.filter((w) => w.isBookable),
          mine: new Set(
            [...d.myBookings, ...d.pendingBookings].map((b) => b.workshop?.workshopId).filter((id): id is number => typeof id === "number")
          ),
        }),
      () => setWorkshops({ open: [], mine: new Set() })
    );
  }, []);
  return { courses, workshops };
}

function CourseCard({ course }: { course: PublicCourse }) {
  const prices = course.deliveryOptions.map((o) => o.price).filter((p) => p > 0);
  const from = prices.length ? Math.min(...prices) : null;
  const href = course.isFree ? `${WEBSITE_URL}/courses/citech-${course.courseId}` : `${WEBSITE_URL}/register?id=citech-${course.courseId}`;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="relative h-36 bg-gradient-to-br from-brand-600 to-brand-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${API_ORIGIN}/api/public/courses/${course.courseId}/cover`}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
        />
        {course.offer && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow">{course.offer.label}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-bold leading-snug text-slate-900 dark:text-white">{course.courseName}</h3>
        <p className="text-xs text-slate-500">
          {[course.level, course.deliveryModes[0], `${course.durationWeeks} weeks`].filter(Boolean).join(" · ")}
        </p>
        <p className="line-clamp-3 text-xs text-slate-600 dark:text-slate-300">{course.synopsis}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <span className="text-sm font-bold text-brand-700 dark:text-brand-300">
            {course.isFree ? "Free" : from !== null ? `From ${money(from, course.currencyCode)}` : ""}
          </span>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
          >
            {course.isFree ? "View" : "Register"} <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

function WorkshopCard({ workshop, booked }: { workshop: PublicWorkshop; booked: boolean }) {
  const poster = posterSrc(workshop);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className="h-36 w-full object-cover" />
      ) : (
        <div className="flex h-36 items-center justify-center bg-gradient-to-br from-sky-500 to-brand-700">
          <Presentation className="h-10 w-10 text-white/80" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-bold leading-snug text-slate-900 dark:text-white">{workshop.title}</h3>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarCheck className="h-3.5 w-3.5" /> {formatWorkshopDate(workshop.startsAt)} · {formatWorkshopTime(workshop.startsAt)}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5" /> {workshop.venue}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <span className="text-sm font-bold text-brand-700 dark:text-brand-300">{formatFee(workshop.price, workshop.currencyCode)}</span>
          {booked ? (
            <Link href="/student/workshops" className="text-xs font-semibold text-emerald-700 hover:underline">
              You are registered
            </Link>
          ) : (
            <Link
              href="/student/workshops"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Book a seat <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** Courses open for registration and upcoming workshops: everything on offer */
export function ExploreOffers({ compact = false }: { compact?: boolean }) {
  const { courses, workshops } = useOffers();
  const paidOrFree = (courses ?? []).slice().sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  const shownCourses = compact ? paidOrFree.slice(0, 3) : paidOrFree;
  const openWorkshops = (workshops?.open ?? []).filter((w) => !compact || !workshops?.mine.has(w.workshopId));
  const shownWorkshops = compact ? openWorkshops.slice(0, 3) : openWorkshops;

  if (compact && courses && workshops && shownCourses.length === 0 && shownWorkshops.length === 0) return null;

  return (
    <div className="space-y-6">
      {compact && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-brand-600" /> Explore courses &amp; workshops
          </h2>
          <Link href="/student/explore" className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
            See all
          </Link>
        </div>
      )}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <GraduationCap className="h-4 w-4 text-brand-600" /> Courses open for registration
        </h3>
        {!courses ? (
          <p className="text-xs text-slate-500">Loading courses…</p>
        ) : shownCourses.length === 0 ? (
          <p className="text-xs text-slate-500">New courses will appear here.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shownCourses.map((c) => (
              <CourseCard key={c.courseId} course={c} />
            ))}
          </div>
        )}
      </section>
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Presentation className="h-4 w-4 text-brand-600" /> Upcoming workshops
        </h3>
        {!workshops ? (
          <p className="text-xs text-slate-500">Loading workshops…</p>
        ) : shownWorkshops.length === 0 ? (
          <p className="text-xs text-slate-500">New workshops will appear here as soon as they are announced.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shownWorkshops.map((w) => (
              <WorkshopCard key={w.workshopId} workshop={w} booked={workshops.mine.has(w.workshopId)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
