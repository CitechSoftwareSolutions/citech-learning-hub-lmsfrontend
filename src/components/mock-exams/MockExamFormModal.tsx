"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createMockExam, updateMockExam } from "@/services/mockExam.service";
import type { AdminMockExam, MockExamInput, MockExamStatus } from "@/types/mockExam.types";
import { fromVenueDateTimeInput, toVenueDateTimeInput } from "./mockExamDisplay";

const WHATSAPP_LINK = /^https:\/\/(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com|wa\.me)\/\S+$/i;

interface MockExamFormModalProps {
  isOpen: boolean;
  /** The exam being edited; omitted to create a new one */
  exam?: AdminMockExam | null;
  onClose: () => void;
  onSaved: (exam: AdminMockExam, created: boolean) => void;
}

interface FormState {
  title: string;
  description: string;
  examDate: string;
  endsAt: string;
  venue: string;
  joinUrl: string;
  whatsappGroupUrl: string;
  price: string;
  totalSlots: string;
  status: MockExamStatus;
  isFeatured: boolean;
  onlineExam: boolean;
  examDurationMins: string;
  passMarkPercent: string;
  showAnswersAfter: boolean;
}

function initialState(exam?: AdminMockExam | null): FormState {
  if (!exam) {
    return { title: "", description: "", examDate: "", endsAt: "", venue: "", joinUrl: "", whatsappGroupUrl: "", price: "", totalSlots: "", status: "DRAFT", isFeatured: false, onlineExam: false, examDurationMins: "", passMarkPercent: "", showAnswersAfter: true };
  }
  return {
    title: exam.title,
    description: exam.description ?? "",
    examDate: toVenueDateTimeInput(exam.examDate),
    endsAt: exam.endsAt ? toVenueDateTimeInput(exam.endsAt) : "",
    venue: exam.venue,
    whatsappGroupUrl: exam.whatsappGroupUrl ?? "",
    joinUrl: exam.joinUrl ?? "",
    price: String(exam.price),
    totalSlots: String(exam.totalSlots),
    status: exam.status,
    isFeatured: exam.isFeatured,
    onlineExam: exam.onlineExam,
    examDurationMins: exam.examDurationMins ? String(exam.examDurationMins) : "",
    passMarkPercent: exam.passMarkPercent ? String(exam.passMarkPercent) : "",
    showAnswersAfter: exam.showAnswersAfter,
  };
}

/** Rendered only while open, so each opening starts from the exam's current values */
export function MockExamFormModal(props: MockExamFormModalProps) {
  if (!props.isOpen) return null;
  return <MockExamForm key={props.exam?.mockExamId ?? "new"} {...props} />;
}

