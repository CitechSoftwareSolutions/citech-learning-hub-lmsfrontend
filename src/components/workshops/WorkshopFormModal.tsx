"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { createWorkshop, updateWorkshop } from "@/services/workshop.service";
import type { AdminWorkshop, WorkshopInput, WorkshopStatus } from "@/types/workshop.types";
import { fromVenueDateTimeInput, toVenueDateTimeInput } from "./workshopDisplay";
import { getLecturers, type Lecturer } from "@/services/live.service";

const WHATSAPP_LINK = /^https:\/\/(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com|wa\.me)\/\S+$/i;

interface WorkshopFormModalProps {
  isOpen: boolean;
  /** The workshop being edited; omitted to create a new one */
  workshop?: AdminWorkshop | null;
  onClose: () => void;
  onSaved: (workshop: AdminWorkshop, created: boolean) => void;
}

interface FormState {
  title: string;
  description: string;
  startsAt: string;
  venue: string;
  joinUrl: string;
  whatsappGroupUrl: string;
  endsAt: string;
  price: string;
  totalSlots: string;
  status: WorkshopStatus;
  isFeatured: boolean;
  liveRoomEnabled: boolean;
  hostInstructorId: string;
}

function initialState(workshop?: AdminWorkshop | null): FormState {
  if (!workshop) {
    return { title: "", description: "", startsAt: "", endsAt: "", venue: "", joinUrl: "", whatsappGroupUrl: "", price: "", totalSlots: "", status: "DRAFT", isFeatured: false, liveRoomEnabled: true, hostInstructorId: "" };
  }
  return {
    title: workshop.title,
    description: workshop.description ?? "",
    startsAt: toVenueDateTimeInput(workshop.startsAt),
    endsAt: workshop.endsAt ? toVenueDateTimeInput(workshop.endsAt) : "",
    venue: workshop.venue,
    whatsappGroupUrl: workshop.whatsappGroupUrl ?? "",
    joinUrl: workshop.joinUrl ?? "",
    price: String(workshop.price),
    totalSlots: String(workshop.totalSlots),
    status: workshop.status,
    isFeatured: workshop.isFeatured,
    liveRoomEnabled: Boolean(workshop.liveRoomEnabled),
    hostInstructorId: workshop.hostInstructorId ? String(workshop.hostInstructorId) : "",
  };
}

/** Rendered only while open, so each opening starts from the workshop's current values */
export function WorkshopFormModal(props: WorkshopFormModalProps) {
  if (!props.isOpen) return null;
  return <WorkshopForm key={props.workshop?.workshopId ?? "new"} {...props} />;
}

function WorkshopForm({ workshop, onClose, onSaved }: WorkshopFormModalProps) {
  const isEdit = Boolean(workshop);
  const [form, setForm] = useState<FormState>(() => initialState(workshop));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState | "form", string>>>({});
  const [saving, setSaving] = useState(false);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);

  useEffect(() => {
    getLecturers()
      .then((list) => setLecturers(list.filter((l) => l.status === "ACTIVE")))
      .catch(() => setLecturers([]));
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.venue.trim()) e.venue = "Venue is required";
    if (!form.startsAt) e.startsAt = "Date and time are required";
    if (form.endsAt && form.startsAt && form.endsAt <= form.startsAt) e.endsAt = "The end must be after the start";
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
    else if (workshop && slots < workshop.bookedSlots) e.totalSlots = `${workshop.bookedSlots} slots are already booked`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const input: WorkshopInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      startsAt: fromVenueDateTimeInput(form.startsAt),
      endsAt: form.endsAt ? fromVenueDateTimeInput(form.endsAt) : "",
      venue: form.venue.trim(),
      joinUrl: form.joinUrl.trim(),
      whatsappGroupUrl: form.whatsappGroupUrl.trim(),
      price: Number(form.price),
      totalSlots: Number(form.totalSlots),
      status: form.status,
      isFeatured: form.isFeatured,
      liveRoomEnabled: form.liveRoomEnabled,
      hostInstructorId: form.hostInstructorId ? Number(form.hostInstructorId) : null,
    };
    try {
      const saved = workshop ? await updateWorkshop(workshop.workshopId, input) : await createWorkshop(input);
      onSaved(saved, !workshop);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not save the workshop" });
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isEdit ? "Edit Workshop" : "New Workshop"}
      subtitle="A workshop (online or in person) that candidates book a numbered seat for, on the website or in the LMS."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          required
          placeholder="Presentation Skills Workshop"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          error={errors.title}
          maxLength={200}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="workshop-description" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Description
          </label>
          <textarea
            id="workshop-description"
            rows={3}
            maxLength={2000}
            placeholder="What the workshop covers, who it is for, what candidates get…"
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
            value={form.startsAt}
            onChange={(e) => set("startsAt", e.target.value)}
            error={errors.startsAt}
          />
          <Input
            label="Venue"
            required
            placeholder="Hall address, or “Online (Zoom)”"
            value={form.venue}
            onChange={(e) => set("venue", e.target.value)}
            error={errors.venue}
            maxLength={300}
          />
        </div>

        <Input
          label="Ends at (Sri Lanka time)"
          type="datetime-local"
          value={form.endsAt}
          min={form.startsAt || undefined}
          onChange={(e) => set("endsAt", e.target.value)}
          error={errors.endsAt}
          helperText="Optional. A guest's session link stops working 30 minutes after this. Empty: 3 hours after the start."
        />

        <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3.5 space-y-3 dark:border-brand-900 dark:bg-brand-950/30">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.liveRoomEnabled}
              onChange={(e) => set("liveRoomEnabled", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/30"
            />
            <span>
              <span className="font-semibold">Hold it in the CITECH live classroom</span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Camera, microphone, chat and recording inside the LMS; no join link needed. Students with a seat join
                from the LMS, website guests through the personal link in their confirmation email.
              </span>
            </span>
          </label>
          {form.liveRoomEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="workshop-host" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Host lecturer
                </label>
                <select
                  id="workshop-host"
                  value={form.hostInstructorId}
                  onChange={(e) => set("hostInstructorId", e.target.value)}
                  className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg h-9.5 px-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Admins only</option>
                  {lecturers.map((l) => (
                    <option key={l.instructorId} value={l.instructorId}>
                      {l.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <Input
          label="Join link (online workshops)"
          type="url"
          placeholder="https://zoom.us/j/…"
          value={form.joinUrl}
          onChange={(e) => set("joinUrl", e.target.value)}
          error={errors.joinUrl}
          maxLength={500}
          helperText="Optional. Having a join link makes it an online workshop. LMS students see it in the portal; website guests get a personal session link by email, valid only for this workshop."
        />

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
            min={Math.max(1, workshop?.bookedSlots ?? 0)}
            step={1}
            placeholder="16"
            value={form.totalSlots}
            onChange={(e) => set("totalSlots", e.target.value)}
            error={errors.totalSlots}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="workshop-status" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Status
            </label>
            <select
              id="workshop-status"
              value={form.status}
              onChange={(e) => set("status", e.target.value as WorkshopStatus)}
              className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg h-9.5 px-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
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
          Published workshops appear on citech.example and in the student portal until their date has passed, unless
          you choose &ldquo;Make public again&rdquo; on the workshop page. Closed
          workshops stay visible here with their bookings but take no new ones.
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
            {isEdit ? "Save changes" : "Create workshop"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
