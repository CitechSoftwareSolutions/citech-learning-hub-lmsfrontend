import React, { useState } from "react";
import { Batch, AssignStudentInput, AccessStatus, EnrollmentStatus } from "../../types/batch.types";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { UserPlusIcon, AlertCircleIcon, UsersIcon } from "../ui/Icons";
import { ApiError } from "../../services/api";
import { StudentRecord } from "../../lib/student-api";
import { StudentPicker } from "./StudentPicker";
import { StudentTeamSelect } from "../common/StudentTeamSelect";
import { StudentTeam } from "../../types/material.types";

interface AssignStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: Batch | null;
  onAssign: (batchId: number, data: AssignStudentInput) => Promise<void>;
}

export function AssignStudentModal({
  isOpen,
  onClose,
  batch,
  onAssign,
}: AssignStudentModalProps) {
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("OPEN");
  const [status, setStatus] = useState<EnrollmentStatus>("ACTIVE");
  const [team, setTeam] = useState<StudentTeam | "">("");

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!batch) return null;

  function handleClose() {
    setStudent(null);
    setAccessStatus("OPEN");
    setStatus("ACTIVE");
    setTeam("");
    setError(null);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!student) {
      setError("Choose a student from the list.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onAssign(batch!.batchId, {
        studentCode: student.studentCode,
        accessStatus,
        status,
        ...(team && { team }),
      });

      handleClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.statusCode === 401) {
          setError("Authentication is required to assign students.");
        } else if (err.statusCode === 409) {
          if (err.message.toLowerCase().includes("already assigned")) {
            setError("This student is already assigned to this batch.");
          } else {
            setError("This batch has reached its capacity.");
          }
        } else {
          setError(err.message);
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to assign student to batch.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Assign Student to Batch"
      subtitle={`Enrolling student into ${batch.batchName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Batch Capacity Notice */}
        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs flex items-start gap-2.5 text-slate-800 dark:text-slate-200">
          <UsersIcon className="w-4 h-4 shrink-0 mt-0.5 text-brand-700 dark:text-brand-400" />
          <div>
            <span className="font-semibold block">Batch Capacity: {batch.capacity} Students</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
              Students already in this batch are hidden from the list.
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 rounded-lg text-xs flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Type part of an ID, name or email; only students not already in this batch are listed */}
        <StudentPicker batchId={batch.batchId} value={student} onChange={setStudent} disabled={isSubmitting} />

        {/* The student's team in this course: decides which materials they see */}
        <StudentTeamSelect courseId={batch.courseId} value={team} onChange={setTeam} disabled={isSubmitting} />

        {/* Enrollment Access & Status */}
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Access Status"
            value={accessStatus}
            onChange={(e) => setAccessStatus(e.target.value as AccessStatus)}
          >
            <option value="OPEN">Open (Full Access)</option>
            <option value="CLOSED">Closed (Locked)</option>
          </Select>

          <Select
            label="Enrollment Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as EnrollmentStatus)}
          >
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="COMPLETED">Completed</option>
          </Select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            leftIcon={<UserPlusIcon className="w-4 h-4" />}
          >
            Assign Student
          </Button>
        </div>
      </form>
    </Modal>
  );
}
