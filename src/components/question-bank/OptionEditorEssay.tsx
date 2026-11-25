'use client';

import React from 'react';
import { RichTextEditor } from '@/components/common/RichTextEditor';
import { FileText, CheckCircle, Info } from 'lucide-react';

interface OptionEditorEssayProps {
  modelAnswer: string;
  setModelAnswer: (val: string) => void;
  errors?: Record<string, string>;
}

export const OptionEditorEssay: React.FC<OptionEditorEssayProps> = ({
  modelAnswer,
  setModelAnswer,
  errors = {},
}) => {
  return (
    <div className="space-y-6">
      {/* Informational Guidance */}
      <div className="p-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-2xl flex items-start gap-3">
        <div className="p-2 bg-sky-600 text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
          <FileText className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs">
          <h4 className="font-bold text-sky-900 dark:text-sky-200">
            Long Answer / Essay Configuration
          </h4>
          <p className="text-sky-700 dark:text-sky-400 leading-relaxed">
            Students will be provided with an integrated rich-text workspace to write structured essays, case evaluations, or reports. Provide a comprehensive model answer and key scoring criteria below.
          </p>
        </div>
      </div>

      {/* Model Answer Rich Text Canvas */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-sm font-bold text-slate-900 dark:text-slate-100">
              Gold-Standard Model Answer & Marking Scheme <span className="text-rose-500">*</span>
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Include the key points, reasoning, and conclusions you expect.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 rounded-lg border border-sky-200 dark:border-sky-800">
            Rich Text Enabled
          </span>
        </div>

        <RichTextEditor
          value={modelAnswer || ''}
          onChange={setModelAnswer}
          placeholder="Type the ideal model answer, key points, and marking criteria..."
          minHeight="220px"
        />

        {errors.options && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold mt-1">
            {errors.options}
          </p>
        )}
      </div>
    </div>
  );
};
