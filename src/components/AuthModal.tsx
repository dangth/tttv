import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, X } from 'lucide-react';
import {
  getAuthErrorMessage,
  resetPasswordWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../firebase';
import { BrandLogo } from './BrandLogo';

export type AuthModalMode = 'login' | 'register' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccessNotice?: (message: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({ isOpen, initialMode, onClose, onSuccessNotice }: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setError(null);
      setInfo(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting && !isGoogleLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, isGoogleLoading, onClose]);

  if (!isOpen) return null;

  const busy = isSubmitting || isGoogleLoading;

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError(null);
    setInfo(null);
  };

  const handleClose = () => {
    if (busy) return;
    setPassword('');
    setConfirmPassword('');
    onClose();
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      setPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      if (msg) setError(msg);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === 'register') {
      if (trimmedName.length < 2 || trimmedName.length > 50) {
        setError('Vui lòng nhập họ tên học sinh (từ 2 đến 50 ký tự).');
        return;
      }
    }

    if (!EMAIL_PATTERN.test(trimmedEmail) || trimmedEmail.length > 120) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    if (mode === 'reset') {
      setIsSubmitting(true);
      try {
        await resetPasswordWithEmail(trimmedEmail);
        setInfo(
          'Nếu email đã được đăng ký, hệ thống đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (cả mục Spam).',
        );
      } catch (err) {
        const msg = getAuthErrorMessage(err);
        if (msg) setError(msg);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Mật khẩu cần có ít nhất 6 ký tự.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        await signUpWithEmail(trimmedName, trimmedEmail, password);
        setPassword('');
        setConfirmPassword('');
        onSuccessNotice?.(
          `Đăng ký thành công! Hệ thống đã gửi email xác minh đến ${trimmedEmail}. Vui lòng mở hộp thư để kích hoạt đồng bộ điểm số và bảng xếp hạng.`,
        );
        onClose();
      } else {
        await signInWithEmail(trimmedEmail, password);
        setPassword('');
        setConfirmPassword('');
        onClose();
      }
    } catch (err) {
      const msg = getAuthErrorMessage(err);
      if (msg) setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const titleId = 'auth-modal-title';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2421]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#FAF8F4] border border-[#E6DFD3] rounded-2xl shadow-xl p-6 sm:p-7 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={busy}
          aria-label="Đóng hộp thoại"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#5C605A] hover:text-[#1F2421] hover:bg-[#F2EFE9] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <BrandLogo />
          <h2 id={titleId} className="mt-4 text-xl font-bold text-[#1F2421]">
            {mode === 'login'
              ? 'Đăng nhập tài khoản'
              : mode === 'register'
                ? 'Tạo tài khoản học sinh'
                : 'Khôi phục mật khẩu'}
          </h2>
          <p className="mt-1 text-xs text-[#5C605A] leading-relaxed max-w-xs">
            {mode === 'login'
              ? 'Đồng bộ lịch sử làm bài, biểu đồ tiến độ và bảng xếp hạng.'
              : mode === 'register'
                ? 'Đăng ký miễn phí để lưu kết quả học tập lâu dài trên mọi thiết bị.'
                : 'Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.'}
          </p>
        </div>

        {mode !== 'reset' ? (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F2EFE9] border border-[#E6DFD3] mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              disabled={busy}
              className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#B91C1C] shadow-sm'
                  : 'text-[#5C605A] hover:text-[#1F2421]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              disabled={busy}
              className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#B91C1C] shadow-sm'
                  : 'text-[#5C605A] hover:text-[#1F2421]'
              }`}
            >
              Đăng ký
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => switchMode('login')}
            disabled={busy}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C605A] hover:text-[#B91C1C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Quay lại đăng nhập
          </button>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857]"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate>
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-display-name" className="block text-xs font-semibold text-[#1F2421]">
                Họ và tên học sinh
              </label>
              <input
                id="auth-display-name"
                type="text"
                autoComplete="name"
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Minh An"
                disabled={busy}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6CCB9] bg-white text-sm text-[#1F2421] placeholder:text-[#8C8A82] focus:border-[#B91C1C] focus:outline-none disabled:opacity-60"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1F2421]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@example.com"
              disabled={busy}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6CCB9] bg-white text-sm text-[#1F2421] placeholder:text-[#8C8A82] focus:border-[#B91C1C] focus:outline-none disabled:opacity-60"
            />
          </div>

          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1F2421]">
                  Mật khẩu
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    disabled={busy}
                    className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  minLength={6}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ít nhất 6 ký tự"
                  disabled={busy}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D6CCB9] bg-white text-sm text-[#1F2421] placeholder:text-[#8C8A82] focus:border-[#B91C1C] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C605A] hover:text-[#1F2421] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-[#1F2421]">
                Nhập lại mật khẩu
              </label>
              <div className="relative">
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu trên"
                  disabled={busy}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D6CCB9] bg-white text-sm text-[#1F2421] placeholder:text-[#8C8A82] focus:border-[#B91C1C] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Ẩn mật khẩu nhập lại' : 'Hiện mật khẩu nhập lại'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C605A] hover:text-[#1F2421] cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold hover:bg-[#991B1B] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {mode === 'login'
              ? 'Đăng nhập'
              : mode === 'register'
                ? 'Tạo tài khoản'
                : 'Gửi liên kết đặt lại'}
          </button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="my-4 flex items-center gap-3">
              <span className="flex-1 h-px bg-[#E6DFD3]" aria-hidden="true" />
              <span className="text-xs text-[#5C605A]">hoặc</span>
              <span className="flex-1 h-px bg-[#E6DFD3]" aria-hidden="true" />
            </div>

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-[#D6CCB9] text-sm font-semibold text-[#1F2421] hover:border-[#1F2421] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#5C605A]" aria-hidden="true" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              Tiếp tục với Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}
