import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, Gift, Loader2, Send } from "lucide-react";
import { FreeCourseNotifyResult, FreeCourseShare } from "../../types/course.types";
import { getFreeCourseShare, notifyStudentsAboutFreeCourse } from "../../services/course.service";
import { CopyButton } from "../common/CopyButton";
import { Button } from "../ui/Button";

interface FreeCourseSharePanelProps {
  courseId: number;
  /** Result of a notification already sent (e.g. right after creating the course) */
  initialNotifyResult?: FreeCourseNotifyResult | null;
  /** Error from a notification attempt already made */
  initialNotifyError?: string | null;
}

export function FreeCourseSharePanel({
  courseId,
  initialNotifyResult = null,
  initialNotifyError = null,
}: FreeCourseSharePanelProps) {
  const [share, setShare] = useState<FreeCourseShare | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifyResult, setNotifyResult] = useState<FreeCourseNotifyResult | null>(initialNotifyResult);
  const [notifyError, setNotifyError] = useState<string | null>(initialNotifyError);
  const [isNotifying, setIsNotifying] = useState(false);

  const fetchShare = useCallback(
    (isCurrent: () => boolean = () => true) =>
      getFreeCourseShare(courseId)
        .then((data) => {
          if (isCurrent()) {
            setShare(data);
            setLoadError(null);
          }
        })
        .catch((err) => {
          if (isCurrent()) setLoadError(err instanceof Error ? err.message : "Could not load the share details.");
        })
        .finally(() => {
          if (isCurrent()) setIsLoading(false);
        }),
    [courseId]
  );

  useEffect(() => {
    let current = true;
    fetchShare(() => current);
    return () => {
      current = false;
    };
  }, [fetchShare]);

  function load() {
    setIsLoading(true);
    setLoadError(null);
    fetchShare();
  }

  async function handleNotify() {
    setIsNotifying(true);
    setNotifyError(null);
    try {
      setNotifyResult(await notifyStudentsAboutFreeCourse(courseId));
    } catch (err) {
      setNotifyError(err instanceof Error ? err.message : "Could not notify students.");
    } finally {
      setIsNotifying(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-4 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" /> Preparing share message…
      </div>
    );
  }

  if (loadError || !share) {
    return (
      <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
        <span>{loadError || "Could not load the share details."}</span>
        <Button type="button" size="sm" variant="outline" onClick={load}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {!share.isPubliclyListed && (
        <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
          <span className="font-bold">Not public yet:</span> this course is not Active, so it does not appear on the
          public page. Set its status to <strong>Active</strong> to publish it and notify students.
        </div>
      )}

      {/* Public link */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Public Free-Courses Link</span>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <code className="flex-1 min-w-0 truncate px-3 py-2 text-xs rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
            {share.shareLink}
          </code>
          <div className="flex items-center gap-2 shrink-0">
            <CopyButton text={share.shareLink} label="Copy Link" />
            <a
              href={share.shareLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-500 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open
            </a>
          </div>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          One link for every free course: anyone can open it without logging in, and new free courses appear there
          automatically.
        </span>
      </div>

      {/* Copyable message */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Share Message</span>
          <CopyButton text={share.shareMessage} label="Copy Message" />
        </div>
        <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 max-h-56 overflow-y-auto">
          {share.shareMessage}
        </pre>
      </div>

      {/* Notify students */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-brand-200/90 dark:border-brand-800/60 bg-brand-50/50 dark:bg-brand-950/30">
        <div className="flex items-start gap-2.5 min-w-0">
          <Gift className="w-4 h-4 text-brand-700 dark:text-brand-400 shrink-0 mt-0.5" />
          <div className="text-[11px] text-brand-900 dark:text-brand-200 leading-relaxed">
            {notifyResult?.notified ? (
              <span>
                <strong>Sent</strong> to {notifyResult.recipientCount} student
                {notifyResult.recipientCount === 1 ? "" : "s"}. They can copy the message from their Announcements.
              </span>
            ) : notifyResult && !notifyResult.notified ? (
              <span>There are no active students to notify yet.</span>
            ) : (
              <span>Send this message to every active student as an announcement they can copy and forward.</span>
            )}
            {notifyError && <span className="block text-rose-600 dark:text-rose-400 font-medium mt-0.5">{notifyError}</span>}
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant={notifyResult?.notified ? "outline" : "primary"}
          onClick={handleNotify}
          isLoading={isNotifying}
          disabled={isNotifying || !share.isPubliclyListed}
          leftIcon={<Send className="w-3.5 h-3.5" />}
        >
          {notifyResult?.notified ? "Send Again" : "Notify All Students"}
        </Button>
      </div>
    </div>
  );
}
