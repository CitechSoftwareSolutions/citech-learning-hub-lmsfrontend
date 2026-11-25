'use client';

import React from 'react';
import { QuestionType } from '@/lib/question-bank/types';
import { QUESTION_TYPES } from '@/lib/question-bank/constants';
import { CheckCircle2, ListFilter, Text, ListChecks, ToggleLeft, FileText } from 'lucide-react';

interface QuestionTypeSelectorProps {
  selectedType: QuestionType;
  onChangeType: (type: QuestionType) => void;
}

export const QuestionTypeSelector: React.FC<QuestionTypeSelectorProps> = ({
  selectedType,
  onChangeType,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'CheckCircle2':
        return <CheckCircle2 className="w-5 h-5" />;
      case 'ListFilter':
        return <ListFilter className="w-5 h-5" />;
      case 'FileText':
        return <FileText className="w-5 h-5" />;
      case 'Text':
        return <Text className="w-5 h-5" />;
      case 'ListChecks':
        return <ListChecks className="w-5 h-5" />;
      case 'ToggleLeft':
        return <ToggleLeft className="w-5 h-5" />;
      default:
        return <CheckCircle2 className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
          Question Type <span className="text-rose-500">*</span>
        </label>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Standard formats used in exams and assessments
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {QUESTION_TYPES.map((qt) => {
          const isSelected = selectedType === qt.id;
          return (
            <button
              key={qt.id}
              type="button"
              onClick={() => onChangeType(qt.id as QuestionType)}
              className={`text-left p-4 rounded-xl border transition-all duration-200 relative flex flex-col justify-between ${
                isSelected
                  ? 'border-[#1d4ed8] dark:border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 ring-2 ring-brand-500/20 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div
                    className={`p-2 rounded-lg ${
                      isSelected
                        ? 'bg-[#1d4ed8] text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {getIcon(qt.icon)}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-md border font-semibold ${qt.badgeColor}`}>
                    {qt.shortName}
                  </span>
                </div>
                <h3
                  className={`text-sm font-bold ${
                    isSelected ? 'text-[#1d4ed8] dark:text-brand-200' : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {qt.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {qt.description}
                </p>
              </div>

              {isSelected && (
                <div className="mt-3 pt-2 border-t border-brand-200 dark:border-brand-900/60 flex items-center justify-end">
                  <span className="text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
