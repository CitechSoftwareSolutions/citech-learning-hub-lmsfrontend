'use client';

import React, { useState } from 'react';
import { QuestionFormData, ValidationError } from '@/lib/question-bank/types';
import { DEFAULT_QUESTION_FORM } from '@/lib/question-bank/constants';
import { validateQuestionForm } from '@/lib/question-bank/validation';
import { QuestionHeader } from './QuestionHeader';
import { QuestionTypeSelector } from './QuestionTypeSelector';
import { QuestionStemEditor } from './QuestionStemEditor';
import { OptionEditorSingleChoice } from './OptionEditorSingleChoice';
import { OptionEditorMatching } from './OptionEditorMatching';
import { OptionEditorShortAnswer } from './OptionEditorShortAnswer';
import { OptionEditorEssay } from './OptionEditorEssay';
import { ExplanationEditor } from './ExplanationEditor';
import { MetadataEditor } from './MetadataEditor';
import { QuestionPreview } from './QuestionPreview';
import {
  FileText,
  ListChecks,
  BookOpen,
  Sliders,
  Eye,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { ConfirmationModal } from '../ui/ConfirmationModal';

interface QuestionFormProps {
  initialData?: QuestionFormData;
  isEditing?: boolean;
  questionId?: string;
  onSave: (data: QuestionFormData, publishStatus: 'draft' | 'published') => void;
}

export const QuestionForm: React.FC<QuestionFormProps> = ({
  initialData,
  isEditing = false,
  questionId,
  onSave,
}) => {
  const [formData, setFormData] = useState<QuestionFormData>(
    initialData || DEFAULT_QUESTION_FORM
  );
  const [activeTab, setActiveTab] = useState<
    'stem' | 'options' | 'explanation' | 'metadata' | 'preview'
  >('stem');
  const [activeHeaderMode, setActiveHeaderMode] = useState<'editor' | 'preview'>('editor');
  const [errors, setErrors] = useState<ValidationError>({});
  const [isSaving, setIsSaving] = useState(false);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Validate current form state
  const validationResult = validateQuestionForm(formData);
  const isFormValid = Object.keys(validationResult).length === 0;

  const triggerNotification = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => {
      setShowNotification(null);
    }, 4000);
  };

  const handleSaveDraft = () => {
    setIsSaving(true);
    const draftData = { ...formData, status: 'draft' as const };
    onSave(draftData, 'draft');
    setIsSaving(false);
    triggerNotification('Question saved as Draft successfully!');
  };

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);

  const handlePublish = () => {
    const errs = validateQuestionForm(formData);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      triggerNotification('Please fix form validation errors before publishing.');
      // Switch to first error tab if needed
      if (errs.title || errs.questionStem) setActiveTab('stem');
      else if (errs.options || errs.correctOption || errs.matchingTheme) setActiveTab('options');
      else if (errs.explanation) setActiveTab('explanation');
      else if (errs.categoryId) setActiveTab('metadata');
      return;
    }

    if (isEditing) {
      setConfirmPublishOpen(true);
    } else {
      executePublish();
    }
  };

  const executePublish = () => {
    setConfirmPublishOpen(false);
    setIsSaving(true);
    const publishData = { ...formData, status: 'published' as const };
    onSave(publishData, 'published');
    setIsSaving(false);
    triggerNotification(isEditing ? 'Question changes saved successfully!' : 'Question published successfully!');
  };

  const handleReset = () => {
    setConfirmResetOpen(true);
  };

  const executeReset = () => {
    setConfirmResetOpen(false);
    setFormData(DEFAULT_QUESTION_FORM);
    setErrors({});
    triggerNotification('Form reset to default state.');
  };

  const tabs = [
    { id: 'stem', label: '1. Question Stem', icon: FileText, hasError: !!(errors.title || errors.questionStem) },
    { id: 'options', label: '2. Options & Answers', icon: ListChecks, hasError: !!(errors.options || errors.correctOption || errors.matchingTheme || errors.acceptedShortAnswers) },
    { id: 'explanation', label: '3. Explanation', icon: BookOpen, hasError: !!errors.explanation },
    { id: 'metadata', label: '4. Taxonomy & Settings', icon: Sliders, hasError: !!errors.categoryId },
    { id: 'preview', label: '5. Student Preview', icon: Eye, hasError: false },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-16">
      {/* Header Bar */}
      <QuestionHeader
        isEditing={isEditing}
        questionId={questionId}
        status={formData.status}
        isFormValid={isFormValid}
        activeMode={activeHeaderMode}
        setActiveMode={(mode) => {
          setActiveHeaderMode(mode);
          if (mode === 'preview') setActiveTab('preview');
          else setActiveTab('stem');
        }}
        onSaveDraft={handleSaveDraft}
        onPublish={handlePublish}
        onReset={handleReset}
        isSaving={isSaving}
      />

      {/* Toast Notification Banner */}
      {showNotification && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="p-3.5 bg-slate-900 text-white rounded-xl shadow-lg flex items-center justify-between animate-in fade-in slide-in-from-top duration-300">
            <div className="flex items-center gap-2 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-brand-400" />
              <span>{showNotification}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowNotification(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {/* Editor Tabs Navigation */}
        {activeHeaderMode === 'editor' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-slate-200 dark:border-slate-800 scrollbar-none">
            {tabs.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white shadow-md shadow-brand-900/20'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                  {t.hasError && (
                    <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Tab 1: Question Stem & Question Type */}
        {(activeTab === 'stem' && activeHeaderMode === 'editor') && (
          <div className="space-y-6">
            <QuestionTypeSelector
              selectedType={formData.type}
              onChangeType={(type) => {
                setFormData({ ...formData, type });
              }}
            />

            <QuestionStemEditor
              title={formData.title}
              setTitle={(title) => setFormData({ ...formData, title })}
              questionStem={formData.questionStem}
              setQuestionStem={(questionStem) => setFormData({ ...formData, questionStem })}
              scenarioContext={formData.scenarioContext}
              setScenarioContext={(scenarioContext) =>
                setFormData({ ...formData, scenarioContext })
              }
              imageUrl={formData.imageUrl}
              setImageUrl={(imageUrl) => setFormData({ ...formData, imageUrl })}
              errors={errors}
            />
          </div>
        )}

        {/* Tab 2: Options & Answers */}
        {(activeTab === 'options' && activeHeaderMode === 'editor') && (
          <div className="space-y-6">
            {(formData.type === 'single_choice' || formData.type === 'mcq' || formData.type === 'true_false') && (
              <OptionEditorSingleChoice
                options={formData.options}
                setOptions={(options) => setFormData({ ...formData, options })}
                errors={errors}
              />
            )}

            {formData.type === 'matching' && (
              <OptionEditorMatching
                matchingTheme={formData.matchingTheme || ''}
                setMatchingTheme={(matchingTheme) => setFormData({ ...formData, matchingTheme })}
                options={formData.options}
                setOptions={(options) => setFormData({ ...formData, options })}
                matchingScenarios={formData.matchingScenarios || []}
                setMatchingScenarios={(matchingScenarios) => setFormData({ ...formData, matchingScenarios })}
                errors={errors}
              />
            )}

            {formData.type === 'essay' && (
              <OptionEditorEssay
                modelAnswer={formData.options[0]?.text || ''}
                setModelAnswer={(val) => {
                  const newOpts = [{ id: 'opt_1', label: 'Model Answer', text: val, isCorrect: true }];
                  setFormData({ ...formData, options: newOpts });
                }}
                errors={errors}
              />
            )}

            {formData.type === 'short_answer' && (
              <OptionEditorShortAnswer
                acceptedShortAnswers={formData.acceptedShortAnswers || ['']}
                setAcceptedShortAnswers={(acceptedShortAnswers) =>
                  setFormData({ ...formData, acceptedShortAnswers })
                }
                isCaseSensitive={formData.isCaseSensitive}
                setIsCaseSensitive={(isCaseSensitive) =>
                  setFormData({ ...formData, isCaseSensitive })
                }
                errors={errors}
              />
            )}
          </div>
        )}

        {/* Tab 3: Explanation & Guidelines */}
        {(activeTab === 'explanation' && activeHeaderMode === 'editor') && (
          <ExplanationEditor
            explanation={formData.explanation}
            setExplanation={(explanation) => setFormData({ ...formData, explanation })}
            keyLearningPoints={formData.keyLearningPoints}
            setKeyLearningPoints={(keyLearningPoints) =>
              setFormData({ ...formData, keyLearningPoints })
            }
            guidelineReferences={formData.guidelineReferences}
            setGuidelineReferences={(guidelineReferences) =>
              setFormData({ ...formData, guidelineReferences })
            }
            errors={errors}
          />
        )}

        {/* Tab 4: Metadata & Taxonomy */}
        {(activeTab === 'metadata' && activeHeaderMode === 'editor') && (
          <MetadataEditor
            categoryId={formData.categoryId}
            setCategoryId={(categoryId) => setFormData({ ...formData, categoryId })}
            subtopic={formData.subtopic}
            setSubtopic={(subtopic) => setFormData({ ...formData, subtopic })}
            difficulty={formData.difficulty}
            setDifficulty={(difficulty) => setFormData({ ...formData, difficulty })}
            examTarget={formData.examTarget}
            setExamTarget={(examTarget) => setFormData({ ...formData, examTarget })}
            status={formData.status}
            setStatus={(status) => setFormData({ ...formData, status })}
            points={formData.points}
            setPoints={(points) => setFormData({ ...formData, points })}
            negativePoints={formData.negativePoints}
            setNegativePoints={(negativePoints) => setFormData({ ...formData, negativePoints })}
            tags={formData.tags}
            setTags={(tags) => setFormData({ ...formData, tags })}
            author={formData.author}
            setAuthor={(author) => setFormData({ ...formData, author })}
            errors={errors}
          />
        )}

        {/* Tab 5 / Preview Mode: Student Preview Simulator */}
        {(activeTab === 'preview' || activeHeaderMode === 'preview') && (
          <QuestionPreview formData={formData} />
        )}
      </main>

      {/* Confirmation for Resetting Form */}
      <ConfirmationModal
        isOpen={confirmResetOpen}
        title="Reset Question Form?"
        message="Are you sure you want to reset all fields to default values? Any unsaved edits will be lost."
        confirmLabel="Yes, Reset"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={executeReset}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* Confirmation for Saving Changes */}
      <ConfirmationModal
        isOpen={confirmPublishOpen}
        title="Save Question Changes?"
        message={`Are you sure you want to save changes to "${formData.title || 'this question'}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isSaving}
        onConfirm={executePublish}
        onCancel={() => setConfirmPublishOpen(false)}
      />
    </div>
  );
};
