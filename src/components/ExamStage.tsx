import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  RotateCcw,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { ActiveExamSession, Question, UserAnswerValue } from '../types';
import { getTopicById } from '../data/rounds';
import { formatCountdown, isQuestionAnswered } from '../utils/grading';

interface ExamStageProps {
  session: ActiveExamSession;
  onSubmit: (answers: Record<string, UserAnswerValue>, timeSpentSeconds: number) => void;
  onExit: () => void;
  isSubmitting: boolean;
}

const QUESTION_TYPE_LABELS: Record<Question['type'], string> = {
  single_choice: 'Trắc nghiệm',
  multi_select: 'Trắc nghiệm (nhiều đáp án)',
  fill_blank: 'Điền từ',
  matching: 'Ghép cặp (nối 2 cột)',
  arrange: 'Sắp xếp trật tự',
  sorting: 'Kéo thả vào ô chủ đề',
  word_search: 'Tìm từ trong ô chữ',
};

function getQuestionTypeLabel(q: Question): string {
  if (q.type === 'fill_blank' && q.quickChips && q.quickChips.length > 0) {
    return 'Điền & chọn đáp án có sẵn';
  }
  return QUESTION_TYPE_LABELS[q.type];
}

export function ExamStage({ session, onSubmit, onExit, isSubmitting }: ExamStageProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserAnswerValue>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Local helper UI states for interactive widgets
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedSortItemId, setSelectedSortItemId] = useState<string | null>(null);
  const [draggedSortItemId, setDraggedSortItemId] = useState<string | null>(null);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const [highlightedCells, setHighlightedCells] = useState<Record<string, string[]>>({});

  // Vietnamese Web Speech API state for audio listening questions (Thi Hội & Thi Đình)
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState<0.85 | 1>(1);
  const [revealedAudioIds, setRevealedAudioIds] = useState<Record<string, boolean>>({});
  const [hasVietnameseVoice, setHasVietnameseVoice] = useState(true);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const elapsedRef = useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;

  const isTimed = session.timeLimitSeconds > 0;
  const remainingSeconds = isTimed
    ? Math.max(0, session.timeLimitSeconds - elapsedSeconds)
    : elapsedSeconds;

  // Countdown timer with auto-submit at 00:00
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (isTimed && next >= session.timeLimitSeconds && !submittedRef.current) {
          submittedRef.current = true;
          window.clearInterval(timer);
          onSubmit(answersRef.current, session.timeLimitSeconds);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTimed, session.timeLimitSeconds, onSubmit]);

  // Detect available Vietnamese TTS voices
  useEffect(() => {
    if (!speechSupported) {
      setHasVietnameseVoice(false);
      return;
    }
    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const foundVi = voices.some((v) => v.lang.toLowerCase().startsWith('vi'));
        setHasVietnameseVoice(foundVi);
      }
    };
    checkVoices();
    window.speechSynthesis.onvoiceschanged = checkVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [speechSupported]);

  const stopSpeech = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const playAudioText = (text: string, rate: 0.85 | 1 = speechRate) => {
    if (!speechSupported) {
      setSpeechNotice('Trình duyệt chưa hỗ trợ phát giọng đọc. Bé hãy bấm "Hiện văn bản đề bài" để đọc nhé.');
      return;
    }
    setSpeechNotice(null);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) {
      utterance.voice = viVoice;
      utterance.lang = viVoice.lang;
    } else {
      utterance.lang = 'vi-VN';
    }
    utterance.rate = rate;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeechNotice('Không phát được âm thanh lúc này. Bé có thể bấm "Hiện văn bản đề bài" để đọc.');
    };
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Reset helper selection & stop speech when navigating between questions
  useEffect(() => {
    setSelectedLeftId(null);
    setSelectedSortItemId(null);
    setDraggedSortItemId(null);
    setDragOverGroupId(null);
    setSpeechNotice(null);
    stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const currentQuestion = session.questions[currentIndex];
  const currentAnswer = answers[currentQuestion.id];
  const topicInfo = getTopicById(currentQuestion.topic);

  const answeredCount = useMemo(
    () => session.questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length,
    [session.questions, answers],
  );
  const unansweredCount = session.questions.length - answeredCount;
  const progressPct = Math.round((answeredCount / Math.max(1, session.questions.length)) * 100);

  const timerStatus = !isTimed
    ? { label: 'Thời gian đã làm', color: 'text-[#1F2421]', bg: 'bg-[#FAF8F4] border-[#E6DFD3]' }
    : remainingSeconds <= 30
      ? { label: 'Sắp hết giờ', color: 'text-[#B91C1C]', bg: 'bg-[#FEF2F2] border-[#FECACA]' }
      : remainingSeconds <= 120
        ? { label: 'Còn ít thời gian', color: 'text-[#B45309]', bg: 'bg-[#FFFBEB] border-[#FDE68A]' }
        : { label: 'Thời gian còn lại', color: 'text-[#1F2421]', bg: 'bg-[#FAF8F4] border-[#E6DFD3]' };

  const setQuestionAnswer = (questionId: string, value: UserAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleConfirmSubmit = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(answersRef.current, Math.min(elapsedRef.current, isTimed ? session.timeLimitSeconds : 7200));
  };

  const handleSubmitClick = () => {
    if (unansweredCount > 0) {
      setShowSubmitConfirm(true);
    } else {
      handleConfirmSubmit();
    }
  };

  const toggleGridCell = (questionId: string, cellKey: string) => {
    setHighlightedCells((prev) => {
      const list = prev[questionId] ?? [];
      const next = list.includes(cellKey)
        ? list.filter((k) => k !== cellKey)
        : [...list, cellKey];
      return { ...prev, [questionId]: next };
    });
  };

  const renderQuestionBody = (q: Question) => {
    switch (q.type) {
      case 'single_choice': {
        const selected = typeof currentAnswer === 'string' ? currentAnswer : '';
        return (
          <div className="grid grid-cols-1 gap-3">
            {(q.options ?? []).map((opt) => {
              const isSelected = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setQuestionAnswer(q.id, opt.id)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center gap-3.5 cursor-pointer min-h-[52px] ${
                    isSelected
                      ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#1F2421]'
                      : 'bg-white border-[#E6DFD3] text-[#1F2421] hover:border-[#B91C1C]/50 hover:bg-[#FAF8F4]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                      isSelected
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-[#F2EFE9] text-[#5C605A]'
                    }`}
                  >
                    {opt.id}
                  </span>
                  <span className="text-base leading-snug flex-1">{opt.label}</span>
                  {isSelected && <Check className="w-5 h-5 text-[#B91C1C] shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        );
      }

      case 'multi_select': {
        const selectedList = Array.isArray(currentAnswer) ? currentAnswer : [];
        const toggle = (optId: string) => {
          const next = selectedList.includes(optId)
            ? selectedList.filter((id) => id !== optId)
            : [...selectedList, optId];
          setQuestionAnswer(q.id, next);
        };
        return (
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#5C605A]">
              Có thể chọn nhiều đáp án đúng · Đã chọn {selectedList.length} đáp án
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(q.options ?? []).map((opt) => {
                const isSelected = selectedList.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggle(opt.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer min-h-[52px] ${
                      isSelected
                        ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#1F2421]'
                        : 'bg-white border-[#E6DFD3] text-[#1F2421] hover:border-[#B91C1C]/50 hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 border ${
                        isSelected
                          ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                          : 'bg-white border-[#D6CCB9] text-[#5C605A]'
                      }`}
                    >
                      {isSelected ? <Check className="w-4 h-4" /> : opt.id}
                    </span>
                    <span className="text-base font-medium leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'fill_blank':
      case 'word_search': {
        const textValue = typeof currentAnswer === 'string' ? currentAnswer : '';
        const marked = highlightedCells[q.id] ?? [];
        return (
          <div className="space-y-5">
            {q.type === 'word_search' && q.wordSearchGrid && (() => {
              const cols = q.wordSearchGrid[0]?.length ?? 5;
              const gridColsClass =
                cols === 7 ? 'grid-cols-7' : cols === 6 ? 'grid-cols-6' : 'grid-cols-5';
              const cellSizeClass =
                cols > 5
                  ? 'w-9 h-9 sm:w-11 sm:h-11 text-base sm:text-lg'
                  : 'w-11 h-11 sm:w-13 sm:h-13 text-lg';
              return (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#5C605A]">
                    Mẹo: Bé có thể chạm vào từng ô chữ để đánh dấu những từ mình vừa tìm thấy.
                  </p>
                  <div className="max-w-full overflow-x-auto pb-1">
                    <div
                      className={`inline-grid ${gridColsClass} gap-1.5 sm:gap-2 p-2.5 sm:p-3 bg-[#FAF8F4] border border-[#E6DFD3] rounded-2xl`}
                    >
                      {q.wordSearchGrid.map((row, rIdx) =>
                        row.map((letter, cIdx) => {
                          const key = `${rIdx}-${cIdx}`;
                          const active = marked.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleGridCell(q.id, key)}
                              className={`${cellSizeClass} rounded-xl font-bold flex items-center justify-center border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#FEF3C7] border-[#B45309] text-[#92400E]'
                                  : 'bg-white border-[#E6DFD3] text-[#1F2421] hover:border-[#B45309]/60'
                              }`}
                            >
                              {letter}
                            </button>
                          );
                        }),
                      )}
                    </div>
                  </div>
                  {marked.length > 0 && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setHighlightedCells((prev) => ({ ...prev, [q.id]: [] }))}
                        className="text-xs font-medium text-[#5C605A] hover:text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Bỏ đánh dấu ô chữ
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="space-y-3">
              <label htmlFor={`input-${q.id}`} className="block text-xs font-medium text-[#5C605A]">
                {q.type === 'word_search' ? 'Số lượng từ tìm được:' : 'Câu trả lời của bé:'}
              </label>
              <input
                id={`input-${q.id}`}
                type="text"
                value={textValue}
                onChange={(e) => setQuestionAnswer(q.id, e.target.value)}
                placeholder={q.placeholder ?? 'Nhập câu trả lời...'}
                className="w-full max-w-md px-4 py-3 rounded-xl border border-[#D6CCB9] bg-white text-base font-medium text-[#1F2421] focus:border-[#B91C1C] focus:outline-none"
                autoComplete="off"
              />
              {q.quickChips && q.quickChips.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-[#5C605A]">Chọn nhanh gợi ý:</p>
                  <div className="flex flex-wrap gap-2">
                    {q.quickChips.map((chip) => {
                      const active = textValue.trim().toLowerCase() === chip.toLowerCase();
                      return (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setQuestionAnswer(q.id, chip)}
                          className={`px-4 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                              : 'bg-[#FAF8F4] border-[#E6DFD3] text-[#1F2421] hover:border-[#B91C1C]'
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'matching': {
        const pairs =
          currentAnswer && typeof currentAnswer === 'object' && !Array.isArray(currentAnswer)
            ? currentAnswer
            : {};
        const usedRightIds = new Set(Object.values(pairs));

        const handleLeftClick = (leftId: string) => {
          setSelectedLeftId((prev) => (prev === leftId ? null : leftId));
        };

        const handleRightClick = (rightId: string) => {
          if (!selectedLeftId) return;
          const nextPairs = { ...pairs };
          // Remove any previous link using this rightId
          for (const [k, v] of Object.entries(nextPairs)) {
            if (v === rightId) delete nextPairs[k];
          }
          nextPairs[selectedLeftId] = rightId;
          setQuestionAnswer(q.id, nextPairs);
          setSelectedLeftId(null);
        };

        const resetPairs = () => {
          setQuestionAnswer(q.id, {});
          setSelectedLeftId(null);
        };

        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 text-xs text-[#5C605A]">
              <span>
                Chạm một mục ở cột trái, rồi chạm mục tương ứng ở cột phải để ghép cặp.
              </span>
              {Object.keys(pairs).length > 0 && (
                <button
                  type="button"
                  onClick={resetPairs}
                  className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Ghép lại
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#5C605A]">Cột A</p>
                {(q.leftItems ?? []).map((item) => {
                  const isActive = selectedLeftId === item.id;
                  const pairedRight = pairs[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLeftClick(item.id)}
                      className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[52px] ${
                        isActive
                          ? 'bg-[#FEF2F2] border-[#B91C1C]'
                          : pairedRight
                            ? 'bg-[#ECFDF5] border-[#047857]'
                            : 'bg-white border-[#E6DFD3] hover:border-[#B91C1C]/60'
                      }`}
                    >
                      <span className="text-base font-medium text-[#1F2421]">
                        <span className="font-mono font-bold text-[#5C605A] mr-2">
                          {item.id}.
                        </span>
                        {item.text}
                      </span>
                      {pairedRight && (
                        <span className="font-mono text-xs font-bold text-[#047857] shrink-0">
                          → {pairedRight}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#5C605A]">Cột B</p>
                {(q.rightItems ?? []).map((item) => {
                  const pairedLeft = Object.entries(pairs).find(([, r]) => r === item.id)?.[0];
                  const isTaken = usedRightIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleRightClick(item.id)}
                      className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[52px] ${
                        isTaken
                          ? 'bg-[#ECFDF5] border-[#047857]'
                          : selectedLeftId
                            ? 'bg-[#FFFBEB] border-[#B45309] hover:bg-[#FEF3C7]'
                            : 'bg-white border-[#E6DFD3] hover:border-[#1F2421]'
                      }`}
                    >
                      <span className="text-base font-medium text-[#1F2421]">
                        <span className="font-mono font-bold text-[#5C605A] mr-2">
                          {item.id}.
                        </span>
                        {item.text}
                      </span>
                      {pairedLeft && (
                        <span className="font-mono text-xs font-bold text-[#047857] shrink-0">
                          {pairedLeft} ←
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'arrange': {
        const chosenIndices = (() => {
          // Track which tile indices are used by reconstructing carefully
          if (!Array.isArray(currentAnswer)) return [] as number[];
          const allTiles = q.tiles ?? [];
          const used: number[] = [];
          for (const val of currentAnswer) {
            const idx = allTiles.findIndex((t, i) => t === val && !used.includes(i));
            if (idx >= 0) used.push(idx);
          }
          return used;
        })();

        const allTiles = q.tiles ?? [];
        const selectedTiles = Array.isArray(currentAnswer) ? currentAnswer : [];

        const addTile = (tileIndex: number) => {
          if (chosenIndices.includes(tileIndex)) return;
          setQuestionAnswer(q.id, [...selectedTiles, allTiles[tileIndex]]);
        };

        const removeTileAt = (pos: number) => {
          setQuestionAnswer(
            q.id,
            selectedTiles.filter((_, idx) => idx !== pos),
          );
        };

        const sep = q.joinSeparator ?? '';

        return (
          <div className="space-y-5">
            <div className="min-h-[76px] p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3] flex flex-wrap items-center gap-2">
              {selectedTiles.length === 0 ? (
                <span className="text-sm text-[#5C605A]">
                  Chạm vào các thẻ bên dưới theo đúng thứ tự để ghép đáp án...
                </span>
              ) : (
                selectedTiles.map((tile, idx) => (
                  <button
                    key={`${tile}-${idx}`}
                    type="button"
                    onClick={() => removeTileAt(idx)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B91C1C] text-white font-semibold text-base hover:bg-[#991B1B] transition-colors cursor-pointer"
                  >
                    <span>{tile}</span>
                    <X className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
                  </button>
                ))
              )}
            </div>

            {selectedTiles.length > 0 && (
              <div className="flex items-center justify-between gap-4 text-sm">
                <p className="text-[#1F2421]">
                  Đáp án đang ghép:{' '}
                  <span className="font-bold text-[#B91C1C]">{selectedTiles.join(sep)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setQuestionAnswer(q.id, [])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C605A] hover:text-[#B91C1C] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
                </button>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs text-[#5C605A]">Các thẻ cần sắp xếp:</p>
              <div className="flex flex-wrap gap-2.5">
                {allTiles.map((tile, idx) => {
                  const used = chosenIndices.includes(idx);
                  return (
                    <button
                      key={`${tile}-${idx}`}
                      type="button"
                      disabled={used}
                      onClick={() => addTile(idx)}
                      className={`px-4 py-2.5 rounded-xl border text-base font-semibold transition-colors cursor-pointer min-w-[48px] ${
                        used
                          ? 'bg-[#F2EFE9] border-[#E6DFD3] text-[#A8A29E] cursor-not-allowed'
                          : 'bg-white border-[#D6CCB9] text-[#1F2421] hover:border-[#B91C1C] hover:bg-[#FEF2F2]'
                      }`}
                    >
                      {tile}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'sorting': {
        const assignments =
          currentAnswer && typeof currentAnswer === 'object' && !Array.isArray(currentAnswer)
            ? currentAnswer
            : {};
        const items = q.items ?? [];
        const groups = q.groups ?? [];
        const unassigned = items.filter((item) => !assignments[item.id]);

        const assignItemToGroup = (itemId: string, groupId: string) => {
          setQuestionAnswer(q.id, { ...assignments, [itemId]: groupId });
          setSelectedSortItemId(null);
          setDraggedSortItemId(null);
          setDragOverGroupId(null);
        };

        const assignSelectedToGroup = (groupId: string) => {
          if (!selectedSortItemId) return;
          assignItemToGroup(selectedSortItemId, groupId);
        };

        const unassign = (itemId: string) => {
          const next = { ...assignments };
          delete next[itemId];
          setQuestionAnswer(q.id, next);
        };

        const handleDragStart = (e: React.DragEvent, itemId: string) => {
          setDraggedSortItemId(itemId);
          e.dataTransfer.setData('text/plain', itemId);
          e.dataTransfer.effectAllowed = 'move';
        };

        const handleDragEnd = () => {
          setDraggedSortItemId(null);
          setDragOverGroupId(null);
        };

        const handleGroupDragOver = (e: React.DragEvent, groupId: string) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverGroupId !== groupId) setDragOverGroupId(groupId);
        };

        const handleGroupDrop = (e: React.DragEvent, groupId: string) => {
          e.preventDefault();
          const itemId = e.dataTransfer.getData('text/plain') || draggedSortItemId;
          if (itemId && items.some((it) => it.id === itemId)) {
            assignItemToGroup(itemId, groupId);
          } else {
            setDraggedSortItemId(null);
            setDragOverGroupId(null);
          }
        };

        return (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 text-xs text-[#5C605A]">
              <span>
                Kéo thả từng thẻ từ vào ô chủ đề bên dưới, hoặc chạm để chọn rồi chạm ô nhóm ({Object.keys(assignments).length}/{items.length}).
              </span>
              {Object.keys(assignments).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuestionAnswer(q.id, {});
                    setSelectedSortItemId(null);
                    setDraggedSortItemId(null);
                    setDragOverGroupId(null);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
                </button>
              )}
            </div>

            {unassigned.length > 0 && (
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6DFD3] flex flex-wrap gap-2">
                {unassigned.map((item) => {
                  const selected = selectedSortItemId === item.id;
                  const dragging = draggedSortItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, item.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => setSelectedSortItemId((prev) => (prev === item.id ? null : item.id))}
                      className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-grab active:cursor-grabbing ${
                        selected
                          ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                          : dragging
                            ? 'bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C] opacity-60'
                            : 'bg-white border-[#D6CCB9] text-[#1F2421] hover:border-[#B91C1C]'
                      }`}
                    >
                      {item.text}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              className={`grid grid-cols-1 gap-4 ${
                groups.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              {groups.map((group) => {
                const groupItems = items.filter((item) => assignments[item.id] === group.id);
                const isDragOver = dragOverGroupId === group.id;
                return (
                  <div
                    key={group.id}
                    onClick={() => assignSelectedToGroup(group.id)}
                    onDragOver={(e) => handleGroupDragOver(e, group.id)}
                    onDragLeave={() => {
                      if (dragOverGroupId === group.id) setDragOverGroupId(null);
                    }}
                    onDrop={(e) => handleGroupDrop(e, group.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        assignSelectedToGroup(group.id);
                      }
                    }}
                    className={`min-h-[148px] rounded-xl border-2 p-4 flex flex-col gap-3 transition-colors cursor-pointer ${
                      isDragOver
                        ? 'bg-[#FEF2F2] border-[#B91C1C] border-dashed'
                        : selectedSortItemId || draggedSortItemId
                          ? 'bg-[#FFFBEB] border-[#B45309] border-dashed hover:bg-[#FEF3C7]'
                          : 'bg-white border-[#E6DFD3]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6DFD3]">
                      <span className="text-sm font-bold text-[#1F2421]">{group.label}</span>
                      <span className="font-mono text-xs text-[#5C605A] font-tabular">
                        {groupItems.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {groupItems.length === 0 ? (
                        <span className="text-xs text-[#5C605A]">
                          {isDragOver
                            ? 'Thả thẻ từ vào đây'
                            : selectedSortItemId
                              ? 'Chạm vào đây để xếp từ'
                              : 'Kéo thả hoặc chạm để xếp từ'}
                        </span>
                      ) : (
                        groupItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              handleDragStart(e, item.id);
                            }}
                            onDragEnd={handleDragEnd}
                            onClick={(e) => {
                              e.stopPropagation();
                              unassign(item.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F2EFE9] text-[#1F2421] text-xs font-semibold hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors cursor-grab active:cursor-grabbing"
                          >
                            <span>{item.text}</span>
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Compact exam header strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E6DFD3]">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs text-[#5C605A]">
            {session.roundTitle} · Đã làm {answeredCount}/{session.questions.length} câu
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-[#1F2421] truncate">
            Câu {currentIndex + 1} / {session.questions.length}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="px-3.5 py-2 rounded-lg border border-[#E6DFD3] bg-white text-xs font-semibold text-[#5C605A] hover:text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer whitespace-nowrap"
          >
            Thoát bài thi
          </button>
        </div>
      </div>

      {/* Two-zone layout: 65% stage, 35% timer & navigator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C605A]">
            <span className="inline-flex items-center gap-2 flex-wrap">
              <span>{getQuestionTypeLabel(currentQuestion)}</span>
              <span>·</span>
              <span>{topicInfo?.shortTitle}</span>
              {currentQuestion.audioText && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                  · <Headphones className="w-3.5 h-3.5" aria-hidden="true" /> Nghe hiểu
                </span>
              )}
            </span>
            <span className="font-tabular font-semibold text-[#1F2421]">
              {Math.round(300 / Math.max(1, session.questions.length))} điểm · Câu gốc #{currentQuestion.sourceNumber}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#1F2421] leading-snug">
            {currentQuestion.prompt}
          </h2>

          {currentQuestion.audioText ? (
            <div className="bg-[#FAF8F4] border border-[#E6DFD3] rounded-xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#1F2421]">
                  <span className="w-9 h-9 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#B91C1C] shrink-0">
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="leading-tight">Câu hỏi nghe hiểu âm thanh</p>
                    <p className="text-xs font-normal text-[#5C605A]">
                      Lắng nghe đoạn đọc trước khi chọn đáp án
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 p-0.5 bg-white border border-[#E6DFD3] rounded-lg">
                  {([0.85, 1] as const).map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        setSpeechRate(rate);
                        if (isSpeaking && currentQuestion.audioText) {
                          playAudioText(currentQuestion.audioText, rate);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                        speechRate === rate
                          ? 'bg-[#1F2421] text-white'
                          : 'text-[#5C605A] hover:text-[#1F2421]'
                      }`}
                    >
                      {rate === 0.85 ? '0.85×' : '1×'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={stopSpeech}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1F2421] text-white text-sm font-semibold hover:bg-[#333935] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Dừng đọc
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => playAudioText(currentQuestion.audioText!)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    Nghe đề đọc
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setRevealedAudioIds((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6CCB9] bg-white text-xs font-semibold text-[#1F2421] hover:border-[#1F2421] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {revealedAudioIds[currentQuestion.id] ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Ẩn văn bản đề bài
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Hiện văn bản đề bài
                    </>
                  )}
                </button>
              </div>

              {(!speechSupported || !hasVietnameseVoice) && (
                <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
                  Thiết bị chưa hỗ trợ giọng đọc Tiếng Việt — hãy bấm “Hiện văn bản đề bài” để đọc trực tiếp.
                </p>
              )}

              {speechNotice && (
                <p className="text-xs text-[#B91C1C]">{speechNotice}</p>
              )}

              {revealedAudioIds[currentQuestion.id] && (
                <div className="pt-3 border-t border-[#E6DFD3] space-y-2">
                  <p className="whitespace-pre-line text-base sm:text-lg text-[#1F2421] leading-relaxed font-medium">
                    {currentQuestion.passage ?? currentQuestion.audioText}
                  </p>
                  {currentQuestion.author && (
                    <p className="text-xs italic text-[#5C605A] text-right">
                      ({currentQuestion.author})
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            currentQuestion.passage && (
              <div className="bg-[#FAF8F4] border border-[#E6DFD3] rounded-xl p-5 space-y-2">
                <p className="whitespace-pre-line text-base sm:text-lg text-[#1F2421] leading-relaxed font-medium">
                  {currentQuestion.passage}
                </p>
                {currentQuestion.author && (
                  <p className="text-xs italic text-[#5C605A] text-right">
                    ({currentQuestion.author})
                  </p>
                )}
              </div>
            )
          )}

          <div>{renderQuestionBody(currentQuestion)}</div>

          {/* Question Navigation Footer */}
          <div className="pt-6 border-t border-[#E6DFD3] flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6DFD3] bg-white text-sm font-semibold text-[#1F2421] hover:border-[#1F2421] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Câu trước
            </button>

            {currentIndex < session.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(session.questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F2421] text-white text-sm font-semibold hover:bg-[#333935] transition-colors cursor-pointer whitespace-nowrap"
              >
                Câu tiếp
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitClick}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                Nộp bài ngay
              </button>
            )}
          </div>
        </section>

        {/* Right sidebar: Countdown Timer + Question Map + Submit */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className={`border rounded-2xl p-5 space-y-2 ${timerStatus.bg}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold inline-flex items-center gap-1.5 ${timerStatus.color}`}>
                <Clock className="w-4 h-4" aria-hidden="true" />
                {timerStatus.label}
              </span>
              {isTimed && remainingSeconds <= 120 && (
                <AlertTriangle className={`w-4 h-4 ${timerStatus.color}`} aria-hidden="true" />
              )}
            </div>
            <p className={`font-mono text-4xl font-bold font-tabular tracking-tight ${timerStatus.color}`}>
              {formatCountdown(remainingSeconds)}
            </p>
            <div className="pt-2 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#5C605A]">
                <span>Tiến độ hoàn thành</span>
                <span className="font-mono font-tabular font-semibold text-[#1F2421]">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 bg-white border border-[#E6DFD3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#047857] rounded-full transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1F2421]">Danh sách câu hỏi</span>
              <span className="text-[#5C605A] font-tabular">
                {answeredCount}/{session.questions.length} đã trả lời
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {session.questions.map((q, idx) => {
                const answered = isQuestionAnswered(q, answers[q.id]);
                const active = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Câu ${idx + 1}${answered ? ' (đã trả lời)' : ' (chưa trả lời)'}`}
                    className={`h-10 rounded-lg font-mono text-sm font-bold font-tabular border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                        : answered
                          ? 'bg-[#ECFDF5] border-[#047857] text-[#047857]'
                          : 'bg-[#FAF8F4] border-[#E6DFD3] text-[#5C605A] hover:border-[#1F2421]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#5C605A] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ECFDF5] border border-[#047857]" />
                Đã làm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#B91C1C]" />
                Đang xem
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FAF8F4] border border-[#E6DFD3]" />
                Chưa làm
              </span>
            </div>

            <button
              type="button"
              onClick={handleSubmitClick}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {isSubmitting ? 'Đang chấm điểm...' : 'Nộp bài & chấm điểm'}
            </button>
          </div>
        </aside>
      </div>

      {/* Inline Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#1F2421]">Nộp bài ngay bây giờ?</h3>
            <p className="text-sm text-[#5C605A] leading-relaxed">
              Bé vẫn còn <span className="font-bold text-[#B91C1C]">{unansweredCount} câu</span> chưa
              trả lời. Nếu nộp ngay, các câu bỏ trống sẽ tính là chưa đúng.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 rounded-lg border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:bg-[#FAF8F4] cursor-pointer"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitConfirm(false);
                  handleConfirmSubmit();
                }}
                className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] cursor-pointer"
              >
                Xác nhận nộp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#1F2421]">Thoát bài thi đang làm?</h3>
            <p className="text-sm text-[#5C605A] leading-relaxed">
              Kết quả bài làm hiện tại sẽ không được chấm điểm hoặc lưu vào lịch sử.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 rounded-lg border border-[#E6DFD3] text-sm font-semibold text-[#1F2421] hover:bg-[#FAF8F4] cursor-pointer"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2 rounded-lg bg-[#1F2421] text-white text-sm font-semibold hover:bg-[#333935] cursor-pointer"
              >
                Thoát ra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
