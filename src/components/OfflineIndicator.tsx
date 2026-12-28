import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const OfflineIndicator: React.FC = () => {
  const { state } = useStore();
  const isUr = state.settings.language === 'ur';
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [showBackOnline, setShowBackOnline] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const handleOffline = () => {
      setIsOnline(false);
      setShowBackOnline(false);
      if (timer) window.clearTimeout(timer);
    };
    const handleOnline = () => {
      setIsOnline(true);
      setShowBackOnline(true);
      timer = window.setTimeout(() => setShowBackOnline(false), 2500);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (isOnline && !showBackOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`px-3 py-1.5 text-center text-xs font-medium flex items-center justify-center gap-1.5 ${
        isOnline
          ? 'bg-secondary-container text-on-secondary-container'
          : 'bg-on-surface text-surface'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="w-3.5 h-3.5 shrink-0" />
          <span>{isUr ? 'انٹرنیٹ دوبارہ منسلک ہو گیا' : 'Back online'}</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isUr
              ? 'آف لائن موڈ — محفوظ شدہ کھاتہ دستیاب ہے'
              : 'Offline mode — saved local data remains available'}
          </span>
        </>
      )}
    </div>
  );
};
