export type QuestionType = 'single_choice' | 'matching' | 'mcq' | 'short_answer' | 'essay' | 'true_false';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export type ExamTarget = 'certification_exam' | 'practical_assessment' | 'entrance_exam' | 'general_study';

export type QuestionStatus = 'draft' | 'under_review' | 'published' | 'archived';

export interface QuestionOption {
  id: string;
  label: string; // e.g. "A", "B", "C", "D", "E"
  text: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface MatchingScenario {
  id: string;
  scenarioText: string;
  correctOptionId: string;
  explanation?: string;
}

export interface GuidelineReference {
  id: string;
  title: string;
  url?: string;
  organization: string; // e.g. a textbook, journal, standards body or website
}

export interface QuestionCategory {
  id: string;
  name: string;
  code: string;
  description?: string;
  subtopics: string[];
}

export interface ScenarioContext {
  level?: string; // e.g. "Beginner", "Grade 10", "Undergraduate"
  setting?: string; // e.g. "Classroom", "Workplace", "Laboratory"
  source?: string; // e.g. "Past paper 2024", "Textbook ch. 4"
}

export interface Question {
  id: string;
  title: string;
  type: QuestionType;
  questionStem: string;
  scenarioContext?: ScenarioContext;
  imageUrl?: string;
  options: QuestionOption[];
  matchingTheme?: string;
  matchingScenarios?: MatchingScenario[];
  acceptedShortAnswers?: string[];
  isCaseSensitive?: boolean;
  categoryId: string;
  subtopic: string;
  difficulty: DifficultyLevel;
  examTarget: ExamTarget;
  status: QuestionStatus;
  points: number;
  negativePoints: number;
  explanation: string;
  keyLearningPoints: string[];
  guidelineReferences: GuidelineReference[];
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionFormData extends Omit<Question, 'id' | 'createdAt' | 'updatedAt'> {
  id?: string;
}

export interface ValidationError {
  [key: string]: string;
}

export interface QuestionFilter {
  searchQuery?: string;
  type?: QuestionType | 'all';
  categoryId?: string | 'all';
  difficulty?: DifficultyLevel | 'all';
  status?: QuestionStatus | 'all';
  examTarget?: ExamTarget | 'all';
}
