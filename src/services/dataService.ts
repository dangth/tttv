import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ExamAttemptRecord,
  GradedQuestionResult,
  LeaderboardEntryRecord,
  RoundId,
  TargetRoundId,
  TopicId,
  TopicStatRecord,
  UserProfileRecord,
} from '../types';
import { getLocalDateString } from '../utils/grading';

const LOCAL_ATTEMPTS_KEY = 'tntv_guest_attempts_v1';
const LOCAL_TOPICS_KEY = 'tntv_guest_topic_stats_v1';
const LOCAL_STREAK_KEY = 'tntv_guest_streak_v1';

const VALID_ROUND_IDS: RoundId[] = [
  'free',
  'qualifier',
  'school',
  'district',
  'province',
  'national',
  'sprint',
  'topic',
];
const VALID_TARGET_ROUNDS: TargetRoundId[] = ['school', 'district', 'province', 'national'];
const VALID_TOPICS: TopicId[] = ['phonics', 'spelling', 'matching', 'wordsearch', 'reading'];

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function toMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

function computeNextStreak(
  prevDate: string | undefined,
  prevStreak: number,
): { streakDays: number; lastStudyDate: string } {
  const today = getLocalDateString();
  if (prevDate === today) {
    return { streakDays: Math.max(1, prevStreak), lastStudyDate: today };
  }
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);
  if (prevDate === yesterday) {
    return { streakDays: Math.max(1, prevStreak) + 1, lastStudyDate: today };
  }
  return { streakDays: 1, lastStudyDate: today };
}

// --- Local storage helpers (for guests before signing in) ---

export function loadGuestAttempts(): ExamAttemptRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadGuestTopicStats(): TopicStatRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_TOPICS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadGuestStreak(): { streakDays: number; lastStudyDate: string } {
  try {
    const raw = localStorage.getItem(LOCAL_STREAK_KEY);
    if (!raw) return { streakDays: 0, lastStudyDate: '' };
    const parsed = JSON.parse(raw) as { streakDays?: number; lastStudyDate?: string };
    return {
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : '',
    };
  } catch {
    return { streakDays: 0, lastStudyDate: '' };
  }
}

export function saveGuestAttempt(
  attempt: ExamAttemptRecord,
  results: GradedQuestionResult[],
): {
  attempts: ExamAttemptRecord[];
  topicStats: TopicStatRecord[];
  streakDays: number;
} {
  const prevAttempts = loadGuestAttempts();
  const attempts = [attempt, ...prevAttempts].slice(0, 50);
  try {
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // Ignore storage quota issues
  }

  const prevStats = loadGuestTopicStats();
  const statsMap = new Map<TopicId, TopicStatRecord>();
  for (const s of prevStats) statsMap.set(s.topicId, { ...s });

  const now = Date.now();
  for (const r of results) {
    const tid = r.question.topic;
    const current = statsMap.get(tid) ?? {
      topicId: tid,
      userId: 'guest',
      correct: 0,
      total: 0,
      updatedAtMs: now,
    };
    current.total += 1;
    if (r.isCorrect) current.correct += 1;
    current.updatedAtMs = now;
    statsMap.set(tid, current);
  }
  const topicStats = Array.from(statsMap.values());
  try {
    localStorage.setItem(LOCAL_TOPICS_KEY, JSON.stringify(topicStats));
  } catch {
    // Ignore storage quota issues
  }

  const prevStreak = loadGuestStreak();
  const nextStreak = computeNextStreak(prevStreak.lastStudyDate, prevStreak.streakDays);
  try {
    localStorage.setItem(LOCAL_STREAK_KEY, JSON.stringify(nextStreak));
  } catch {
    // Ignore storage quota issues
  }

  return { attempts, topicStats, streakDays: nextStreak.streakDays };
}

