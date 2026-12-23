import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import { DEFAULT_LANG, LANG_DATA } from './i18n.js';
import { supabase } from './supabaseClient.js';
import LoginCard from './components/LoginCard.jsx';
import PasswordResetModal from './components/PasswordResetModal.jsx';
import { DEFAULT_AVATAR_URL } from './utils/ministryHierarchy.js';
import { getLocalProfileCache, setLocalProfileCache } from './components/ProfileLockSettingsModal.jsx';

const LANGUAGES = [
  { code: 'ps', nativeLabel: 'پښتو' },
  { code: 'dr', nativeLabel: 'دری' },
  { code: 'en', nativeLabel: 'English' },
];

const WEEKDAYS = {
  ps: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'],
  dr: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

function useLiveDateAndTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDDMMYYYY = (date, calendar) => {
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-' + calendar, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);

      const day = (parts.find((p) => p.type === 'day')?.value || '').replace(/\D/g, '').padStart(2, '0');
      const month = (parts.find((p) => p.type === 'month')?.value || '').replace(/\D/g, '').padStart(2, '0');
      const year = (parts.find((p) => p.type === 'year')?.value || '').replace(/\D/g, '');

      if (day && month && year) return `${day}/${month}/${year}`;
    } catch {}
    return '';
  };

  return {
    dayIndex: currentTime.getDay(),
    shamsiDate: formatDDMMYYYY(currentTime, 'persian'),
    hijriDate: formatDDMMYYYY(currentTime, 'islamic-umalqura'),
    gregorianDate: formatDDMMYYYY(currentTime, 'gregory'),
    timeString: new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(currentTime),
  };
}

function LanguageSwitcher({ currentLang, onChange }) {
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-3 py-1">
      {LANGUAGES.map(({ code, nativeLabel }) => {
        const active = currentLang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            style={{ clipPath: 'polygon(14% 0%, 86% 0%, 100% 50%, 86% 100%, 14% 100%, 0% 50%)' }}
            className={`px-6 py-2 text-sm font-bold transition-all cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#B8892E] via-[#D4AF37] to-[#B8892E] text-[#0F172A] shadow-md scale-105'
                : 'bg-[#FAF6EE] text-[#1E293B] hover:bg-[#EFE6D2]'
            }`}
          >
            {nativeLabel}
          </button>
        );
      })}
    </div>
  );
}

