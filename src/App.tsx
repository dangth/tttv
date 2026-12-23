/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertCircle, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type AppTab } from './components/Header';
import { HomeView } from './components/HomeView';
import { TopicPracticeView } from './components/TopicPracticeView';
import { ExamStage } from './components/ExamStage';
import { ResultView } from './components/ResultView';
import { AnalyticsView } from './components/AnalyticsView';
import { LeaderboardView } from './components/LeaderboardView';
import {
  buildRoundQuestions,
  buildTopicQuestions,
  getQuestionById,
} from './data/questions';
import { getRoundById, getTopicById, PDF_RESOURCES } from './data/rounds';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  ensureUserProfile,
  fetchLeaderboard,
  fetchMyLeaderboardEntry,
  fetchUserAttempts,
  fetchUserTopicStats,
  loadGuestAttempts,
  loadGuestStreak,
  loadGuestTopicStats,
  saveAuthenticatedAttempt,
  saveGuestAttempt,
  updateUserProfile,
} from './services/dataService';
import type {
  ActiveExamSession,
  CompletedExamSummary,
  ExamAttemptRecord,
  ExamRound,
  LeaderboardEntryRecord,
  RoundId,
  TargetRoundId,
  TopicId,
  TopicStatRecord,
  UserAnswerValue,
  UserProfileRecord,
} from './types';
import { gradeExam } from './utils/grading';

