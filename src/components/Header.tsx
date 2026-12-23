import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserProfileRecord } from '../types';
import { BrandLogo } from './BrandLogo';

export type AppTab = 'home' | 'topics' | 'analytics' | 'leaderboard';

interface HeaderProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  user: User | null;
  profile: UserProfileRecord | null;
  onSignIn: () => void;
  onSignOut: () => void;
  isSigningIn: boolean;
  inExam: boolean;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'home', label: 'Luyện thi' },
  { id: 'topics', label: 'Chuyên đề' },
  { id: 'analytics', label: 'Thống kê' },
  { id: 'leaderboard', label: 'Bảng xếp hạng' },
];

export function Header({
  activeTab,
  onNavigate,
  user,
  profile,
  onSignIn,
  onSignOut,
  isSigningIn,
  inExam,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (tab: AppTab) => {
    setMobileOpen(false);
    onNavigate(tab);
  };

  const displayName = profile?.displayName || user?.displayName || 'Học sinh';

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#E6DFD3]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand logo lockup */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="Trạng Nguyên Tiếng Việt — Trang chủ"
          className="group inline-flex items-center shrink-0 cursor-pointer rounded-lg py-1 pr-1 focus-visible:outline-2 focus-visible:outline-[#B91C1C]"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = !inExam && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#B91C1C] border-[#B91C1C] font-semibold'
                    : 'text-[#5C605A] border-transparent hover:text-[#1F2421] hover:border-[#D6CCB9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary auth action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Đăng xuất (${displayName})`}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E6DFD3] bg-white text-sm font-medium text-[#1F2421] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="max-w-[130px] truncate">{displayName}</span>
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSigningIn ? 'Đang kết nối...' : 'Đăng nhập'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            className="md:hidden p-2 rounded-lg text-[#1F2421] hover:bg-[#F2EFE9] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6DFD3] bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = !inExam && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#FEF2F2] text-[#B91C1C] font-semibold'
                    : 'text-[#1F2421] hover:bg-[#FAF8F4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-[#E6DFD3]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-[#1F2421] hover:bg-[#FAF8F4] cursor-pointer"
              >
                <span className="truncate">{displayName}</span>
                <span className="text-[#B91C1C] inline-flex items-center gap-1.5 shrink-0">
                  Đăng xuất <LogOut className="w-4 h-4" />
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn();
                }}
                disabled={isSigningIn}
                className="w-full px-4 py-2.5 rounded-lg bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isSigningIn ? 'Đang kết nối...' : 'Đăng nhập Google'}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
