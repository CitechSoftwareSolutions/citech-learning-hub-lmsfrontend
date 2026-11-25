"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { XIcon } from "../ui/Icons";
import {
  AudienceSelector,
  AudienceCourseOption,
  AudienceBatchOption,
  AudienceStudentOption,
} from "./AudienceSelector";
import {
  AudienceRuleWithLabel,
  CreateAnnouncementInput,
} from "../../types/announcement.types";
import { previewAudience } from "../../services/announcement.service";

interface AnnouncementComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreateAnnouncementInput) => Promise<void>;
  courses: AudienceCourseOption[];
  batches: AudienceBatchOption[];
  students: AudienceStudentOption[];
}

const MAX_TITLE_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 10000;
const MAX_ATTACHMENTS = 10;

/** Mirrors the formats the backend accepts, so a rejection is caught early. */
const ACCEPTED_FILE_TYPES =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AnnouncementComposerModal({
  isOpen,
  onClose,
  onSubmit,
  courses,
  batches,
  students,
}: AnnouncementComposerModalProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [rules, setRules] = useState<AudienceRuleWithLabel[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [linkDraft, setLinkDraft] = useState("");
  const [links, setLinks] = useState<string[]>([]);
  const [sendEmail, setSendEmail] = useState(false);

  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [isCounting, setIsCounting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // No reset effect: the caller mounts this modal only while it is open and
  // keys it per opening, so every open starts from these initial values and a
  // previous draft can never be sent by accident.

  // Ask the server how many students the current rules reach. The count is
  // advisory: the server recomputes it when the announcement is actually sent.
  useEffect(() => {
    if (!isOpen || rules.length === 0) return;

    let ignore = false;

    const timer = setTimeout(() => {
      setIsCounting(true);
      previewAudience(
        rules.map((r) => ({
          audienceType: r.audienceType,
          targetId: r.targetId,
          paymentFilter: r.paymentFilter,
        }))
      )
        .then((result) => {
          if (!ignore) setRecipientCount(result.recipientCount);
        })
        .catch(() => {
          if (!ignore) setRecipientCount(null);
        })
        .finally(() => {
          if (!ignore) setIsCounting(false);
        });
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [isOpen, rules]);

  const handleFilesPicked = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files || []);
    if (picked.length === 0) return;

    const total = files.length + links.length + picked.length;
    if (total > MAX_ATTACHMENTS) {
      setErrors((prev) => ({
        ...prev,
        attachments: `An announcement can carry at most ${MAX_ATTACHMENTS} attachments.`,
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, attachments: "" }));
    setFiles((prev) => [...prev, ...picked]);
    event.target.value = "";
  };

  const addLink = () => {
    const trimmed = linkDraft.trim();
    if (trimmed.length === 0) return;

    if (!/^https?:\/\//i.test(trimmed)) {
      setErrors((prev) => ({ ...prev, attachments: "Links must start with http:// or https://" }));
      return;
    }
    if (files.length + links.length + 1 > MAX_ATTACHMENTS) {
      setErrors((prev) => ({
        ...prev,
        attachments: `An announcement can carry at most ${MAX_ATTACHMENTS} attachments.`,
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, attachments: "" }));
    setLinks((prev) => [...prev, trimmed]);
    setLinkDraft("");
  };

  function validate(): boolean {
    const next: Record<string, string> = {};

    if (title.trim().length === 0) {
      next.title = "A heading is required.";
    } else if (title.trim().length > MAX_TITLE_LENGTH) {
      next.title = `Heading must be ${MAX_TITLE_LENGTH} characters or fewer.`;
    }

    if (message.trim().length === 0) {
      next.message = "A body is required.";
    } else if (message.trim().length > MAX_MESSAGE_LENGTH) {
      next.message = `Body must be ${MAX_MESSAGE_LENGTH} characters or fewer.`;
    }

    if (rules.length === 0) {
      next.audience = "Choose at least one audience.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setConfirmOpen(true);
  }

  async function executeSend() {
    setConfirmOpen(false);
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        message: message.trim(),
        audiences: rules.map((r) => ({
          audienceType: r.audienceType,
          targetId: r.targetId,
          paymentFilter: r.paymentFilter,
        })),
        linkAttachments: links,
        files,
        sendEmail,
      });
      onClose();
    } catch (error: unknown) {
      setApiError(
        error instanceof Error ? error.message : "An error occurred while sending the announcement."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const attachmentCount = files.length + links.length;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="New Announcement"
        subtitle="Compose a message and choose who receives it. Students can view announcements but cannot reply."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {apiError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300">
              {apiError}
            </div>
          )}

          <Input
            label="Heading"
            required
            placeholder="e.g. Mock exam timetable published"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
            }}
            error={errors.title}
            helperText={`${title.length}/${MAX_TITLE_LENGTH}`}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Body <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={6}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
              placeholder="Write the announcement students will read…"
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errors.message) setErrors((prev) => ({ ...prev, message: "" }));
              }}
            />
            {errors.message ? (
              <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {errors.message}
              </span>
            ) : (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {message.length}/{MAX_MESSAGE_LENGTH}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <AudienceSelector
              rules={rules}
              onChange={(next) => {
                setRules(next);
                if (errors.audience) setErrors((prev) => ({ ...prev, audience: "" }));
              }}
              courses={courses}
              batches={batches}
              students={students}
              disabled={isSubmitting}
            />
            {errors.audience && (
              <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {errors.audience}
              </span>
            )}
          </div>

          {/* Recipient preview */}
          {rules.length > 0 && (
            <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-black text-xs flex items-center justify-center border border-primary/20 shrink-0">
                {isCounting ? "…" : recipientCount ?? "?"}
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isCounting
                  ? "Calculating recipients…"
                  : recipientCount === null
                  ? "Recipient count unavailable"
                  : recipientCount === 0
                  ? "This audience currently matches no enrolled students"
                  : `${recipientCount} student${recipientCount === 1 ? "" : "s"} will receive this`}
              </span>
            </div>
          )}

          {/* Attachments */}
          <div className="flex flex-col gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Attachments <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {attachmentCount}/{MAX_ATTACHMENTS}
              </span>
            </div>

            {(files.length > 0 || links.length > 0) && (
              <div className="flex flex-col gap-1.5">
                {files.map((file, index) => (
                  <div
                    key={`file-${index}-${file.name}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {file.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-400">{formatBytes(file.size)}</span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
                        className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        aria-label={`Remove ${file.name}`}
                      >
                        <XIcon className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}

                {links.map((link, index) => (
                  <div
                    key={`link-${index}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 truncate">
                      {link}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLinks((prev) => prev.filter((_, i) => i !== index))}
                      className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                      aria-label={`Remove ${link}`}
                    >
                      <XIcon className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <div className="sm:col-span-5">
                <label className="w-full inline-flex items-center justify-center px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                  Add files
                  <input
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_TYPES}
                    onChange={handleFilesPicked}
                    disabled={isSubmitting}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="sm:col-span-5">
                <Input
                  placeholder="https://example.com/notice"
                  value={linkDraft}
                  onChange={(e) => setLinkDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addLink();
                    }
                  }}
                  disabled={isSubmitting}
                />
              </div>

              <div className="sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addLink}
                  disabled={isSubmitting}
                  className="w-full"
                >
                  Add link
                </Button>
              </div>
            </div>

            {errors.attachments && (
              <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {errors.attachments}
              </span>
            )}

            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              PDF, Word, Excel, PowerPoint and images. Files are stored privately and reached through
              an authorised link.
            </span>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Also send this by email
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Every selected student receives it in their inbox as well as in the portal. Attached files
                stay in the portal; links are included in the email.
              </span>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} disabled={isSubmitting}>
              Send Announcement
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeSend}
        title="Send this announcement?"
        message={
          recipientCount !== null
            ? `This will be delivered to ${recipientCount} student${
                recipientCount === 1 ? "" : "s"
              }${sendEmail ? " by email and in the portal" : ""} and cannot be unsent.`
            : "This announcement will be delivered to the selected audience and cannot be unsent."
        }
        confirmText="Yes, Send"
        variant="primary"
        isLoading={isSubmitting}
      />
    </>
  );
}
