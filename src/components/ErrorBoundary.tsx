import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Uygulama Hatası:', error);
  }

  render() {
    if (this.state.hasError) {
      let readableMessage = 'Bağlantı veya veri işleme sırasında bir sorun oluştu.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error) {
          readableMessage = parsed.error.includes('permission')
            ? 'Firestore erişim izni doğrulanamadı. Lütfen oturumunuzu yenileyin.'
            : parsed.error;
        }
      } catch {
        readableMessage = this.state.message;
      }

      return (
        <div className="min-h-screen w-full bg-[#0E1116] text-slate-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#171C26] border border-white/10 rounded-2xl p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Sistem Uyarısı
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed break-words">
              {readableMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5A93C] text-[#0E1116] font-semibold text-sm hover:bg-[#f0b954] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Oyunu Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
