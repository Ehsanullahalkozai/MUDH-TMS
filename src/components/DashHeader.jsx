import React, { useEffect, useState } from 'react';
import { LogOut, Crown } from 'lucide-react';
import mudhLogo from '../../MUDH LOG.jpg';
import ieaLogo from '../../EMART LOGO.jpg';

const LANG_OPTIONS = [
  { code: 'ps', label: 'پښتو' },
  { code: 'dr', label: 'دری' },
  { code: 'en', label: 'English' },
];

function TransparentLogo({ src, alt, className = '', isDarkBgLogo = false }) {
  const [cleanSrc, setCleanSrc] = useState(src);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          if (isDarkBgLogo) {
            const brightness = (r + g + b) / 3;
            if (brightness < 60) {
              data[i + 3] = 0;
            } else {
              data[i] = 255;
              data[i + 1] = 255;
              data[i + 2] = 255;
              data[i + 3] = Math.min(255, Math.round((brightness - 50) * 1.45));
            }
          } else if (r > 235 && g > 235 && b > 235) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        setCleanSrc(canvas.toDataURL('image/png'));
      } catch {
        setCleanSrc(src);
      }
    };
    img.src = src;
  }, [src, isDarkBgLogo]);

  return <img src={cleanSrc} alt={alt} className={className} />;
}

export default function DashHeader({ labels, lang, setLang, userName, isSuperAdmin, onLogout }) {
  return (
    <header className="w-full border-b border-[#C8A24A]/50 bg-gradient-to-b from-[#FCF9F2] to-[#F5EFE0] px-3 py-4 shadow-md sm:px-6">
      <div className="mx-auto max-w-7xl space-y-3.5">
        <div className="grid grid-cols-[68px_minmax(0,1fr)_68px] items-center gap-2 sm:grid-cols-[90px_minmax(0,1fr)_90px]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#0F172A] p-2 shadow-[0_8px_18px_rgba(15,23,42,0.28),inset_0_1px_1px_rgba(255,255,255,0.25)] ring-2 ring-[#C8A24A]/70 transition-transform duration-200 hover:scale-105 sm:h-20 sm:w-20">
            <TransparentLogo
              src={ieaLogo}
              alt="Islamic Emirate of Afghanistan"
              isDarkBgLogo={true}
              className="h-full w-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
            />
          </div>

          <div className="text-center">
            <p className="quranic text-xl font-bold text-[#B8892E] drop-shadow-sm sm:text-3xl">
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
            </p>
            <h1 className="mt-1 text-base font-extrabold text-[#0F172A] sm:text-2xl">
              {labels.emirate}
            </h1>
            <h2 className="mt-0.5 text-sm font-bold text-[#1E293B] sm:text-xl">
              {labels.ministry}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#64748B] sm:text-sm">
              {labels.title} — <span dir="ltr" className="font-mono font-bold text-[#B8892E]">MUDH-TMS</span>
            </p>
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-[#EFE6D2] p-1.5 shadow-[0_8px_18px_rgba(184,137,46,0.28),inset_0_1px_2px_rgba(255,255,255,0.9)] ring-2 ring-[#C8A24A]/70 transition-transform duration-200 hover:scale-105 sm:h-20 sm:w-20">
            <TransparentLogo
              src={mudhLogo}
              alt="MUDH Logo"
              isDarkBgLogo={false}
              className="h-full w-full object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.18)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#C8A24A]/35 pt-3">
          <div className="inline-flex items-center gap-2" role="group" aria-label="Select language">
            {LANG_OPTIONS.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang && setLang(item.code)}
                  style={{
                    clipPath: 'polygon(13% 0%, 87% 0%, 100% 50%, 87% 100%, 13% 100%, 0% 50%)',
                  }}
                  className={`cursor-pointer px-5 py-1.5 text-xs font-extrabold tracking-wide transition-all duration-150 ${
                    active
                      ? 'translate-y-[-1px] bg-gradient-to-b from-[#E5C158] via-[#C8A24A] to-[#9A6B16] text-[#0F172A] shadow-[0_4px_0_#78520D,0_6px_12px_rgba(0,0,0,0.2)]'
                      : 'bg-gradient-to-b from-white to-[#EAE2D0] text-[#1E293B] shadow-[0_3px_0_#C8A24A,0_4px_8px_rgba(0,0,0,0.1)] hover:brightness-105 active:translate-y-[1px]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A]/50 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-sm">
              {isSuperAdmin && <Crown size={14} className="shrink-0 text-[#C8A24A]" />}
              <span className="max-w-[160px] truncate sm:max-w-[240px]">{userName}</span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title={labels.logout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-b from-red-600 to-red-800 px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_#7F1D1D,0_4px_10px_rgba(185,28,28,0.25)] transition hover:brightness-110 active:translate-y-[1px]"
            >
              <LogOut size={14} />
              <span>{labels.logout}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
