'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingsApi,
  StudentRecordingCourse,
  StudentRecordingItem,
} from '@/lib/student-recordings-api';
import { getCourseCoverUrl } from '@/utils/course';
import { CourseCoverImage } from '@/components/courses/CourseCoverImage';
import { useAuth } from '@/context/AuthContext';
import SearchBar from '@/components/common/SearchBar';
import { Video, Play, Lock, AlertCircle, CreditCard, X, ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { LearningLoader } from '@/components/common/LearningLoader';

/** Remembers the open course while the student watches a recording and comes back */
const COURSE_KEY = 'student.recordings.courseId';

export default function StudentLearnDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  // State
  const [recordings, setRecordings] = useState<StudentRecordingItem[]>([]);
  const [courses, setCourses] = useState<StudentRecordingCourse[]>([]);
  // Two steps, like Course Materials: pick a course, then its recordings
  const [courseId, setCourseId] = useState<number | null>(null);
  const [studentName, setStudentName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<string>('All Modules');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lockedModalItem, setLockedModalItem] = useState<StudentRecordingItem | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentRecordingsApi({
        search: searchQuery,
      });
      setRecordings(res.recordings || []);
      const list = res.courses || [];
      setCourses(list);
      // Coming back from a recording: reopen the course the student was in
      const saved = Number(window.sessionStorage.getItem(COURSE_KEY));
      if (saved && list.some((c) => c.course_id === saved)) setCourseId((current) => current ?? saved);
      if (res.student_name) {
        setStudentName(res.student_name);
      }
    } catch (err: any) {
      console.error('Failed to load student recordings:', err);
      setError(err?.message || 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  const selectedCourse = courses.find((c) => c.course_id === courseId) || null;
  const isCoursePicker = courseId === null;

  // Recordings of the open course only
  const courseRecordings = useMemo(
    () => (courseId === null ? [] : recordings.filter((r) => r.course_id === courseId)),
    [recordings, courseId]
  );

  const openCourse = (id: number) => {
    setCourseId(id);
    setActiveTab('All Modules');
    window.sessionStorage.setItem(COURSE_KEY, String(id));
  };

  const backToCourses = () => {
    setCourseId(null);
    setActiveTab('All Modules');
    setSearchQuery('');
    window.sessionStorage.removeItem(COURSE_KEY);
  };

  // Extract unique module tabs dynamically from the open course's recordings
  const moduleTabs = useMemo(() => {
    const modules = new Set<string>();
    courseRecordings.forEach((r) => {
      if (r.module_name && r.module_name.trim()) {
        modules.add(r.module_name.trim());
      }
    });
    return ['All Modules', ...Array.from(modules)];
  }, [courseRecordings]);

  // Filter recordings by selected module tab
  const filteredRecordings = useMemo(() => {
    if (activeTab === 'All Modules') return courseRecordings;
    return courseRecordings.filter((r) => r.module_name === activeTab);
  }, [courseRecordings, activeTab]);

  const handleCardClick = (rec: StudentRecordingItem) => {
    if (rec.is_locked) {
      setLockedModalItem(rec);
      return;
    }
    router.push(`/student/learn/${rec.material_id}`);
  };

  const displayName = user?.fullName || studentName || 'Student';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          {!isCoursePicker && (
            <button
              type="button"
              onClick={backToCourses}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors mb-2 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              All courses
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <Video className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isCoursePicker ? 'Lectures & Recordings' : selectedCourse?.course_name || 'Lectures & Recordings'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            {isCoursePicker
              ? 'Choose a course to see its lectures and video recordings.'
              : `${selectedCourse?.batch_name ? selectedCourse.batch_name + ' · ' : ''}lectures and video recordings of this course.`}
          </p>

          {!isCoursePicker && courseRecordings.length > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {courseRecordings.length}
              </span>
            </div>
          )}
        </div>

        {!isCoursePicker && (
        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0 w-full sm:w-auto">
          <div className="w-full sm:w-64">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search lectures..."
              showShortcutHint={false}
              size="sm"
            />
          </div>
        </div>
        )}
      </div>

      {/* Step 1: pick a course */}
      {isCoursePicker && !loading && !error && (
        courses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">No courses yet</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
              Recordings for the courses you are enrolled in will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {courses.map((course) => (
              <button
                key={course.course_id}
                type="button"
                onClick={() => openCourse(course.course_id)}
                className="text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex items-start gap-3 hover:border-primary/60 hover:shadow-sm transition-all cursor-pointer"
              >
                {course.cover_image_key ? (
                  <CourseCoverImage
                    src={getCourseCoverUrl(course.course_id, course.cover_image_key)}
                    compact
                    className="w-16 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary dark:text-brand-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0 truncate">{course.course_name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">
                    {course.recording_count} {course.recording_count === 1 ? 'recording' : 'recordings'}
                    {course.duration_weeks ? ` · ${course.duration_weeks} weeks` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 m-0 truncate">{course.batch_name}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        )
      )}

      {/* Step 2: the open course's recordings */}
      {(!isCoursePicker || loading || error) && (
      <div className="w-full space-y-6">

        {/* Dynamic Filter Tabs */}
        {moduleTabs.length > 1 && (
          <div className="flex items-center gap-md overflow-x-auto pb-sm border-b border-outline-variant scrollbar-hide">
            {moduleTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`font-label-md text-label-md px-sm py-xs whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'text-primary font-bold border-b-2 border-primary'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}

        {/* Bento Grid / Cards */}
        {loading ? (
          <div className="py-20 text-center flex items-center justify-center">
            <LearningLoader
              size={56}
              speed={2.2}
              text="Loading Curriculum Modules & Recordings..."
            />
          </div>
        ) : error ? (
          <div className="p-lg bg-error-container/10 border border-error/20 rounded-xl flex items-center gap-md text-error">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-sm">Failed to load recordings</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">{error}</p>
            </div>
          </div>
        ) : filteredRecordings.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-4 bg-surface-container-lowest rounded-2xl border border-outline-variant p-8">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Video className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-on-surface">No recordings found</h3>
              <p className="text-sm text-on-surface-variant mt-1 max-w-sm">
                {searchQuery
                  ? `No video recordings matching "${searchQuery}". Try another search term.`
                  : activeTab !== 'All Modules'
                  ? `No recordings found under ${activeTab}.`
                  : `No recordings have been shared for ${selectedCourse?.course_name || 'this course'} yet.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-lg">
            {filteredRecordings.map((rec) => {
              if (rec.is_locked) {
                const isPaymentLocked = rec.lock_reason === 'PAYMENT_OVERDUE';
                // Locked / Restricted Card
                return (
                  <div
                    key={rec.material_id}
                    onClick={() => handleCardClick(rec)}
                    className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col cursor-pointer opacity-85 group shadow-sm hover:border-amber-400/60 transition-all"
                  >
                    <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                      {rec.thumbnail_url ? (
                        <img
                          src={rec.thumbnail_url}
                          alt={rec.title}
                          className="w-full h-full object-cover grayscale opacity-40"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center opacity-40">
                          <Video className="w-12 h-12 text-slate-500" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[2px]">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-xs shadow-sm ${
                          isPaymentLocked ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-surface/90 text-on-surface-variant border border-outline-variant'
                        }`}>
                          <Lock className="w-4 h-4" />
                        </div>
                        <span className={`font-label-sm text-label-sm px-2.5 py-1 rounded-full font-semibold ${
                          isPaymentLocked
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            : 'bg-surface/90 text-on-surface-variant border border-outline-variant'
                        }`}>
                          {isPaymentLocked ? 'Payment Overdue' : 'Access restricted'}
                        </span>
                      </div>
                    </div>
                    <div className="p-md flex flex-col gap-sm flex-1">
                      {rec.module_name && (
                        <div className="flex items-center gap-xs">
                          <span className="bg-surface-container-highest px-2 py-0.5 rounded text-xs font-medium text-on-surface-variant">
                            {rec.module_name}
                          </span>
                        </div>
                      )}
                      <h3 className="font-headline-sm text-headline-sm text-on-surface-variant line-clamp-2">
                        {rec.title}
                      </h3>
                      <div className="mt-auto pt-sm">
                        <p className={`font-body-sm text-body-sm ${isPaymentLocked ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-on-surface-variant'}`}>
                          {isPaymentLocked
                            ? 'Installment payment overdue. Tap to view payment options.'
                            : 'Complete prerequisite module requirements to unlock.'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              // Active Playable Cards
              return (
                <div
                  key={rec.material_id}
                  onClick={() => handleCardClick(rec)}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col group cursor-pointer hover:shadow-md hover:border-primary/40 transition-all duration-300"
                >
                  <div className="relative w-full aspect-video bg-slate-900 overflow-hidden flex items-center justify-center">
                    {rec.thumbnail_url ? (
                      <img
                        src={rec.thumbnail_url}
                        alt={rec.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 via-slate-900 to-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                        <Video className="w-12 h-12 text-primary/40" />
                      </div>
                    )}

                    {/* Play Overlay */}
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 text-white ml-0.5 fill-white" />
                      </div>
                    </div>

                    {rec.duration_label && (
                      <div className="absolute bottom-2 right-2 bg-black/75 text-white font-mono text-[11px] px-2 py-0.5 rounded backdrop-blur-sm">
                        {rec.duration_label}
                      </div>
                    )}
                  </div>

                  <div className="p-md flex flex-col gap-sm flex-1">
                    <div className="flex items-center gap-xs flex-wrap">
                      {rec.module_name && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded text-xs font-semibold text-on-surface-variant">
                          {rec.module_name}
                        </span>
                      )}
                      {rec.category && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded text-xs text-on-surface-variant">
                          {rec.category}
                        </span>
                      )}
                    </div>

                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                      {rec.title}
                    </h3>

                    <div className="mt-auto pt-sm flex flex-col gap-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {rec.watched_pct > 0 ? `Watched ${rec.watched_pct}%` : 'Not started'}
                        </span>
                        {rec.watched_pct > 0 && (
                          <span className="font-label-sm text-label-sm text-primary font-bold flex items-center gap-1">
                            Resume
                          </span>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${rec.watched_pct}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Locked Recording Modal */}
      {lockedModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => setLockedModalItem(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <Lock className="h-7 w-7" />
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Content Locked
              </h3>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {lockedModalItem.lock_reason === 'PAYMENT_OVERDUE' ? (
                  <>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lockedModalItem.title}
                    </strong>{" "}
                    is locked because an installment deadline has passed. All recordings and materials from your previously paid periods remain accessible.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800 dark:text-slate-200">
                      {lockedModalItem.title}
                    </strong>{" "}
                    is restricted. Complete previous coursework requirements to unlock.
                  </>
                )}
              </p>

              <div className="mt-6 flex w-full flex-col gap-2.5">
                {lockedModalItem.lock_reason === 'PAYMENT_OVERDUE' ? (
                  <Link
                    href="/student/payments"
                    onClick={() => setLockedModalItem(null)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 py-3 text-sm font-semibold text-white shadow transition hover:from-amber-700 hover:to-amber-800"
                  >
                    <CreditCard className="h-4 w-4" />
                    Go to Payments & Settle Balance
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={() => setLockedModalItem(null)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

