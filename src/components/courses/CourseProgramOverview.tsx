"use client";

import React, { useState } from "react";
import { Course, CourseModule } from "@/types/course.types";
import { formatCurrency } from "@/utils/currency";
import {
  stripCourseMetadata,
  getCourseCoverUrl,
  deliveryOptionFormat,
  COURSE_FORMAT_LABELS,
} from "@/utils/course";
import { CourseCoverImage } from "./CourseCoverImage";

export { stripCourseMetadata };

interface CourseProgramOverviewProps {
  course: Course;
}

export const DEFAULT_CURRICULUM_TOPICS = [
  "COURSE INTRODUCTION AND LEARNING OUTCOMES",
  "CORE CONCEPTS AND FOUNDATIONS",
  "KEY THEORIES AND PRINCIPLES",
  "APPLYING KNOWLEDGE TO REAL-WORLD PROBLEMS",
  "CASE STUDIES AND WORKED EXAMPLES",
  "PRACTICAL SKILLS AND EXERCISES",
  "REVISION AND CONSOLIDATION",
  "EXAM TECHNIQUE AND PRACTICE PAPERS",
];

export interface CourseOverviewMetadata {
  synopsis: string;
  instructor: string;
  deliveryModes: string[];
  whoCanApply: string[];
  level: string;
}

/** How a course's classes are held: shown as "Mode of Delivery" */
export const CLASS_MODES = ["Online", "Physical", "Hybrid"] as const;
export type ClassMode = (typeof CLASS_MODES)[number];

/** The class mode from saved delivery lines (older courses saved free text such as "Online access") */
export function classModeFrom(lines: string[] | undefined | null): ClassMode {
  const text = (lines || []).join(" ").toLowerCase();
  if (text.includes("hybrid") || (/(online|virtual|zoom)/.test(text) && /(physical|in-person|in person|classroom|on-site|onsite)/.test(text))) return "Hybrid";
  if (/(physical|in-person|in person|classroom|on-site|onsite)/.test(text)) return "Physical";
  return "Online";
}

export function parseCourseOverviewMetadata(course: Pick<Course, "description">): CourseOverviewMetadata {
  const defaultInstructor = "CITECH Learning Hub Faculty";
  const defaultDeliveryModes: string[] = ["Online"];
  const defaultApplicants: string[] = [
    "Students preparing for exams",
    "Professionals building new skills",
  ];
  const defaultLevel = "Exam Prep";

  if (!course.description) {
    return {
      synopsis: "A structured programme combining live sessions, recordings, study materials and practice assessments to help learners reach their goals.",
      instructor: defaultInstructor,
      deliveryModes: defaultDeliveryModes,
      whoCanApply: defaultApplicants,
      level: defaultLevel,
    };
  }

  const match = course.description.match(/<!--\s*METADATA:\s*(\{[\s\S]*?\})\s*-->/i);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      const cleanSynopsis = stripCourseMetadata(course.description);
      return {
        synopsis: cleanSynopsis || "A structured programme combining live sessions, recordings, study materials and practice assessments to help learners reach their goals.",
        instructor: typeof meta.instructor === "string" ? meta.instructor : defaultInstructor,
        deliveryModes: Array.isArray(meta.deliveryModes) && meta.deliveryModes.length > 0 ? [classModeFrom(meta.deliveryModes as string[])] : defaultDeliveryModes,
        whoCanApply: Array.isArray(meta.whoCanApply) && meta.whoCanApply.length > 0 ? (meta.whoCanApply as string[]) : defaultApplicants,
        level: typeof meta.level === "string" ? meta.level : defaultLevel,
      };
    } catch {
      // Fall through to plain text fallback
    }
  }

  return {
    synopsis: stripCourseMetadata(course.description),
    instructor: defaultInstructor,
    deliveryModes: defaultDeliveryModes,
    whoCanApply: defaultApplicants,
    level: defaultLevel,
  };
}

export function serializeCourseOverviewMetadata(meta: {
  instructor?: string;
  level?: string;
  deliveryModes?: string[];
  whoCanApply?: string[];
}): string {
  return `<!-- METADATA: ${JSON.stringify(meta)} -->`;
}

