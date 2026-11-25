'use client';

import React, { useState, useRef, useEffect } from 'react';

export type SelectOption = {
  value: string | number;
  label: string;
  sublabel?: string;
  icon?: string;
};

interface CustomSelectProps {
  id?: string;
  options: SelectOption[];
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  icon?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  options,
  value,
  onChange,
  placeholder = 'Select option...',
  label,
  icon,
  required = false,
  disabled = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`flex flex-col gap-1.5 w-full ${className}`} ref={containerRef}>
      {label && (
        <label htmlFor={id} className="font-label-md text-label-md text-on-surface font-medium flex items-center gap-1">
          {label} {required && <span className="text-error font-bold">*</span>}
        </label>
      )}

      <div className="relative">
        {/* Trigger Button */}
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full h-11 px-3.5 rounded-xl border bg-surface-container-lowest text-left flex items-center justify-between transition-all duration-200 cursor-pointer ${
            isOpen
              ? 'border-primary ring-4 ring-primary/10 shadow-sm'
              : 'border-outline-variant hover:border-primary/50'
          } ${disabled ? 'opacity-50 cursor-not-allowed bg-surface-container-low' : ''}`}
        >
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            {icon && (
              <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
                {icon}
              </span>
            )}
            <div className="flex flex-col min-w-0">
              <span
                className={`font-body-md text-body-md truncate ${
                  selectedOption ? 'text-on-surface font-semibold' : 'text-secondary/70 font-normal'
                }`}
              >
                {selectedOption ? selectedOption.label : placeholder}
              </span>
              {selectedOption?.sublabel && (
                <span className="text-[11px] text-secondary truncate -mt-0.5">
                  {selectedOption.sublabel}
                </span>
              )}
            </div>
          </div>

          <span
            className={`material-symbols-outlined text-[20px] text-secondary shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-primary' : ''
            }`}
          >
            expand_more
          </span>
        </button>

        {/* Dropdown Options Popup */}
        {isOpen && (
          <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white dark:bg-slate-900 border border-outline-variant/80 rounded-xl shadow-xl py-1.5 max-h-60 overflow-y-auto animate-in fade-in-0 zoom-in-95 duration-150">
            {options.length === 0 ? (
              <div className="px-4 py-3 text-xs text-secondary text-center">
                No options available
              </div>
            ) : (
              options.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(String(opt.value));
                      setIsOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary/10 text-primary font-bold'
                        : 'text-on-surface hover:bg-surface-container-high dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {opt.icon ? (
                        <span
                          className={`material-symbols-outlined text-[18px] shrink-0 ${
                            isSelected ? 'text-primary' : 'text-secondary'
                          }`}
                        >
                          {opt.icon}
                        </span>
                      ) : (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? 'bg-primary' : 'bg-outline-variant'
                          }`}
                        />
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className="font-body-sm text-body-sm truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="text-[11px] text-secondary font-normal truncate">
                            {opt.sublabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <span className="material-symbols-outlined text-[18px] text-primary shrink-0 ml-2">
                        check
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomSelect;