function AppContent() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);

  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>(() => loadGuestAttempts());
  const [topicStats, setTopicStats] = useState<TopicStatRecord[]>(() => loadGuestTopicStats());
  const [streakDays, setStreakDays] = useState<number>(() => loadGuestStreak().streakDays);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryRecord[]>([]);
  const [homeTopLeaders, setHomeTopLeaders] = useState<LeaderboardEntryRecord[]>([]);
  const [roundFilter, setRoundFilter] = useState<RoundId | 'all'>('all');
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(null);
  const [completedSummary, setCompletedSummary] = useState<CompletedExamSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  const loadPublicLeaderboard = useCallback(async (filter: RoundId | 'all') => {
    setIsLoadingLeaderboard(true);
    setLeaderboardError(null);
    try {
      const entries = await fetchLeaderboard(filter);
      setLeaderboard(entries);
      if (filter === 'all') {
        setHomeTopLeaders(entries.slice(0, 3));
      }
    } catch {
      setLeaderboardError('Không thể tải bảng xếp hạng lúc này.');
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }, []);

  // Load initial public leaderboard once
  useEffect(() => {
    void loadPublicLeaderboard('all');
  }, [loadPublicLeaderboard]);

  // Reload leaderboard when filter changes
  useEffect(() => {
    void loadPublicLeaderboard(roundFilter);
  }, [roundFilter, loadPublicLeaderboard]);

  // Observe Firebase authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setAttempts(loadGuestAttempts());
        setTopicStats(loadGuestTopicStats());
        setStreakDays(loadGuestStreak().streakDays);
        return;
      }

      if (!nextUser.emailVerified) {
        setProfile({
          uid: nextUser.uid,
          email: nextUser.email || '',
          displayName: nextUser.displayName || 'Học sinh',
          className: '',
          targetRound: 'district',
          dailyGoal: 20,
        });
        setAttempts(loadGuestAttempts());
        setTopicStats(loadGuestTopicStats());
        setStreakDays(loadGuestStreak().streakDays);
        return;
      }

      try {
        const [loadedProfile, loadedAttempts, loadedTopics, myEntry] = await Promise.all([
          ensureUserProfile(nextUser),
          fetchUserAttempts(nextUser.uid),
          fetchUserTopicStats(nextUser.uid),
          fetchMyLeaderboardEntry(nextUser.uid),
        ]);
        setProfile(loadedProfile);
        setAttempts(loadedAttempts);
        setTopicStats(loadedTopics);
        setStreakDays(myEntry?.streakDays ?? 0);
      } catch {
        showNotice('Không thể đồng bộ dữ liệu tài khoản lúc này. Vui lòng thử tải lại trang.');
      }
    });

    return () => unsubscribe();
  }, [showNotice]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        showNotice('Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép cửa sổ bật lên.');
      } else {
        showNotice('Đăng nhập chưa thành công. Vui lòng thử lại sau ít phút.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [showNotice]);

  const handleSignOut = useCallback(async () => {
    setNotice(null);
    try {
      await signOutUser();
      setActiveSession(null);
      setCompletedSummary(null);
    } catch {
      showNotice('Không thể đăng xuất lúc này. Vui lòng thử lại.');
    }
  }, [showNotice]);

  const handleNavigate = useCallback((tab: AppTab) => {
    setActiveSession(null);
    setCompletedSummary(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartRound = useCallback((round: ExamRound) => {
    const questions = buildRoundQuestions(round.id);
    if (questions.length === 0) {
      showNotice('Chưa có câu hỏi phù hợp cho vòng thi này.');
      return;
    }
    setCompletedSummary(null);
    setActiveSession({
      roundId: round.id,
      roundTitle: round.title,
      topicFilter: '',
      timeLimitSeconds: round.timeLimitSeconds,
      questions,
      startedAtMs: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [showNotice]);

  const handleStartTopic = useCallback(
    (topicId: TopicId, count: number, timeLimitSeconds: number) => {
      const topic = getTopicById(topicId);
      const questions = buildTopicQuestions(topicId, count);
      if (questions.length === 0) {
        showNotice('Chuyên đề này chưa có câu hỏi nào.');
        return;
      }
      setCompletedSummary(null);
      setActiveSession({
        roundId: 'topic',
        roundTitle: `Chuyên đề: ${topic?.title ?? 'Tiếng Việt'}`,
        topicFilter: topicId,
        timeLimitSeconds,
        questions,
        startedAtMs: Date.now(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showNotice],
  );

  const handleRetryWrong = useCallback(
    (wrongQuestionIds: string[]) => {
      const questions = wrongQuestionIds
        .map((id) => getQuestionById(id))
        .filter((q): q is NonNullable<typeof q> => q !== undefined);
      if (questions.length === 0) {
        showNotice('Không tìm thấy câu hỏi cần ôn lại.');
        return;
      }
      setCompletedSummary(null);
      setActiveSession({
        roundId: 'topic',
        roundTitle: `Ôn lại ${questions.length} câu sai`,
        topicFilter: 'retry',
        timeLimitSeconds: questions.length * 45,
        questions,
        startedAtMs: Date.now(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [showNotice],
  );

  const handleRetakeRound = useCallback(() => {
    if (!completedSummary) {
      handleNavigate('home');
      return;
    }
    const { attempt } = completedSummary;
    if (attempt.roundId === 'topic') {
      const topic = getTopicById(attempt.topicFilter);
      if (topic) {
        handleStartTopic(
          topic.id,
          attempt.totalQuestions,
          attempt.timeLimitSeconds,
        );
        return;
      }
      handleNavigate('topics');
      return;
    }
    const round = getRoundById(attempt.roundId);
    if (round) {
      handleStartRound(round);
      return;
    }
    handleNavigate('home');
  }, [completedSummary, handleNavigate, handleStartRound, handleStartTopic]);

  const handleSubmitExam = useCallback(
    async (answers: Record<string, UserAnswerValue>, timeSpentSeconds: number) => {
      if (!activeSession || isSubmitting) return;
      setIsSubmitting(true);
      setNotice(null);

      try {
        const graded = gradeExam(activeSession.questions, answers);
        const roundDef =
          activeSession.roundId !== 'topic' ? getRoundById(activeSession.roundId) : undefined;
        const passThreshold = roundDef?.passPercentage ?? 60;
        const now = Date.now();
        const attempt: ExamAttemptRecord = {
          id: `att_${now}_${Math.random().toString(36).slice(2, 8)}`,
          userId: user?.uid ?? 'guest',
          roundId: activeSession.roundId,
          roundTitle: activeSession.roundTitle,
          topicFilter: activeSession.topicFilter,
          score: graded.score,
          maxScore: graded.maxScore,
          percentage: graded.percentage,
          correctCount: graded.correctCount,
          totalQuestions: graded.totalQuestions,
          timeSpentSeconds: Math.max(1, timeSpentSeconds),
          timeLimitSeconds: activeSession.timeLimitSeconds,
          passed: graded.percentage >= passThreshold,
          wrongQuestionIds: graded.wrongQuestionIds,
          completedAtMs: now,
        };

        if (user && user.emailVerified) {
          const activeProfile = profile ?? (await ensureUserProfile(user));
          setProfile(activeProfile);
          await saveAuthenticatedAttempt(user, activeProfile, attempt, graded.results);
          const [nextAttempts, nextTopics, myEntry] = await Promise.all([
            fetchUserAttempts(user.uid),
            fetchUserTopicStats(user.uid),
            fetchMyLeaderboardEntry(user.uid),
          ]);
          setAttempts(nextAttempts);
          setTopicStats(nextTopics);
          setStreakDays(myEntry?.streakDays ?? 1);
          void loadPublicLeaderboard(roundFilter);
          if (roundFilter !== 'all') {
            void fetchLeaderboard('all').then((list) => setHomeTopLeaders(list.slice(0, 3)));
          }
        } else {
          const saved = saveGuestAttempt(attempt, graded.results);
          setAttempts(saved.attempts);
          setTopicStats(saved.topicStats);
          setStreakDays(saved.streakDays);
          if (user && !user.emailVerified) {
            showNotice(
              'Tài khoản email chưa được xác minh nên kết quả tạm lưu trên máy này.',
            );
          }
        }

        setActiveSession(null);
        setCompletedSummary({ attempt, results: graded.results });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        // Always show graded summary even if network save fails, while informing the user
        const graded = gradeExam(activeSession.questions, answers);
        const now = Date.now();
        const fallbackAttempt: ExamAttemptRecord = {
          id: `att_${now}_${Math.random().toString(36).slice(2, 8)}`,
          userId: user?.uid ?? 'guest',
          roundId: activeSession.roundId,
          roundTitle: activeSession.roundTitle,
          topicFilter: activeSession.topicFilter,
          score: graded.score,
          maxScore: graded.maxScore,
          percentage: graded.percentage,
          correctCount: graded.correctCount,
          totalQuestions: graded.totalQuestions,
          timeSpentSeconds: Math.max(1, timeSpentSeconds),
          timeLimitSeconds: activeSession.timeLimitSeconds,
          passed: graded.percentage >= 60,
          wrongQuestionIds: graded.wrongQuestionIds,
          completedAtMs: now,
        };
        const saved = saveGuestAttempt(fallbackAttempt, graded.results);
        setAttempts(saved.attempts);
        setTopicStats(saved.topicStats);
        setStreakDays(saved.streakDays);
        setActiveSession(null);
        setCompletedSummary({ attempt: fallbackAttempt, results: graded.results });
        showNotice(
          'Không thể lưu kết quả lên máy chủ lúc này. Bài làm đã được lưu tạm trên thiết bị của bạn.',
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeSession, isSubmitting, user, profile, roundFilter, loadPublicLeaderboard, showNotice],
  );

  const handleSaveProfile = useCallback(
    async (updates: {
      displayName: string;
      className: string;
      targetRound: TargetRoundId;
      dailyGoal: number;
    }) => {
      if (!user) return;
      try {
        const updated = await updateUserProfile(user, updates);
        setProfile(updated);
        await loadPublicLeaderboard(roundFilter);
        if (roundFilter !== 'all') {
          const allTop = await fetchLeaderboard('all');
          setHomeTopLeaders(allTop.slice(0, 3));
        }
      } catch {
        showNotice('Chưa lưu được thông tin học sinh. Vui lòng thử lại.');
        throw new Error('Failed to update profile');
      }
    },
    [user, roundFilter, loadPublicLeaderboard, showNotice],
  );

  const handleStartDefaultExam = useCallback(() => {
    const district = getRoundById('district');
    if (district) handleStartRound(district);
  }, [handleStartRound]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <p className="text-sm font-medium text-[#5C605A]">Đang chuẩn bị phòng thi...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1F2421] flex flex-col">
      <Header
        activeTab={activeTab}
        onNavigate={handleNavigate}
        user={user}
        profile={profile}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        isSigningIn={isSigningIn}
        inExam={Boolean(activeSession)}
      />

      {notice && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role="alert"
            className="flex items-start justify-between gap-3 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]"
          >
            <span className="inline-flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Đóng thông báo"
              className="p-0.5 rounded hover:bg-[#FEE2E2] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSession ? (
          <ExamStage
            session={activeSession}
            onSubmit={(ans, elapsed) => void handleSubmitExam(ans, elapsed)}
            onExit={() => setActiveSession(null)}
            isSubmitting={isSubmitting}
          />
        ) : completedSummary ? (
          <ResultView
            summary={completedSummary}
            isSignedIn={Boolean(user)}
            onRetryWrong={handleRetryWrong}
            onRetakeRound={handleRetakeRound}
            onGoAnalytics={() => handleNavigate('analytics')}
            onGoLeaderboard={() => handleNavigate('leaderboard')}
            onSignIn={() => void handleSignIn()}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            attempts={attempts}
            streakDays={streakDays}
            topLeaders={homeTopLeaders}
            isSignedIn={Boolean(user)}
            onStartRound={handleStartRound}
            onOpenTopics={() => handleNavigate('topics')}
            onOpenLeaderboard={() => handleNavigate('leaderboard')}
            onOpenAnalytics={() => handleNavigate('analytics')}
            onSignIn={() => void handleSignIn()}
          />
        ) : activeTab === 'topics' ? (
          <TopicPracticeView
            topicStats={topicStats}
            onStartTopic={handleStartTopic}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView
            attempts={attempts}
            topicStats={topicStats}
            streakDays={streakDays}
            isSignedIn={Boolean(user)}
            onStartExam={handleStartDefaultExam}
            onRetryWrong={handleRetryWrong}
            onSignIn={() => void handleSignIn()}
          />
        ) : (
          <LeaderboardView
            entries={leaderboard}
            isLoading={isLoadingLeaderboard}
            error={leaderboardError}
            roundFilter={roundFilter}
            onRoundFilterChange={setRoundFilter}
            onRefresh={() => void loadPublicLeaderboard(roundFilter)}
            currentUserId={user?.uid ?? null}
            profile={profile}
            onSaveProfile={handleSaveProfile}
            onSignIn={() => void handleSignIn()}
          />
        )}
      </main>

      <footer className="border-t border-[#E6DFD3] bg-[#FAF8F4] mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C605A]">
          <p>Trạng Nguyên Tiếng Việt · Kho đề ôn luyện Lớp 1 (2024–2025)</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <a
              href={PDF_RESOURCES.questionsPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#B91C1C] transition-colors"
            >
              Bộ 300 câu PDF
            </a>
            <a
              href={PDF_RESOURCES.answersPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#047857] transition-colors"
            >
              Đáp án 300 câu PDF
            </a>
            <a
              href={PDF_RESOURCES.haTrangQuestionsPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#B91C1C] transition-colors"
            >
              Đề cô Hà Trang PDF
            </a>
            <a
              href={PDF_RESOURCES.haTrangAnswersPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#047857] transition-colors"
            >
              Đáp án cô Hà Trang PDF
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
