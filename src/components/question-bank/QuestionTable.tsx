'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Question, QuestionFilter } from '@/lib/question-bank/types';
import {
  CATEGORIES,
  QUESTION_TYPES,
  DIFFICULTY_LEVELS,
  STATUS_OPTIONS,
} from '@/lib/question-bank/constants';
import {
  Search,
  Filter,
  Edit,
  Eye,
  Trash2,
  Plus,
  X,
  FileText,
  Layers,
} from 'lucide-react';
import { QuestionPreview } from './QuestionPreview';
import { ConfirmationModal } from '../ui/ConfirmationModal';

interface QuestionTableProps {
  questions: Question[];
  onDeleteQuestion: (id: string) => void;
}

export const QuestionTable: React.FC<QuestionTableProps> = ({
  questions,
  onDeleteQuestion,
}) => {
  const [filter, setFilter] = useState<QuestionFilter>({
    searchQuery: '',
    type: 'all',
    categoryId: 'all',
    difficulty: 'all',
    status: 'all',
  });

  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);

  // Apply filtering
  const filteredQuestions = questions.filter((q) => {
    if (filter.searchQuery && filter.searchQuery.trim()) {
      const query = filter.searchQuery.toLowerCase().trim();
      const matchText = `${q.title} ${q.questionStem} ${q.tags.join(' ')} ${q.author}`.toLowerCase();
      if (!matchText.includes(query)) return false;
    }
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) return false;
    if (filter.categoryId && filter.categoryId !== 'all' && q.categoryId !== filter.categoryId) return false;
    if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) return false;
    if (filter.status && filter.status !== 'all' && q.status !== filter.status) return false;
    return true;
  });

  const getTypeMeta = (typeId: string) => {
    return QUESTION_TYPES.find((t) => t.id === typeId) || QUESTION_TYPES[0];
  };

  const getDifficultyMeta = (diffId: string) => {
    return DIFFICULTY_LEVELS.find((d) => d.id === diffId) || DIFFICULTY_LEVELS[1];
  };

  const getStatusMeta = (statusId: string) => {
    return STATUS_OPTIONS.find((s) => s.id === statusId) || STATUS_OPTIONS[0];
  };

  const getCategoryMeta = (catId: string) => {
    return CATEGORIES.find((c) => c.id === catId);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Control Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={filter.searchQuery || ''}
              onChange={(e) => setFilter({ ...filter, searchQuery: e.target.value })}
              placeholder="Search by stem text, title, tags, or author..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
            />
            {filter.searchQuery && (
              <button
                type="button"
                onClick={() => setFilter({ ...filter, searchQuery: '' })}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Add Button */}
          <Link
            href="/admin/question-bank/add"
            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-brand-600/20 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" /> Add New Question
          </Link>
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <select
              value={filter.type}
              onChange={(e) => setFilter({ ...filter, type: e.target.value as any })}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Types</option>
              <option value="single_choice">Single Choice</option>
              <option value="matching">Matching</option>
              <option value="short_answer">Short Answer</option>
              <option value="mcq">Multiple Choice</option>
              <option value="true_false">True / False</option>
            </select>
          </div>

          <div>
            <select
              value={filter.categoryId}
              onChange={(e) => setFilter({ ...filter, categoryId: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filter.difficulty}
              onChange={(e) => setFilter({ ...filter, difficulty: e.target.value as any })}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Difficulties</option>
              {DIFFICULTY_LEVELS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value as any })}
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Questions Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Question Title & Stem</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Category Domain</th>
                <th className="py-3 px-3">Difficulty</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredQuestions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No questions found matching your search filters.
                  </td>
                </tr>
              ) : (
                filteredQuestions.map((q) => {
                  const typeMeta = getTypeMeta(q.type);
                  const diffMeta = getDifficultyMeta(q.difficulty);
                  const statusMeta = getStatusMeta(q.status);
                  const catMeta = getCategoryMeta(q.categoryId);

                  return (
                    <tr
                      key={q.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      {/* Title & Stem */}
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                          {q.title}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 text-[11px] line-clamp-2 mt-0.5 leading-relaxed">
                          {q.questionStem}
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold border ${typeMeta.badgeColor}`}
                        >
                          {typeMeta.shortName}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {catMeta?.name || 'Category'}
                        </span>
                        <div className="text-[10px] text-slate-500 truncate">{q.subtopic}</div>
                      </td>

                      {/* Difficulty */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold ${diffMeta.color}`}
                        >
                          {diffMeta.name.split(' ')[0]}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusMeta.color}`}
                        >
                          {statusMeta.name}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Preview Modal Toggle */}
                          <button
                            type="button"
                            onClick={() => setPreviewQuestion(q)}
                            className="p-1.5 text-slate-500 hover:text-[#1d4ed8] hover:bg-brand-50 dark:hover:bg-brand-950/60 rounded-lg transition-colors"
                            title="Preview question"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit Link */}
                          <Link
                            href={`/admin/question-bank/add?id=${q.id}`}
                            className="p-1.5 text-slate-500 hover:text-[#1d4ed8] hover:bg-brand-50 dark:hover:bg-brand-950/60 rounded-lg transition-colors"
                            title="Edit question"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => setQuestionToDelete(q)}
                            className="p-1.5 text-slate-500 hover:text-[#1d4ed8] hover:bg-brand-50 dark:hover:bg-brand-950/60 rounded-lg transition-colors"
                            title="Delete question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Preview Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewQuestion(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 shadow-xs"
            >
              <X className="w-5 h-5" />
            </button>

            <QuestionPreview formData={previewQuestion} />
          </div>
        </div>
      )}

      {/* Confirmation for Deleting Question */}
      <ConfirmationModal
        isOpen={Boolean(questionToDelete)}
        title="Delete Question?"
        message={`Are you sure you want to delete "${questionToDelete?.title}"? This question will be permanently removed from the question bank.`}
        confirmLabel="Yes, Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => {
          if (questionToDelete) {
            onDeleteQuestion(questionToDelete.id);
            setQuestionToDelete(null);
          }
        }}
        onCancel={() => setQuestionToDelete(null)}
      />
    </div>
  );
};
