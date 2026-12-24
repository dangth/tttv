import type { Question, RoundId, TopicId } from '../types';
import { QUESTIONS_PART_1 } from './questionsPart1';
import { QUESTIONS_PART_2 } from './questionsPart2';
import { QUESTIONS_PART_3 } from './questionsPart3';
import { getRoundById } from './rounds';

export const ALL_QUESTIONS: Question[] = [
  ...QUESTIONS_PART_1,
  ...QUESTIONS_PART_2,
  ...QUESTIONS_PART_3,
].sort((a, b) => a.sourceNumber - b.sourceNumber);

const QUESTION_MAP = new Map<string, Question>(ALL_QUESTIONS.map((q) => [q.id, q]));

export function getQuestionById(id: string): Question | undefined {
  return QUESTION_MAP.get(id);
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const DIFFICULTY_WEIGHTS: Record<
  Exclude<RoundId, 'topic'>,
  { easy: number; medium: number; hard: number; audioCount: number }
> = {
  free: { easy: 25, medium: 5, hard: 0, audioCount: 0 },
  qualifier: { easy: 19, medium: 9, hard: 2, audioCount: 0 },
  school: { easy: 12, medium: 13, hard: 5, audioCount: 0 },
  district: { easy: 7, medium: 15, hard: 8, audioCount: 0 },
  province: { easy: 4, medium: 14, hard: 12, audioCount: 3 },
  national: { easy: 3, medium: 12, hard: 15, audioCount: 4 },
  sprint: { easy: 15, medium: 12, hard: 3, audioCount: 0 },
};

function matchesFormat(
  q: Question,
  format:
    | 'mc'
    | 'fill_open'
    | 'fill_chips'
    | 'matching'
    | 'arrange'
    | 'sorting'
    | 'word_search',
): boolean {
  switch (format) {
    case 'mc':
      return q.type === 'single_choice' || q.type === 'multi_select';
    case 'fill_open':
      return q.type === 'fill_blank' && !(q.quickChips && q.quickChips.length > 0);
    case 'fill_chips':
      return q.type === 'fill_blank' && Boolean(q.quickChips && q.quickChips.length > 0);
    case 'matching':
      return q.type === 'matching';
    case 'arrange':
      return q.type === 'arrange';
    case 'sorting':
      return q.type === 'sorting';
    case 'word_search':
      return q.type === 'word_search';
  }
}

/**
 * Generates a unique 30-question exam per student following the official
 * Trạng Nguyên Tiếng Việt format (30 questions x 10 pts = 300 pts, 30 mins),
 * balancing all 6 interactive formats and scaling difficulty from Vòng Tự do to Thi Đình.
 */
export function buildRoundQuestions(roundId: Exclude<RoundId, 'topic'>): Question[] {
  const round = getRoundById(roundId);
  const targetCount = round ? round.questionCount : 30;
  const plan = DIFFICULTY_WEIGHTS[roundId] ?? DIFFICULTY_WEIGHTS.district;

  const selected: Question[] = [];
  const usedIds = new Set<string>();
  const diffCounts = { easy: 0, medium: 0, hard: 0 };

  const addQuestion = (q: Question) => {
    if (selected.length >= targetCount || usedIds.has(q.id)) return false;
    usedIds.add(q.id);
    selected.push(q);
    diffCounts[q.difficulty] += 1;
    return true;
  };

  // Helper: pick up to `count` questions of a given format prioritizing needed difficulty slots
  const pickByFormat = (
    format:
      | 'mc'
      | 'fill_open'
      | 'fill_chips'
      | 'matching'
      | 'arrange'
      | 'sorting'
      | 'word_search',
    count: number,
  ) => {
    const candidates = shuffleArray(
      ALL_QUESTIONS.filter((q) => !usedIds.has(q.id) && matchesFormat(q, format)),
    );
    // Sort candidates so difficulties that still have remaining quota come first
    candidates.sort((a, b) => {
      const remA = plan[a.difficulty] - diffCounts[a.difficulty];
      const remB = plan[b.difficulty] - diffCounts[b.difficulty];
      if (remA > 0 && remB <= 0) return -1;
      if (remB > 0 && remA <= 0) return 1;
      return remB - remA;
    });
    let added = 0;
    for (const q of candidates) {
      if (added >= count || selected.length >= targetCount) break;
      if (addQuestion(q)) added += 1;
    }
  };

  // Guarantee all 6 official Trạng Nguyên interactive formats in every 30-question exam
  pickByFormat('fill_open', 3);
  pickByFormat('fill_chips', 4);
  pickByFormat('matching', 3);
  pickByFormat('arrange', 3);
  pickByFormat('sorting', 2);
  if (roundId === 'school' || roundId === 'district' || roundId === 'province' || roundId === 'national') {
    pickByFormat('word_search', 1);
  }

  // Fill remaining slots matching exact target difficulty distribution
  const diffOrder: Array<'hard' | 'medium' | 'easy'> =
    roundId === 'free' || roundId === 'qualifier'
      ? ['easy', 'medium', 'hard']
      : ['hard', 'medium', 'easy'];

  for (const level of diffOrder) {
    const remainingForLevel = plan[level] - diffCounts[level];
    if (remainingForLevel <= 0) continue;
    const pool = shuffleArray(
      ALL_QUESTIONS.filter((q) => !usedIds.has(q.id) && q.difficulty === level),
    );
    for (const q of pool) {
      if (diffCounts[level] >= plan[level] || selected.length >= targetCount) break;
      addQuestion(q);
    }
  }

  // Top up if any quota fell short
  if (selected.length < targetCount) {
    const rest = shuffleArray(ALL_QUESTIONS.filter((q) => !usedIds.has(q.id)));
    for (const q of rest) {
      if (selected.length >= targetCount) break;
      addQuestion(q);
    }
  }

  // Attach spoken Vietnamese listening comprehension audio for Thi Hội & Thi Đình
  let finalQuestions = shuffleArray(selected);
  if (plan.audioCount > 0) {
    let attached = 0;
    finalQuestions = finalQuestions.map((q) => {
      if (
        attached < plan.audioCount &&
        q.passage &&
        q.passage.trim().length > 12 &&
        (q.type === 'single_choice' || q.type === 'multi_select' || q.type === 'fill_blank')
      ) {
        attached += 1;
        return {
          ...q,
          audioText: q.passage,
        };
      }
      return q;
    });
  }

  return finalQuestions;
}

export function getFormatCounts(): {
  multipleChoice: number;
  fillOpen: number;
  fillChips: number;
  matching: number;
  arrange: number;
  sorting: number;
  wordSearch: number;
} {
  let multipleChoice = 0;
  let fillOpen = 0;
  let fillChips = 0;
  let matching = 0;
  let arrange = 0;
  let sorting = 0;
  let wordSearch = 0;
  for (const q of ALL_QUESTIONS) {
    if (matchesFormat(q, 'mc')) multipleChoice += 1;
    else if (matchesFormat(q, 'fill_open')) fillOpen += 1;
    else if (matchesFormat(q, 'fill_chips')) fillChips += 1;
    else if (matchesFormat(q, 'matching')) matching += 1;
    else if (matchesFormat(q, 'arrange')) arrange += 1;
    else if (matchesFormat(q, 'sorting')) sorting += 1;
    else if (matchesFormat(q, 'word_search')) wordSearch += 1;
  }
  return { multipleChoice, fillOpen, fillChips, matching, arrange, sorting, wordSearch };
}

export function buildTopicQuestions(topicId: TopicId, count: number): Question[] {
  const pool = ALL_QUESTIONS.filter((q) => q.topic === topicId);
  return shuffleArray(pool).slice(0, Math.min(count, pool.length));
}

export function getTopicCounts(): Record<TopicId, number> {
  const counts: Record<TopicId, number> = {
    phonics: 0,
    spelling: 0,
    matching: 0,
    wordsearch: 0,
    reading: 0,
  };
  for (const q of ALL_QUESTIONS) {
    counts[q.topic] += 1;
  }
  return counts;
}
