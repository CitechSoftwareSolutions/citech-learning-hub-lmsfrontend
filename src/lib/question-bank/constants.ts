import { QuestionCategory, QuestionFormData } from './types';

// Starter subject areas for the question bank. Edit freely to match the
// institute's own curriculum.
export const CATEGORIES: QuestionCategory[] = [
  {
    id: 'cat_math',
    name: 'Mathematics & Statistics',
    code: 'MATH',
    description: 'Arithmetic, algebra, geometry, probability and data interpretation',
    subtopics: [
      'Number & Arithmetic',
      'Algebra & Equations',
      'Geometry & Measurement',
      'Probability',
      'Statistics & Data Interpretation',
    ],
  },
  {
    id: 'cat_science',
    name: 'Science',
    code: 'SCI',
    description: 'Physics, chemistry, biology and the scientific method',
    subtopics: [
      'Scientific Method & Experiments',
      'Physics Fundamentals',
      'Chemistry Fundamentals',
      'Biology Fundamentals',
      'Earth & Environmental Science',
    ],
  },
  {
    id: 'cat_language',
    name: 'Language & Communication',
    code: 'LANG',
    description: 'Reading comprehension, grammar, vocabulary and writing',
    subtopics: [
      'Reading Comprehension',
      'Grammar & Usage',
      'Vocabulary',
      'Writing & Composition',
      'Presentation & Speaking Skills',
    ],
  },
  {
    id: 'cat_computing',
    name: 'Computing & IT',
    code: 'IT',
    description: 'Programming, data, networks, digital literacy and security',
    subtopics: [
      'Programming Basics',
      'Data & Databases',
      'Networks & the Internet',
      'Cyber Security',
      'Digital Literacy',
    ],
  },
  {
    id: 'cat_business',
    name: 'Business & Management',
    code: 'BUS',
    description: 'Management, finance, marketing and entrepreneurship',
    subtopics: [
      'Principles of Management',
      'Accounting & Finance',
      'Marketing',
      'Project Management',
      'Entrepreneurship',
    ],
  },
  {
    id: 'cat_humanities',
    name: 'Humanities & Social Sciences',
    code: 'HUM',
    description: 'History, geography, economics, psychology and society',
    subtopics: [
      'History',
      'Geography',
      'Economics',
      'Psychology',
      'Civics & Society',
    ],
  },
  {
    id: 'cat_reasoning',
    name: 'Reasoning & Problem Solving',
    code: 'REASON',
    description: 'Logical, verbal and numerical reasoning, critical thinking',
    subtopics: [
      'Logical Reasoning',
      'Verbal Reasoning',
      'Numerical Reasoning',
      'Critical Thinking',
      'Case-based Problem Solving',
    ],
  },
  {
    id: 'cat_study_skills',
    name: 'Study Skills & Professional Practice',
    code: 'SKILLS',
    description: 'Exam technique, research skills, ethics and professional conduct',
    subtopics: [
      'Exam Technique',
      'Research & Referencing',
      'Ethics & Integrity',
      'Teamwork & Leadership',
      'Time Management',
    ],
  },
];

