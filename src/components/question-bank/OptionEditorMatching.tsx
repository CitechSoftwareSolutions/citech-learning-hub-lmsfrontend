'use client';

import React from 'react';
import { QuestionOption, MatchingScenario } from '@/lib/question-bank/types';
import { Plus, Trash2, ListFilter, AlertCircle } from 'lucide-react';

interface OptionEditorMatchingProps {
  matchingTheme: string;
  setMatchingTheme: (val: string) => void;
  options: QuestionOption[];
  setOptions: (options: QuestionOption[]) => void;
  matchingScenarios: MatchingScenario[];
  setMatchingScenarios: (scenarios: MatchingScenario[]) => void;
  errors?: { [key: string]: string };
}

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export const OptionEditorMatching: React.FC<OptionEditorMatchingProps> = ({
  matchingTheme,
  setMatchingTheme,
  options,
  setOptions,
  matchingScenarios,
  setMatchingScenarios,
  errors = {},
}) => {
  const handleOptionTextChange = (index: number, text: string) => {
    const updated = [...options];
    updated[index] = { ...updated[index], text };
    setOptions(updated);
  };

  const handleAddOption = () => {
    if (options.length >= 10) return;
    const nextLabel = LABELS[options.length] || `Opt ${options.length + 1}`;
    const newOpt: QuestionOption = {
      id: `opt_emq_${Date.now()}_${options.length + 1}`,
      label: nextLabel,
      text: '',
      isCorrect: false,
    };
    setOptions([...options, newOpt]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 3) return;
    const removedId = options[index].id;
    const filtered = options.filter((_, idx) => idx !== index);
    const reLabeled = filtered.map((opt, idx) => ({
      ...opt,
      label: LABELS[idx] || `Opt ${idx + 1}`,
    }));
    setOptions(reLabeled);

    // Reset any scenario pointing to removed option
    const updatedScenarios = matchingScenarios.map((scen) => {
      if (scen.correctOptionId === removedId) {
        return { ...scen, correctOptionId: reLabeled[0]?.id || '' };
      }
      return scen;
    });
    setMatchingScenarios(updatedScenarios);
  };

  // Scenario operations
  const handleAddScenario = () => {
    const newScen: MatchingScenario = {
      id: `scen_${Date.now()}_${matchingScenarios.length + 1}`,
      scenarioText: '',
      correctOptionId: options[0]?.id || '',
      explanation: '',
    };
    setMatchingScenarios([...matchingScenarios, newScen]);
  };

  const handleRemoveScenario = (index: number) => {
    if (matchingScenarios.length <= 1) return;
    setMatchingScenarios(matchingScenarios.filter((_, idx) => idx !== index));
  };

  const handleScenarioChange = (index: number, field: keyof MatchingScenario, value: string) => {
    const updated = [...matchingScenarios];
    updated[index] = { ...updated[index], [field]: value };
    setMatchingScenarios(updated);
  };

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Matching Question Builder
            <span className="text-xs px-2 py-0.5 bg-brand-50 dark:bg-brand-950 text-[#1d4ed8] dark:text-brand-300 font-semibold rounded-md border border-brand-300 dark:border-brand-800">
              Theme & Multi-Scenario
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure theme, candidate options list (A-J), and individual scenario stems.
          </p>
        </div>
      </div>

      {/* Matching Theme Lead-In */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Matching Theme / Lead-In Directive <span className="text-[#1d4ed8]">*</span>
        </label>
        <input
          type="text"
          value={matchingTheme}
          onChange={(e) => setMatchingTheme(e.target.value)}
          placeholder="e.g. Match each historical event to the decade in which it happened..."
          className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.matchingTheme ? 'border-brand-500 focus:ring-brand-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#1d4ed8]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2`}
        />
        {errors.matchingTheme && (
          <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.matchingTheme}
          </p>
        )}
      </div>

      {/* Candidate Options Pool (A-J) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Candidate Options Pool ({options.length} items) <span className="text-[#1d4ed8]">*</span>
          </label>
          <button
            type="button"
            onClick={handleAddOption}
            disabled={options.length >= 10}
            className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 dark:hover:bg-brand-900/60 rounded-lg border border-brand-200 dark:border-brand-800 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Add Option
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map((opt, idx) => (
            <div
              key={opt.id || idx}
              className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl"
            >
              <span className="w-6 h-6 flex items-center justify-center bg-[#1d4ed8] text-white rounded-lg text-xs font-bold shrink-0">
                {opt.label}
              </span>
              <input
                type="text"
                value={opt.text}
                onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                placeholder={`Option ${opt.label} text...`}
                className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
              />
              {options.length > 3 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  className="p-1 text-slate-400 hover:text-[#1d4ed8] rounded-md"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Matching Scenarios Stems */}
      <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Scenarios ({matchingScenarios.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each scenario is presented to the student and matched to one option above.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddScenario}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-xl transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Scenario
          </button>
        </div>

        <div className="space-y-4">
          {matchingScenarios.map((scenario, idx) => (
            <div
              key={scenario.id || idx}
              className="p-4 bg-brand-50/40 dark:bg-brand-950/20 border border-brand-200 dark:border-brand-900/60 rounded-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                  <ListFilter className="w-4 h-4 text-[#1d4ed8]" />
                  Scenario #{idx + 1}
                </span>
                {matchingScenarios.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveScenario(idx)}
                    className="p-1 text-slate-400 hover:text-[#1d4ed8] rounded-md"
                    title="Remove scenario"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Scenario Narrative */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Scenario Text
                </label>
                <textarea
                  rows={3}
                  value={scenario.scenarioText}
                  onChange={(e) => handleScenarioChange(idx, 'scenarioText', e.target.value)}
                  placeholder={`Write scenario #${idx + 1}...`}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>

              {/* Correct Option Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Matching Correct Option
                </label>
                <select
                  value={scenario.correctOptionId}
                  onChange={(e) => handleScenarioChange(idx, 'correctOptionId', e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
                >
                  {options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      Option {opt.label}: {opt.text || '(empty text)'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rationale */}
              <div>
                <input
                  type="text"
                  value={scenario.explanation || ''}
                  onChange={(e) => handleScenarioChange(idx, 'explanation', e.target.value)}
                  placeholder="Rationale for this specific scenario (Optional)..."
                  className="w-full px-3 py-1.5 bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-700 dark:text-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
