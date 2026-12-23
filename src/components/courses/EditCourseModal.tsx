
import React, { useEffect, useState } from "react";
import {
  Course,
  CourseCoverChange,
  UpdateCourseInput,
  CourseCategory,
  CourseStatus,
  CoursePaymentType,
} from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { getCourseCoverUrl } from "../../utils/course";
import { CoursePricingEditor } from "./CoursePricingEditor";
import { CourseCoverPicker } from "./CourseCoverPicker";
import {
  CoursePricingState,
  pricingStateFromCourse,
  validatePricing,
  buildDeliveryOptions,
  buildPhysicalVenue,
  legacyPrice,
} from "./coursePricing";
import {
  parseCourseOverviewMetadata,
  CLASS_MODES,
  classModeFrom,
  type ClassMode,
  serializeCourseOverviewMetadata,
} from "./CourseProgramOverview";
import { updateCourseModule } from "../../services/course.service";
import { getCourseLecturers, setCourseLecturers } from "../../services/live.service";
import { LecturerPicker } from "./LecturerPicker";
import { COURSE_CATEGORIES } from "./courseCategory";
import { CourseOfferModal } from "./CourseOfferModal";
import { currentCourseOffer } from "./courseOffer";

interface EditCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onSubmit: (courseId: number, data: UpdateCourseInput, cover: CourseCoverChange) => Promise<void>;
}

const CURRENCIES = [
  { code: "GBP", label: "GBP — British Pound (£)" },
  { code: "USD", label: "USD — US Dollar ($)" },
  { code: "EUR", label: "EUR — Euro (€)" },
  { code: "LKR", label: "LKR — Sri Lankan Rupee (Rs)" },
];

