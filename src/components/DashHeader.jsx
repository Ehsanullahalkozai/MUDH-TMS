import React, { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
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
            if (brightness < 65) {
              data[i + 3] = 0;
            } else {
              data[i] = 28;
              data[i + 1] = 36;
              data[i + 2] = 52;
              data[i + 3] = Math.min(255, Math.round((brightness - 55) * 1.4));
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

export default function DashHeader({ labels, lang, setLang, userName, onLogout }) {
  return (
    <header className="w-full border-b border-[#C8A24A]/40 bg-[#FAF6EE] px-4 py-4 shadow-sm sm:px-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="grid grid-cols-[64px_minmax(0,1fr)_64px] items-center gap-2 sm:grid-cols-[84px_minmax(0,1fr)_84px]">
          <div className="flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
            <TransparentLogo
              src={ieaLogo}
              alt="Islamic Emirate of Afghanistan"
              isDarkBgLogo={true}
              className="h-full w-full object-contain"
            />
          </div>

          <div className="text-center">
            <p className="quranic text-xl font-bold text-[#C8A24A] sm:text-3xl">
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
            </p>
            <h1 className="mt-1 text-base font-bold text-[#0F172A] sm:text-2xl">
              {labels.emirate}
            </h1>
            <h2 className="mt-0.5 text-sm font-bold text-[#1E293B] sm:text-xl">
              {labels.ministry}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#475569] sm:text-sm">
              {labels.title}
            </p>
          </div>

          <div className="flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
            <TransparentLogo
              src={mudhLogo}
              alt="MUDH Logo"
              isDarkBgLogo={false}
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C8A24A]/30 pt-3">
          <div className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Select language">
            {LANG_OPTIONS.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang && setLang(item.code)}
                  style={{
                    clipPath: 'polygon(14% 0%, 86% 0%, 100% 50%, 86% 100%, 14% 100%, 0% 50%)',
                  }}
                  className={`cursor-pointer px-5 py-1.5 text-xs font-bold tracking-wide transition ${
                    active
                      ? 'bg-gradient-to-r from-[#B8892E] via-[#D4AF37] to-[#B8892E] text-[#0F172A] shadow-sm'
                      : 'bg-white text-[#1E293B] hover:bg-[#EFE6D2]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-[#0F172A] sm:text-sm">
              {userName}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-800"
            >
              <LogOut size={15} />
              <span>{labels.logout}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