export function CourseProgramOverview({
  course,
}: CourseProgramOverviewProps) {
  const [curriculumViewMode, setCurriculumViewMode] = useState<"text" | "pdf">("text");

  const meta = parseCourseOverviewMetadata(course);
  const modulesList: CourseModule[] = course.modules || [];
  const isMultiModule = modulesList.length > 1;
  const singleModule = modulesList.length === 1 ? modulesList[0] : null;

  // The curriculum is the course's own content: its modules, in order. A course run as one
  // unified module shows that module's curriculum topics (one per line) instead.
  const orderedModules = [...modulesList]
    .filter((m) => m.status !== "INACTIVE")
    .sort((a, b) => a.moduleOrder - b.moduleOrder);
  const singleModuleTopics = (singleModule?.curriculumText || "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const curriculumTopics: string[] =
    singleModule && singleModuleTopics.length > 0 ? singleModuleTopics : orderedModules.map((m) => m.moduleName);

  // Calculate duration in months
  const durationMonths = Math.max(1, Math.round(course.durationWeeks / 4));

  // Determine course brochure PDF url if available
  const pdfUrl = singleModule?.curriculumPdfUrl || modulesList.find((m) => m.curriculumPdfUrl)?.curriculumPdfUrl;

  const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);

  return (
    <div className="w-full font-sans text-slate-800 dark:text-slate-200">
      {coverUrl && (
        <CourseCoverImage
          src={coverUrl}
          alt={`${course.courseName} cover`}
          className="w-full aspect-[16/6] rounded-2xl border border-slate-200 dark:border-slate-700 mb-6"
        />
      )}
      {/* Main 2-Column Responsive Layout matching reference screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Overview, Delivery, Who Can Apply, Curriculum */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Program Overview */}
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight m-0">
              Program Overview
            </h2>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 m-0">
              By {meta.instructor}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-1 whitespace-pre-wrap">
              {meta.synopsis}
            </p>
          </div>

          {/* Mode of Delivery */}
          <div className="space-y-2.5 pt-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
              Mode of Delivery
            </h3>
            <ul className="space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-400 list-disc marker:text-slate-400 dark:marker:text-slate-600">
              {meta.deliveryModes.map((mode: string, idx: number) => (
                <li key={idx} className="leading-normal">{mode}</li>
              ))}
              {course.isFree && (
                <li className="leading-normal">Free course, open to everyone without login</li>
              )}
              {!course.isFree && course.deliveryOptions?.map((opt) => (
                <li key={opt.deliveryOptionId || `${deliveryOptionFormat(opt)}-${opt.mode}`} className="leading-normal">
                  {COURSE_FORMAT_LABELS[deliveryOptionFormat(opt)]}:{" "}
                  {opt.mode === "INDIVIDUAL" ? "Individual 1-on-1 Mentorship & Tutoring" : "Group Cohort Class Delivery"}
                </li>
              ))}
              {!course.isFree && course.physicalVenue && (
                <li className="leading-normal whitespace-pre-line">Venue: {course.physicalVenue}</li>
              )}
            </ul>
          </div>

          {/* Who Can Apply */}
          <div className="space-y-2.5 pt-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
              Who Can Apply
            </h3>
            <ul className="space-y-1.5 pl-4 text-xs text-slate-600 dark:text-slate-400 list-disc marker:text-slate-400 dark:marker:text-slate-600">
              {meta.whoCanApply.map((item: string, idx: number) => (
                <li key={idx} className="leading-normal">{item}</li>
              ))}
            </ul>
          </div>

          {/* Multi-Module List Banner (if multi-module) */}
          {isMultiModule && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
                  Course Modules ({modulesList.length})
                </h3>
                <span className="text-[11px] font-semibold text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-800/60">
                  Modular Curriculum
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {modulesList.map((m) => (
                  <div
                    key={m.moduleId}
                    className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-xs flex items-center gap-3"
                  >
                    {m.bannerImageUrl ? (
                      <img
                        src={m.bannerImageUrl}
                        alt={m.moduleName}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-100 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-400 font-bold text-xs flex items-center justify-center shrink-0 border border-brand-100 dark:border-brand-800/50">
                        M{m.moduleOrder}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate m-0">
                        {m.moduleName}
                      </h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate m-0 mt-0.5">
                        {m.description || "Module syllabus & learning objectives"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Curriculum Section */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-950 dark:text-white tracking-tight m-0">
                Curriculum
              </h3>

              {pdfUrl && (
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCurriculumViewMode("text")}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      curriculumViewMode === "text"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    Topics List
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurriculumViewMode("pdf")}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      curriculumViewMode === "pdf"
                        ? "bg-white dark:bg-slate-700 text-brand-800 dark:text-brand-400 shadow-xs"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    PDF Mode
                  </button>
                </div>
              )}
            </div>

            {/* If PDF Mode selected */}
            {curriculumViewMode === "pdf" && pdfUrl ? (
              <div className="p-4 bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/60 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-brand-950 dark:text-brand-200 m-0">Official Course Syllabus &amp; Curriculum PDF</h5>
                    <p className="text-[11px] text-brand-700 dark:text-brand-400 m-0 mt-0.5">High-resolution syllabus document</p>
                  </div>
                </div>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  View PDF
                </a>
              </div>
            ) : (
              /* Text mode: 2-column checklist matching the reference screenshot */
              curriculumTopics.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-500">
                No curriculum yet. Add modules in the Modules tab and they appear here.
              </p>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 pt-1">
                {curriculumTopics.map((topic, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 font-semibold tracking-wide">
                    {/* Emerald circular checkmark matching reference design */}
                    <div className="w-5 h-5 rounded-full border border-brand-600 dark:border-brand-500 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    <span className="leading-snug">{topic}</span>
                  </div>
                ))}
              </div>
              )
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Floating / Sticky Course Details Card */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-800 dark:border-slate-700/80 rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-7 space-y-6 sticky top-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white m-0">
              Course Details
            </h3>

            <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {/* Course Fee */}
              <div className="pt-0">
                <span className="text-slate-400 dark:text-slate-400 font-medium block">Course Fee</span>
                <span className="text-base font-extrabold text-slate-950 dark:text-white block mt-1 tracking-tight">
                  {course.isFree ? "Free" : formatCurrency(course.price, course.currencyCode || "LKR")}
                </span>
              </div>

              {/* Duration / Mode */}
              <div className="pt-3.5">
                <span className="text-slate-400 dark:text-slate-400 font-medium block">Duration/Mode</span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">
                  {durationMonths} Months ({course.durationWeeks} Weeks)
                </span>
              </div>

              {/* Level */}
              <div className="pt-3.5">
                <span className="text-slate-400 dark:text-slate-400 font-medium block">Level</span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block mt-1">
                  {meta.level}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
