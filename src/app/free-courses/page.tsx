"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, Clock, Gift } from "lucide-react";
import { PublicFreeCourse } from "@/types/course.types";
import { getPublicFreeCourses } from "@/services/publicCourse.service";
import { getCourseCoverUrl, stripCourseMetadata } from "@/utils/course";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { LearningLoader } from "@/components/common/LearningLoader";
import { CopyButton } from "@/components/common/CopyButton";
import { FreeCoursesChrome, formatSessionTime } from "@/components/public/FreeCoursesChrome";

import { lmsOrigin } from "@/lib/basePath";
/**
 * Public page listing every active free course. Reachable without logging in,
 * and the one link shared for all free courses.
 */
export default function FreeCoursesPage() {
  const [courses, setCourses] = useState<PublicFreeCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(
    (isCurrent: () => boolean = () => true) =>
      getPublicFreeCourses()
        .then((data) => {
          if (isCurrent()) {
            setCourses(data);
            setError(null);
          }
        })
        .catch((err) => {
          if (isCurrent()) setError(err instanceof Error ? err.message : "Unable to load free courses right now.");
        })
        .finally(() => {
          if (isCurrent()) setIsLoading(false);
        }),
    []
  );

  useEffect(() => {
    let current = true;
    fetchCourses(() => current);
    return () => {
      current = false;
    };
  }, [fetchCourses]);

  function load() {
    setIsLoading(true);
    setError(null);
    fetchCourses();
  }

  return (
    <FreeCoursesChrome>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-[11px] font-bold text-[#1d4ed8] uppercase tracking-wide">
            <Gift className="w-3.5 h-3.5" /> Free for everyone
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 mt-3 mb-1">Free Courses</h1>
          <p className="text-sm text-slate-600 max-w-xl m-0">
            Join any of these courses at no cost. No account or login needed: open a course and join its live
            sessions.
          </p>
        </div>
        <CopyButton
          text={() => `${lmsOrigin()}/free-courses`}
          label="Copy page link"
          className="self-start sm:self-auto"
        />
      </section>

      {isLoading && (
        <div className="py-16 flex justify-center">
          <LearningLoader text="Loading free courses" />
        </div>
      )}

      {!isLoading && error && (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <p className="text-sm font-semibold text-rose-700 m-0">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 text-xs font-semibold text-[#1d4ed8] underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !error && courses.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <Gift className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 m-0">No free courses are open right now</p>
          <p className="text-xs text-slate-500 mt-1 m-0">Check back soon: new free courses are added here.</p>
        </div>
      )}

      {!isLoading && !error && courses.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);
            const synopsis = stripCourseMetadata(course.description);
            const next = course.upcomingSessions[0];
            const nextTime = next ? formatSessionTime(next.scheduledStartAt, next.scheduledEndAt) : null;

            return (
              <Link
                key={course.courseId}
                href={`/free-courses/${course.courseId}`}
                className="group bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col hover:border-brand-300 hover:shadow-md transition-all"
              >
                {coverUrl ? (
                  <CourseCoverImage src={coverUrl} alt={`${course.courseName} cover`} className="aspect-video" />
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center">
                    <Gift className="w-10 h-10 text-brand-300" />
                  </div>
                )}

                <div className="p-4 flex flex-col gap-2 flex-1">
                  <h2 className="text-base font-bold text-slate-900 leading-snug m-0 group-hover:text-[#1d4ed8] transition-colors">
                    {course.courseName}
                  </h2>
                  {synopsis && <p className="text-xs text-slate-600 line-clamp-3 m-0">{synopsis}</p>}

                  <div className="mt-auto pt-3 flex flex-col gap-1.5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" /> {course.durationWeeks}{" "}
                      {course.durationWeeks === 1 ? "week" : "weeks"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {nextTime ? `Next session: ${nextTime.date}` : "Sessions to be announced"}
                    </span>
                  </div>

                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8]">
                    View course <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </FreeCoursesChrome>
  );
}
