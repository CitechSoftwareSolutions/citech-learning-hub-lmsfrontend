"use client";

import React from "react";

interface ProgressBarProps {
  reviewed: number;
  total: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ reviewed, total }) => {
  const percentage = total > 0 ? Math.min(100, Math.round((reviewed / total) * 100)) : 0;

  return (
    <div className="bg-surface border border-outline-variant rounded-2xl p-lg shadow-xs transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md mb-3">
        <div>
          <h2 className="text-xs uppercase font-bold tracking-wider text-on-surface-variant">
            Overall Progress
          </h2>
          <p className="text-sm font-semibold text-on-surface mt-0.5">
            <span className="text-primary font-bold">{reviewed}</span> of{" "}
            <span className="font-bold">{total}</span> questions reviewed
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-extrabold text-primary">{percentage}%</span>
        </div>
      </div>

      {/* Progress Bar Track */}
      <div
        className="w-full bg-surface-variant h-3 rounded-full overflow-hidden p-0.5 border border-outline-variant/60"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Practice questions progress"
      >
        <div
          className="bg-gradient-to-r from-[#1d4ed8] to-brand-600 h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
