import React, { useEffect, useState } from 'react';
import { EyeOff, ShieldCheck } from 'lucide-react';

const SHIELD_TEXT = {
  ps: {
    title: 'د امنیتي محافظت پوښ فعال دی',
    desc: 'ستاسو د اسنادو او معلوماتو د ساتنې لپاره صفحه په لنډمهاله توګه پټه (Blur) شوه.',
    resume: 'صفحې ته بېرته راګرځېدل',
  },
  dr: {
    title: 'پوشش محافظتی نشست فعال است',
    desc: 'برای محافظت از اسناد و معلومات، صفحه به‌طور موقت محو (Blur) گردید.',
    resume: 'بازگشت به صفحه',
  },
  en: {
    title: 'Zero-Trust Session Blur Shield Active',
    desc: 'Screen blurred automatically while window focus moved away to prevent shoulder-surfing or capture.',
    resume: 'Resume Session',
  },
};

export function GlobalBlurShield({ enabled = true, suspendBlur = false, lang = 'ps' }) {
  const [blurred, setBlurred] = useState(false);
  const t = SHIELD_TEXT[lang] || SHIELD_TEXT.ps;
  const isRtl = lang !== 'en';

  useEffect(() => {
    if (!enabled) {
      setBlurred(false);
      return;
    }

    const handleVisibility = () => {
      if (suspendBlur) return;
      if (document.hidden) {
        setBlurred(true);
      }
    };

    const handleBlur = () => {
      if (suspendBlur) return;
      setBlurred(true);
    };

    const handleKeyDown = (e) => {
      // Trigger protective blur on PrintScreen or common screenshot/print hotkeys
      const key = (e.key || '').toLowerCase();
      if (
        e.key === 'PrintScreen' ||
        ((e.ctrlKey || e.metaKey) && (key === 'p' || (e.shiftKey && key === 's')))
      ) {
        if (e.key !== 'PrintScreen') {
          e.preventDefault();
        }
        setBlurred(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, suspendBlur]);

  if (!enabled || !blurred || suspendBlur) return null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={() => setBlurred(false)}
      className="fixed inset-0 z-[130] flex flex-col items-center justify-center bg-[#061428]/90 p-6 text-center text-white backdrop-blur-2xl"
    >
      <div className="max-w-md rounded-3xl border-2 border-[#C8A24A] bg-[#0B2344]/95 p-7 shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E5C158] bg-[#E5C158]/15 text-[#E5C158]">
          <EyeOff size={32} />
        </div>
        <h2 className="text-base font-extrabold text-white sm:text-lg">{t.title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-sky-200">{t.desc}</p>
        <button
          type="button"
          onClick={() => setBlurred(false)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E5C158] px-5 py-2.5 text-xs font-extrabold text-[#082C56] shadow hover:brightness-105"
        >
          <ShieldCheck size={16} />
          <span>{t.resume}</span>
        </button>
      </div>
    </div>
  );
}

export function AntiCaptureZone({ children, enabled = true }) {
  if (!enabled) return <>{children}</>;

  const isEditable = (target) => {
    const tag = (target?.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select';
  };

  return (
    <div
      className="select-none"
      onContextMenu={(e) => {
        if (!isEditable(e.target)) {
          e.preventDefault();
        }
      }}
      onCopy={(e) => {
        if (!isEditable(e.target)) {
          e.preventDefault();
        }
      }}
      onCut={(e) => {
        if (!isEditable(e.target)) {
          e.preventDefault();
        }
      }}
    >
      {children}
    </div>
  );
}
