'use client';

import React from 'react';
import { GuidelineReference } from '@/lib/question-bank/types';
import { BookOpen, Plus, Trash2, Link as LinkIcon, CheckCircle2, AlertCircle } from 'lucide-react';

interface ExplanationEditorProps {
  explanation: string;
  setExplanation: (val: string) => void;
  keyLearningPoints: string[];
  setKeyLearningPoints: (points: string[]) => void;
  guidelineReferences: GuidelineReference[];
  setGuidelineReferences: (refs: GuidelineReference[]) => void;
  errors?: { [key: string]: string };
}

export const ExplanationEditor: React.FC<ExplanationEditorProps> = ({
  explanation,
  setExplanation,
  keyLearningPoints = [''],
  setKeyLearningPoints,
  guidelineReferences = [],
  setGuidelineReferences,
  errors = {},
}) => {
  // Key Learning Points handlers
  const handlePointChange = (index: number, val: string) => {
    const updated = [...keyLearningPoints];
    updated[index] = val;
    setKeyLearningPoints(updated);
  };

  const handleAddPoint = () => {
    setKeyLearningPoints([...keyLearningPoints, '']);
  };

  const handleRemovePoint = (index: number) => {
    if (keyLearningPoints.length <= 1) return;
    setKeyLearningPoints(keyLearningPoints.filter((_, idx) => idx !== index));
  };

  // Guideline reference handlers
  const handleRefChange = (index: number, field: keyof GuidelineReference, val: string) => {
    const updated = [...guidelineReferences];
    updated[index] = { ...updated[index], [field]: val };
    setGuidelineReferences(updated);
  };

  const handleAddRef = () => {
    const newRef: GuidelineReference = {
      id: `ref_${Date.now()}_${guidelineReferences.length + 1}`,
      title: '',
      url: '',
      organization: 'Textbook',
    };
    setGuidelineReferences([...guidelineReferences, newRef]);
  };

  const handleRemoveRef = (index: number) => {
    setGuidelineReferences(guidelineReferences.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs">
      <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="p-2 bg-brand-100 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 rounded-lg">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Explanation, Rationale & Guidelines
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Provide thorough educational feedback, key takeaways, and reference citations.
          </p>
        </div>
      </div>

      {/* Main Rationale Textarea */}
      <div>
        <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
          Detailed Explanation / Rationale <span className="text-[#1d4ed8]">*</span>
        </label>
        <textarea
          rows={5}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Explain why the correct answer is right and why distractors are incorrect according to current evidence-based guidelines..."
          className={`w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border ${
            errors.explanation ? 'border-brand-500 focus:ring-brand-500' : 'border-slate-200 dark:border-slate-700 focus:ring-[#1d4ed8]'
          } rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 leading-relaxed`}
        />
        {errors.explanation && (
          <p className="text-xs text-brand-700 dark:text-brand-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {errors.explanation}
          </p>
        )}
      </div>

      {/* Key Learning Points */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#1d4ed8]" />
            Key Learning Takeaways (Bullet Points)
          </label>
          <button
            type="button"
            onClick={handleAddPoint}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 rounded-lg border border-brand-200 dark:border-brand-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Point
          </button>
        </div>

        <div className="space-y-2">
          {keyLearningPoints.map((point, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-5 h-5 flex items-center justify-center text-xs font-bold text-[#1d4ed8] bg-brand-100 dark:bg-brand-950 dark:text-brand-300 rounded-full shrink-0">
                {idx + 1}
              </span>
              <input
                type="text"
                value={point}
                onChange={(e) => handlePointChange(idx, e.target.value)}
                placeholder={`Key takeaway point #${idx + 1}...`}
                className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#1d4ed8]"
              />
              {keyLearningPoints.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemovePoint(idx)}
                  className="p-2 text-slate-400 hover:text-[#1d4ed8] hover:bg-brand-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Guideline Citations */}
      <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <LinkIcon className="w-4 h-4 text-[#1d4ed8]" />
            Guideline Citations & References ({guidelineReferences.length})
          </label>
          <button
            type="button"
            onClick={handleAddRef}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 hover:bg-brand-100 rounded-lg border border-brand-200 dark:border-brand-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Citation
          </button>
        </div>

        <div className="space-y-3">
          {guidelineReferences.map((ref, idx) => (
            <div
              key={ref.id || idx}
              className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={ref.organization}
                    onChange={(e) => handleRefChange(idx, 'organization', e.target.value)}
                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="Textbook">Textbook</option>
                    <option value="Journal">Journal Article</option>
                    <option value="Syllabus">Official Syllabus</option>
                    <option value="SIGN">SIGN Guideline</option>
                    <option value="BTS">BTS Guideline</option>
                    <option value="Standard">Standard / Specification</option>
                  </select>

                  <input
                    type="text"
                    value={ref.title}
                    onChange={(e) => handleRefChange(idx, 'title', e.target.value)}
                    placeholder="Reference Title (e.g. Chapter 4: Probability)"
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveRef(idx)}
                  className="p-1 text-slate-400 hover:text-[#1d4ed8] rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <input
                  type="text"
                  value={ref.url || ''}
                  onChange={(e) => handleRefChange(idx, 'url', e.target.value)}
                  placeholder="URL (optional, e.g. https://example.com/reference)"
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-700 dark:text-slate-300 placeholder-slate-400"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
