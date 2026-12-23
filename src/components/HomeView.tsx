import { ArrowRight, BookOpen, Clock, FileText, Trophy } from 'lucide-react';
import { EXAM_ROUNDS, PDF_RESOURCES } from '../data/rounds';
import { ALL_QUESTIONS } from '../data/questions';
import type { ExamAttemptRecord, ExamRound, LeaderboardEntryRecord } from '../types';
import { formatDurationVi, getHonorTier } from '../utils/grading';

interface HomeViewProps {
  attempts: ExamAttemptRecord[];
  streakDays: number;
  topLeaders: LeaderboardEntryRecord[];
  isSignedIn: boolean;
  onStartRound: (round: ExamRound) => void;
  onOpenTopics: () => void;
  onOpenLeaderboard: () => void;
  onOpenAnalytics: () => void;
  onSignIn: () => void;
}

export function HomeView({
  attempts,
  streakDays,
  topLeaders,
  isSignedIn,
  onStartRound,
  onOpenTopics,
  onOpenLeaderboard,
  onOpenAnalytics,
  onSignIn,
}: HomeViewProps) {
  const bestScore = attempts.reduce((max, a) => Math.max(max, a.score), 0);
  const totalCorrect = attempts.reduce((sum, a) => sum + a.correctCount, 0);
  const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const avgAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const featuredRound = EXAM_ROUNDS.find((r) => r.id === 'district') ?? EXAM_ROUNDS[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero section: balanced 2-column split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-sm font-medium text-[#B91C1C]">
            Lớp 1 · Năm học 2024–2025 · Kho {ALL_QUESTIONS.length} câu hỏi chuẩn
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#1F2421] leading-[1.15] headline-balance">
            Ôn luyện thi Trạng Nguyên Tiếng Việt vững vàng mỗi ngày
          </h1>
          <p className="text-base text-[#5C605A] leading-relaxed max-w-2xl">
            Luyện tập sát đề thi thật qua các vòng Cấp Trường, Cấp Huyện và Cấp Tỉnh với
            đồng hồ đếm ngược trực tiếp, chấm điểm tự động trên thang 300 điểm và biểu đồ theo
            dõi tiến độ cá nhân.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartRound(featuredRound)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap cursor-pointer"
            >
              Thi thử Vòng Cấp Huyện
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenTopics}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#E6DFD3] bg-white text-[#1F2421] text-sm font-semibold hover:border-[#1F2421] transition-colors whitespace-nowrap cursor-pointer"
            >
              Ôn theo chuyên đề
            </button>
          </div>
          {!isSignedIn && (
            <p className="text-xs text-[#5C605A]">
              Chưa đăng nhập? Kết quả vẫn lưu tạm trên máy này.{' '}
              <button
                type="button"
                onClick={onSignIn}
                className="underline font-semibold text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
              >
                Đăng nhập Google
              </button>{' '}
              để đồng bộ dài hạn và ghi danh lên bảng xếp hạng.
            </p>
          )}
        </div>

        {/* Right visual anchor: quiet editorial exam preview card */}
        <div className="lg:col-span-5 bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5C605A]">
              <span>Bảng vàng hiện tại</span>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="font-semibold text-[#B91C1C] hover:underline cursor-pointer"
              >
                Xem tất cả
              </button>
            </div>
            {topLeaders.length === 0 ? (
              <div className="py-6 text-center space-y-2 border-y border-[#E6DFD3]">
                <Trophy className="w-8 h-8 text-[#B45309] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#1F2421]">
                  Chưa có học sinh ghi danh
                </p>
                <p className="text-xs text-[#5C605A] leading-relaxed">
                  Hãy hoàn thành bài thi đầu tiên để trở thành Trạng Nguyên dẫn đầu bảng xếp hạng.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E6DFD3] border-y border-[#E6DFD3]">
                {topLeaders.slice(0, 3).map((leader, idx) => {
                  const tier = getHonorTier(leader.bestScore);
                  return (
                    <div key={leader.userId} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono text-sm font-bold font-tabular w-5 ${
                              idx === 0 ? 'text-[#B45309]' : 'text-[#5C605A]'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#1F2421] truncate">
                            {leader.displayName}
                          </span>
                        </div>
                        <p className="text-xs text-[#5C605A] pl-7 truncate">
                          {leader.className ? `${leader.className} · ` : ''}
                          {tier.label} · {leader.examsCompleted} bài thi
                        </p>
                      </div>
                      <span className="font-mono text-base font-bold text-[#B91C1C] font-tabular shrink-0">
                        {leader.bestScore}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#5C605A]">Tài liệu PDF gốc đi kèm</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={PDF_RESOURCES.questionsPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E6DFD3] text-xs font-semibold text-[#1F2421] hover:border-[#B91C1C] transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                Bộ 300 câu hỏi
              </a>
              <a
                href={PDF_RESOURCES.answersPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E6DFD3] text-xs font-semibold text-[#1F2421] hover:border-[#047857] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                Đáp án 300 câu
              </a>
              <a
                href={PDF_RESOURCES.haTrangQuestionsPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E6DFD3] text-xs font-semibold text-[#1F2421] hover:border-[#B91C1C] transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                Đề cô Hà Trang
              </a>
              <a
                href={PDF_RESOURCES.haTrangAnswersPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E6DFD3] text-xs font-semibold text-[#1F2421] hover:border-[#047857] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                Đáp án cô Hà Trang
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Personal progress KPI strip */}
      <section aria-label="Tóm tắt học tập cá nhân" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Bài thi đã hoàn thành</p>
          <p className="font-mono text-2xl font-bold text-[#1F2421] font-tabular mt-1.5">
            {attempts.length}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Điểm cao nhất</p>
          <p className="font-mono text-2xl font-bold text-[#B91C1C] font-tabular mt-1.5">
            {bestScore}
            <span className="text-sm font-normal text-[#5C605A]"> / 300</span>
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Tỷ lệ trả lời đúng</p>
          <p className="font-mono text-2xl font-bold text-[#047857] font-tabular mt-1.5">
            {avgAccuracy}%
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[#5C605A]">Chuỗi ngày ôn tập</p>
            <p className="font-mono text-2xl font-bold text-[#B45309] font-tabular mt-1.5">
              {streakDays} ngày
            </p>
          </div>
          {attempts.length > 0 && (
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="text-xs font-semibold text-[#B91C1C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Chi tiết
            </button>
          )}
        </div>
      </section>

      {/* Exam Rounds Selection */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2421]">
              Chọn vòng thi luyện tập
            </h2>
            <p className="text-sm text-[#5C605A] mt-1">
              Mỗi lần mở đề, hệ thống tự động xáo trộn câu hỏi đa dạng từ kho đề Trạng Nguyên Tiếng Việt.
            </p>
          </div>
          <span className="text-xs text-[#5C605A] whitespace-nowrap">
            Thang điểm chuẩn: 300 điểm
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EXAM_ROUNDS.map((round, index) => {
            const isDistrict = round.id === 'district';
            return (
              <article
                key={round.id}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[#B91C1C]/60 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs text-[#5C605A]">
                    <span>
                      0{index + 1}. {round.difficultyLabel} · {round.subtitle}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-tabular text-[#1F2421]">
                      <Clock className="w-3.5 h-3.5 text-[#5C605A]" aria-hidden="true" />
                      {formatDurationVi(round.timeLimitSeconds)}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-[#1F2421]">{round.title}</h3>
                  <p className="text-sm text-[#5C605A] leading-relaxed">{round.description}</p>
                </div>

                <div className="pt-4 border-t border-[#E6DFD3] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#5C605A] font-tabular">
                    {round.questionCount} câu hỏi · Đạt từ {round.passPercentage}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartRound(round)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDistrict
                        ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                        : 'bg-[#F2EFE9] text-[#1F2421] hover:bg-[#1F2421] hover:text-white'
                    }`}
                  >
                    Bắt đầu thi
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
