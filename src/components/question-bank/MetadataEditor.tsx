'use client';

import React, { useState } from 'react';
import { DifficultyLevel, ExamTarget, QuestionStatus } from '@/lib/question-bank/types';
import {
  CATEGORIES,
  DIFFICULTY_LEVELS,
  EXAM_TARGETS,
  STATUS_OPTIONS,
} from '@/lib/question-bank/constants';
import { Tag, Sliders, Layers, Award, ShieldAlert, Plus, X, AlertCircle } from 'lucide-react';

interface MetadataEditorProps {
  categoryId: string;
  setCategoryId: (id: string) => void;
  subtopic: string;
  setSubtopic: (val: string) => void;
  difficulty: DifficultyLevel;
  setDifficulty: (val: DifficultyLevel) => void;
  examTarget: ExamTarget;
  setExamTarget: (val: ExamTarget) => void;
  status: QuestionStatus;
  setStatus: (val: QuestionStatus) => void;
  points: number;
  setPoints: (val: number) => void;
  negativePoints: number;
  setNegativePoints: (val: number) => void;
  tags: string[];
  setTags: (tags: string[]) => void;
  author: string;
  setAuthor: (val: string) => void;
  errors?: { [key: string]: string };
}

export const MetadataEditor: React.FC<MetadataEditorProps> = ({
  categoryId,
  setCategoryId,
  subtopic,
  setSubtopic,
  difficulty,
  setDifficulty,
  examTarget,
  setExamTarget,
  status,
  setStatus,
  points,
  setPoints,
  negativePoints,
  setNegativePoints,
  tags = [],
  setTags,
  author,
  setAuthor,
  errors = {},
}) => {
  const [tagInput, setTagInput] = useState('');

  const currentCategoryObj = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
  const subtopicOptions = currentCategoryObj ? currentCategoryObj.subtopics : [];

  const handleCategoryChange = (newCatId: string) => {
    setCategoryId(newCatId);
    const cat = CATEGORIES.find((c) => c.id === newCatId);
    if (cat && cat.subtopics.length > 0) {
      setSubtopic(cat.subtopics[0]);
    } else {
      setSubtopic('');
    }
  };

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    const clean = tagInput.trim().replace(/^#/, '');
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="p-2 bg-brand-100 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 rounded-lg">
          <Sliders className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Curriculum Taxonomy & Metadata
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Categorize question according to curriculum subject areas, exam target, difficulty, and scoring weights.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Category Selection */}
        <div>
          <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#1d4ed8]" />
            Curriculum Category Domain <span className="text-[#1d4ed8]">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border ${
              errors.categoryId ? 'border-brand-500 focus:ring-brand-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#1d4ed8]'
            } rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2`}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                [{cat.code}] {cat.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> {errors.categoryId}
            </p>
          )}
        </div>

        {/* Subtopic Selection */}
        <div>
          <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
            Subtopic / Topic Area
          </label>
          <select
            value={subtopic}
            onChange={(e) => setSubtopic(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
          >
            {subtopicOptions.map((sub, idx) => (
              <option key={idx} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Exam Target */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Exam Target
          </label>
          <select
            value={examTarget}
            onChange={(e) => setExamTarget(e.target.value as ExamTarget)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
          >
            {EXAM_TARGETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Difficulty Level */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Difficulty Level
          </label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
          >
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Publication Status */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
            Publication Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as QuestionStatus)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scoring & Author Details */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[#1d4ed8]" /> Score Marks / Points
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={points}
            onChange={(e) => setPoints(parseInt(e.target.value) || 1)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-brand-600" /> Negative Marking Weight
          </label>
          <input
            type="number"
            min={0}
            step={0.25}
            value={negativePoints}
            onChange={(e) => setNegativePoints(parseFloat(e.target.value) || 0)}
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
            Author / Reviewer Name
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="e.g. Alex Perera"
            className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Tags Manager */}
      <div className="space-y-3 pt-2">
        <label className="block text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[#1d4ed8]" /> Question Keywords & Tags
        </label>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="Type tag (e.g. Algebra, Revision, Past Paper) and press Enter..."
            className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-3.5 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {/* Tags Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {tags.map((t, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-800 dark:text-brand-300 rounded-lg text-xs font-semibold"
            >
              #{t}
              <button
                type="button"
                onClick={() => handleRemoveTag(t)}
                className="hover:text-[#1d4ed8] rounded-full"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
