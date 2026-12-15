import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'topbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'settings'
            ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors'
            : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300/80 bg-amber-50 text-amber-800 text-xs sm:text-sm font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0'
        }
        title="Pasang aplikasi GasNiaga ke perangkat"
      >
        <Download className="h-4 w-4 text-amber-600 shrink-0" />
        <span className={variant === 'topbar' ? 'hidden md:inline' : ''}>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'settings'
              ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors'
              : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300/80 bg-amber-50 text-amber-800 text-xs sm:text-sm font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="h-4 w-4 text-amber-600 shrink-0" />
          <span className={variant === 'topbar' ? 'hidden md:inline' : ''}>Install iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
              <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-amber-400" />
                  <h3 className="font-display text-sm font-bold">Install GasNiaga di iPhone / iPad</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-sm text-slate-700">
                <p className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-amber-600">1.</span>
                  <span>
                    Ketuk ikon <strong className="inline-flex items-center gap-1">Share <Share className="h-3.5 w-3.5 inline" /></strong> di toolbar Safari.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-amber-600">2.</span>
                  <span>
                    Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-2 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
