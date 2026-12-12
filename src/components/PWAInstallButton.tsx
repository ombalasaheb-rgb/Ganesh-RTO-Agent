import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { Translations } from '../shared/i18n.ts';

interface PWAInstallButtonProps {
  t: Translations;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`mac-btn inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#648CFF] ${
          compact
            ? 'min-h-[38px] px-3 py-1.5 text-xs bg-[#C6A878] text-[#0B0D10] hover:bg-[#D5B98A]'
            : 'min-h-[44px] px-4 py-2.5 text-sm bg-[#C6A878] text-[#0B0D10] hover:bg-[#D5B98A]'
        }`}
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{isIOS ? t.installOnIOS : t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.installApp}
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#111827] p-6 shadow-2xl border border-[#C7CBD1]/16 text-[#F8FAFC]">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-[#F8FAFC]">{t.installApp}</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#C7CBD1] hover:bg-[#242830] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[#C7CBD1] list-decimal pl-5">
                <li>
                  Tap the <strong className="text-[#F8FAFC]">Share</strong> icon in Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#F8FAFC]">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-[#F8FAFC]">Add</strong> to open Viraj Online Services like a mobile app.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[#C7CBD1] list-decimal pl-5">
                <li>Open the browser menu (three dots at top-right).</li>
                <li>
                  Tap <strong className="text-[#F8FAFC]">Install app</strong> or{' '}
                  <strong className="text-[#F8FAFC]">Add to Home screen</strong>.
                </li>
                <li>The Viraj RTO icon will appear on your home screen for one-tap access.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mac-btn mt-5 w-full min-h-[44px] rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold hover:bg-[#7A9DFF] cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ text: string }> = ({ text }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-[#C6A878] px-4 py-2 text-xs font-bold text-[#0B0D10] shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{text}</span>
    </div>
  );
};
