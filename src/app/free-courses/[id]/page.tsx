"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, Clock, Gift, Video } from "lucide-react";
import { PublicFreeCourse } from "@/types/course.types";
import { getPublicFreeCourse } from "@/services/publicCourse.service";
import { getCourseCoverUrl } from "@/utils/course";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { parseCourseOverviewMetadata } from "@/components/courses/CourseProgramOverview";
import { LearningLoader } from "@/components/common/LearningLoader";
import { CopyButton } from "@/components/common/CopyButton";
import {
  FreeCoursesChrome,
  formatSessionTime,
  isSessionLive,
} from "@/components/public/FreeCoursesChrome";

import { lmsOrigin } from "@/lib/basePath";
/** The class can be joined from 30 minutes before the start until 30 minutes after the end */
function canJoinNow(session: { scheduledStartAt: string; scheduledEndAt: string }, now = Date.now()) {
  return (
    now >= new Date(session.scheduledStartAt).getTime() - 30 * 60 * 1000 &&
    now <= new Date(session.scheduledEndAt).getTime() + 30 * 60 * 1000
  );
}

/** Public, no-login page for one free course: overview, curriculum and live sessions to join */
export default function FreeCourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courseId = Number(resolvedParams.id);

  const [course, setCourse] = useState<PublicFreeCourse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);

  const fetchCourse = useCallback(
    (isCurrent: () => boolean = () => true) => {
      const request =
        Number.isInteger(courseId) && courseId > 0
          ? getPublicFreeCourse(courseId)
          : Promise.reject(Object.assign(new Error("Not found"), { statusCode: 404 }));
      return request
        .then((data) => {
          if (isCurrent()) {
            setCourse(data);
            setError(null);
          }
        })
        .catch((err) => {
          if (!isCurrent()) return;
          const status = (err as { statusCode?: number }).statusCode;
          setError(
            status === 404
              ? { message: "This free course is not available.", notFound: true }
              : { message: err instanceof Error ? err.message : "Unable to load this course.", notFound: false }
          );
        })
        .finally(() => {
          if (isCurrent()) setIsLoading(false);
        });
    },
    [courseId]
  );

  useEffect(() => {
    let current = true;
    fetchCourse(() => current);
    return () => {
      current = false;
    };
  }, [fetchCourse]);

  function load() {
    setIsLoading(true);
    setError(null);
    fetchCourse();
  }

  const backLink = (
    <Link href="/free-courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1d4ed8] mb-5">
      <ArrowLeft className="w-3.5 h-3.5" /> All free courses
    </Link>
  );

  if (isLoading) {
    return (
      <FreeCoursesChrome>
        <div className="py-16 flex justify-center">
          <LearningLoader text="Loading course" />
        </div>
      </FreeCoursesChrome>
    );
  }

  if (error || !course) {
    return (
      <FreeCoursesChrome>
        {backLink}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <Gift className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 m-0">{error?.message}</p>
          {error && !error.notFound && (
            <button type="button" onClick={load} className="mt-3 text-xs font-semibold text-[#1d4ed8] underline cursor-pointer">
              Try again
            </button>
          )}
        </div>
      </FreeCoursesChrome>
    );
  }

  const meta = parseCourseOverviewMetadata(course);
  const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);
  const singleModule = course.modules.length === 1 ? course.modules[0] : null;
  const topics = (singleModule?.curriculumText || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <FreeCoursesChrome>
      {backLink}

      {coverUrl && (
        <CourseCoverImage
          src={coverUrl}
          alt={`${course.courseName} cover`}
          className="w-full aspect-[16/6] rounded-2xl border border-slate-200 mb-6"
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-[11px] font-bold text-[#1d4ed8] uppercase tracking-wide">
              <Gift className="w-3.5 h-3.5" /> Free course
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 mt-3 mb-1">{course.courseName}</h1>
            <p className="text-sm font-semibold text-slate-600 m-0">By {meta.instructor}</p>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap mt-3 mb-0">{meta.synopsis}</p>
          </div>

          {course.modules.length > 1 && (
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide mb-3">Modules</h2>
              <ol className="flex flex-col gap-2 m-0 p-0 list-none">
                {course.modules.map((m, idx) => (
                  <li key={m.moduleId} className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-200/90">
                    <span className="w-6 h-6 rounded-full bg-brand-50 border border-brand-200 text-[#1d4ed8] text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="text-sm font-bold text-slate-900 block">{m.moduleName}</span>
                      {m.description && <span className="text-xs text-slate-600 block mt-0.5">{m.description}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {topics.length > 0 && (
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide mb-3">What you will cover</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {topics.map((topic, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-800 font-semibold">
                    <span className="w-5 h-5 rounded-full border border-brand-600 text-brand-600 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="leading-snug">{topic}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-slate-900 m-0">Live Sessions</h2>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3.5 h-3.5" /> {course.durationWeeks} {course.durationWeeks === 1 ? "week" : "weeks"}
              </span>
            </div>

            {course.upcomingSessions.length === 0 ? (
              <p className="text-xs text-slate-500 m-0">
                Session times will be announced soon. Check this page again later.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5 m-0 p-0 list-none">
                {course.upcomingSessions.map((session) => {
                  const { date, time } = formatSessionTime(session.scheduledStartAt, session.scheduledEndAt);
                  const live = isSessionLive(session);
                  return (
                    <li
                      key={session.sessionId}
                      className={`p-3 rounded-xl border ${live ? "border-brand-400 bg-brand-50/60" : "border-slate-200 bg-slate-50/60"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 block truncate">
                            {session.title || `Session ${session.sessionNumber}`}
                          </span>
                          <span className="flex items-center gap-1 text-[11px] text-slate-600 mt-1">
                            <CalendarDays className="w-3.5 h-3.5 shrink-0" /> {date}
                          </span>
                          <span className="text-[11px] text-slate-500 block mt-0.5">{time}</span>
                        </div>
                        {canJoinNow(session) ? (
                          <Link
                            href={`/free-courses/${courseId}/live/${session.sessionId}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] font-bold shrink-0 transition-colors"
                          >
                            <Video className="w-3.5 h-3.5" /> {live ? "Join now" : "Join"}
                          </Link>
                        ) : (
                          <span className="text-[10px] text-slate-400 shrink-0">Opens 30 min before</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-[10px] text-slate-400 m-0">Times are shown in your local time zone.</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col gap-2">
            <h2 className="text-sm font-bold text-slate-900 m-0">Share with others</h2>
            <p className="text-xs text-slate-600 m-0">This link lists all of our free courses.</p>
            <CopyButton text={() => `${lmsOrigin()}/free-courses`} label="Copy link" className="self-start" />
          </div>
        </aside>
      </div>
    </FreeCoursesChrome>
  );
}
