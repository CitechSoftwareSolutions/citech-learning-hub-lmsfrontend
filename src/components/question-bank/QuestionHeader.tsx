'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  Eye,
  Edit3,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { QuestionStatus } from '@/lib/question-bank/types';
import { STATUS_OPTIONS } from '@/lib/question-bank/constants';

interface QuestionHeaderProps {
  isEditing: boolean;
  questionId?: string;
  status: QuestionStatus;
  isFormValid: boolean;
  activeMode: 'editor' | 'preview';
  setActiveMode: (mode: 'editor' | 'preview') => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onReset: () => void;
  isSaving?: boolean;
}

export const QuestionHeader: React.FC<QuestionHeaderProps> = ({
  isEditing,
  questionId,
  status,
  isFormValid,
  activeMode,
  setActiveMode,
  onSaveDraft,
  onPublish,
  onReset,
  isSaving = false,
}) => {
  const currentStatusObj = STATUS_OPTIONS.find((s) => s.id === status) || STATUS_OPTIONS[0];

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 px-4 sm:px-6 py-4 shadow-xs">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left: Navigation & Title */}
        <div className="flex items-center gap-3">
          <Link
            href="/admin/question-bank"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Back to Question Bank"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {isEditing ? `Edit Question #${questionId?.slice(0, 8)}` : 'Add New Question'}
              </h1>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${currentStatusObj.color}`}
              >
                {currentStatusObj.name}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Exam Question Authoring System
            </p>
          </div>
        </div>

        {/* Right: Mode Toggle & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Editor vs Preview Mode Switcher */}
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveMode('editor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeMode === 'editor'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('preview')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeMode === 'preview'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Student Preview
            </button>
          </div>

          {/* Validation Status Indicator */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            {isFormValid ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-500" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Valid Form</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Draft Pending</span>
              </>
            )}
          </div>

          {/* Reset Button */}
          <button
            type="button"
            onClick={onReset}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl transition-colors disabled:opacity-50"
            title="Reset form fields"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          {/* Save Draft Button */}
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl transition-all shadow-xs disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            Save Draft
          </button>

          {/* Save & Publish Button */}
          <button
            type="button"
            onClick={onPublish}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 active:bg-brand-800 rounded-xl transition-all shadow-sm shadow-brand-600/20 disabled:opacity-50"
          >
            <FileCheck className="w-4 h-4" />
            {isEditing ? 'Update & Publish' : 'Save & Publish'}
          </button>
        </div>
      </div>
    </div>
  );
};
