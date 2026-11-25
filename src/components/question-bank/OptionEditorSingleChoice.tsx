'use client';

import React from 'react';
import { QuestionOption } from '@/lib/question-bank/types';
import { CheckCircle2, Plus, Trash2, HelpCircle, AlertCircle } from 'lucide-react';

interface OptionEditorSingleChoiceProps {
  options: QuestionOption[];
  setOptions: (options: QuestionOption[]) => void;
  errors?: { [key: string]: string };
}

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export const OptionEditorSingleChoice: React.FC<OptionEditorSingleChoiceProps> = ({
  options,
  setOptions,
  errors = {},
}) => {
  const handleOptionTextChange = (index: number, text: string) => {
    const updated = [...options];
    updated[index] = { ...updated[index], text };
    setOptions(updated);
  };

  const handleRationaleChange = (index: number, explanation: string) => {
    const updated = [...options];
    updated[index] = { ...updated[index], explanation };
    setOptions(updated);
  };

  const handleSelectCorrect = (index: number) => {
    const updated = options.map((opt, idx) => ({
      ...opt,
      isCorrect: idx === index,
    }));
    setOptions(updated);
  };

  const handleAddOption = () => {
    if (options.length >= 8) return;
    const nextLabel = LABELS[options.length] || `Opt ${options.length + 1}`;
    const newOpt: QuestionOption = {
      id: `opt_${Date.now()}_${options.length + 1}`,
      label: nextLabel,
      text: '',
      isCorrect: options.length === 0,
      explanation: '',
    };
    setOptions([...options, newOpt]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    const isRemovingCorrect = options[index].isCorrect;
    const filtered = options.filter((_, idx) => idx !== index);
    // Re-label options
    const reLabeled = filtered.map((opt, idx) => ({
      ...opt,
      label: LABELS[idx] || `Opt ${idx + 1}`,
      isCorrect: isRemovingCorrect && idx === 0 ? true : opt.isCorrect,
    }));
    setOptions(reLabeled);
  };

  return (
    <div className="space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Single Choice Options
            <span className="text-xs px-2 py-0.5 bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 font-semibold rounded-md border border-brand-200 dark:border-brand-800">
              5 Standard Choices (A-E)
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Select the radio button next to the single best correct answer.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddOption}
          disabled={options.length >= 8}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 dark:hover:bg-brand-900/60 rounded-lg transition-colors border border-brand-200 dark:border-brand-800 disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" /> Add Option
        </button>
      </div>

      {errors.options && (
        <div className="p-3 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 rounded-xl text-xs text-brand-800 dark:text-brand-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#1d4ed8]" />
          <span>{errors.options}</span>
        </div>
      )}

      {errors.correctOption && (
        <div className="p-3 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 rounded-xl text-xs text-brand-800 dark:text-brand-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#1d4ed8]" />
          <span>{errors.correctOption}</span>
        </div>
      )}

      <div className="space-y-3">
        {options.map((opt, idx) => (
          <div
            key={opt.id || idx}
            className={`p-4 rounded-xl border transition-all ${
              opt.isCorrect
                ? 'bg-brand-50/50 dark:bg-brand-950/20 border-brand-300 dark:border-brand-800 ring-1 ring-brand-400/30'
                : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start gap-3">
              {/* Radio Selector */}
              <button
                type="button"
                onClick={() => handleSelectCorrect(idx)}
                className={`mt-1 flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all shrink-0 ${
                  opt.isCorrect
                    ? 'bg-[#1d4ed8] text-white shadow-xs ring-2 ring-brand-500/30'
                    : 'bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#1d4ed8]'
                }`}
                title={opt.isCorrect ? 'Correct Answer' : 'Mark as Correct Answer'}
              >
                {opt.label}
              </button>

              {/* Option Text Input */}
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                    placeholder={`Option ${opt.label} text (e.g. Ramipril 2.5mg daily)...`}
                    className={`w-full px-3.5 py-2 bg-white dark:bg-slate-900 border ${
                      errors[`option_${idx}`]
                        ? 'border-brand-500 focus:ring-brand-500'
                        : opt.isCorrect
                        ? 'border-brand-300 dark:border-brand-700 focus:ring-brand-500'
                        : 'border-slate-200 dark:border-slate-700 focus:ring-brand-600'
                    } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2`}
                  />

                  {/* Remove Button */}
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      className="p-2 text-slate-400 hover:text-[#1d4ed8] hover:bg-brand-50 dark:hover:bg-brand-950/40 rounded-lg transition-colors"
                      title="Remove option"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {errors[`option_${idx}`] && (
                  <p className="text-xs text-brand-700 dark:text-brand-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors[`option_${idx}`]}
                  </p>
                )}

                {/* Optional Rationale per Option */}
                <div>
                  <input
                    type="text"
                    value={opt.explanation || ''}
                    onChange={(e) => handleRationaleChange(idx, e.target.value)}
                    placeholder={`Rationale for choice ${opt.label} (Optional - why is this correct/incorrect?)...`}
                    className="w-full px-3 py-1.5 bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-600"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
