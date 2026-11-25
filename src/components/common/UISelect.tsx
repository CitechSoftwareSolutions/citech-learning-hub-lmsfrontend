"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";

export interface UISelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface UISelectProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | number;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  options?: UISelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  wrapperClassName?: string;
  children?: React.ReactNode;
}

function extractTextFromChildren(childrenNode: any): string {
  if (childrenNode === null || childrenNode === undefined) return "";
  if (typeof childrenNode === "string" || typeof childrenNode === "number") {
    return String(childrenNode);
  }
  if (Array.isArray(childrenNode)) {
    return childrenNode.map(extractTextFromChildren).join("");
  }
  if (React.isValidElement(childrenNode)) {
    return extractTextFromChildren((childrenNode.props as any)?.children);
  }
  return String(childrenNode);
}

export const UISelect: React.FC<UISelectProps> = ({
  id,
  name,
  label,
  value = "",
  onChange,
  options,
  placeholder = "-- Select an option --",
  icon,
  error,
  helperText,
  required,
  disabled = false,
  searchable = false,
  searchPlaceholder = "Search...",
  className = "",
  wrapperClassName = "",
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Parse options cleanly from either `options` prop or `children` <option> elements
  const parsedOptions = useMemo<UISelectOption[]>(() => {
    if (options && options.length > 0) {
      return options;
    }

    const extracted: UISelectOption[] = [];
    if (children) {
      React.Children.forEach(children, (child) => {
        if (React.isValidElement(child)) {
          const props = child.props as any;
          extracted.push({
            value: props.value ?? "",
            label: extractTextFromChildren(props.children),
            disabled: !!props.disabled,
          });
        }
      });
    }
    return extracted;
  }, [options, children]);

  const selectedOption = useMemo(() => {
    return parsedOptions.find((opt) => String(opt.value) === String(value));
  }, [parsedOptions, value]);

  // Filtered options when searching
  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) {
      return parsedOptions;
    }
    const q = searchQuery.toLowerCase().trim();
    return parsedOptions.filter((opt) => {
      if (opt.value === "") return true; // keep placeholder option if present
      const labelMatch = opt.label.toLowerCase().includes(q);
      const valMatch = String(opt.value).toLowerCase().includes(q);
      const sublabelMatch = opt.sublabel?.toLowerCase().includes(q);
      return labelMatch || valMatch || sublabelMatch;
    });
  }, [parsedOptions, searchQuery, searchable]);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen]);

  // Auto focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchable) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
    }
  }, [isOpen, searchable]);

  const handleSelect = (optValue: string | number) => {
    if (disabled) return;
    setIsOpen(false);
    setSearchQuery("");
    if (onChange) {
      onChange({
        target: {
          value: String(optValue),
          name: name || id,
        },
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      setSearchQuery("");
    } else if (e.key === "Enter" && isOpen && filteredOptions.length > 0) {
      // If user presses enter with a single filtered match or active list
      const nonPlaceholder = filteredOptions.filter((o) => o.value !== "" && !o.disabled);
      if (nonPlaceholder.length > 0) {
        e.preventDefault();
        handleSelect(nonPlaceholder[0].value);
      }
    }
  };

  return (
    <div className={`w-full relative ${wrapperClassName}`} ref={containerRef} onKeyDown={handleKeyDown}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
      )}

      {/* Hidden input for standard form serialization */}
      <input type="hidden" name={name} value={value} />

      {/* Trigger Button */}
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full relative bg-white dark:bg-slate-800 border rounded-xl text-xs text-left transition-all duration-150 flex items-center justify-between shadow-2xs font-medium cursor-pointer ${
          icon ? "pl-9" : "pl-3.5"
        } pr-10 py-2.5 ${
          isOpen
            ? "border-primary ring-2 ring-primary/20 shadow-sm"
            : error
            ? "border-rose-300 hover:border-rose-400"
            : "border-slate-200/90 dark:border-slate-700 hover:border-primary/60"
        } ${disabled ? "bg-slate-50 dark:bg-slate-900 text-slate-400 cursor-not-allowed" : "text-slate-800 dark:text-slate-200"} ${className}`}
      >
        {/* Left Icon */}
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none flex items-center justify-center">
            {icon}
          </div>
        )}

        {/* Selected Label Display */}
        <div className="truncate pr-2">
          {selectedOption && selectedOption.value !== "" ? (
            <span className="font-semibold text-slate-900 dark:text-white">{selectedOption.label}</span>
          ) : (
            <span className="text-slate-400 font-normal">{placeholder}</span>
          )}
        </div>

        {/* Custom Chevron with comfortable right padding */}
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none flex items-center justify-center">
          <ChevronDown
            className={`w-4 h-4 stroke-[2.2] transition-transform duration-200 ${
              isOpen ? "rotate-180 text-primary" : "text-slate-400"
            }`}
          />
        </div>
      </button>

      {/* Floating Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-[100] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-900/10 dark:shadow-black/40 max-h-64 flex flex-col p-1.5 animate-in fade-in zoom-in-95 duration-150">
          {/* Optional Search Bar */}
          {searchable && (
            <div className="p-1 pb-1.5 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                  onClick={(e) => e.stopPropagation()}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="overflow-y-auto flex-1 p-0.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-4 px-4 text-center text-xs text-slate-400 font-medium">
                {searchQuery ? `No results for "${searchQuery}"` : "No options available"}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                const isPlaceholder = opt.value === "";

                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all duration-100 flex items-center justify-between cursor-pointer ${
                      opt.disabled
                        ? "text-slate-300 dark:text-slate-600 bg-transparent cursor-not-allowed"
                        : isSelected
                        ? "bg-primary/10 dark:bg-primary/20 text-primary font-bold shadow-2xs"
                        : isPlaceholder
                        ? "text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 italic"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-primary dark:hover:text-primary"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                      <div className="truncate">
                        <span className="block truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="text-[10px] text-slate-400 font-normal block -mt-0.5">
                            {opt.sublabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && !isPlaceholder && (
                      <Check className="w-3.5 h-3.5 text-primary shrink-0 ml-2" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error && <p className="text-[11px] font-medium text-rose-500 mt-1">{error}</p>}
      {helperText && !error && (
        <p className="text-[11px] text-slate-400 mt-1">{helperText}</p>
      )}
    </div>
  );
};
