import { useEffect, useState } from 'react';
import { Award, Check, RefreshCw, Trophy, UserPen } from 'lucide-react';
import type {
  LeaderboardEntryRecord,
  RoundId,
  TargetRoundId,
  UserProfileRecord,
} from '../types';
import { getRoundById } from '../data/rounds';
import { getHonorTier } from '../utils/grading';

interface LeaderboardViewProps {
  entries: LeaderboardEntryRecord[];
  isLoading: boolean;
  error: string | null;
  roundFilter: RoundId | 'all';
  onRoundFilterChange: (filter: RoundId | 'all') => void;
  onRefresh: () => void;
  currentUserId: string | null;
  profile: UserProfileRecord | null;
  onSaveProfile: (updates: {
    displayName: string;
    className: string;
    targetRound: TargetRoundId;
    dailyGoal: number;
  }) => Promise<void>;
  onSignIn: () => void;
}

const FILTER_OPTIONS: Array<{ id: RoundId | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả vòng' },
  { id: 'free', label: 'Tự do' },
  { id: 'qualifier', label: 'Điều kiện' },
  { id: 'school', label: 'Sơ khảo' },
  { id: 'district', label: 'Thi Hương' },
  { id: 'province', label: 'Thi Hội' },
  { id: 'national', label: 'Thi Đình' },
];

