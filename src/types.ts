export type RoundId =
  | 'free'
  | 'qualifier'
  | 'school'
  | 'district'
  | 'province'
  | 'national'
  | 'sprint'
  | 'topic';
export type TargetRoundId = 'school' | 'district' | 'province' | 'national';
export type TopicId = 'phonics' | 'spelling' | 'matching' | 'wordsearch' | 'reading';
export type QuestionType =
  | 'single_choice'
  | 'multi_select'
  | 'fill_blank'
  | 'matching'
  | 'arrange'
  | 'sorting'
  | 'word_search';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuestionOption {
  id: string;
  label: string;
}

export interface MatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

export interface SortingGroup {
  id: string;
  label: string;
}

export interface SortingItem {
  id: string;
  text: string;
  groupId: string;
}

export interface Question {
  id: string;
  sourceNumber: number; // Original question number from the 2024-2025 PDF (1..300)
  topic: TopicId;
  rounds: Array<Exclude<RoundId, 'topic'>>;
  difficulty: DifficultyLevel;
  type: QuestionType;
  prompt: string;
  passage?: string; // Poem, riddle, or short reading passage
  author?: string;
  hint?: string;
  explanation?: string;
  audioText?: string; // Optional spoken Vietnamese prompt/passage for listening comprehension (Thi Hội & Thi Đình)

  // For single_choice & multi_select
  options?: QuestionOption[];
  correctOptionId?: string;
  correctOptionIds?: string[];

  // For fill_blank & word_search
  acceptedAnswers?: string[]; // Normalized acceptable answers
  canonicalAnswer?: string; // Display answer key
  placeholder?: string;
  quickChips?: string[]; // Helper buttons (e.g. ["l", "n"] or ["r", "d", "gi"])
  inputLabel?: string;

  // For word_search (5x5 letter grid from PDF)
  wordSearchGrid?: string[][];
  wordSearchTargets?: string[]; // Hidden words to show after grading

  // For matching
  leftItems?: Array<{ id: string; text: string }>;
  rightItems?: Array<{ id: string; text: string }>;
  correctPairs?: Record<string, string>; // leftId -> rightId

  // For arrange (scramble letters / words / names)
  tiles?: string[];
  correctOrder?: string[]; // Ordered tiles OR canonical joined string checked via acceptedAnswers
  joinSeparator?: string; // '' for word/letters, ' ' for sentence, ' ; ' for names

  // For sorting
  groups?: SortingGroup[];
  items?: SortingItem[];
}

export interface ExamRound {
  id: Exclude<RoundId, 'topic'>;
  orderNumber: string; // e.g. 'Vòng 1', 'Vòng 2–6', 'Vòng 7', 'Vòng 8', 'Vòng 9', 'Vòng 10'
  stage: 'warmup' | 'official';
  title: string;
  subtitle: string;
  scopeLabel: string; // e.g. 'Tuần 1–4', 'Học kỳ I', 'Đến tuần 30'
  description: string;
  questionCount: number;
  pointsPerQuestion: number;
  timeLimitSeconds: number;
  passPercentage: number;
  difficultyLabel: string;
  pdfReferenceNote: string;
  hasAudio?: boolean;
}

export interface TopicInfo {
  id: TopicId;
  title: string;
  shortTitle: string;
  description: string;
}

export type UserAnswerValue =
  | string // single_choice optionId or fill_blank/word_search text
  | string[] // multi_select optionIds or arrange selected tiles
  | Record<string, string>; // matching (leftId -> rightId) or sorting (itemId -> groupId)

export interface GradedQuestionResult {
  question: Question;
  userAnswer: UserAnswerValue | undefined;
  isCorrect: boolean;
  pointsEarned: number;
  pointsMax: number;
}

export interface ExamAttemptRecord {
  id: string;
  userId: string;
  roundId: RoundId;
  roundTitle: string;
  topicFilter: string;
  score: number; // 0..300
  maxScore: number; // 300
  percentage: number; // 0..100
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  timeLimitSeconds: number;
  passed: boolean;
  wrongQuestionIds: string[];
  completedAtMs: number;
}

export interface TopicStatRecord {
  topicId: TopicId;
  userId: string;
  correct: number;
  total: number;
  updatedAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  className: string;
  targetRound: TargetRoundId;
  dailyGoal: number;
}

export interface LeaderboardEntryRecord {
  userId: string;
  displayName: string;
  className: string;
  bestScore: number;
  totalPoints: number;
  examsCompleted: number;
  totalCorrect: number;
  totalQuestions: number;
  streakDays: number;
  lastStudyDate: string;
  bestRoundId: RoundId;
  isPublic: boolean;
  updatedAtMs: number;
}

export interface ActiveExamSession {
  roundId: RoundId;
  roundTitle: string;
  topicFilter: string;
  timeLimitSeconds: number; // 0 = untimed
  questions: Question[];
  startedAtMs: number;
}

export interface CompletedExamSummary {
  attempt: ExamAttemptRecord;
  results: GradedQuestionResult[];
}
