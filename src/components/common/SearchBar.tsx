'use client';

import React, { useEffect, useRef } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  showShortcutHint?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search recordings...',
  className = '',
  showShortcutHint = true,
  size = 'md',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcut (Ctrl+K or ⌘K) to focus input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Size styling variants
  let sizeClasses = 'h-10 text-body-sm pl-11 pr-20';
  let iconSize = 'text-[20px]';
  if (size === 'sm') {
    sizeClasses = 'h-9 text-xs pl-9 pr-16';
    iconSize = 'text-[18px]';
  } else if (size === 'lg') {
    sizeClasses = 'h-12 text-body-md pl-12 pr-24';
    iconSize = 'text-[22px]';
  }

  return (
    <div className={`relative flex items-center w-full group ${className}`}>
      {/* Search Icon */}
      <div className="absolute left-3.5 inset-y-0 flex items-center pointer-events-none text-secondary group-focus-within:text-primary transition-colors">
        <span className={`material-symbols-outlined ${iconSize}`}>search</span>
      </div>

      {/* Search Input */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full ${sizeClasses} rounded-xl bg-surface-container-low/80 hover:bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/70 dark:border-slate-700 text-on-surface placeholder:text-secondary/70 focus:outline-none focus:bg-surface-container-lowest focus:border-primary focus:ring-4 focus:ring-primary/10 shadow-2xs transition-all duration-200`}
      />

      {/* Actions: Clear Button & Shortcut Badge */}
      <div className="absolute right-3 inset-y-0 flex items-center gap-1.5 pointer-events-auto">
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className="p-1 rounded-md text-secondary hover:text-on-surface hover:bg-surface-container-high transition-colors"
            title="Clear search"
          >
            <span className="material-symbols-outlined text-[16px] block">close</span>
          </button>
        ) : (
          showShortcutHint && (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-semibold text-secondary/80 bg-surface-container-high dark:bg-slate-700/80 border border-outline-variant/60 rounded-md shadow-2xs">
              <span className="text-[11px]">⌘</span>K
            </kbd>
          )
        )}
      </div>
    </div>
  );
};

export default SearchBar;
