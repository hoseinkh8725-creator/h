import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'sidebar';
  onNotify?: (message: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'card',
  onNotify,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) onNotify?.('برنامه در حال نصب روی دستگاه شما است.');
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-light-primary-container/70 dark:bg-dark-primary-container/50 text-light-on-primary-container dark:text-dark-on-primary-container text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>نصب روی گوشی / دسکتاپ</span>
        </button>
      ) : (
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="flex flex-col min-w-0">
              <h2 className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                نصب نسخه اندروید و آفلاین (PWA)
              </h2>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                افزودن به صفحه اصلی گوشی بدون نیاز به اینترنت
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>نصب</span>
          </button>
        </section>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-label="راهنمای نصب برنامه"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-3xl p-5 flex flex-col gap-3 sheet-enter"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-light-on-surface dark:text-dark-on-surface">
                {isIOS ? 'نصب روی آیفون و آیپد' : 'نصب روی گوشی اندروید'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن"
                className="w-8 h-8 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-[14px] leading-7 text-light-on-surface-variant dark:text-dark-on-surface-variant list-decimal pr-5 space-y-1">
                <li>
                  در مرورگر Safari دکمه <strong>Share</strong> (اشتراک‌گذاری) را بزنید.
                </li>
                <li>
                  گزینه <strong>Add to Home Screen</strong> را انتخاب کنید.
                </li>
                <li>
                  روی <strong>Add</strong> بزنید تا برنامه با آیکون خودش اضافه شود.
                </li>
              </ol>
            ) : (
              <ol className="text-[14px] leading-7 text-light-on-surface-variant dark:text-dark-on-surface-variant list-decimal pr-5 space-y-1">
                <li>
                  آدرس این برنامه را در مرورگر <strong>Chrome</strong> گوشی اندروید باز کنید.
                </li>
                <li>
                  منوی سه‌نقطه بالای مرورگر را بزنید و گزینه{' '}
                  <strong>Install app</strong> یا <strong>Add to Home screen</strong> را انتخاب کنید.
                </li>
                <li>
                  برنامه به‌صورت تمام‌صفحه و کاملاً <strong>آفلاین</strong> روی گوشی نصب می‌شود.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-1 w-full py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};
