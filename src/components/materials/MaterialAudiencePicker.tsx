import React from "react";
import { StudentTeam, STUDENT_TEAMS, STUDENT_TEAM_LABELS } from "../../types/material.types";

interface MaterialAudiencePickerProps {
  /** Teams the course offers; only these can be picked */
  availableTeams: StudentTeam[];
  /** Selected teams. [] means everyone */
  value: StudentTeam[];
  onChange: (teams: StudentTeam[]) => void;
  disabled?: boolean;
}

const ONLINE: StudentTeam[] = ["ONLINE_INDIVIDUAL", "ONLINE_GROUP"];
const PHYSICAL: StudentTeam[] = ["PHYSICAL_INDIVIDUAL", "PHYSICAL_GROUP"];

/**
 * Who may see a material: everyone, a whole format, or any mix of teams.
 * Selecting every offered team is the same as everyone, so it is stored as [].
 */
export function MaterialAudiencePicker({ availableTeams, value, onChange, disabled = false }: MaterialAudiencePickerProps) {
  const offered = STUDENT_TEAMS.filter((t) => availableTeams.includes(t));
  const isEveryone = value.length === 0;
  const selected = isEveryone ? offered : value.filter((t) => offered.includes(t));

  function commit(next: StudentTeam[]) {
    const unique = STUDENT_TEAMS.filter((t) => next.includes(t) && offered.includes(t));
    onChange(unique.length === offered.length ? [] : unique);
  }

  function toggle(team: StudentTeam) {
    if (selected.includes(team)) {
      // Keep at least one team: an empty selection would read as "everyone"
      if (selected.length === 1) return;
      commit(selected.filter((t) => t !== team));
    } else {
      commit([...selected, team]);
    }
  }

  const onlineOffered = ONLINE.filter((t) => offered.includes(t));
  const physicalOffered = PHYSICAL.filter((t) => offered.includes(t));
  const sameSet = (a: StudentTeam[], b: StudentTeam[]) => a.length === b.length && a.every((t) => b.includes(t));

  const shortcuts: Array<{ label: string; teams: StudentTeam[]; active: boolean }> = [
    { label: "Everyone", teams: [], active: isEveryone },
  ];
  // A format shortcut only makes sense when the course also offers the other format
  if (onlineOffered.length > 0 && physicalOffered.length > 0) {
    shortcuts.push(
      { label: "All Online", teams: onlineOffered, active: !isEveryone && sameSet(selected, onlineOffered) },
      { label: "All Physical", teams: physicalOffered, active: !isEveryone && sameSet(selected, physicalOffered) }
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${disabled ? "opacity-60 pointer-events-none" : ""}`}>
      <div className="flex flex-wrap gap-1.5">
        {shortcuts.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => (s.teams.length === 0 ? onChange([]) : commit(s.teams))}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
              s.active
                ? "bg-primary text-on-primary border-primary"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-primary"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {offered.length > 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {offered.map((team) => (
            <label
              key={team}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                selected.includes(team)
                  ? "border-primary/60 bg-primary/5 text-slate-900 dark:text-white"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
              }`}
            >
              <input
                type="checkbox"
                checked={selected.includes(team)}
                onChange={() => toggle(team)}
                className="w-3.5 h-3.5 rounded accent-primary"
              />
              {STUDENT_TEAM_LABELS[team]}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
