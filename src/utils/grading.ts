import type {
  GradedQuestionResult,
  Question,
  UserAnswerValue,
} from '../types';

export function normalizeVietnameseAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function isQuestionAnswered(
  question: Question,
  answer: UserAnswerValue | undefined,
): boolean {
  if (answer === undefined || answer === null) return false;
  switch (question.type) {
    case 'single_choice':
      return typeof answer === 'string' && answer.length > 0;
    case 'multi_select':
      return Array.isArray(answer) && answer.length > 0;
    case 'fill_blank':
    case 'word_search':
      return typeof answer === 'string' && answer.trim().length > 0;
    case 'arrange':
      return Array.isArray(answer) && answer.length > 0;
    case 'matching': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const expected = question.leftItems?.length ?? 0;
      return expected > 0 && Object.keys(answer).length === expected;
    }
    case 'sorting': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const expected = question.items?.length ?? 0;
      return expected > 0 && Object.keys(answer).length === expected;
    }
    default:
      return false;
  }
}

export function gradeQuestion(
  question: Question,
  answer: UserAnswerValue | undefined,
): boolean {
  if (answer === undefined || answer === null) return false;

  switch (question.type) {
    case 'single_choice':
      return typeof answer === 'string' && answer === question.correctOptionId;

    case 'multi_select': {
      if (!Array.isArray(answer) || !question.correctOptionIds) return false;
      const a = [...new Set(answer)].sort();
      const b = [...new Set(question.correctOptionIds)].sort();
      return a.length === b.length && a.every((val, idx) => val === b[idx]);
    }

    case 'fill_blank':
    case 'word_search': {
      if (typeof answer !== 'string' || !question.acceptedAnswers) return false;
      const cleaned = normalizeVietnameseAnswer(answer);
      return question.acceptedAnswers.some(
        (acc) => normalizeVietnameseAnswer(acc) === cleaned,
      );
    }

    case 'arrange': {
      if (!Array.isArray(answer) || !question.acceptedAnswers) return false;
      const sep = question.joinSeparator ?? '';
      const joined = normalizeVietnameseAnswer(answer.join(sep));
      return question.acceptedAnswers.some(
        (acc) => normalizeVietnameseAnswer(acc) === joined,
      );
    }

    case 'matching': {
      if (typeof answer !== 'object' || Array.isArray(answer) || !question.correctPairs) {
        return false;
      }
      const keys = Object.keys(question.correctPairs);
      if (keys.length === 0) return false;
      return keys.every((leftId) => answer[leftId] === question.correctPairs?.[leftId]);
    }

    case 'sorting': {
      if (typeof answer !== 'object' || Array.isArray(answer) || !question.items) {
        return false;
      }
      return question.items.every((item) => answer[item.id] === item.groupId);
    }

    default:
      return false;
  }
}

export function gradeExam(
  questions: Question[],
  answers: Record<string, UserAnswerValue>,
): {
  results: GradedQuestionResult[];
  correctCount: number;
  totalQuestions: number;
  score: number;
  maxScore: number;
  percentage: number;
  wrongQuestionIds: string[];
} {
  const totalQuestions = Math.max(1, questions.length);
  const maxScore = 300;
  const rawPointsPerQ = maxScore / totalQuestions;

  let correctCount = 0;
  const wrongQuestionIds: string[] = [];

  const results: GradedQuestionResult[] = questions.map((question) => {
    const userAnswer = answers[question.id];
    const isCorrect = gradeQuestion(question, userAnswer);
    if (isCorrect) {
      correctCount += 1;
    } else {
      wrongQuestionIds.push(question.id);
    }
    return {
      question,
      userAnswer,
      isCorrect,
      pointsEarned: isCorrect ? Math.round(rawPointsPerQ) : 0,
      pointsMax: Math.round(rawPointsPerQ),
    };
  });

  const score = Math.round((correctCount / totalQuestions) * maxScore);
  const percentage = Math.round((correctCount / totalQuestions) * 100);

  return {
    results,
    correctCount,
    totalQuestions: questions.length,
    score,
    maxScore,
    percentage,
    wrongQuestionIds,
  };
}

