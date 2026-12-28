import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'card' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  className = '',
}) => {
  const { state, notify } = useStore();
  const isUr = state.settings.language === 'ur';
  const { isInstalled, canPromptNative, isIOS, isAndroid, isInstalling, promptInstall, dismiss } =
    usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  const handleInstallClick = async () => {
    if (canPromptNative) {
      const result = await promptInstall();
      if (result === 'accepted') {
        notify(
          isUr
            ? 'خرچہ پی کے انسٹالیشن کی درخواست قبول کر لی گئی۔'
            : 'KharchaPK installation accepted.'
        );
      } else if (result === 'dismissed') {
        notify(
          isUr
            ? 'آپ کسی بھی وقت ترتیبات سے ایپ انسٹال کر سکتے ہیں۔'
            : 'You can install KharchaPK anytime from Settings.'
        );
      } else {
        setShowInstructions(true);
      }
      return;
    }
    setShowInstructions(true);
  };

  const closeModal = () => {
    setShowInstructions(false);
    dismiss();
  };

  if (isInstalled) {
    if (variant !== 'card') return null;
    return (
      <div
        className={`flex items-center gap-3 p-3.5 rounded-xl bg-secondary-container/60 text-on-secondary-container ${className}`}
      >
        <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
        <div className="min-w-0">
          <div className="text-sm font-semibold">
            {isUr ? 'خرچہ پی کے ایپ انسٹال ہے' : 'KharchaPK is installed'}
          </div>
          <div className="text-xs opacity-85">
            {isUr
              ? 'آپ ایپ کو فل اسکرین اسٹینڈ الون موڈ میں استعمال کر رہے ہیں۔'
              : 'Running in standalone app mode on this device.'}
          </div>
        </div>
      </div>
    );
  }

  const label = isInstalling
    ? isUr
      ? 'انسٹال ہو رہا ہے...'
      : 'Opening prompt...'
    : isUr
      ? 'خرچہ پی کے انسٹال کریں'
      : 'Install KharchaPK';

  const modalContent = showInstructions
    ? createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-surface-lowest border border-outline-variant p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
            dir={isUr ? 'rtl' : 'ltr'}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/icon.svg"
                  alt="KharchaPK logo"
                  className="w-10 h-10 rounded-xl shrink-0 shadow-sm object-cover"
                />
                <div className="min-w-0">
                  <h3
                    id="pwa-install-title"
                    className="font-display text-base font-bold text-on-surface leading-tight"
                  >
                    {isUr ? 'خرچہ پی کے ایپ انسٹال کریں' : 'Install KharchaPK App'}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {isUr ? 'بغیر براؤزر بار کے تیز اور محفوظ استعمال' : 'Standalone full-screen experience'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={isUr ? 'بند کریں' : 'Close'}
                className="w-8 h-8 rounded-lg bg-surface-low flex items-center justify-center text-on-surface-variant shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-on-surface">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        سفاری براؤزر میں نیچے <strong>شیئر (Share)</strong> آئیکن پر ٹیپ کریں۔
                      </>
                    ) : (
                      <>
                        Tap the <strong>Share</strong> icon in Safari{' '}
                        <Share className="inline w-3.5 h-3.5 text-primary align-text-bottom" />.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        نیچے اسکرول کر کے <strong>Add to Home Screen</strong> منتخب کریں۔
                      </>
                    ) : (
                      <>
                        Scroll down and choose <strong>Add to Home Screen</strong>.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        اوپر دائیں طرف <strong>Add</strong> دبائیں اور ہوم اسکرین سے کھولیں۔
                      </>
                    ) : (
                      <>
                        Tap <strong>Add</strong> to place KharchaPK on your Home Screen.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-on-surface">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        کروم مینو (⋮) کھولیں۔
                      </>
                    ) : (
                      <>
                        Open the <strong>Chrome menu</strong>{' '}
                        <MoreVertical className="inline w-3.5 h-3.5 text-primary align-text-bottom" />{' '}
                        in the top corner.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        <strong>Install app</strong> یا <strong>Add to Home screen</strong> منتخب کریں۔
                      </>
                    ) : (
                      <>
                        Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span className="leading-snug">
                    {isUr ? (
                      <>
                        <strong>Install</strong> کی تصدیق کریں تاکہ خرچہ پی کے ایپ کی طرح کھلے۔
                      </>
                    ) : (
                      <>
                        Confirm <strong>Install</strong> to launch KharchaPK without browser bars.
                      </>
                    )}
                  </span>
                </li>
              </ol>
            )}

            {!isAndroid && !isIOS && (
              <p className="text-xs text-on-surface-variant bg-surface-low rounded-xl p-2.5">
                {isUr
                  ? 'ڈیسک ٹاپ کروم یا ایج میں ایڈریس بار کے اندر انسٹال آئیکن پر کلک کریں۔'
                  : 'On desktop Chrome or Edge, click the install icon inside the address bar.'}
              </p>
            )}

            <button
              type="button"
              onClick={closeModal}
              className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              {isUr ? 'سمجھ گیا' : 'Got it'}
            </button>
          </div>
        </div>,
        document.body
      )
    : null;

  if (variant === 'card') {
    return (
      <>
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${className}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-on-surface">
                {isUr ? 'اینڈرائیڈ اور آئی فون پر انسٹال کریں' : 'Install on Android & iPhone'}
              </div>
              <div className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                {canPromptNative
                  ? isUr
                    ? 'ایپ کی طرح فل اسکرین استعمال اور آف لائن سپورٹ کے لیے ہوم اسکرین پر انسٹال کریں۔'
                    : 'Install directly to your Home Screen for full-screen app mode and offline shell access.'
                  : isIOS
                    ? isUr
                      ? 'سفاری میں Share ← Add to Home Screen دبائیں۔'
                      : 'In Safari, tap Share → Add to Home Screen.'
                    : isUr
                      ? 'کروم مینو (⋮) ← Install app یا Add to Home screen۔'
                      : 'Chrome menu (⋮) → Install app or Add to Home screen.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={isInstalling}
            onClick={handleInstallClick}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            {label}
          </button>
        </div>
        {modalContent}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={isInstalling}
        onClick={handleInstallClick}
        className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-secondary-container text-on-secondary-container hover:bg-primary hover:text-on-primary text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
      {modalContent}
    </>
  );
};