function HeaderBanner({ t }) {
  return (
    <header className="w-full px-4 py-4 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-2xl border border-[#C8A24A]/40 bg-[#FAF6EE] px-5 py-5 shadow-sm sm:px-10 sm:py-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#C8A24A]/40 bg-white p-2 shadow-sm sm:h-24 sm:w-24">
              <img src="/EMARAT%20LOGO.webp" alt="Islamic Emirate emblem" className="h-full w-full object-contain" />
            </div>

            <div className="flex-1 text-center">
              <p className="quranic text-2xl font-bold leading-tight text-[#C8A24A] sm:text-4xl lg:text-5xl">
                {t.bismillah}
              </p>
              <h1 className={`${t.isRtl ? 'nastaliq' : ''} mt-3 text-xl font-bold text-[#0F172A] sm:text-3xl lg:text-4xl`}>
                {t.emirate}
              </h1>
              <div className="pill-gold mx-auto mt-3 max-w-[560px] px-8 py-2.5">
                <h2 className={`${t.isRtl ? 'nastaliq' : ''} m-0 text-lg font-bold text-[#0F172A] sm:text-2xl`}>
                  {t.ministry}
                </h2>
              </div>
              <p className={`${t.isRtl ? 'nastaliq' : ''} mt-3 text-sm font-medium text-[#374151] sm:text-lg`}>
                {t.system}
              </p>
            </div>

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#C8A24A]/40 bg-white p-2 shadow-sm sm:h-24 sm:w-24">
              <img src="/MUDH%20LOGO.jpg" alt="MUDH" className="h-full w-full object-contain" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
function TripleDates({ t, dates }) {
  const weekdayList = WEEKDAYS[t.langCode] || WEEKDAYS.ps;
  const weekdayName = weekdayList[dates.dayIndex] || '';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5">
        <div className="relative flex min-h-[88px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#C8A24A]/60 bg-gradient-to-b from-[#FFFDF7] to-[#F9F1DF] p-4 text-center shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#B8892E] via-[#E5C158] to-[#B8892E]" />
          <span className="mb-1 text-xs font-extrabold text-[#9A6B16] sm:text-sm">{weekdayName}</span>
          <span dir="ltr" className="font-mono text-base font-extrabold tracking-wider text-[#B45309] sm:text-xl">
            {dates.shamsiDate}
          </span>
        </div>

        <div className="relative flex min-h-[88px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-emerald-600/35 bg-gradient-to-b from-[#F7FDFB] to-[#EBF7F2] p-4 text-center shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-700 via-emerald-500 to-emerald-700" />
          <span dir="ltr" className="font-mono text-base font-extrabold tracking-wider text-emerald-800 sm:text-xl">
            {dates.hijriDate}
          </span>
        </div>

        <div className="relative flex min-h-[88px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-700/35 bg-gradient-to-b from-[#F7FBFF] to-[#EBF3FA] p-4 text-center shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-800 via-sky-500 to-sky-800" />
          <span dir="ltr" className="font-mono text-base font-extrabold tracking-wider text-sky-900 sm:text-xl">
            {dates.gregorianDate}
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-xs items-center justify-center gap-2.5 rounded-full border border-[#C8A24A]/70 bg-gradient-to-r from-[#FAF4E4] via-[#FFFDF8] to-[#FAF4E4] px-6 py-2.5 text-center shadow-sm">
        <Clock size={18} className="shrink-0 text-[#B8892E]" />
        <span dir="ltr" className="font-mono text-lg font-extrabold tracking-widest text-[#8C6214] sm:text-xl">
          {dates.timeString}
        </span>
      </div>
    </div>
  );
}

function OfficialFooter({ t }) {
  return (
    <footer className="mt-10 w-full border-t border-[#C8A24A]/30 bg-[#FAF6EE] px-4 py-6 text-center">
      <div className="mx-auto max-w-6xl space-y-2">
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-sm font-bold text-[#0F172A] sm:text-base`}>
          {t.langCode === 'ps' ? t.footer.author_ps : t.langCode === 'dr' ? t.footer.author_dr : t.footer.author_en}
        </p>
        <div className="mx-auto my-2 h-0.5 w-24 bg-[#C8A24A]/40" />
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-xs font-medium text-[#475569] sm:text-sm`}>
          {t.langCode === 'ps' ? t.footer.address_ps : t.langCode === 'dr' ? t.footer.address_dr : t.footer.address_en}
        </p>
        <p className="text-xs font-semibold text-[#C8A24A]">
          <a href="mailto:mudh@gov.af" className="hover:underline">mudh@gov.af</a>
        </p>
      </div>
    </footer>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('mudh_lang') || DEFAULT_LANG);
  const t = LANG_DATA[lang] || LANG_DATA[DEFAULT_LANG];
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetModalEmail, setResetModalEmail] = useState('');
  const dates = useLiveDateAndTime();

  useEffect(() => {
    localStorage.setItem('mudh_lang', lang);
    document.documentElement.dir = t.dir;
    document.documentElement.lang = t.langCode;
  }, [lang, t.dir, t.langCode]);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data: { session: s } = {} } = {}) => {
        if (active) {
          setSession(s || null);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Supabase auth getSession error:', err);
        if (active) setLoading(false);
      });
    const { data: { subscription } = {} } = supabase.auth.onAuthStateChange((_e, s) => {
      if (active) setSession(s);
    }) || {};
    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); return; }
    const userId = session.user.id;
    const meta = session.user.user_metadata || {};
    const cached = getLocalProfileCache(userId) || {};

    // Hydrate immediately from cache + auth metadata for zero-flicker persistence
    const initialMerged = {
      id: userId,
      email: session.user.email,
      ...meta,
      ...cached,
      avatar_url: cached.avatar_url || meta.avatar_url || DEFAULT_AVATAR_URL,
    };
    setProfile((prev) => ({ ...(prev || {}), ...initialMerged }));

    supabase.from('profiles').select('*').eq('id', userId).single().then(({ data }) => {
      if (data) {
        const dbTime = data.updated_at ? Date.parse(data.updated_at) || 0 : 0;
        const cacheTime = cached.updated_at ? Date.parse(cached.updated_at) || 0 : 0;
        const preferCache = cacheTime > dbTime;

        const merged = {
          ...data,
          ...(preferCache ? cached : {}),
          avatar_url:
            (preferCache ? cached.avatar_url : data.avatar_url) ||
            cached.avatar_url ||
            meta.avatar_url ||
            DEFAULT_AVATAR_URL,
          father_name:
            (preferCache ? cached.father_name : data.father_name) ??
            cached.father_name ??
            meta.father_name ??
            null,
          full_name:
            (preferCache ? cached.full_name : data.full_name) ||
            cached.full_name ||
            meta.full_name ||
            data.full_name,
          full_name_en:
            (preferCache ? cached.full_name_en : data.full_name_en) ||
            cached.full_name_en ||
            meta.full_name_en ||
            data.full_name_en,
        };
        setProfile(merged);
      }
    }).catch(() => {});
  }, [session]);

  if (loading) {
    return (
      <div dir={t.dir} className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#C8A24A] border-t-transparent" />
      </div>
    );
  }

  if (session) {
    return (
      <Dashboard
        user={session.user}
        profile={profile}
        onProfileUpdated={(patch) => {
          setLocalProfileCache(session.user.id, patch);
          setProfile((prev) => ({ ...(prev || {}), ...patch }));
        }}
        onLogout={async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); }}
        lang={lang}
        setLang={setLang}
        t={t}
      />
    );
  }

  return (
    <div dir={t.dir} className="flex min-h-screen flex-col bg-[#FAF8F2]">
      <HeaderBanner t={t} />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center px-4 py-6 sm:px-8">
        <TripleDates t={t} dates={dates} />

        <div className="mt-8 grid w-full max-w-4xl grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_240px]">
          <div>
            <div className="mb-4 flex justify-center">
              <LanguageSwitcher currentLang={lang} onChange={setLang} />
            </div>

            <LoginCard
              lang={lang}
              t={t}
              onLoginSuccess={(s) => setSession(s)}
              onOpenPasswordReset={(prefill) => {
                setResetModalEmail(prefill || '');
                setShowResetModal(true);
              }}
            />
          </div>

          <div className="mx-auto flex aspect-square w-full max-w-[230px] flex-col items-center justify-center rounded-2xl border border-[#C8A24A]/40 bg-white p-5 text-center shadow-sm">
            <div className="rounded-xl border border-slate-200 bg-white p-2">
              <QRCodeSVG value="https://pages.dev" size={150} level="H" />
            </div>
            <p dir="ltr" className="mt-3 text-sm font-bold text-[#0F172A]">mudhtms.pages.dev</p>
          </div>
        </div>
      </main>

      {showResetModal && (
        <PasswordResetModal
          onClose={() => setShowResetModal(false)}
          userEmail={resetModalEmail}
          lang={lang}
        />
      )}

      <OfficialFooter t={t} />
    </div>
  );
}
