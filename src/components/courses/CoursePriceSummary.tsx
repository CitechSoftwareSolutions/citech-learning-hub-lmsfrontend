import React from "react";
import { Course } from "../../types/course.types";
import { formatCurrency } from "../../utils/currency";
import { summarizeCoursePricing } from "../../utils/course";
import { Badge } from "../ui/Badge";

/**
 * Compact tuition price for course lists.
 *
 * One format: its Group and Individual prices, as before formats existed.
 * Two formats: the starting price of each. Free and legacy (unconfigured)
 * courses show a badge or the base price.
 */
export function CoursePriceSummary({ course }: { course: Course }) {
  if (course.isFree) {
    return (
      <Badge variant="success" size="sm">
        Free
      </Badge>
    );
  }

  const groups = summarizeCoursePricing(course);
  const currency = course.currencyCode;

  if (groups.length === 0) {
    return <span className="font-semibold text-primary">{formatCurrency(course.price, currency)}</span>;
  }

  if (groups.length === 1) {
    const [only] = groups;
    // Group first, as the cohort price is the headline
    const ordered = [...only.options].sort((a, b) => (a.mode === b.mode ? 0 : a.mode === "GROUP" ? -1 : 1));
    return (
      <div className="flex flex-col">
        {ordered.map((opt, idx) => (
          <span
            key={opt.mode}
            className={idx === 0 ? "font-semibold text-primary" : "text-[11px] text-slate-600 dark:text-slate-400"}
          >
            {formatCurrency(opt.price, currency)}{" "}
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
              ({opt.mode === "GROUP" ? "Group" : "Ind."})
            </span>
          </span>
        ))}
        <span className="text-[10px] text-slate-400 dark:text-slate-500">{only.label}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {groups.map((group, idx) => (
        <span
          key={group.format}
          className={idx === 0 ? "font-semibold text-primary" : "text-[11px] font-semibold text-slate-700 dark:text-slate-300"}
        >
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">{group.label} </span>
          {group.options.length > 1 && <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">from </span>}
          {formatCurrency(group.fromPrice, currency)}
        </span>
      ))}
    </div>
  );
}