export function LeaderboardView({
  entries,
  isLoading,
  error,
  roundFilter,
  onRoundFilterChange,
  onRefresh,
  currentUserId,
  profile,
  onSaveProfile,
  onSignIn,
}: LeaderboardViewProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [className, setClassName] = useState(profile?.className ?? '');
  const [targetRound, setTargetRound] = useState<TargetRoundId>(profile?.targetRound ?? 'district');
  const [dailyGoal, setDailyGoal] = useState(profile?.dailyGoal ?? 20);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setClassName(profile.className);
      setTargetRound(profile.targetRound);
      setDailyGoal(profile.dailyGoal);
    }
  }, [profile]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim().slice(0, 50),
        className: className.trim().slice(0, 30),
        targetRound,
        dailyGoal,
      });
      setSavedNotice(true);
      setEditingProfile(false);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const topThree = entries.slice(0, 3);
  const podiumLabels = ['Trạng Nguyên (#1)', 'Bảng Nhãn (#2)', 'Thám Hoa (#3)'];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F2421]">
            Bảng xếp hạng Trạng Nguyên
          </h1>
          <p className="text-sm text-[#5C605A]">
            Vinh danh những học sinh có điểm số cao nhất trên thang 300 điểm và tổng điểm tích lũy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUserId ? (
            <button
              type="button"
              onClick={() => setEditingProfile((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E6DFD3] bg-white text-sm font-semibold text-[#1F2421] hover:border-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPen className="w-4 h-4" aria-hidden="true" />
              Sửa tên học sinh
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
            >
              Đăng nhập để ghi danh
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F2EFE9] text-sm font-semibold text-[#1F2421] hover:bg-[#E6DFD3] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-sm font-medium text-[#047857] inline-flex items-center gap-2">
          <Check className="w-4 h-4" aria-hidden="true" />
          Đã cập nhật thông tin học sinh trên bảng xếp hạng.
        </div>
      )}

      {/* Inline Profile Editor for Signed-In Students */}
      {editingProfile && currentUserId && (
        <form
          onSubmit={handleProfileSubmit}
          className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1F2421]">
            Thông tin hiển thị của học sinh
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="student-name" className="block text-xs font-medium text-[#5C605A] mb-1">
                Tên học sinh
              </label>
              <input
                id="student-name"
                type="text"
                required
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Vd: Nguyễn Minh An"
                className="w-full px-3 py-2 rounded-lg border border-[#D6CCB9] text-sm text-[#1F2421]"
              />
            </div>
            <div>
              <label htmlFor="student-class" className="block text-xs font-medium text-[#5C605A] mb-1">
                Lớp (tùy chọn)
              </label>
              <input
                id="student-class"
                type="text"
                maxLength={30}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Vd: Lớp 1A"
                className="w-full px-3 py-2 rounded-lg border border-[#D6CCB9] text-sm text-[#1F2421]"
              />
            </div>
            <div>
              <label htmlFor="target-round" className="block text-xs font-medium text-[#5C605A] mb-1">
                Vòng thi mục tiêu
              </label>
              <select
                id="target-round"
                value={targetRound}
                onChange={(e) => setTargetRound(e.target.value as TargetRoundId)}
                className="w-full px-3 py-2 rounded-lg border border-[#D6CCB9] text-sm text-[#1F2421] bg-white"
              >
                <option value="school">Sơ khảo (Cấp Trường)</option>
                <option value="district">Thi Hương (Cấp Quận/Huyện)</option>
                <option value="province">Thi Hội (Cấp Tỉnh/Thành Phố)</option>
                <option value="national">Thi Đình (Cấp Quốc Gia)</option>
              </select>
            </div>
            <div>
              <label htmlFor="daily-goal" className="block text-xs font-medium text-[#5C605A] mb-1">
                Mục tiêu câu/ngày
              </label>
              <input
                id="daily-goal"
                type="number"
                min={5}
                max={100}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#D6CCB9] text-sm font-mono font-tabular text-[#1F2421]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="px-4 py-2 rounded-lg border border-[#E6DFD3] text-sm font-semibold text-[#5C605A] hover:text-[#1F2421] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu thông tin'}
            </button>
          </div>
        </form>
      )}

      {/* Round Filter Segmented Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-xl overflow-x-auto max-w-full w-fit">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onRoundFilterChange(opt.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              roundFilter === opt.id
                ? 'bg-white text-[#1F2421] shadow-xs'
                : 'text-[#5C605A] hover:text-[#1F2421]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
          Không thể tải bảng xếp hạng lúc này. Vui lòng thử nhấn “Làm mới”.
        </div>
      )}

      {isLoading && entries.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center text-sm text-[#5C605A]">
          Đang tải bảng xếp hạng...
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center space-y-3">
          <Trophy className="w-10 h-10 text-[#B45309] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-[#1F2421]">
            Chưa có học sinh nào ở vòng này
          </h2>
          <p className="text-sm text-[#5C605A] max-w-md mx-auto">
            Hãy đăng nhập bằng tài khoản Google và hoàn thành một bài thi để xuất hiện đầu tiên
            trên bảng vàng Trạng Nguyên!
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Honor Podium */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((entry, idx) => {
              const isMe = entry.userId === currentUserId;
              const accuracy =
                entry.totalQuestions > 0
                  ? Math.round((entry.totalCorrect / entry.totalQuestions) * 100)
                  : 0;
              return (
                <article
                  key={entry.userId}
                  className={`rounded-2xl border p-6 space-y-4 ${
                    idx === 0
                      ? 'bg-[#FFFBEB] border-[#FDE68A]'
                      : 'bg-white border-[#E6DFD3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold inline-flex items-center gap-1.5 ${
                        idx === 0 ? 'text-[#92400E]' : 'text-[#5C605A]'
                      }`}
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                      {podiumLabels[idx]}
                    </span>
                    {isMe && <span className="font-bold text-[#B91C1C]">Bạn</span>}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1F2421] truncate">
                      {entry.displayName}
                    </h3>
                    <p className="text-xs text-[#5C605A] mt-0.5">
                      {entry.className || 'Học sinh Lớp 1'} · {entry.examsCompleted} bài thi
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E6DFD3]/80 flex items-baseline justify-between">
                    <span className="font-mono text-3xl font-bold font-tabular text-[#B91C1C]">
                      {entry.bestScore}
                      <span className="text-xs font-normal text-[#5C605A]"> đ</span>
                    </span>
                    <span className="text-xs text-[#5C605A] font-tabular">
                      Chính xác {accuracy}%
                    </span>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Full Ranking Table */}
          <section className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF8F4] text-xs text-[#5C605A] border-b border-[#E6DFD3]">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Hạng</th>
                    <th className="px-4 py-3 font-semibold">Học sinh</th>
                    <th className="px-4 py-3 font-semibold">Vòng cao nhất</th>
                    <th className="px-4 py-3 font-semibold text-right">Số bài</th>
                    <th className="px-4 py-3 font-semibold text-right">Chính xác</th>
                    <th className="px-4 py-3 font-semibold text-right">Tổng điểm</th>
                    <th className="px-6 py-3 font-semibold text-right">Điểm cao nhất</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD3]">
                  {entries.map((entry, idx) => {
                    const isMe = entry.userId === currentUserId;
                    const accuracy =
                      entry.totalQuestions > 0
                        ? Math.round((entry.totalCorrect / entry.totalQuestions) * 100)
                        : 0;
                    const roundLabel = getRoundById(entry.bestRoundId)?.title ?? 'Chuyên đề';
                    const tier = getHonorTier(entry.bestScore);
                    return (
                      <tr
                        key={entry.userId}
                        className={isMe ? 'bg-[#FEF2F2]/60' : 'hover:bg-[#FAF8F4]/70 transition-colors'}
                      >
                        <td className="px-6 py-3.5 font-mono font-bold font-tabular text-[#1F2421] whitespace-nowrap">
                          #{idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#1F2421] flex items-center gap-2">
                            <span className="truncate max-w-[200px]">{entry.displayName}</span>
                            {isMe && (
                              <span className="text-[11px] font-bold text-[#B91C1C]">(Bạn)</span>
                            )}
                          </div>
                          <p className="text-xs text-[#5C605A]">
                            {entry.className ? `${entry.className} · ` : ''}
                            {tier.label}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-[#5C605A] whitespace-nowrap">
                          {roundLabel}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-tabular text-[#1F2421] whitespace-nowrap">
                          {entry.examsCompleted}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-tabular text-[#047857] whitespace-nowrap">
                          {accuracy}%
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-tabular text-[#5C605A] whitespace-nowrap">
                          {entry.totalPoints}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold font-tabular text-[#B91C1C] whitespace-nowrap">
                          {entry.bestScore}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