export interface HonorTier {
  label: string;
  description: string;
  tone: 'gold' | 'jade' | 'crimson' | 'neutral';
}

export function getHonorTier(score: number): HonorTier {
  if (score >= 270) {
    return {
      label: 'Trạng Nguyên',
      description: 'Xuất sắc! Bé nắm rất vững kiến thức Tiếng Việt.',
      tone: 'gold',
    };
  }
  if (score >= 240) {
    return {
      label: 'Bảng Nhãn',
      description: 'Rất giỏi! Chỉ cần ôn thêm vài câu nữa là đạt điểm tối đa.',
      tone: 'jade',
    };
  }
  if (score >= 200) {
    return {
      label: 'Thám Hoa',
      description: 'Làm tốt lắm! Bé hãy xem lại các câu sai để tiến bộ nhanh hơn.',
      tone: 'crimson',
    };
  }
  return {
    label: 'Khuyến học',
    description: 'Cố gắng lên nhé! Ôn lại sổ tay câu sai để bứt phá ở lần thi tới.',
    tone: 'neutral',
  };
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationVi(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem} giây`;
  if (rem === 0) return `${mins} phút`;
  return `${mins} phút ${rem} giây`;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateShortVi(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatUserAnswerDisplay(
  question: Question,
  answer: UserAnswerValue | undefined,
): string {
  if (answer === undefined || answer === null) return 'Chưa trả lời';
  switch (question.type) {
    case 'single_choice': {
      const opt = question.options?.find((o) => o.id === answer);
      return opt ? `${opt.id}. ${opt.label}` : String(answer);
    }
    case 'multi_select': {
      if (!Array.isArray(answer) || answer.length === 0) return 'Chưa trả lời';
      return answer
        .map((id) => {
          const opt = question.options?.find((o) => o.id === id);
          return opt ? `${opt.id}. ${opt.label}` : id;
        })
        .join(' · ');
    }
    case 'fill_blank':
    case 'word_search':
      return typeof answer === 'string' && answer.trim() ? answer.trim() : 'Chưa trả lời';
    case 'arrange':
      if (!Array.isArray(answer) || answer.length === 0) return 'Chưa trả lời';
      return answer.join(question.joinSeparator ?? '');
    case 'matching': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return 'Chưa trả lời';
      const pairs = Object.entries(answer).map(([l, r]) => `${l}-${r}`);
      return pairs.length > 0 ? pairs.join(', ') : 'Chưa trả lời';
    }
    case 'sorting': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return 'Chưa trả lời';
      const count = Object.keys(answer).length;
      return `Đã xếp ${count}/${question.items?.length ?? 0} mục`;
    }
    default:
      return String(answer);
  }
}

export function formatCorrectAnswerDisplay(question: Question): string {
  switch (question.type) {
    case 'single_choice': {
      const opt = question.options?.find((o) => o.id === question.correctOptionId);
      return opt ? `${opt.id}. ${opt.label}` : question.correctOptionId ?? '';
    }
    case 'multi_select': {
      return (question.correctOptionIds ?? [])
        .map((id) => {
          const opt = question.options?.find((o) => o.id === id);
          return opt ? `${opt.id}. ${opt.label}` : id;
        })
        .join(' · ');
    }
    case 'fill_blank':
    case 'word_search':
    case 'arrange':
      return question.canonicalAnswer ?? (question.acceptedAnswers?.[0] ?? '');
    case 'matching': {
      return Object.entries(question.correctPairs ?? {})
        .map(([l, r]) => `${l}-${r}`)
        .join(', ');
    }
    case 'sorting': {
      return (question.groups ?? [])
        .map((g) => {
          const list = (question.items ?? [])
            .filter((i) => i.groupId === g.id)
            .map((i) => i.text)
            .join(', ');
          return `${g.label}: ${list}`;
        })
        .join(' | ');
    }
    default:
      return '';
  }
}
