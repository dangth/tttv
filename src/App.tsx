/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type AppTab } from './components/Header';
import { AuthModal } from './components/AuthModal';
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
import { getRoundById, getTopicById } from './data/rounds';
import {
  auth,
  getAuthErrorMessage,
  reloadCurrentUser,
  resendVerificationEmail,
  signOutUser,
} from './firebase';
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
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [isCheckingVerify, setIsCheckingVerify] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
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
  const [notice, setNotice] = useState<{ message: string; tone: 'error' | 'success' } | null>(null);

  const showNotice = useCallback((message: string, tone: 'error' | 'success' = 'error') => {
    setNotice({ message, tone });
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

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

  const syncVerifiedUser = useCallback(
    async (verifiedUser: User) => {
      try {
        const [loadedProfile, loadedAttempts, loadedTopics, myEntry] = await Promise.all([
          ensureUserProfile(verifiedUser),
          fetchUserAttempts(verifiedUser.uid),
          fetchUserTopicStats(verifiedUser.uid),
          fetchMyLeaderboardEntry(verifiedUser.uid),
        ]);
        setProfile(loadedProfile);
        setAttempts(loadedAttempts);
        setTopicStats(loadedTopics);
        setStreakDays(myEntry?.streakDays ?? 0);
      } catch {
        showNotice('Không thể đồng bộ dữ liệu tài khoản lúc này. Vui lòng thử tải lại trang.');
      }
    },
    [showNotice],
  );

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
          displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'Học sinh',
          className: '',
          targetRound: 'district',
          dailyGoal: 20,
        });
        setAttempts(loadGuestAttempts());
        setTopicStats(loadGuestTopicStats());
        setStreakDays(loadGuestStreak().streakDays);
        return;
      }

      await syncVerifiedUser(nextUser);
    });

    return () => unsubscribe();
  }, [syncVerifiedUser]);

  const handleOpenAuth = useCallback((mode: 'login' | 'register') => {
    setNotice(null);
    setAuthModalMode(mode);
  }, []);

  const handleSignIn = useCallback(() => {
    handleOpenAuth('login');
  }, [handleOpenAuth]);

  const handleCheckVerification = useCallback(async () => {
    if (!user || isCheckingVerify) return;
    setIsCheckingVerify(true);
    setNotice(null);
    try {
      const refreshed = await reloadCurrentUser(user);
      setUser(refreshed);
      if (refreshed.emailVerified) {
        await syncVerifiedUser(refreshed);
        showNotice(
          'Email đã được xác minh! Kết quả thi từ giờ sẽ tự động lưu và đồng bộ.',
          'success',
        );
      } else {
        showNotice(
          'Email vẫn chưa được xác minh. Vui lòng mở liên kết trong hộp thư (kiểm tra cả mục Spam) rồi bấm lại nút này.',
        );
      }
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      if (msg) showNotice(msg);
    } finally {
      setIsCheckingVerify(false);
    }
  }, [user, isCheckingVerify, syncVerifiedUser, showNotice]);

  const handleResendVerification = useCallback(async () => {
    if (!user || resendCooldown > 0) return;
    setNotice(null);
    try {
      await resendVerificationEmail(user);
      setResendCooldown(30);
      showNotice(`Đã gửi lại email xác minh tới ${user.email || 'hộp thư của bạn'}.`, 'success');
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      if (msg) showNotice(msg);
    }
  }, [user, resendCooldown, showNotice]);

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
        onOpenAuth={handleOpenAuth}
        onSignOut={() => void handleSignOut()}
        inExam={Boolean(activeSession)}
      />

      {user && !user.emailVerified && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs sm:text-sm text-[#92400E]">
            <span className="inline-flex items-start gap-2">
              <MailCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#B45309]" aria-hidden="true" />
              <span>
                Tài khoản <strong>{user.email}</strong> chưa xác minh email. Vui lòng xác minh để
                đồng bộ kết quả thi và ghi danh bảng xếp hạng.
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleResendVerification()}
                disabled={resendCooldown > 0}
                className="px-3 py-1.5 rounded-lg border border-[#FCD34D] bg-white text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {resendCooldown > 0 ? `Gửi lại (${resendCooldown}s)` : 'Gửi lại email'}
              </button>
              <button
                type="button"
                onClick={() => void handleCheckVerification()}
                disabled={isCheckingVerify}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B45309] text-white text-xs font-semibold hover:bg-[#92400E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isCheckingVerify ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Tôi đã xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
              notice.tone === 'success'
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            <span className="inline-flex items-start gap-2">
              {notice.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Đóng thông báo"
              className={`p-0.5 rounded cursor-pointer shrink-0 ${
                notice.tone === 'success' ? 'hover:bg-[#D1FAE5]' : 'hover:bg-[#FEE2E2]'
              }`}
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 text-center text-xs text-[#5C605A]">
          <p>Trạng Nguyên Tiếng Việt · Kho đề ôn luyện Lớp 1 (2024–2025)</p>
        </div>
      </footer>
      <AuthModal
        isOpen={authModalMode !== null}
        initialMode={authModalMode ?? 'login'}
        onClose={() => setAuthModalMode(null)}
        onSuccessNotice={(msg) => {
          setResendCooldown(30);
          showNotice(msg, 'success');
        }}
      />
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
