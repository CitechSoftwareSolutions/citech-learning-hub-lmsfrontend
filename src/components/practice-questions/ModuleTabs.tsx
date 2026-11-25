"use client";

import React from "react";
import { CourseModule } from "@/lib/api";
import { BookOpen, Sparkles, Check, Layers, Award, ArrowRight } from "lucide-react";

export interface ModuleTabsProps {
  modules: CourseModule[];
  activeTab: number | "final";
  onChange: (tab: number | "final") => void;
  loading?: boolean;
}

/**
 * Card-by-card module selector for practice questions.
 * Allows students to select curriculum modules or comprehensive final review via visual interactive cards.
 */
export const ModuleTabs: React.FC<ModuleTabsProps> = ({
  modules,
  activeTab,
  onChange,
  loading = false,
}) => {
  if (loading && modules.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded-full animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 animate-pulse space-y-3"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
              <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-800 rounded mt-4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
              Select Curriculum Module
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick a module card to practice focused questions or choose Final Review
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {modules.length + 1} Available
          </span>
        </div>
      </div>

      {/* Module Cards Grid */}
      <div
        role="radiogroup"
        aria-label="Select Curriculum Module"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
      >
        {modules.map((mod, index) => {
          const isActive = activeTab === mod.module_id;
          const modNumber = String(index + 1).padStart(2, "0");

          return (
            <button
              key={mod.module_id}
              type="button"
              role="radio"
              aria-checked={isActive}
              id={`card-module-${mod.module_id}`}
              disabled={loading}
              onClick={() => onChange(mod.module_id)}
              className={`group relative text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 min-h-[128px] ${
                isActive
                  ? "bg-gradient-to-br from-brand-50/90 via-brand-50/40 to-white dark:from-brand-950/40 dark:via-brand-950/20 dark:to-slate-900 border-brand-500 dark:border-brand-500 shadow-sm ring-2 ring-brand-500/20"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs hover:-translate-y-0.5"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {/* Card Header: Module Badge & Active Indicator */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md ${
                    isActive
                      ? "bg-brand-600/10 text-brand-700 dark:text-brand-300 border border-brand-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Module {modNumber}
                </span>

                {isActive ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-900/60 px-2 py-0.5 rounded-full shadow-2xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                    Active
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                    Select <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>

              {/* Card Body: Icon & Module Title */}
              <div className="flex items-start gap-3 my-auto">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? "bg-brand-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-brand-50 dark:group-hover:bg-brand-950/50 group-hover:text-brand-600 dark:group-hover:text-brand-400"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    className={`text-sm font-bold leading-snug line-clamp-2 transition-colors ${
                      isActive
                        ? "text-slate-900 dark:text-white"
                        : "text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white"
                    }`}
                  >
                    {mod.module_name}
                  </h3>
                </div>
              </div>

              {/* Card Footer: Status Prompt */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                {isActive ? (
                  <span className="text-brand-700 dark:text-brand-400 font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-600 dark:bg-brand-400 animate-pulse" />
                    Practicing Now
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 group-hover:text-brand-600 dark:group-hover:text-brand-400 font-medium transition-colors">
                    Practice questions
                  </span>
                )}
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isActive
                      ? "text-brand-600 dark:text-brand-400"
                      : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                  }`}
                >
                  Modular Single Choice
                </span>
              </div>
            </button>
          );
        })}

        {/* Final Comprehensive Review Card */}
        {(() => {
          const isFinalActive = activeTab === "final";
          return (
            <button
              type="button"
              role="radio"
              aria-checked={isFinalActive}
              id="card-module-final"
              disabled={loading}
              onClick={() => onChange("final")}
              className={`group relative text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 min-h-[128px] ${
                isFinalActive
                  ? "bg-gradient-to-br from-brand-50/90 via-brand-50/40 to-white dark:from-brand-950/40 dark:via-brand-950/20 dark:to-slate-900 border-brand-500 dark:border-brand-500 shadow-sm ring-2 ring-brand-500/20"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs hover:-translate-y-0.5"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md flex items-center gap-1 ${
                    isFinalActive
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                      : "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  Full Exam Scope
                </span>

                {isFinalActive ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-900/60 px-2 py-0.5 rounded-full shadow-2xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                    Active
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                    Select <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="flex items-start gap-3 my-auto">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isFinalActive
                      ? "bg-brand-600 text-white shadow-xs"
                      : "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 group-hover:bg-amber-100 dark:group-hover:bg-amber-900/40"
                  }`}
                >
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    className={`text-sm font-bold leading-snug line-clamp-2 transition-colors ${
                      isFinalActive
                        ? "text-slate-900 dark:text-white"
                        : "text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white"
                    }`}
                  >
                    Final Comprehensive Review
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    All curriculum modules combined
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                {isFinalActive ? (
                  <span className="text-brand-700 dark:text-brand-400 font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-600 dark:bg-brand-400 animate-pulse" />
                    Practicing All Topics
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 group-hover:text-brand-600 dark:group-hover:text-brand-400 font-medium transition-colors">
                    Full question bank
                  </span>
                )}
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isFinalActive
                      ? "text-brand-600 dark:text-brand-400"
                      : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                  }`}
                >
                  Comprehensive
                </span>
              </div>
            </button>
          );
        })()}
      </div>
    </div>
  );
};

export { ModuleTabs as ModuleCards };
export default ModuleTabs;
