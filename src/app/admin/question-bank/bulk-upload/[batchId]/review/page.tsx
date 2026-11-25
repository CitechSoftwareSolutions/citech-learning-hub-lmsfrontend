'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertTriangle, Check, CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { QuestionStemEditor } from '@/components/question-bank/QuestionStemEditor';
import { ExplanationEditor } from '@/components/question-bank/ExplanationEditor';
import { OptionEditorMatching } from '@/components/question-bank/OptionEditorMatching';
import { OptionEditorSingleChoice } from '@/components/question-bank/OptionEditorSingleChoice';
import { OptionEditorShortAnswer } from '@/components/question-bank/OptionEditorShortAnswer';
import { QuestionTypeSelector } from '@/components/question-bank/QuestionTypeSelector';
import { getCourseModules } from '@/lib/api';
import { BulkUploadItem, discardBulkUpload, fetchAllBulkUploadItems, publishBulkUpload, setBulkUploadItemIncluded, updateBulkUploadItem } from '@/lib/question-bank/bulkUpload';
import { MatchingScenario, GuidelineReference, QuestionOption, QuestionType } from '@/lib/question-bank/types';
import { UISelect } from '@/components/common/UISelect';

const emptyRef: GuidelineReference[] = [];
const toEditorOptions = (options: BulkUploadItem['options']): QuestionOption[] => options.map((option, index) => ({ id: `bulk_${index}`, label: String.fromCharCode(65 + index), text: option.option_text, isCorrect: option.is_correct, explanation: option.explanation || '' }));

