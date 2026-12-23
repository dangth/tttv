import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-[#1F2421] mb-3">
              Có sự cố nhỏ xảy ra
            </h1>
            <p className="text-sm text-[#5C605A] mb-6 leading-relaxed">
              Ứng dụng gặp gián đoạn khi hiển thị dữ liệu. Bạn hãy tải lại trang để tiếp tục ôn luyện nhé.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#B91C1C] text-white text-sm font-semibold rounded-xl hover:bg-[#991B1B] transition-colors whitespace-nowrap"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
