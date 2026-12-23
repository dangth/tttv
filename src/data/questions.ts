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

/**
 * Generates a balanced question set for a specific exam round,
 * ensuring varied question formats (multiple choice, fill-in, matching, arrange, sorting, word search).
 */
export function buildRoundQuestions(roundId: Exclude<RoundId, 'topic'>): Question[] {
  const round = getRoundById(roundId);
  const targetCount = round ? round.questionCount : 15;

  const pool = ALL_QUESTIONS.filter((q) => q.rounds.includes(roundId));
  const fallbackPool = pool.length >= targetCount ? pool : ALL_QUESTIONS;

  if (roundId === 'sprint') {
    // Sprint favors quick-to-answer formats
    const fastPool = fallbackPool.filter(
      (q) => q.type === 'single_choice' || q.type === 'fill_blank',
    );
    return shuffleArray(fastPool).slice(0, targetCount);
  }

  // Pick a balanced mix across types for district/province/school
  const byType = {
    mc: shuffleArray(fallbackPool.filter((q) => q.type === 'single_choice')),
    multi: shuffleArray(fallbackPool.filter((q) => q.type === 'multi_select')),
    fill: shuffleArray(fallbackPool.filter((q) => q.type === 'fill_blank')),
    match: shuffleArray(fallbackPool.filter((q) => q.type === 'matching')),
    arrange: shuffleArray(fallbackPool.filter((q) => q.type === 'arrange')),
    sort: shuffleArray(fallbackPool.filter((q) => q.type === 'sorting')),
    ws: shuffleArray(fallbackPool.filter((q) => q.type === 'word_search')),
  };

  const selected: Question[] = [];
  const pushFrom = (arr: Question[], count: number) => {
    for (const q of arr.slice(0, count)) {
      if (selected.length < targetCount && !selected.some((s) => s.id === q.id)) {
        selected.push(q);
      }
    }
  };

  if (roundId === 'school') {
    pushFrom(byType.fill, 3);
    pushFrom(byType.match, 2);
    pushFrom(byType.arrange, 2);
    pushFrom(byType.mc, targetCount);
  } else if (roundId === 'district') {
    pushFrom(byType.multi, 2);
    pushFrom(byType.fill, 3);
    pushFrom(byType.match, 2);
    pushFrom(byType.arrange, 2);
    pushFrom(byType.sort, 1);
    pushFrom(byType.ws, 1);
    pushFrom(byType.mc, targetCount);
  } else {
    // province
    pushFrom(byType.multi, 3);
    pushFrom(byType.fill, 3);
    pushFrom(byType.match, 2);
    pushFrom(byType.arrange, 3);
    pushFrom(byType.sort, 2);
    pushFrom(byType.ws, 2);
    pushFrom(byType.mc, targetCount);
  }

  // Top up if still short
  const remaining = shuffleArray(fallbackPool.filter((q) => !selected.some((s) => s.id === q.id)));
  for (const q of remaining) {
    if (selected.length >= targetCount) break;
    selected.push(q);
  }

  return shuffleArray(selected);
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
