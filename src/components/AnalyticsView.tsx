import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { getQuestionById } from '../data/questions';
import { TOPICS } from '../data/rounds';
import type { ExamAttemptRecord, TopicStatRecord } from '../types';
import {
  formatCorrectAnswerDisplay,
  formatDateShortVi,
  formatDurationVi,
  getHonorTier,
} from '../utils/grading';

interface AnalyticsViewProps {
  attempts: ExamAttemptRecord[];
  topicStats: TopicStatRecord[];
  streakDays: number;
  isSignedIn: boolean;
  onStartExam: () => void;
  onRetryWrong: (questionIds: string[]) => void;
  onSignIn: () => void;
}

export function AnalyticsView({
  attempts,
  topicStats,
  streakDays,
  isSignedIn,
  onStartExam,
  onRetryWrong,
  onSignIn,
}: AnalyticsViewProps) {
  const sortedChronological = useMemo(
    () => [...attempts].sort((a, b) => a.completedAtMs - b.completedAtMs),
    [attempts],
  );

  const progressData = useMemo(
    () =>
      sortedChronological.map((a, index) => ({
        name: `Lần ${index + 1}`,
        score: a.score,
        percentage: a.percentage,
        date: formatDateShortVi(a.completedAtMs),
        roundTitle: a.roundTitle,
      })),
    [sortedChronological],
  );

  const topicChartData = useMemo(() => {
    const map = new Map<string, TopicStatRecord>(topicStats.map((s) => [s.topicId, s]));
    return TOPICS.map((t) => {
      const s = map.get(t.id);
      const accuracy = s && s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
      return {
        id: t.id,
        topic: t.shortTitle,
        fullTitle: t.title,
        accuracy,
        total: s?.total ?? 0,
        correct: s?.correct ?? 0,
      };
    });
  }, [topicStats]);

  const wrongNotebookIds = useMemo(() => {
    const set = new Set<string>();
    for (const a of attempts) {
      for (const qid of a.wrongQuestionIds) {
        if (getQuestionById(qid)) set.add(qid);
      }
    }
    return Array.from(set);
  }, [attempts]);

  const totalExams = attempts.length;
  const bestScore = attempts.reduce((max, a) => Math.max(max, a.score), 0);
  const avgScore =
    totalExams > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / totalExams)
      : 0;
  const totalCorrect = attempts.reduce((sum, a) => sum + a.correctCount, 0);
  const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const accuracyRate = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F2421]">
            Thống kê kết quả học tập
          </h1>
          <p className="text-sm text-[#5C605A]">
            Theo dõi sự tiến bộ qua từng lần thi, điểm mạnh theo chuyên đề và ôn lại câu hay sai.
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            Đăng nhập để đồng bộ
          </button>
        )}
      </div>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Tổng số lần thi</p>
          <p className="font-mono text-3xl font-bold text-[#1F2421] font-tabular mt-1.5">
            {totalExams}
          </p>
          <p className="text-xs text-[#5C605A] mt-1">Chuỗi {streakDays} ngày liên tiếp</p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Điểm cao nhất</p>
          <p className="font-mono text-3xl font-bold text-[#B91C1C] font-tabular mt-1.5">
            {bestScore}
          </p>
          <p className="text-xs text-[#5C605A] mt-1">
            {totalExams > 0 ? getHonorTier(bestScore).label : 'Thang 300 điểm'}
          </p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Điểm trung bình</p>
          <p className="font-mono text-3xl font-bold text-[#B45309] font-tabular mt-1.5">
            {avgScore}
          </p>
          <p className="text-xs text-[#5C605A] mt-1">Trên thang 300 điểm</p>
        </div>
        <div className="bg-white border border-[#E6DFD3] rounded-xl p-5">
          <p className="text-xs text-[#5C605A]">Tỷ lệ trả lời đúng</p>
          <p className="font-mono text-3xl font-bold text-[#047857] font-tabular mt-1.5">
            {accuracyRate}%
          </p>
          <p className="text-xs text-[#5C605A] mt-1 font-tabular">
            {totalCorrect}/{totalQuestions} câu đúng
          </p>
        </div>
      </section>

      {attempts.length === 0 ? (
        <section className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#1F2421]">
            Chưa có dữ liệu luyện thi
          </h2>
          <p className="text-sm text-[#5C605A] max-w-md mx-auto leading-relaxed">
            Hãy hoàn thành bài thi đầu tiên để hệ thống vẽ biểu đồ tiến độ và phân tích điểm
            mạnh theo từng chuyên đề Tiếng Việt.
          </p>
          <button
            type="button"
            onClick={onStartExam}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors cursor-pointer"
          >
            Làm bài thi đầu tiên
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <>
          {/* Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#1F2421]">
                  Biểu đồ tiến độ qua các lần thi
                </h2>
                <p className="text-xs text-[#5C605A] mt-0.5">
                  Điểm số trên thang 300 điểm theo thứ tự thời gian làm bài
                </p>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={progressData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B91C1C" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#B91C1C" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D8" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: '#5C605A' }}
                      axisLine={{ stroke: '#E6DFD3' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 300]}
                      ticks={[0, 75, 150, 225, 300]}
                      tick={{ fontSize: 12, fill: '#5C605A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E6DFD3',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value} / 300 điểm`, 'Điểm số']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as { roundTitle?: string; date?: string } | undefined;
                        return row ? `${label} · ${row.roundTitle} (${row.date})` : String(label);
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#B91C1C"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#scoreFill)"
                      activeDot={{ r: 5, fill: '#B91C1C' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#1F2421]">Độ vững theo chuyên đề</h2>
                <p className="text-xs text-[#5C605A] mt-0.5">
                  Tỷ lệ trả lời đúng (%) trên tổng số câu đã luyện
                </p>
              </div>
              <div className="h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topicChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D8" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#5C605A' }}
                      tickFormatter={(v) => `${v}%`}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={86}
                      tick={{ fontSize: 12, fill: '#1F2421', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E6DFD3',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                      formatter={(value, _name, props) => {
                        const row = props?.payload as { correct: number; total: number } | undefined;
                        return [
                          `${value}% (${row?.correct ?? 0}/${row?.total ?? 0} câu)`,
                          'Chính xác',
                        ];
                      }}
                    />
                    <Bar dataKey="accuracy" fill="#047857" radius={[0, 6, 6, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Exam History Table */}
          <section className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6DFD3] flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2421]">Lịch sử các lần thi gần đây</h2>
              <span className="text-xs text-[#5C605A] font-tabular">{attempts.length} lần thi</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF8F4] text-xs text-[#5C605A] border-b border-[#E6DFD3]">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Vòng thi</th>
                    <th className="px-4 py-3 font-semibold">Ngày làm</th>
                    <th className="px-4 py-3 font-semibold text-right">Đúng/Tổng</th>
                    <th className="px-4 py-3 font-semibold text-right">Thời gian</th>
                    <th className="px-4 py-3 font-semibold text-right">Điểm số</th>
                    <th className="px-6 py-3 font-semibold text-right">Danh hiệu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {attempts.map((a) => {
                    const tier = getHonorTier(a.score);
                    return (
                      <tr key={a.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                        <td className="px-6 py-3.5 font-medium text-[#1F2421] whitespace-nowrap">
                          {a.roundTitle}
                        </td>
                        <td className="px-4 py-3.5 text-[#5C605A] font-tabular whitespace-nowrap">
                          {formatDateShortVi(a.completedAtMs)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-tabular text-[#1F2421] whitespace-nowrap">
                          {a.correctCount}/{a.totalQuestions}
                        </td>
                        <td className="px-4 py-3.5 text-right text-[#5C605A] font-tabular whitespace-nowrap">
                          {formatDurationVi(a.timeSpentSeconds)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold font-tabular text-[#B91C1C] whitespace-nowrap">
                          {a.score}
                        </td>
                        <td className="px-6 py-3.5 text-right text-xs font-semibold text-[#5C605A] whitespace-nowrap">
                          {tier.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Wrong Answer Notebook */}
          {wrongNotebookIds.length > 0 && (
            <section className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1F2421]">
                    Sổ tay câu cần ôn lại ({wrongNotebookIds.length} câu)
                  </h2>
                  <p className="text-xs text-[#5C605A] mt-0.5">
                    Tổng hợp các câu bé từng trả lời sai trong những lần thi trước.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRetryWrong(wrongNotebookIds.slice(0, 15))}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Ôn lại ngay
                </button>
              </div>

              <div className="divide-y divide-[#E6DFD3] border-t border-[#E6DFD3]">
                {wrongNotebookIds.slice(0, 8).map((qid) => {
                  const q = getQuestionById(qid);
                  if (!q) return null;
                  return (
                    <div key={qid} className="py-3.5 space-y-1">
                      <p className="text-sm font-semibold text-[#1F2421]">{q.prompt}</p>
                      <p className="text-xs text-[#047857]">
                        Đáp án đúng: <span className="font-semibold">{formatCorrectAnswerDisplay(q)}</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
