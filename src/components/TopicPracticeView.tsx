import { useState } from 'react';
import { ArrowRight, BookOpen, FileText } from 'lucide-react';
import { getTopicCounts } from '../data/questions';
import { PDF_RESOURCES, TOPICS } from '../data/rounds';
import type { TopicId, TopicStatRecord } from '../types';

interface TopicPracticeViewProps {
  topicStats: TopicStatRecord[];
  onStartTopic: (topicId: TopicId, count: number, timeLimitSeconds: number) => void;
}

export function TopicPracticeView({ topicStats, onStartTopic }: TopicPracticeViewProps) {
  const [questionCount, setQuestionCount] = useState(10);
  const [timedMode, setTimedMode] = useState(true);
  const topicCounts = getTopicCounts();

  const statsByTopic = new Map<TopicId, TopicStatRecord>(
    topicStats.map((s) => [s.topicId, s]),
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F2421]">
            Ôn luyện theo chuyên đề
          </h1>
          <p className="text-sm sm:text-base text-[#5C605A]">
            Tập trung rèn từng kỹ năng Tiếng Việt Lớp 1 trước khi bước vào đề thi tổng hợp.
          </p>
        </div>

        {/* Interactive session controls */}
        <div className="flex flex-wrap items-center gap-4 bg-white border border-[#E6DFD3] rounded-xl p-3">
          <div className="flex items-center gap-1 bg-[#FAF8F4] p-1 rounded-lg">
            {[5, 10, 15].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  questionCount === cnt
                    ? 'bg-white text-[#1F2421] shadow-xs'
                    : 'text-[#5C605A] hover:text-[#1F2421]'
                }`}
              >
                {cnt} câu
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 bg-[#FAF8F4] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setTimedMode(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                timedMode
                  ? 'bg-white text-[#B91C1C] shadow-xs'
                  : 'text-[#5C605A] hover:text-[#1F2421]'
              }`}
            >
              Có đếm giờ
            </button>
            <button
              type="button"
              onClick={() => setTimedMode(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !timedMode
                  ? 'bg-white text-[#1F2421] shadow-xs'
                  : 'text-[#5C605A] hover:text-[#1F2421]'
              }`}
            >
              Không giới hạn
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TOPICS.map((topic, idx) => {
          const available = topicCounts[topic.id];
          const stat = statsByTopic.get(topic.id);
          const mastery = stat && stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : null;
          const actualCount = Math.min(questionCount, available);
          const timeLimit = timedMode ? actualCount * 45 : 0;

          return (
            <article
              key={topic.id}
              className="bg-white border border-[#E6DFD3] rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[#B91C1C]/60 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5C605A]">
                  <span>0{idx + 1}. Chuyên đề</span>
                  <span className="font-tabular">{available} câu hỏi</span>
                </div>
                <h2 className="text-lg font-bold text-[#1F2421]">{topic.title}</h2>
                <p className="text-sm text-[#5C605A] leading-relaxed">{topic.description}</p>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E6DFD3]">
                {mastery !== null ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#5C605A]">Độ chính xác đã làm</span>
                      <span className="font-mono font-semibold text-[#1F2421] font-tabular">
                        {mastery}% ({stat?.correct}/{stat?.total})
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#F2EFE9] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          mastery >= 80
                            ? 'bg-[#047857]'
                            : mastery >= 55
                              ? 'bg-[#B45309]'
                              : 'bg-[#B91C1C]'
                        }`}
                        style={{ width: `${mastery}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#5C605A]">Chưa có lượt luyện tập nào</p>
                )}

                <button
                  type="button"
                  onClick={() => onStartTopic(topic.id, actualCount, timeLimit)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#F2EFE9] text-[#1F2421] text-sm font-semibold hover:bg-[#B91C1C] hover:text-white transition-colors cursor-pointer"
                >
                  Luyện {actualCount} câu
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}

        {/* Original PDF Archive Card */}
        <article className="bg-[#F2EFE9] border border-[#E6DFD3] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs text-[#5C605A]">Tư liệu tham khảo gốc</p>
            <h2 className="text-lg font-bold text-[#1F2421]">
              Tài liệu PDF ôn thi Lớp 1
            </h2>
            <p className="text-sm text-[#5C605A] leading-relaxed">
              Mở hoặc tải trực tiếp cả hai bộ đề gốc có hình ảnh minh họa và hướng dẫn đáp án đầy
              đủ (bao gồm các câu hỏi nhìn tranh, đoán con vật và trò chơi dân gian).
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-3 border-t border-[#DFD7C8]">
            <a
              href={PDF_RESOURCES.questionsPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:border-[#B91C1C] transition-colors"
            >
              <FileText className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
              Bộ 300 câu hỏi (81 trang)
            </a>
            <a
              href={PDF_RESOURCES.answersPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:border-[#047857] transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              Đáp án 300 câu (89 trang)
            </a>
            <a
              href={PDF_RESOURCES.haTrangQuestionsPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:border-[#B91C1C] transition-colors"
            >
              <FileText className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
              11 đề & Tổng hợp cô Hà Trang (92 trang)
            </a>
            <a
              href={PDF_RESOURCES.haTrangAnswersPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:border-[#047857] transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              Đáp án cô Hà Trang (101 trang)
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
