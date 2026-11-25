import { Question, QuestionFilter, QuestionFormData } from './types';
import { API_BASE } from '@/lib/api';

const STORAGE_KEY = 'citech_lms_questions_v1';

export const INITIAL_SEED_QUESTIONS: Question[] = [
  {
    id: 'q_001',
    title: 'Percentage Change',
    type: 'single_choice',
    questionStem:
      'A course fee was 40,000 last year and is 46,000 this year. By what percentage has the fee increased?',
    scenarioContext: {
      setting: 'Classroom',
    },
    options: [
      {
        id: 'opt_1a',
        label: 'A',
        text: '15%',
        isCorrect: true,
        explanation: 'Correct. The increase is 6,000, and 6,000 / 40,000 = 0.15, which is 15%.',
      },
      {
        id: 'opt_1b',
        label: 'B',
        text: '13%',
        isCorrect: false,
        explanation: 'Incorrect. 13% comes from dividing the increase by the new fee (6,000 / 46,000). Percentage change uses the original value.',
      },
      {
        id: 'opt_1c',
        label: 'C',
        text: '6%',
        isCorrect: false,
        explanation: 'Incorrect. 6 is the increase in thousands, not a percentage.',
      },
      {
        id: 'opt_1d',
        label: 'D',
        text: '115%',
        isCorrect: false,
        explanation: 'Incorrect. 115% is the new fee as a percentage of the old fee, not the increase.',
      },
      {
        id: 'opt_1e',
        label: 'E',
        text: '87%',
        isCorrect: false,
        explanation: 'Incorrect. 87% is the old fee as a percentage of the new fee.',
      },
    ],
    categoryId: 'cat_math',
    subtopic: 'Number & Arithmetic',
    difficulty: 'easy',
    examTarget: 'general_study',
    status: 'published',
    points: 1,
    negativePoints: 0,
    explanation:
      'Percentage change = (new value - original value) / original value x 100. Here (46,000 - 40,000) / 40,000 x 100 = 15%.',
    keyLearningPoints: [
      'Always divide the change by the ORIGINAL value.',
      'Check whether the question asks for the change or the new value as a percentage.',
    ],
    guidelineReferences: [],
    tags: ['Percentages', 'Arithmetic'],
    author: 'Admin',
    createdAt: '2026-08-15T10:00:00.000Z',
    updatedAt: '2026-08-20T14:30:00.000Z',
  },
];

export async function fetchQuestionsFromApi(courseId: number = 1): Promise<Question[]> {
  try {
    const res = await fetch(`${API_BASE}/courses/${courseId}/question-bank`);
    const json = await res.json();
    if (res.ok && json.success && Array.isArray(json.data) && json.data.length > 0) {
      return json.data.map((q: any) => normalizeApiQuestion(q));
    }
  } catch (err) {
    console.warn('Backend API fetch failed, falling back to localStorage:', err);
  }
  return getQuestions();
}

function normalizeApiQuestion(q: any): Question {
  return {
    id: String(q.question_id || q.id),
    title: q.title || q.question_text?.substring(0, 60) || `Question #${q.question_id}`,
    type: (q.question_type || q.type || 'single_choice').toLowerCase(),
    questionStem: q.question_text || q.questionStem || '',
    options: (q.options || []).map((opt: any, idx: number) => ({
      id: String(opt.option_id || opt.id || idx),
      label: opt.label || String.fromCharCode(65 + idx),
      text: opt.option_text || opt.text || '',
      isCorrect: !!(opt.is_correct || opt.isCorrect),
      explanation: opt.explanation || '',
    })),
    categoryId: q.category || 'cat_general',
    subtopic: q.subtopic || 'General',
    difficulty: q.difficulty || 'medium',
    examTarget: 'certification_exam',
    status: q.status === 'ACTIVE' || q.status === 'published' ? 'published' : 'draft',
    points: q.marks || q.points || 1,
    negativePoints: 0,
    explanation: q.explanation || '',
    keyLearningPoints: q.keyLearningPoints || [],
    guidelineReferences: q.guidelineReferences || [],
    tags: q.tags || [],
    author: q.author || 'Admin',
    createdAt: q.created_at || new Date().toISOString(),
    updatedAt: q.updated_at || new Date().toISOString(),
  };
}

export function getQuestions(): Question[] {
  if (typeof window === 'undefined') return INITIAL_SEED_QUESTIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_QUESTIONS));
      return INITIAL_SEED_QUESTIONS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error reading questions from localStorage', e);
    return INITIAL_SEED_QUESTIONS;
  }
}

export function saveQuestions(questions: Question[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  } catch (e) {
    console.error('Error saving questions to localStorage', e);
  }
}

export async function deleteQuestionApi(id: string): Promise<void> {
  try {
    const numId = Number(id);
    if (!isNaN(numId)) {
      await fetch(`${API_BASE}/question-bank/${numId}`, { method: 'DELETE' });
    }
  } catch (e) {
    console.warn('Failed to delete question via API, updating local cache:', e);
  }
  deleteQuestion(id);
}

export function deleteQuestion(id: string): void {
  const questions = getQuestions();
  const filtered = questions.filter((q) => q.id !== id);
  saveQuestions(filtered);
}

export async function createQuestionApi(formData: QuestionFormData, courseId: number = 1): Promise<Question> {
  try {
    const res = await fetch(`${API_BASE}/courses/${courseId}/question-bank`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question_text: formData.questionStem || formData.title,
        question_type: formData.type === 'single_choice' ? 'mcq' : formData.type,
        marks: formData.points || 1,
        created_by: 1,
        options: formData.options.map((opt) => ({
          option_text: opt.text,
          is_correct: opt.isCorrect,
        })),
      }),
    });
    const json = await res.json();
    if (res.ok && json.success && json.data) {
      return normalizeApiQuestion(json.data);
    }
  } catch (err) {
    console.warn('API question creation failed, saving to localStorage:', err);
  }
  return createQuestion(formData);
}

export function createQuestion(formData: QuestionFormData): Question {
  const questions = getQuestions();
  const newQuestion: Question = {
    ...formData,
    id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const updated = [newQuestion, ...questions];
  saveQuestions(updated);
  return newQuestion;
}

export function filterQuestions(questions: Question[], filter: QuestionFilter): Question[] {
  return questions.filter((q) => {
    if (filter.searchQuery && filter.searchQuery.trim()) {
      const qText = `${q.title} ${q.questionStem} ${q.tags?.join(' ')} ${q.author}`.toLowerCase();
      if (!qText.includes(filter.searchQuery.toLowerCase().trim())) {
        return false;
      }
    }
    if (filter.type && filter.type !== 'all' && q.type !== filter.type) {
      return false;
    }
    if (filter.categoryId && filter.categoryId !== 'all' && q.categoryId !== filter.categoryId) {
      return false;
    }
    if (filter.difficulty && filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) {
      return false;
    }
    if (filter.status && filter.status !== 'all' && q.status !== filter.status) {
      return false;
    }
    if (filter.examTarget && filter.examTarget !== 'all' && q.examTarget !== filter.examTarget) {
      return false;
    }
    return true;
  });
}