function MockExamForm({ exam, onClose, onSaved }: MockExamFormModalProps) {
  const isEdit = Boolean(exam);
  const [form, setForm] = useState<FormState>(() => initialState(exam));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState | "form", string>>>({});
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.venue.trim()) e.venue = "Venue is required";
    if (!form.examDate) e.examDate = "Date and time are required";
    if (form.endsAt && form.examDate && form.endsAt <= form.examDate) e.endsAt = "The end must be after the start";
    if (form.joinUrl.trim() && !/^https?:\/\/\S+$/i.test(form.joinUrl.trim())) {
      e.joinUrl = "Enter a full link starting with https://";
    }
    if (form.whatsappGroupUrl.trim() && !WHATSAPP_LINK.test(form.whatsappGroupUrl.trim())) {
      e.whatsappGroupUrl = "Enter the invite link, e.g. https://chat.whatsapp.com/…";
    }
    const price = Number(form.price);
    if (form.price === "" || !Number.isFinite(price) || price < 0) e.price = "Enter 0 or a positive amount";
    const slots = Number(form.totalSlots);
    if (!Number.isInteger(slots) || slots < 1) e.totalSlots = "Enter a whole number of at least 1";
    else if (exam && slots < exam.bookedSlots) e.totalSlots = `${exam.bookedSlots} slots are already booked`;
    if (form.onlineExam) {
      if (form.examDurationMins.trim()) {
        const mins = Number(form.examDurationMins);
        if (!Number.isInteger(mins) || mins < 5 || mins > 600) e.examDurationMins = "Enter 5 to 600 minutes";
      }
      if (form.passMarkPercent.trim()) {
        const pct = Number(form.passMarkPercent);
        if (!Number.isInteger(pct) || pct < 1 || pct > 100) e.passMarkPercent = "Enter 1 to 100";
      }
      if (form.status === "PUBLISHED" && !(exam && exam.paperQuestionCount > 0)) {
        e.form = "An online exam needs a question paper before it is published. Save it as a draft, add the questions on its page, then publish.";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const input: MockExamInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      examDate: fromVenueDateTimeInput(form.examDate),
      endsAt: form.endsAt ? fromVenueDateTimeInput(form.endsAt) : "",
      joinUrl: form.joinUrl.trim(),
      whatsappGroupUrl: form.whatsappGroupUrl.trim(),
      venue: form.venue.trim(),
      price: Number(form.price),
      totalSlots: Number(form.totalSlots),
      status: form.status,
      isFeatured: form.isFeatured,
      onlineExam: form.onlineExam,
      examDurationMins: form.onlineExam && form.examDurationMins.trim() ? Number(form.examDurationMins) : null,
      passMarkPercent: form.onlineExam && form.passMarkPercent.trim() ? Number(form.passMarkPercent) : null,
      showAnswersAfter: form.showAnswersAfter,
    };
    try {
      const saved = exam ? await updateMockExam(exam.mockExamId, input) : await createMockExam(input);
      onSaved(saved, !exam);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not save the mock exam" });
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isEdit ? "Edit Mock Exam" : "New Mock Exam"}
      subtitle="A physical exam candidates book a numbered seat for, on the website or in the LMS."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          required
          placeholder="Final Exam Mock Paper 1"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          error={errors.title}
          maxLength={200}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="mock-exam-description" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            id="mock-exam-description"
            rows={3}
            maxLength={2000}
            placeholder="What candidates get: number of questions, duration, feedback…"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Date & start time (Sri Lanka time)"
            required
            type="datetime-local"
            value={form.examDate}
            onChange={(e) => set("examDate", e.target.value)}
            error={errors.examDate}
          />
          <Input
            label="Venue"
            required
            placeholder="PGIM Academic Center, Colombo"
            value={form.venue}
            onChange={(e) => set("venue", e.target.value)}
            error={errors.venue}
            maxLength={300}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Ends at (Sri Lanka time)"
            type="datetime-local"
            value={form.endsAt}
            min={form.examDate || undefined}
            onChange={(e) => set("endsAt", e.target.value)}
            error={errors.endsAt}
            helperText="Optional. A guest's session link stops working 30 minutes after this. Empty: 3 hours after the start."
          />
          <Input
            label="Join link (online mock exams)"
            type="url"
            placeholder="https://zoom.us/j/…"
            value={form.joinUrl}
            onChange={(e) => set("joinUrl", e.target.value)}
            error={errors.joinUrl}
            maxLength={500}
            helperText="Optional. Having a join link makes it an online mock exam. Website guests get a personal session link by email, valid only for this exam."
          />
        </div>

        <Input
          label="WhatsApp group link"
          type="url"
          placeholder="https://chat.whatsapp.com/…"
          value={form.whatsappGroupUrl}
          onChange={(e) => set("whatsappGroupUrl", e.target.value)}
          error={errors.whatsappGroupUrl}
          maxLength={300}
          helperText="Optional. Added to the confirmation email of everyone who registers, so they can join the group."
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Fee per slot (LKR)"
            required
            type="number"
            min={0}
            step="0.01"
            placeholder="30000"
            value={form.price}
            onChange={(e) => set("price", e.target.value)}
            error={errors.price}
            helperText="0 makes it free"
          />
          <Input
            label="Total slots"
            required
            type="number"
            min={Math.max(1, exam?.bookedSlots ?? 0)}
            step={1}
            placeholder="16"
            value={form.totalSlots}
            onChange={(e) => set("totalSlots", e.target.value)}
            error={errors.totalSlots}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="mock-exam-status" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status
            </label>
            <select
              id="mock-exam-status"
              value={form.status}
              onChange={(e) => set("status", e.target.value as MockExamStatus)}
              className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg h-9.5 px-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.onlineExam}
              onChange={(e) => set("onlineExam", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/30"
            />
            <span>
              <span className="font-semibold">Online exam (questions answered in the system)</span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Candidates open their personal link at the start time and answer a paper of MCQ-style questions, marked automatically. Add the
                question paper on this exam&apos;s page after saving. It can&apos;t be published until it has questions.
              </span>
            </span>
          </label>
          {form.onlineExam && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Time allowed (minutes)"
                  type="number"
                  min={5}
                  max={600}
                  step={1}
                  placeholder="90"
                  value={form.examDurationMins}
                  onChange={(e) => set("examDurationMins", e.target.value)}
                  error={errors.examDurationMins}
                  helperText="Optional. Counted from when a candidate presses Start, but never past the exam's end time. Empty: until the end time."
                />
                <Input
                  label="Pass mark (%)"
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  placeholder="50"
                  value={form.passMarkPercent}
                  onChange={(e) => set("passMarkPercent", e.target.value)}
                  error={errors.passMarkPercent}
                  helperText="Optional. Shows Passed or Not passed on the result."
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showAnswersAfter}
                  onChange={(e) => set("showAnswersAfter", e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/30"
                />
                <span>
                  <span className="font-semibold">Show correct answers and explanations after they hand in</span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">Turn this off to keep the paper secret for later sittings.</span>
                </span>
              </label>
            </>
          )}
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isFeatured}
            onChange={(e) => set("isFeatured", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/30"
          />
          <span>
            <span className="font-semibold">Feature on the website</span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              Listed first and shown in the home page slideshow while it is published and open for booking.
            </span>
          </span>
        </label>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Published exams appear on citech.example and in the student portal until their date has passed, unless
          you choose &ldquo;Make public again&rdquo; on the exam page. Closed
          exams stay visible here with their bookings but take no new ones.
        </p>

        {errors.form && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {errors.form}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {isEdit ? "Save changes" : "Create exam"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
