import { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { CompletedExamSummary } from '../types';
import { getTopicById } from '../data/rounds';
import {
  formatCorrectAnswerDisplay,
  formatDurationVi,
  formatUserAnswerDisplay,
  getHonorTier,
} from '../utils/grading';

interface ResultViewProps {
  summary: CompletedExamSummary;
  isSignedIn: boolean;
  onRetryWrong: (wrongQuestionIds: string[]) => void;
  onRetakeRound: () => void;
  onGoAnalytics: () => void;
  onGoLeaderboard: () => void;
  onSignIn: () => void;
}

export function ResultView({
  summary,
  isSignedIn,
  onRetryWrong,
  onRetakeRound,
  onGoAnalytics,
  onGoLeaderboard,
  onSignIn,
}: ResultViewProps) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'correct'>('all');
  const { attempt, results } = summary;
  const honor = getHonorTier(attempt.score);

  const visibleResults = results.filter((r) => {
    if (filter === 'wrong') return !r.isCorrect;
    if (filter === 'correct') return r.isCorrect;
    return true;
  });

  const honorToneClasses = {
    gold: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    jade: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    crimson: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    neutral: 'bg-[#F2EFE9] text-[#1F2421] border-[#E6DFD3]',
  }[honor.tone];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Score Summary Card */}
      <section className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#5C605A]">
              Kết quả chấm điểm tự động · {attempt.roundTitle}
            </p>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-5xl sm:text-6xl font-bold text-[#B91C1C] font-tabular">
                {attempt.score}
              </span>
              <span className="font-mono text-xl text-[#5C605A] font-tabular">/ 300 điểm</span>
            </div>
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-sm font-semibold ${honorToneClasses}`}>
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              Danh hiệu: {honor.label}
            </div>
            <p className="text-sm text-[#5C605A] max-w-xl leading-relaxed">{honor.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:min-w-[260px]">
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]">
              <p className="text-xs text-[#5C605A]">Số câu đúng</p>
              <p className="font-mono text-2xl font-bold text-[#047857] font-tabular mt-1">
                {attempt.correctCount}/{attempt.totalQuestions}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3]">
              <p className="text-xs text-[#5C605A]">Tỷ lệ chính xác</p>
              <p className="font-mono text-2xl font-bold text-[#1F2421] font-tabular mt-1">
                {attempt.percentage}%
              </p>
            </div>
            <div className="col-span-2 p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3] flex items-center justify-between">
              <span className="text-xs text-[#5C605A]">Thời gian hoàn thành</span>
              <span className="font-mono text-sm font-bold text-[#1F2421] font-tabular">
                {formatDurationVi(attempt.timeSpentSeconds)}
              </span>
            </div>
          </div>
        </div>

        {!isSignedIn && (
          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#92400E]">
              Kết quả này đang lưu tạm trên trình duyệt. Đăng nhập hoặc đăng ký tài khoản để lưu
              lâu dài và ghi danh lên bảng xếp hạng.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Đăng nhập / Đăng ký
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E6DFD3]">
          {attempt.wrongQuestionIds.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrong(attempt.wrongQuestionIds)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Làm lại {attempt.wrongQuestionIds.length} câu sai
            </button>
          )}
          <button
            type="button"
            onClick={onRetakeRound}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6DFD3] bg-white text-sm font-semibold text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer whitespace-nowrap"
          >
            Thi đề mới
          </button>
          <button
            type="button"
            onClick={onGoAnalytics}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2EFE9] text-sm font-semibold text-[#1F2421] hover:bg-[#E6DFD3] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            Xem thống kê
          </button>
          <button
            type="button"
            onClick={onGoLeaderboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2EFE9] text-sm font-semibold text-[#1F2421] hover:bg-[#E6DFD3] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
            Bảng xếp hạng
          </button>
        </div>
      </section>

      {/* Detailed Answer Review */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#1F2421]">
            Xem lại đáp án từng câu
          </h2>
          <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-lg self-start">
            {(
              [
                { id: 'all', label: `Tất cả (${results.length})` },
                { id: 'wrong', label: `Câu sai (${attempt.wrongQuestionIds.length})` },
                { id: 'correct', label: `Câu đúng (${attempt.correctCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#1F2421] shadow-xs'
                    : 'text-[#5C605A] hover:text-[#1F2421]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {visibleResults.length === 0 ? (
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center text-sm text-[#5C605A]">
              Không có câu hỏi nào trong mục lọc này.
            </div>
          ) : (
            visibleResults.map((res, idx) => {
              const topic = getTopicById(res.question.topic);
              return (
                <article
                  key={res.question.id}
                  className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#5C605A]">
                      Câu {idx + 1} · {topic?.shortTitle} · Câu gốc #{res.question.sourceNumber}
                    </span>
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857]">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B91C1C]">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Chưa đúng
                      </span>
                    )}
                  </div>

                  <p className="text-base font-bold text-[#1F2421]">{res.question.prompt}</p>
                  {res.question.passage && (
                    <p className="text-sm text-[#5C605A] whitespace-pre-line bg-[#FAF8F4] border border-[#E6DFD3] rounded-lg px-3.5 py-2.5">
                      {res.question.passage}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
                    <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E6DFD3]">
                      <p className="text-xs text-[#5C605A] mb-1">Bé đã chọn</p>
                      <p
                        className={`font-semibold ${
                          res.isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {formatUserAnswerDisplay(res.question, res.userAnswer)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#ECFDF5]/60 border border-[#A7F3D0]">
                      <p className="text-xs text-[#047857] mb-1">Đáp án đúng</p>
                      <p className="font-semibold text-[#1F2421]">
                        {formatCorrectAnswerDisplay(res.question)}
                      </p>
                    </div>
                  </div>

                  {res.question.explanation && (
                    <p className="text-xs text-[#5C605A] leading-relaxed">
                      <span className="font-semibold text-[#1F2421]">Giải thích:</span>{' '}
                      {res.question.explanation}
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