export default function BulkReviewPage() {
  const params = useParams<{ batchId: string }>();
  const router = useRouter();
  const batchId = Number(params.batchId);
  const [items, setItems] = useState<BulkUploadItem[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<BulkUploadItem | null>(null);
  const [modules, setModules] = useState<{ module_id: number; module_name: string }[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => { fetchAllBulkUploadItems(batchId).then((data) => { setItems(data.items); setDraft(data.items[0] || null); }).catch((err) => setMessage(err.message)).finally(() => setBusy(false)); }, [batchId]);
  useEffect(() => { if (draft?.course_id) getCourseModules(draft.course_id).then(setModules).catch(() => undefined); }, [draft?.course_id]);
  const validCount = items.filter((item) => item.is_included && item.validation_errors.length === 0).length;
  const invalidCount = items.filter((item) => item.is_included && item.validation_errors.length > 0).length;
  const setField = <K extends keyof BulkUploadItem>(key: K, value: BulkUploadItem[K]) => setDraft((current) => current ? { ...current, [key]: value } : current);
  const payload = (item: BulkUploadItem) => ({ question_type: item.question_type, category: item.category, module_id: item.module_id, module_name: item.module_name, question_text: item.question_text, marks: item.marks, difficulty: item.difficulty, options: item.options, model_answer: item.model_answer, explanation: item.explanation });
  const saveCurrent = async () => { if (!draft) return draft; setSaving(true); try { const updated = await updateBulkUploadItem(draft.item_id, payload(draft)); setItems((current) => current.map((item) => item.item_id === updated.item_id ? updated : item)); setDraft(updated); setSaved(true); setTimeout(() => setSaved(false), 1600); return updated; } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not save changes'); return draft; } finally { setSaving(false); } };
  const goTo = async (nextIndex: number) => { await saveCurrent(); const next = items[nextIndex]; if (next) { setIndex(nextIndex); setDraft(next); } };
  const toggleIncluded = async () => { if (!draft) return; const updated = await setBulkUploadItemIncluded(draft.item_id, !draft.is_included); setDraft(updated); setItems((current) => current.map((item) => item.item_id === updated.item_id ? updated : item)); };
  const publish = async () => { await saveCurrent(); try { await publishBulkUpload(batchId); router.push('/admin/question-bank'); } catch (err: any) { const rows: number[] = err?.data?.row_numbers || []; setMessage(rows.length ? `${rows.length} questions still need fixes: rows ${rows.join(', ')}` : (err.message || 'Publish failed')); if (rows.length) { const first = items.findIndex((item) => rows.includes(item.row_number)); if (first >= 0) { setIndex(first); setDraft(items[first]); } } } };
  const discard = async () => { await discardBulkUpload(batchId); router.push('/admin/question-bank/bulk-upload'); };

  if (busy) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" /></div>;
  if (!draft) return <div className="p-8">{message || 'No questions found.'}</div>;
  const editorOptions = toEditorOptions(draft.options);
  const setOptions = (options: QuestionOption[]) => setField('options', options.map((option) => ({ option_text: option.text, is_correct: option.isCorrect, explanation: option.explanation || '' })));
  const type = draft.question_type as QuestionType;

  return <main className="min-h-screen bg-slate-50 px-4 py-6 pb-32 text-slate-900 dark:bg-slate-950 dark:text-slate-100"><div className="mx-auto max-w-5xl">
    <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-primary">Question Bulk Review</p><h1 className="text-2xl font-bold text-slate-900 dark:text-white">Question {index + 1} of {items.length}</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{validCount} valid · {invalidCount} need review</p></div><div className="flex gap-2"><button onClick={() => setConfirmDiscard(true)} className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-2 text-sm font-semibold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer">Discard Batch</button><button onClick={publish} disabled={saving} className="rounded-xl bg-primary hover:opacity-90 px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-50 transition-all shadow-xs cursor-pointer">Publish All</button></div></header>
    {message && <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-800 dark:text-amber-200"><AlertTriangle className="h-5 w-5 shrink-0" />{message}<button className="ml-auto cursor-pointer" onClick={() => setMessage('')}><X className="h-4 w-4" /></button></div>}
    <section className={`mt-6 space-y-6 rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-8 ${draft.is_included ? 'border-slate-200 dark:border-slate-800' : 'border-slate-300 opacity-60 dark:border-slate-700'}`}>
      {draft.validation_errors.length > 0 && <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-200"><strong>Needs attention</strong><ul className="mt-1 list-disc pl-5">{draft.validation_errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
      {draft.validation_warnings.length > 0 && <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200">{draft.validation_warnings.join(' ')}</div>}
      <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Spreadsheet row {draft.row_number}</span><button onClick={toggleIncluded} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer">{draft.is_included ? 'Exclude this question' : 'Include this question'}</button></div>
      <QuestionTypeSelector selectedType={type} onChangeType={(value) => setField('question_type', value)} />
      <div className="grid gap-4 border-y border-slate-100 py-5 dark:border-slate-800 md:grid-cols-3">
        <UISelect label="Category" value={draft.category} onChange={(e: { target: { value: string } }) => setField('category', e.target.value)}>
          <option value="modular">Modular</option>
          <option value="final">Final</option>
        </UISelect>
        <UISelect label="Module" value={draft.module_id || ''} onChange={(e: { target: { value: string } }) => setField('module_id', e.target.value ? Number(e.target.value) : null)}>
          <option value="">Select module</option>
          {modules.map((module) => (
            <option key={module.module_id} value={module.module_id}>{module.module_name}</option>
          ))}
        </UISelect>
        <UISelect label="Difficulty" value={draft.difficulty || ''} onChange={(e: { target: { value: string } }) => setField('difficulty', (e.target.value || null) as BulkUploadItem['difficulty'])}>
          <option value="">Not set</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </UISelect>
      </div>
      <QuestionStemEditor title={draft.question_text.slice(0, 60)} setTitle={() => undefined} questionStem={draft.question_text} setQuestionStem={(value) => setField('question_text', value)} setScenarioContext={() => undefined} setImageUrl={() => undefined} />
      {(type === 'single_choice' || type === 'mcq' || type === 'true_false') && <OptionEditorSingleChoice options={editorOptions} setOptions={setOptions} />}
      {type === 'matching' && <OptionEditorMatching matchingTheme="" setMatchingTheme={() => undefined} options={editorOptions} setOptions={setOptions} matchingScenarios={[] as MatchingScenario[]} setMatchingScenarios={() => undefined} />}
      {(type === 'short_answer' || type === 'essay') && <OptionEditorShortAnswer acceptedShortAnswers={[draft.model_answer || '']} setAcceptedShortAnswers={(answers) => setField('model_answer', answers[0] || '')} setIsCaseSensitive={() => undefined} />}
      <ExplanationEditor explanation={draft.explanation || ''} setExplanation={(value) => setField('explanation', value)} keyLearningPoints={['']} setKeyLearningPoints={() => undefined} guidelineReferences={emptyRef} setGuidelineReferences={() => undefined} />
    </section>
    <footer className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"><div className="mx-auto flex max-w-5xl items-center justify-between"><button disabled={index === 0 || saving} onClick={() => goTo(index - 1)} className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 text-sm font-semibold disabled:opacity-40 transition-colors cursor-pointer"><ChevronLeft className="h-4 w-4" /> Back</button><span className="text-sm font-semibold text-slate-500 dark:text-slate-400">{saving ? 'Saving...' : saved ? <span className="text-primary"><Check className="mr-1 inline h-4 w-4" />Saved</span> : `${validCount} included and valid`}</span><button disabled={index === items.length - 1 || saving} onClick={() => goTo(index + 1)} className="flex items-center gap-1 rounded-xl bg-primary hover:opacity-90 px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-40 transition-all shadow-xs cursor-pointer">Next <ChevronRight className="h-4 w-4" /></button></div></footer>
    {confirmDiscard && <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"><div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"><h2 className="text-lg font-bold text-slate-900 dark:text-white">Discard this batch?</h2><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">All staged questions will be removed. Nothing published is affected.</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirmDiscard(false)} className="rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer">Cancel</button><button onClick={discard} className="rounded-xl bg-rose-600 hover:bg-rose-700 px-3 py-2 text-sm font-bold text-white transition-colors cursor-pointer">Discard</button></div></div></div>}
  </div></main>;
}
