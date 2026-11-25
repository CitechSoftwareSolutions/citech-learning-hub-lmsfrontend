import React, { useState } from "react";
import { Course } from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { AlertCircleIcon, Trash2Icon } from "../ui/Icons";
import { ApiError } from "../../services/api";

interface DeleteCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onDelete: (courseId: number) => Promise<void>;
}

export function DeleteCourseModal({
  isOpen,
  onClose,
  course,
  onDelete,
}: DeleteCourseModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!course) return null;

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete(course!.courseId);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) {
          setError("Authentication is required to delete course data.");
        } else if (err.statusCode === 409) {
          setError(
            err.message ||
              "This course cannot be deleted because related academic records still exist."
          );
        } else {
          setError(err.message);
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to delete course. Please try again.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete course?"
      maxWidth="md"
    >
      <div className="flex flex-col gap-4">
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-300 rounded-lg text-xs flex items-start gap-2.5">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Academic Relational Dependency</span>
            <span className="text-[11px] text-amber-800 dark:text-amber-300/80 block mt-0.5 leading-relaxed">
              This action can only succeed when there are no dependent academic records associated with this course (such as batches, study modules, question banks, or payment plans).
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          You are about to delete{" "}
          <strong className="text-slate-900 dark:text-white font-semibold">&ldquo;{course.courseName}&rdquo;</strong> (Course ID: #{course.courseId}).
        </p>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 rounded-lg text-xs flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            isLoading={isDeleting}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
          >
            Delete Course
          </Button>
        </div>
      </div>
    </Modal>
  );
}
