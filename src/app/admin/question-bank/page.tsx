'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Question } from '@/lib/question-bank/types';
import { fetchQuestionsFromApi, deleteQuestionApi } from '@/lib/question-bank/api';
import { QuestionStats } from '@/components/question-bank/QuestionStats';
import { QuestionTable } from '@/components/question-bank/QuestionTable';
import { Plus, GraduationCap, Upload } from 'lucide-react';

export default function QuestionBankDashboardPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshQuestions = async () => {
    setLoading(true);
    try {
      const data = await fetchQuestionsFromApi(1);
      setQuestions(data);
    } catch (e) {
      console.error('Failed to load questions:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshQuestions();
  }, []);

  const handleDelete = async (id: string) => {
    await deleteQuestionApi(id);
    await refreshQuestions();
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Question Bank
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Author, manage, and curate exam questions for assessments and mock exams.
          </p>

          {questions.length > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {questions.length}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0 flex-wrap">
          <Link
            href="/admin/question-bank/bulk-upload"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk Upload</span>
          </Link>
          <Link
            href="/admin/question-bank/add"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Question</span>
          </Link>
        </div>
      </div>

      <div className="w-full space-y-6">
        {/* Statistics Widgets */}
        <QuestionStats questions={questions} />

        {/* Question Management Table */}
        <QuestionTable questions={questions} onDeleteQuestion={handleDelete} />
      </div>
    </div>
  );
}

