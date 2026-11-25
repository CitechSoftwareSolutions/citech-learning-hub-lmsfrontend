"use client";

import React from "react";

export interface LearningLoaderProps {
  /** Width of the book mark in pixels (default: 56px). Height follows the 64:56 viewBox. */
  size?: number;

  /** Seconds for one full page-turn cycle (default: 2.4s). */
  speed?: number;

  /** Primary loading label shown underneath the animation. */
  text?: string;

  /** Optional secondary hint shown below the text. */
  subtext?: string;

  /** When true, renders a full-page centered overlay with a theme-adaptive background. */
  fullPage?: boolean;

  /**
   * Visual presentation variant:
   * - 'primary': standalone loader with optional text.
   * - 'card': centered inside a bordered LMS card.
   * - 'minimal': just the animated book.
   * - 'fullpage': fixed full-screen backdrop overlay.
   */
  variant?: "primary" | "card" | "minimal" | "fullpage";

  /** Additional CSS classes for the outer container. */
  className?: string;

  /** Accessible text for screen readers (default: "Loading..."). */
  ariaLabel?: string;
}

/**
 * The LMS loading indicator: an open book whose pages turn one after another,
 * with a few sparks of "ideas" rising from it. Colours follow the active
 * accent (`--primary`), so it matches whichever theme the user picked.
 */
export const LearningLoader: React.FC<LearningLoaderProps> = ({
  size = 56,
  speed = 2.4,
  text,
  subtext,
  fullPage = false,
  variant = "primary",
  className = "",
  ariaLabel = "Loading...",
}) => {
  const isFull = fullPage || variant === "fullpage";
  const isCard = variant === "card";
  const isMinimal = variant === "minimal";

  const svgWidth = size;
  const svgHeight = Math.round(size * (56 / 64));

  const content = (
    <div
      role="status"
      aria-label={ariaLabel}
      aria-live="polite"
      className={`inline-flex flex-col items-center justify-center select-none ${
        isCard
          ? "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 shadow-2xs"
          : ""
      } ${className}`}
      style={{ "--book-speed": `${speed}s` } as React.CSSProperties}
    >
      <div className="relative flex items-center justify-center">
        {/* Soft glow behind the book */}
        <div
          aria-hidden="true"
          className="book-loader-glow absolute rounded-full blur-xl pointer-events-none"
          style={{ width: `${svgWidth * 1.2}px`, height: `${svgHeight * 1.1}px` }}
        />

        <svg
          viewBox="0 0 64 56"
          width={svgWidth}
          height={svgHeight}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="book-loader relative z-10 overflow-visible"
          aria-hidden="true"
        >
          {/* Rising sparks (ideas) */}
          <circle cx="22" cy="14" r="1.6" className="book-loader-spark book-loader-spark-1" />
          <circle cx="32" cy="10" r="2" className="book-loader-spark book-loader-spark-2" />
          <circle cx="42" cy="14" r="1.6" className="book-loader-spark book-loader-spark-3" />

          {/* Cover / base */}
          <path d="M4 22 L32 26 L60 22 L60 50 L32 54 L4 50 Z" className="book-loader-cover" />

          {/* Static left and right page stacks */}
          <path d="M7 22.5 L31 25.5 L31 50.5 L7 47.5 Z" className="book-loader-page" />
          <path d="M33 25.5 L57 22.5 L57 47.5 L33 50.5 Z" className="book-loader-page" />

          {/* Text lines on the pages */}
          <g className="book-loader-lines">
            <path d="M11 30 L27 32" />
            <path d="M11 35 L27 37" />
            <path d="M11 40 L23 41.5" />
            <path d="M37 32 L53 30" />
            <path d="M37 37 L53 35" />
            <path d="M37 41.5 L49 40" />
          </g>

          {/* Turning pages: each flips from the right stack to the left around the spine */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d="M33 25.5 L57 22.5 L57 47.5 L33 50.5 Z"
              className="book-loader-turn"
              style={{ animationDelay: `calc(var(--book-speed) * ${i / 3})` }}
            />
          ))}

          {/* Spine */}
          <path d="M32 25.5 L32 51" className="book-loader-spine" />
        </svg>
      </div>

      {text && !isMinimal && (
        <div className="mt-3 text-center">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight">{text}</p>
          {subtext && <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{subtext}</p>}
        </div>
      )}

      <span className="sr-only">{text || ariaLabel}</span>
    </div>
  );

  if (isFull) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f8fafc]/80 dark:bg-[#090d16]/80 backdrop-blur-md transition-colors animate-in fade-in duration-200">
        {content}
      </div>
    );
  }

  return content;
};

export default LearningLoader;
