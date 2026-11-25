'use client';

import React from 'react';
import { Plus, Trash2, Text, AlertCircle, FileText } from 'lucide-react';
import { RichTextEditor } from '@/components/common/RichTextEditor';

interface OptionEditorShortAnswerProps {
  acceptedShortAnswers: string[];
  setAcceptedShortAnswers: (answers: string[]) => void;
  isCaseSensitive?: boolean;
  setIsCaseSensitive: (val: boolean) => void;
  guidanceHtml?: string;
  setGuidanceHtml?: (val: string) => void;
  errors?: { [key: string]: string };
}

export const OptionEditorShortAnswer: React.FC<OptionEditorShortAnswerProps> = ({
  acceptedShortAnswers = [''],
  setAcceptedShortAnswers,
  isCaseSensitive = false,
  setIsCaseSensitive,
  guidanceHtml = '',
  setGuidanceHtml,
  errors = {},
}) => {
  const handleAnswerChange = (index: number, val: string) => {
    const updated = [...acceptedShortAnswers];
    updated[index] = val;
    setAcceptedShortAnswers(updated);
  };

  const handleAddAnswer = () => {
    setAcceptedShortAnswers([...acceptedShortAnswers, '']);
  };

  const handleRemoveAnswer = (index: number) => {
    if (acceptedShortAnswers.length <= 1) return;
    setAcceptedShortAnswers(acceptedShortAnswers.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Short Answer & Essay Authoring
            <span className="text-xs px-2 py-0.5 bg-brand-50 dark:bg-brand-950 text-[#1d4ed8] dark:text-brand-300 font-semibold rounded-md border border-brand-300 dark:border-brand-800">
              Free Text Response
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Specify accepted keyword variations for auto-grading or compose rich model guidance for long-form answers.
          </p>
        </div>
      </div>

      {errors.acceptedShortAnswers && (
        <div className="p-3 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 rounded-xl text-xs text-brand-800 dark:text-brand-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#1d4ed8]" />
          <span>{errors.acceptedShortAnswers}</span>
        </div>
      )}

      {/* Case Sensitivity Toggle */}
      <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Case Sensitivity Evaluation
          </span>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            If enabled, student input must match upper/lowercase letters strictly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCaseSensitive(!isCaseSensitive)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
            isCaseSensitive ? 'bg-[#1d4ed8]' : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
              isCaseSensitive ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Rich Expected Answer / Rubric Guidance */}
      {setGuidanceHtml && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#1d4ed8]" />
            Model Answer & Scoring Rubric (Rich Text)
          </label>
          <RichTextEditor
            value={guidanceHtml}
            onChange={setGuidanceHtml}
            placeholder="Type model answer guidance, marking criteria, or a scoring rubric..."
            minHeight="140px"
          />
        </div>
      )}

      {/* Accepted Answer Variations List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Accepted Keyword Variations ({acceptedShortAnswers.length})
          </label>

          <button
            type="button"
            onClick={handleAddAnswer}
            className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 rounded-lg border border-brand-200 dark:border-brand-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Accepted Variation
          </button>
        </div>

        <div className="space-y-2">
          {acceptedShortAnswers.map((ans, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Text className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  value={ans}
                  onChange={(e) => handleAnswerChange(idx, e.target.value)}
                  placeholder={`Accepted keyword/phrase #${idx + 1} (e.g. 15%, photosynthesis)...`}
                  className="w-full pl-9 pr-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
                />
              </div>

              {acceptedShortAnswers.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveAnswer(idx)}
                  className="p-2 text-slate-400 hover:text-[#1d4ed8] hover:bg-brand-50 dark:hover:bg-brand-950/40 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
