"use client";

import React, { useState } from "react";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { XIcon } from "../ui/Icons";
import {
  AudienceRule,
  AudienceRuleWithLabel,
  AudienceType,
  PaymentFilter,
  AUDIENCE_TYPE_LABELS,
  PAYMENT_FILTER_LABELS,
} from "../../types/announcement.types";

export interface AudienceCourseOption {
  courseId: number;
  courseName: string;
}

export interface AudienceBatchOption {
  batchId: number;
  batchName: string;
  courseId: number;
}

export interface AudienceStudentOption {
  studentId: number;
  fullName: string;
  studentCode: string;
}

interface AudienceSelectorProps {
  rules: AudienceRuleWithLabel[];
  onChange: (rules: AudienceRuleWithLabel[]) => void;
  courses: AudienceCourseOption[];
  batches: AudienceBatchOption[];
  students: AudienceStudentOption[];
  disabled?: boolean;
}

/**
 * Builds the audience for an announcement.
 *
 * Rules union on the server: a student matched by two rules is still notified
 * once. "All Students" is exclusive, because combining it with anything
 * narrower would be meaningless.
 */
export function AudienceSelector({
  rules,
  onChange,
  courses,
  batches,
  students,
  disabled = false,
}: AudienceSelectorProps) {
  const [draftType, setDraftType] = useState<AudienceType>("BATCH");
  const [draftTarget, setDraftTarget] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const hasAll = rules.some((r) => r.audienceType === "ALL");

  const ruleKey = (rule: AudienceRule) =>
    `${rule.audienceType}:${rule.targetId ?? ""}:${rule.paymentFilter ?? ""}`;

  const addRule = () => {
    setError(null);

    if (draftType === "ALL") {
      // Exclusive: replaces everything else.
      onChange([{ audienceType: "ALL", label: AUDIENCE_TYPE_LABELS.ALL }]);
      setDraftTarget("");
      return;
    }

    if (hasAll) {
      setError("Remove “All Students” before adding a narrower audience.");
      return;
    }

    if (!draftTarget) {
      setError("Choose a value to add.");
      return;
    }

    let candidate: AudienceRuleWithLabel;

    if (draftType === "PAYMENT_STATUS") {
      const filter = draftTarget as PaymentFilter;
      candidate = {
        audienceType: "PAYMENT_STATUS",
        paymentFilter: filter,
        label: PAYMENT_FILTER_LABELS[filter],
      };
    } else if (draftType === "COURSE") {
      const course = courses.find((c) => String(c.courseId) === draftTarget);
      if (!course) return;
      candidate = {
        audienceType: "COURSE",
        targetId: course.courseId,
        label: `Course: ${course.courseName}`,
      };
    } else if (draftType === "BATCH") {
      const batch = batches.find((b) => String(b.batchId) === draftTarget);
      if (!batch) return;
      candidate = {
        audienceType: "BATCH",
        targetId: batch.batchId,
        label: `Batch: ${batch.batchName}`,
      };
    } else {
      const student = students.find((s) => String(s.studentId) === draftTarget);
      if (!student) return;
      candidate = {
        audienceType: "STUDENT",
        targetId: student.studentId,
        label: `${student.fullName} (${student.studentCode})`,
      };
    }

    if (rules.some((r) => ruleKey(r) === ruleKey(candidate))) {
      setError("That audience is already in the list.");
      return;
    }

    onChange([...rules, candidate]);
    setDraftTarget("");
  };

  const removeRule = (index: number) => {
    setError(null);
    onChange(rules.filter((_, i) => i !== index));
  };

  // Options for the value dropdown, driven by the chosen rule type.
  let targetOptions: { value: string; label: string }[] = [];
  if (draftType === "COURSE") {
    targetOptions = courses.map((c) => ({
      value: String(c.courseId),
      label: c.courseName,
    }));
  } else if (draftType === "BATCH") {
    targetOptions = batches.map((b) => ({
      value: String(b.batchId),
      label: b.batchName,
    }));
  } else if (draftType === "STUDENT") {
    targetOptions = students.map((s) => ({
      value: String(s.studentId),
      label: `${s.fullName} (${s.studentCode})`,
    }));
  } else if (draftType === "PAYMENT_STATUS") {
    targetOptions = (Object.keys(PAYMENT_FILTER_LABELS) as PaymentFilter[]).map((f) => ({
      value: f,
      label: PAYMENT_FILTER_LABELS[f],
    }));
  }

  return (
    <div className="flex flex-col gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Audience <span className="text-rose-600">*</span>
        </label>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {rules.length === 0
            ? "No audience selected"
            : `${rules.length} rule${rules.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {/* Chosen rules */}
      {rules.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {rules.map((rule, index) => (
            <span
              key={`${ruleKey(rule)}-${index}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-primary/30 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
            >
              {rule.label}
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeRule(index)}
                className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
                aria-label={`Remove ${rule.label}`}
              >
                <XIcon className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Rule builder */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-4">
          <Select
            value={draftType}
            disabled={disabled}
            onChange={(e) => {
              setDraftType(e.target.value as AudienceType);
              setDraftTarget("");
              setError(null);
            }}
            aria-label="Audience type"
            options={(Object.keys(AUDIENCE_TYPE_LABELS) as AudienceType[]).map((t) => ({
              value: t,
              label: AUDIENCE_TYPE_LABELS[t],
            }))}
          />
        </div>

        <div className="sm:col-span-6">
          {draftType === "ALL" ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 px-1">
              Every active student will receive this announcement.
            </p>
          ) : (
            <Select
              value={draftTarget}
              disabled={disabled}
              onChange={(e) => {
                setDraftTarget(e.target.value);
                setError(null);
              }}
              aria-label="Audience value"
              options={[
                {
                  value: "",
                  label: targetOptions.length === 0 ? "No options available" : "Select…",
                },
                ...targetOptions,
              ]}
            />
          )}
        </div>

        <div className="sm:col-span-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={addRule}
            className="w-full"
          >
            Add
          </Button>
        </div>
      </div>

      {error && (
        <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{error}</span>
      )}

      <span className="text-[11px] text-slate-500 dark:text-slate-400">
        Rules combine: a student matched by more than one rule still receives a single announcement.
      </span>
    </div>
  );
}