function EditCourseModalForm({
  course,
  onClose,
  onSubmit,
}: {
  course: Course;
  onClose: () => void;
  onSubmit: (courseId: number, data: UpdateCourseInput, cover: CourseCoverChange) => Promise<void>;
}) {
  const initialMeta = parseCourseOverviewMetadata(course);
  const singleModule = course.modules && course.modules.length === 1 ? course.modules[0] : null;
  const [courseName, setCourseName] = useState(course.courseName || "");
  const [courseCode, setCourseCode] = useState(course.courseCode || "");
  const [category, setCategory] = useState<CourseCategory | "">(course.category ?? "");
  const [description, setDescription] = useState(initialMeta.synopsis || "");
  const [instructorName, setInstructorName] = useState(initialMeta.instructor || "CITECH Learning Hub Faculty");
  // Registered lecturers who teach the course (they can host every batch's live classes)
  const [lecturerIds, setLecturerIds] = useState<number[]>([]);
  const [lecturersLoaded, setLecturersLoaded] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerNote, setOfferNote] = useState<string | null>(null);
  const activeOffer = currentCourseOffer(course);
  useEffect(() => {
    getCourseLecturers(course.courseId)
      .then((rows) => setLecturerIds(rows.map((r) => r.instructorId)))
      .catch(() => undefined)
      .finally(() => setLecturersLoaded(true));
  }, [course.courseId]);
  const [level, setLevel] = useState(initialMeta.level || "Exam Prep");
  const [classMode, setClassMode] = useState<ClassMode>(classModeFrom(initialMeta.deliveryModes));
  const [whoCanApplyText, setWhoCanApplyText] = useState(
    (initialMeta.whoCanApply || []).join("\n")
  );
  const [curriculumTopicsText, setCurriculumTopicsText] = useState(singleModule?.curriculumText || "");
  const [durationWeeks, setDurationWeeks] = useState<number | "">(course.durationWeeks || "");
  const [status, setStatus] = useState<CourseStatus>(course.status || "DRAFT");
  const [currencyCode, setCurrencyCode] = useState(course.currencyCode || "GBP");

  // Formats, delivery modes and prices (or free)
  const [pricing, setPricing] = useState<CoursePricingState>(() => pricingStateFromCourse(course));

  // Cover image
  const existingCoverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  // Payment options. A free course stores none, so offer the new-course defaults
  // should it be switched back to paid.
  const hasFull = course.isFree ? true : course.paymentOptions?.some((p) => p.paymentType === "FULL_PAYMENT") ?? true;
  const hasTwo = course.isFree ? true : course.paymentOptions?.some((p) => p.paymentType === "TWO_INSTALLMENTS") ?? true;
  const hasMonthly = course.isFree ? false : course.paymentOptions?.some((p) => p.paymentType === "MONTHLY") ?? false;

  const [payFull, setPayFull] = useState(hasFull);
  const [payTwoInstallments, setPayTwoInstallments] = useState(hasTwo);
  const [payMonthly, setPayMonthly] = useState(hasMonthly);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Changing the venue of a physical course notifies its students when saved
  const nextVenue = buildPhysicalVenue(pricing);
  const venueWillNotify = pricing.formats.PHYSICAL.enabled && !pricing.isFree && nextVenue !== (course.physicalVenue ?? null);

  function validate(): boolean {
    const errs: Record<string, string> = {};

    if (!courseName.trim()) {
      errs.courseName = "Course name is required.";
    } else if (courseName.trim().length < 3) {
      errs.courseName = "Course name must be at least 3 characters.";
    }

    if (!category) errs.category = "Select a category.";

    if (durationWeeks === "" || !Number.isInteger(Number(durationWeeks))) {
      errs.durationWeeks = "Academic Weeks must be a whole number.";
    } else if (Number(durationWeeks) < 1) {
      errs.durationWeeks = "Academic Weeks must be at least 1.";
    }

    Object.assign(errs, validatePricing(pricing));

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter") {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA") return;
      e.preventDefault();
      if (validate()) {
        setConfirmSaveOpen(true);
      }
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setConfirmSaveOpen(true);
  }

  async function executeSave() {
    setIsSubmitting(true);
    setConfirmSaveOpen(false);
    try {
      const deliveryOptions = buildDeliveryOptions(pricing);

      const paymentOptions: CoursePaymentType[] = [];
      if (!pricing.isFree) {
        if (payFull) paymentOptions.push("FULL_PAYMENT");
        if (payTwoInstallments) paymentOptions.push("TWO_INSTALLMENTS");
        if (payMonthly) paymentOptions.push("MONTHLY");
      }

      const fallbackPrice = legacyPrice(pricing);

      const toLines = (text: string): string[] =>
        text
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0);

      const whoCanApplyLines = toLines(whoCanApplyText);

      // The overview metadata lives in a comment tag appended to the description.
      // It must always be re-serialized on save, otherwise the instructor, level,
      // delivery modes and eligibility list are silently dropped from the course.
      const metaTag = serializeCourseOverviewMetadata({
        instructor: instructorName.trim() || "CITECH Learning Hub Faculty",
        level: level || "Exam Prep",
        deliveryModes: [classMode],
        whoCanApply: whoCanApplyLines.length > 0 ? whoCanApplyLines : initialMeta.whoCanApply,
      });

      const finalDescription = description.trim().length > 0
        ? `${description.trim()}\n\n${metaTag}`
        : metaTag;

      await onSubmit(
        course.courseId,
        {
          courseName: courseName.trim(),
          courseCode: courseCode.trim() || null,
          ...(category ? { category } : {}),
          description: finalDescription,
          durationWeeks: Number(durationWeeks),
          price: fallbackPrice,
          currencyCode,
          status,
          isFree: pricing.isFree,
          physicalVenue: nextVenue,
          deliveryOptions,
          paymentOptions,
        },
        { file: coverFile, remove: removeCover }
      );

      if (lecturersLoaded) {
        try {
          await setCourseLecturers(course.courseId, lecturerIds);
        } catch {
          // The course itself is saved; lecturers can be set again from this form
        }
      }

      if (singleModule && curriculumTopicsText !== (singleModule.curriculumText || "")) {
        try {
          await updateCourseModule(course.courseId, singleModule.moduleId, {
            curriculumText: curriculumTopicsText.trim(),
          });
        } catch {
          // Module curriculum text update error should not block overall course update
        }
      }

      onClose();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : "An error occurred while updating the course.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="flex flex-col gap-4">
      {apiError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300">
          {apiError}
        </div>
      )}

      {/* Course Name */}
      <Input
        label="Course Name"
        required
        placeholder="e.g. Foundations of Data Analysis"
        value={courseName}
        onChange={(e) => {
          setCourseName(e.target.value);
          if (errors.courseName) setErrors((prev) => ({ ...prev, courseName: "" }));
        }}
        error={errors.courseName}
      />

      <Select
        label="Category"
        required
        placeholder="Select who this course is for"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value as CourseCategory);
          if (errors.category) setErrors((prev) => ({ ...prev, category: "" }));
        }}
        error={errors.category}
        options={COURSE_CATEGORIES}
        helperText="The website lists the course under this category in its Courses menu."
      />

      <Input
        label="Course reference"
        placeholder="e.g. PF"
        maxLength={10}
        value={courseCode}
        onChange={(e) => setCourseCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        helperText="2 to 10 letters or digits. Used to name batches, e.g. PF-JAN-B01."
      />

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Description <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
        </label>
        <textarea
          rows={3}
          className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
          placeholder="Syllabus scope, learning outcomes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <CourseCoverPicker
        file={coverFile}
        onFileChange={setCoverFile}
        existingUrl={existingCoverUrl}
        removeExisting={removeCover}
        onRemoveExistingChange={setRemoveCover}
      />

      {/* Duration & Status */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label="Academic Weeks"
          type="number"
          step="1"
          min="1"
          required
          placeholder="12"
          value={durationWeeks === "" ? "" : durationWeeks}
          onChange={(e) => {
            setDurationWeeks(e.target.value === "" ? "" : parseInt(e.target.value, 10));
            if (errors.durationWeeks) setErrors((prev) => ({ ...prev, durationWeeks: "" }));
          }}
          error={errors.durationWeeks}
        />

        <Select
          label="Currency"
          value={currencyCode}
          onChange={(e) => setCurrencyCode(e.target.value)}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </Select>

        <Select
          label="Course Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CourseStatus)}
        >
          <option value="DRAFT">Draft — In Preparation</option>
          <option value="ACTIVE">Active — Available for Batches</option>
          <option value="INACTIVE">Inactive — Archived</option>
        </Select>
      </div>

      {/* Instructor & Level */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <LecturerPicker
          value={lecturerIds}
          onChange={(ids, names) => {
            setLecturerIds(ids);
            setInstructorName(names.join(", "));
          }}
          helperText="Registered lecturers. Shown on the course overview; they can run every batch's live classes."
        />

        <Select
          label="Course Level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          helperText="Tier displayed on the course details card."
        >
          <option value="Exam Prep">Exam Prep</option>
          <option value="Certificate / Diploma">Certificate / Diploma</option>
          <option value="Advanced">Advanced</option>
          <option value="Foundation">Foundation</option>
        </Select>
      </div>

      {/* Mode of Delivery & Who Can Apply (Course Overview content) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <Select
            label="Mode of Delivery"
            value={classMode}
            onChange={(e) => setClassMode(e.target.value as ClassMode)}
            helperText="How the classes are held. Shown in the Course Overview and on the website."
          >
            {CLASS_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Who Can Apply
          </label>
          <textarea
            rows={4}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder={"Students preparing for exams\nProfessionals building new skills"}
            value={whoCanApplyText}
            onChange={(e) => setWhoCanApplyText(e.target.value)}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            One eligibility criterion per line. Shown as bullets in the Course Overview.
          </span>
        </div>
      </div>

      {/* Curriculum Topics for Single Unified Course */}
      {singleModule && (
        <div className="flex flex-col gap-1.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl">
          <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Course Curriculum Topics
          </label>
          <textarea
            rows={5}
            className="w-full text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="Add curriculum topics (one per line)..."
            value={curriculumTopicsText}
            onChange={(e) => setCurriculumTopicsText(e.target.value)}
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Add as many curriculum points as needed (one topic per line). Each topic appears as an interactive verified checklist item in the Course Overview.
          </span>
        </div>
      )}

      {/* Formats, Delivery Modes & Pricing (or free) */}
      <CoursePricingEditor
        value={pricing}
        onChange={(next) => {
          setPricing(next);
          if (Object.keys(errors).length) setErrors({});
        }}
        currencyCode={currencyCode}
        errors={errors}
        idPrefix={`edit-course-${course.courseId}`}
        venueNote={
          venueWillNotify
            ? "Venue changed: enrolled students will be notified automatically when you save."
            : "Editing the venue automatically notifies all students enrolled in this course."
        }
      />

      {/* Limited-time offer (managed on its own, saved immediately) */}
      {!course.isFree && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 dark:border-rose-900/50 dark:bg-rose-950/10">
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-slate-900 dark:text-white">Limited-time offer</span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {offerNote ??
                (activeOffer
                  ? `${activeOffer.label || "Offer"} · ends ${new Date(activeOffer.endsAt).toLocaleDateString()}`
                  : "No offer running or scheduled.")}{" "}
              Offers use the saved course prices and are saved as soon as you change them.
            </span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setOfferOpen(true)}>
            {activeOffer ? "Edit offer" : "Add offer"}
          </Button>
        </div>
      )}
      <CourseOfferModal
        isOpen={offerOpen}
        course={offerOpen ? course : null}
        onClose={() => setOfferOpen(false)}
        onChanged={() => setOfferNote("Offer updated.")}
        onNotify={(_type, message) => setOfferNote(message)}
      />

      {/* Payment Options (none for a free course) */}
      {!pricing.isFree && (
      <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 rounded-xl flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-900 dark:text-white">Accepted Payment Plans</span>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payFull}
              onChange={(e) => setPayFull(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            Full Payment
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payTwoInstallments}
              onChange={(e) => setPayTwoInstallments(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            Two Installments
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={payMonthly}
              onChange={(e) => setPayMonthly(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
            />
            Monthly Payments
          </label>
        </div>
      </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          isLoading={isSubmitting}
          disabled={isSubmitting}
        >
          Save Changes
        </Button>
      </div>
    </form>

    <ConfirmationModal
      isOpen={confirmSaveOpen}
      onClose={() => setConfirmSaveOpen(false)}
      onConfirm={executeSave}
      title="Save Course Changes?"
      message={`Are you sure you want to save changes to "${courseName.trim() || course.courseName}"?${
        venueWillNotify ? " The venue has changed, so all enrolled students will be notified." : ""
      }`}
      confirmText="Yes, Save Changes"
      variant="primary"
      isLoading={isSubmitting}
    />
    </>
  );
}

export function EditCourseModal({
  isOpen,
  onClose,
  course,
  onSubmit,
}: EditCourseModalProps) {
  if (!course) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Course & Pricing"
      subtitle={`Update curriculum details, delivery options, and payment configurations for ${course.courseName} (#${course.courseId}).`}
      maxWidth="lg"
    >
      <EditCourseModalForm
        key={course.courseId}
        course={course}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </Modal>
  );
}
