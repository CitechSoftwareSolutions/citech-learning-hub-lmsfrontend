'use client';

import React from 'react';
import { ScenarioContext } from '@/lib/question-bank/types';
import { User, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react';

interface QuestionStemEditorProps {
  title: string;
  setTitle: (val: string) => void;
  questionStem: string;
  setQuestionStem: (val: string) => void;
  scenarioContext?: ScenarioContext;
  setScenarioContext: (val: ScenarioContext) => void;
  imageUrl?: string;
  setImageUrl: (val: string) => void;
  errors?: { [key: string]: string };
}

export const QuestionStemEditor: React.FC<QuestionStemEditorProps> = ({
  title,
  setTitle,
  questionStem,
  setQuestionStem,
  scenarioContext = { level: '', setting: '', source: '' },
  setScenarioContext,
  imageUrl = '',
  setImageUrl,
  errors = {},
}) => {
  const insertTemplate = (type: 'standard' | 'vitals' | 'labs') => {
    let snippet = '';
    if (type === 'standard') {
      snippet = `Read the scenario below and answer the question that follows.\n\n[Describe the situation, problem or context here.]`;
    } else if (type === 'vitals') {
      snippet = `\n\nData provided:\n- Item A: 120\n- Item B: 85\n- Item C: 64\n- Total: 269\n`;
    } else if (type === 'labs') {
      snippet = `\n\nWhich of the following is the most appropriate answer?`;
    }
    setQuestionStem(questionStem ? `${questionStem}${snippet}` : snippet);
  };

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Question Stem & Scenario
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Set out the context, any data, and the question being asked.
            </p>
          </div>
        </div>

        {/* Quick Insert Assistant */}
        <div className="hidden sm:flex items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5 text-amber-500" /> Templates:
          </span>
          <button
            type="button"
            onClick={() => insertTemplate('standard')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Scenario
          </button>
          <button
            type="button"
            onClick={() => insertTemplate('vitals')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Data
          </button>
          <button
            type="button"
            onClick={() => insertTemplate('labs')}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md font-medium transition-colors"
          >
            + Lead-in
          </button>
        </div>
      </div>

      {/* Question Title */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Question Title / Key Descriptor <span className="text-[#1d4ed8]">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Calculating percentage change"
          className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.title ? 'border-brand-500 focus:ring-brand-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#1d4ed8]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 transition-all`}
        />
        {errors.title && (
          <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.title}
          </p>
        )}
      </div>

      {/* Scenario context bar */}
      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-[#1d4ed8] dark:text-brand-400" />
          <span className="text-xs font-bold text-slate-900 dark:text-slate-200 uppercase tracking-wider">
            Scenario Context Callout
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Learner Level
            </label>
            <input
              type="text"
              value={scenarioContext.level || ''}
              onChange={(e) =>
                setScenarioContext({
                  ...scenarioContext,
                  level: e.target.value,
                })
              }
              placeholder="e.g. Beginner, Grade 10, Undergraduate"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Setting
            </label>
            <input
              type="text"
              value={scenarioContext.setting || ''}
              onChange={(e) =>
                setScenarioContext({
                  ...scenarioContext,
                  setting: e.target.value,
                })
              }
              placeholder="e.g. Classroom, Workplace, Laboratory"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Source
            </label>
            <input
              type="text"
              value={scenarioContext.source || ''}
              onChange={(e) =>
                setScenarioContext({
                  ...scenarioContext,
                  source: e.target.value,
                })
              }
              placeholder="e.g. Past paper 2024"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
            />
          </div>
        </div>
      </div>

      {/* Question stem textarea */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Question Stem <span className="text-[#1d4ed8]">*</span>
        </label>
        <textarea
          rows={6}
          value={questionStem}
          onChange={(e) => setQuestionStem(e.target.value)}
          placeholder="Write the full question: context, any data needed, and the lead-in question..."
          className={`w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.questionStem ? 'border-brand-500 focus:ring-brand-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#1d4ed8]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 leading-relaxed transition-all font-sans`}
        />
        {errors.questionStem && (
          <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.questionStem}
          </p>
        )}
      </div>

      {/* Image / Attachment Attachment */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-slate-500" />
          Attachment / Media Image URL (Optional)
        </label>
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://example.com/images/diagram.png"
          className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
        />
        {imageUrl && (
          <div className="mt-2 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg inline-block">
            <p className="text-xs text-slate-500 mb-1">Image Preview:</p>
            {/* eslint-disable-next-html-loader */}
            <img
              src={imageUrl}
              alt="Attachment preview"
              className="max-h-36 rounded-md object-contain border border-slate-300 dark:border-slate-700"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