// --- Firestore helpers (strictly matching firebase-blueprint.json & rules) ---

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid ?? user.uid),
        email: String(data.email ?? user.email ?? ''),
        displayName: String(data.displayName ?? user.displayName ?? 'Học sinh'),
        className: String(data.className ?? ''),
        targetRound: VALID_TARGET_ROUNDS.includes(data.targetRound)
          ? (data.targetRound as TargetRoundId)
          : 'district',
        dailyGoal: clampNumber(Number(data.dailyGoal ?? 20), 5, 100),
      };
    }

    const safeName = clampString(user.displayName || user.email?.split('@')[0] || 'Học sinh', 50) || 'Học sinh';
    const safeEmail = clampString(user.email || '', 120);
    const payload = {
      uid: user.uid,
      email: safeEmail,
      displayName: safeName,
      className: '',
      targetRound: 'district' as TargetRoundId,
      dailyGoal: 20,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      uid: user.uid,
      email: safeEmail,
      displayName: safeName,
      className: '',
      targetRound: 'district',
      dailyGoal: 20,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  user: User,
  updates: {
    displayName: string;
    className: string;
    targetRound: TargetRoundId;
    dailyGoal: number;
  },
): Promise<UserProfileRecord> {
  const safeName = clampString(updates.displayName, 50) || 'Học sinh';
  const safeClass = clampString(updates.className, 30);
  const safeRound: TargetRoundId = VALID_TARGET_ROUNDS.includes(updates.targetRound)
    ? updates.targetRound
    : 'district';
  const safeGoal = Math.round(clampNumber(updates.dailyGoal, 5, 100));

  const userPath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: safeName,
      className: safeClass,
      targetRound: safeRound,
      dailyGoal: safeGoal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  // Keep leaderboard displayName / className synced if the entry exists
  const lbPath = `leaderboard/${user.uid}`;
  try {
    const lbRef = doc(db, 'leaderboard', user.uid);
    const lbSnap = await getDoc(lbRef);
    if (lbSnap.exists()) {
      await updateDoc(lbRef, {
        displayName: safeName,
        className: safeClass,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, lbPath);
  }

  return {
    uid: user.uid,
    email: user.email || '',
    displayName: safeName,
    className: safeClass,
    targetRound: safeRound,
    dailyGoal: safeGoal,
  };
}

export async function fetchUserAttempts(uid: string): Promise<ExamAttemptRecord[]> {
  const path = `users/${uid}/attempts`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('completedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        userId: String(data.userId ?? uid),
        roundId: VALID_ROUND_IDS.includes(data.roundId) ? (data.roundId as RoundId) : 'district',
        roundTitle: String(data.roundTitle ?? ''),
        topicFilter: String(data.topicFilter ?? ''),
        score: Number(data.score ?? 0),
        maxScore: Number(data.maxScore ?? 300),
        percentage: Number(data.percentage ?? 0),
        correctCount: Number(data.correctCount ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 1),
        timeSpentSeconds: Number(data.timeSpentSeconds ?? 0),
        timeLimitSeconds: Number(data.timeLimitSeconds ?? 0),
        passed: Boolean(data.passed),
        wrongQuestionIds: Array.isArray(data.wrongQuestionIds)
          ? data.wrongQuestionIds.map((x) => String(x)).slice(0, 50)
          : [],
        completedAtMs: toMs(data.completedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserTopicStats(uid: string): Promise<TopicStatRecord[]> {
  const path = `users/${uid}/topicStats`;
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const tid = String(data.topicId ?? d.id) as TopicId;
        if (!VALID_TOPICS.includes(tid)) return null;
        return {
          topicId: tid,
          userId: String(data.userId ?? uid),
          correct: Number(data.correct ?? 0),
          total: Number(data.total ?? 0),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .filter((x): x is TopicStatRecord => x !== null);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAuthenticatedAttempt(
  user: User,
  profile: UserProfileRecord,
  attempt: ExamAttemptRecord,
  results: GradedQuestionResult[],
): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `att_${Date.now()}`;
  const attemptPath = `users/${user.uid}/attempts/${safeId}`;
  const wrongIds = attempt.wrongQuestionIds
    .map((id) => String(id).slice(0, 64))
    .slice(0, 50);

  const totalQuestions = Math.max(1, Math.min(100, Math.round(attempt.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(attempt.correctCount)));
  const score = clampNumber(Math.round(attempt.score), 0, 300);

  try {
    await setDoc(doc(db, 'users', user.uid, 'attempts', safeId), {
      id: safeId,
      userId: user.uid,
      roundId: VALID_ROUND_IDS.includes(attempt.roundId) ? attempt.roundId : 'district',
      roundTitle: clampString(attempt.roundTitle, 80) || 'Bài luyện thi',
      topicFilter: clampString(attempt.topicFilter, 40),
      score,
      maxScore: 300,
      percentage: clampNumber(Math.round(attempt.percentage), 0, 100),
      correctCount,
      totalQuestions,
      timeSpentSeconds: clampNumber(Math.round(attempt.timeSpentSeconds), 0, 7200),
      timeLimitSeconds: clampNumber(Math.round(attempt.timeLimitSeconds), 0, 7200),
      passed: Boolean(attempt.passed),
      wrongQuestionIds: wrongIds,
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, attemptPath);
  }

  // Update per-topic mastery counters
  const deltas = new Map<TopicId, { correct: number; total: number }>();
  for (const r of results) {
    const tid = r.question.topic;
    const prev = deltas.get(tid) ?? { correct: 0, total: 0 };
    prev.total += 1;
    if (r.isCorrect) prev.correct += 1;
    deltas.set(tid, prev);
  }

  for (const [topicId, delta] of deltas.entries()) {
    const topicPath = `users/${user.uid}/topicStats/${topicId}`;
    try {
      const ref = doc(db, 'users', user.uid, 'topicStats', topicId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const d = snap.data();
        const nextTotal = Math.min(100000, Math.round(Number(d.total ?? 0)) + delta.total);
        const nextCorrect = Math.min(
          nextTotal,
          Math.round(Number(d.correct ?? 0)) + delta.correct,
        );
        await updateDoc(ref, {
          correct: nextCorrect,
          total: nextTotal,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          topicId,
          userId: user.uid,
          correct: Math.min(delta.correct, delta.total),
          total: delta.total,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, topicPath);
    }
  }

  // Update public PII-free leaderboard entry
  const lbPath = `leaderboard/${user.uid}`;
  try {
    const lbRef = doc(db, 'leaderboard', user.uid);
    const lbSnap = await getDoc(lbRef);
    const safeName = clampString(profile.displayName || user.displayName || 'Học sinh', 50) || 'Học sinh';
    const safeClass = clampString(profile.className || '', 30);

    if (lbSnap.exists()) {
      const d = lbSnap.data();
      const prevBest = Number(d.bestScore ?? 0);
      const nextBest = Math.max(prevBest, score);
      const nextBestRound = score >= prevBest ? attempt.roundId : ((d.bestRoundId as RoundId) || 'district');
      const nextStreak = computeNextStreak(String(d.lastStudyDate ?? ''), Number(d.streakDays ?? 0));

      const nextTotalQuestions = Math.min(1000000, Math.round(Number(d.totalQuestions ?? 0)) + totalQuestions);
      const nextTotalCorrect = Math.min(
        nextTotalQuestions,
        Math.round(Number(d.totalCorrect ?? 0)) + correctCount,
      );

      await updateDoc(lbRef, {
        displayName: safeName,
        className: safeClass,
        bestScore: nextBest,
        totalPoints: Math.min(1000000, Math.round(Number(d.totalPoints ?? 0)) + score),
        examsCompleted: Math.min(100000, Math.round(Number(d.examsCompleted ?? 0)) + 1),
        totalCorrect: nextTotalCorrect,
        totalQuestions: nextTotalQuestions,
        streakDays: Math.min(3650, nextStreak.streakDays),
        lastStudyDate: nextStreak.lastStudyDate,
        bestRoundId: VALID_ROUND_IDS.includes(nextBestRound) ? nextBestRound : 'district',
        updatedAt: serverTimestamp(),
      });
    } else {
      const today = getLocalDateString();
      await setDoc(lbRef, {
        userId: user.uid,
        displayName: safeName,
        className: safeClass,
        bestScore: score,
        totalPoints: score,
        examsCompleted: 1,
        totalCorrect: correctCount,
        totalQuestions: totalQuestions,
        streakDays: 1,
        lastStudyDate: today,
        bestRoundId: VALID_ROUND_IDS.includes(attempt.roundId) ? attempt.roundId : 'district',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export async function fetchLeaderboard(roundFilter?: RoundId | 'all'): Promise<LeaderboardEntryRecord[]> {
  const path = 'leaderboard';
  try {
    const constraints = [
      where('isPublic', '==', true),
      ...(roundFilter && roundFilter !== 'all' ? [where('bestRoundId', '==', roundFilter)] : []),
      orderBy('bestScore', 'desc'),
      orderBy('totalPoints', 'desc'),
      limit(50),
    ];
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? d.id),
        displayName: String(data.displayName ?? 'Học sinh'),
        className: String(data.className ?? ''),
        bestScore: Number(data.bestScore ?? 0),
        totalPoints: Number(data.totalPoints ?? 0),
        examsCompleted: Number(data.examsCompleted ?? 0),
        totalCorrect: Number(data.totalCorrect ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 0),
        streakDays: Number(data.streakDays ?? 0),
        lastStudyDate: String(data.lastStudyDate ?? ''),
        bestRoundId: VALID_ROUND_IDS.includes(data.bestRoundId)
          ? (data.bestRoundId as RoundId)
          : 'district',
        isPublic: Boolean(data.isPublic),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
  } catch (error) {
    // If a composite index isn't ready for round filter, fall back gracefully to client-side filter
    if (roundFilter && roundFilter !== 'all') {
      try {
        const fallbackQ = query(
          collection(db, path),
          where('isPublic', '==', true),
          limit(100),
        );
        const snap = await getDocs(fallbackQ);
        return snap.docs
          .map((d) => {
            const data = d.data();
            return {
              userId: String(data.userId ?? d.id),
              displayName: String(data.displayName ?? 'Học sinh'),
              className: String(data.className ?? ''),
              bestScore: Number(data.bestScore ?? 0),
              totalPoints: Number(data.totalPoints ?? 0),
              examsCompleted: Number(data.examsCompleted ?? 0),
              totalCorrect: Number(data.totalCorrect ?? 0),
              totalQuestions: Number(data.totalQuestions ?? 0),
              streakDays: Number(data.streakDays ?? 0),
              lastStudyDate: String(data.lastStudyDate ?? ''),
              bestRoundId: VALID_ROUND_IDS.includes(data.bestRoundId)
                ? (data.bestRoundId as RoundId)
                : 'district',
              isPublic: Boolean(data.isPublic),
              updatedAtMs: toMs(data.updatedAt),
            };
          })
          .filter((entry) => entry.bestRoundId === roundFilter)
          .sort((a, b) => b.bestScore - a.bestScore || b.totalPoints - a.totalPoints)
          .slice(0, 50);
      } catch (innerError) {
        handleFirestoreError(innerError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyLeaderboardEntry(uid: string): Promise<LeaderboardEntryRecord | null> {
  const path = `leaderboard/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      userId: String(data.userId ?? uid),
      displayName: String(data.displayName ?? 'Học sinh'),
      className: String(data.className ?? ''),
      bestScore: Number(data.bestScore ?? 0),
      totalPoints: Number(data.totalPoints ?? 0),
      examsCompleted: Number(data.examsCompleted ?? 0),
      totalCorrect: Number(data.totalCorrect ?? 0),
      totalQuestions: Number(data.totalQuestions ?? 0),
      streakDays: Number(data.streakDays ?? 0),
      lastStudyDate: String(data.lastStudyDate ?? ''),
      bestRoundId: VALID_ROUND_IDS.includes(data.bestRoundId)
        ? (data.bestRoundId as RoundId)
        : 'district',
      isPublic: Boolean(data.isPublic),
      updatedAtMs: toMs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