export const QUESTION_TYPES = [
  {
    id: 'single_choice',
    name: 'Single Choice',
    shortName: 'SINGLE_CHOICE',
    description: 'Usually 4-5 options (A-E) with exactly one correct answer.',
    badgeColor: 'bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300 border-brand-200 dark:border-brand-800',
    icon: 'CheckCircle2',
  },
  {
    id: 'matching',
    name: 'Matching Question',
    shortName: 'MATCHING',
    description: 'A shared list of options matched against several scenarios or statements.',
    badgeColor: 'bg-brand-50 text-[#1d4ed8] dark:bg-brand-950 dark:text-brand-300 border-brand-300 dark:border-brand-800',
    icon: 'ListFilter',
  },
  {
    id: 'essay',
    name: 'Long Answer / Essay',
    description: 'Extended open-ended answer, such as an essay, case study or structured discussion.',
    shortName: 'Essay / Long Ans',
    badgeColor: 'bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    icon: 'FileText',
  },
  {
    id: 'short_answer',
    name: 'Short Answer / Fill in Blank',
    shortName: 'Short Ans',
    description: 'Free text entry matching exact keywords or accepted variations (e.g. a calculation result or key term).',
    badgeColor: 'bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-300 border-brand-200 dark:border-brand-800',
    icon: 'Text',
  },
  {
    id: 'mcq',
    name: 'Multiple Choice (MCQ)',
    shortName: 'MCQ',
    description: 'Multiple selection options where more than one choice can be marked correct.',
    badgeColor: 'bg-brand-100 text-brand-900 dark:bg-brand-950 dark:text-brand-300 border-brand-300 dark:border-brand-800',
    icon: 'ListChecks',
  },
  {
    id: 'true_false',
    name: 'True / False Statements',
    shortName: 'T/F',
    description: 'Series of statements evaluated as True or False.',
    badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border-brand-200 dark:border-brand-800',
    icon: 'ToggleLeft',
  },
] as const;

export const DIFFICULTY_LEVELS = [
  { id: 'easy', name: 'Easy (Foundational)', color: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300' },
  { id: 'medium', name: 'Medium (Standard)', color: 'bg-brand-100 text-[#1d4ed8] dark:bg-brand-900/60 dark:text-brand-300' },
  { id: 'hard', name: 'Hard (Challenging)', color: 'bg-brand-200 text-brand-900 dark:bg-brand-800/60 dark:text-brand-200' },
  { id: 'expert', name: 'Expert (High-Yield / Edge Case)', color: 'bg-[#1d4ed8] text-white dark:bg-[#1e40af] dark:text-brand-100' },
] as const;

export const EXAM_TARGETS = [
  { id: 'certification_exam', name: 'Certification / Final Exam', badge: 'CERT' },
  { id: 'practical_assessment', name: 'Practical Assessment', badge: 'PRAC' },
  { id: 'entrance_exam', name: 'Entrance / Placement Exam', badge: 'ENTRY' },
  { id: 'general_study', name: 'General Study & Revision', badge: 'GEN' },
] as const;

export const STATUS_OPTIONS = [
  { id: 'draft', name: 'Draft', color: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { id: 'under_review', name: 'Under Review', color: 'bg-brand-50 text-brand-800 dark:bg-brand-950 dark:text-brand-300 border border-brand-200' },
  { id: 'published', name: 'Published', color: 'bg-brand-100 text-[#1d4ed8] dark:bg-brand-950 dark:text-brand-300 font-bold' },
  { id: 'archived', name: 'Archived', color: 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400' },
] as const;

export const DEFAULT_QUESTION_FORM: QuestionFormData = {
  title: '',
  type: 'single_choice',
  questionStem: '',
  scenarioContext: {
    setting: '',
  },
  imageUrl: '',
  options: [
    { id: 'opt_1', label: 'A', text: '', isCorrect: true, explanation: '' },
    { id: 'opt_2', label: 'B', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_3', label: 'C', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_4', label: 'D', text: '', isCorrect: false, explanation: '' },
    { id: 'opt_5', label: 'E', text: '', isCorrect: false, explanation: '' },
  ],
  matchingTheme: '',
  matchingScenarios: [
    { id: 'matching_1', scenarioText: '', correctOptionId: 'opt_1', explanation: '' },
  ],
  acceptedShortAnswers: [''],
  isCaseSensitive: false,
  categoryId: 'cat_math',
  subtopic: 'Number & Arithmetic',
  difficulty: 'medium',
  examTarget: 'certification_exam',
  status: 'draft',
  points: 1,
  negativePoints: 0,
  explanation: '',
  keyLearningPoints: [''],
  guidelineReferences: [],
  tags: [],
  author: 'Admin',
};
