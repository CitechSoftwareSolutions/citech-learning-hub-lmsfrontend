"use client";

import React, { useEffect, useRef, useState } from "react";
import { StudentTeam, STUDENT_TEAMS, STUDENT_TEAM_LABELS } from "@/types/material.types";
import { getCourseById } from "@/services/course.service";
import { getCourseTeams } from "@/utils/course";

interface StudentTeamSelectProps {
  /** The course the student is being enrolled in; its prices decide which teams exist */
  courseId: number | null | undefined;
  value: StudentTeam | "";
  onChange: (team: StudentTeam) => void;
  label?: string;
  disabled?: boolean;
  /**
   * Pick a default team when the value is not one the course offers. Leave on
   * for new enrollments; turn off when showing a saved enrollment, so opening
   * the page never changes its team.
   */
  autoSelect?: boolean;
  /** Hide the helper line (for compact rows) */
  compact?: boolean;
}

/**
 * Pick a student's team (Online/Physical x Individual/Group) for a course.
 * Only the teams the course offers are listed. When the current value is not
 * one of them, the course's Online-Group team (or its first team) is chosen.
 */
export function StudentTeamSelect({
  courseId,
  value,
  onChange,
  label = "Student Team",
  disabled = false,
  autoSelect = true,
  compact = false,
}: StudentTeamSelectProps) {
  const [loaded, setLoaded] = useState<{ courseId: number; teams: StudentTeam[] } | null>(null);

  // Read the latest value/onChange inside the fetch without re-running it
  const latest = useRef({ value, onChange, autoSelect });
  useEffect(() => {
    latest.current = { value, onChange, autoSelect };
  });

  useEffect(() => {
    if (!courseId) return;
    let current = true;

    const settle = (teams: StudentTeam[]) => {
      if (!current) return;
      setLoaded({ courseId, teams });
      const { value: v, onChange: change, autoSelect: auto } = latest.current;
      if (auto && (!v || !teams.includes(v))) {
        change(teams.includes("ONLINE_GROUP") ? "ONLINE_GROUP" : teams[0]);
      }
    };

    getCourseById(courseId)
      .then((course) => settle(getCourseTeams(course)))
      .catch(() => settle([...STUDENT_TEAMS]));

    return () => {
      current = false;
    };
  }, [courseId]);

  const loadedTeams = loaded && loaded.courseId === courseId ? loaded.teams : null;
  // A saved team the course no longer offers is still shown, not silently replaced
  const teams =
    loadedTeams && value && !loadedTeams.includes(value) ? [...loadedTeams, value] : loadedTeams;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>
      <select
        value={teams ? value : ""}
        onChange={(e) => onChange(e.target.value as StudentTeam)}
        disabled={disabled || !courseId || !teams}
        className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
      >
        {!courseId ? (
          <option value="">Choose a course first</option>
        ) : !teams ? (
          <option value="">Loading teams…</option>
        ) : (
          teams.map((team) => (
            <option key={team} value={team}>
              {STUDENT_TEAM_LABELS[team]}
              {loadedTeams && !loadedTeams.includes(team) ? " (not offered by this course)" : ""}
            </option>
          ))
        )}
      </select>
      {!compact && (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Decides which materials the student sees in this course.
        </span>
      )}
    </div>
  );
}
