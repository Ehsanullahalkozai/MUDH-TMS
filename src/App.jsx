import React, { useEffect, useState } from 'react';
import { Lock, Mail, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import { DEFAULT_LANG, LANG_DATA } from './i18n.js';
import { supabase } from './supabaseClient.js';
import mudhLogo from '../MUDH LOGO.jpg';
import ieaLogo from '../EMARAT LOGO.webp';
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
          } else {
            if (r > 235 && g > 235 && b > 235) {
              data[i + 3] = 0;
            }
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

      if (day && month && year) {
        return `${day}/${month}/${year}`;
      }
    } catch {
      // fallback
    }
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
    <div className="inline-flex flex-wrap items-center justify-center gap-3 py-1" role="group" aria-label="Select language">
      {LANGUAGES.map(({ code, nativeLabel }) => {
        const active = currentLang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            style={{
              clipPath: 'polygon(14% 0%, 86% 0%, 100% 50%, 86% 100%, 14% 100%, 0% 50%)',
            }}
            className={`px-6 py-2 text-sm font-bold tracking-wide transition-all duration-200 cursor-pointer ${
              active
                ? 'bg-gradient-to-r from-[#B8892E] via-[#D4AF37] to-[#B8892E] text-[#0F172A] shadow-md scale-105'
                : 'bg-[#FAF6EE] text-[#1E293B] hover:bg-[#EFE6D2]'
            }`}
            aria-pressed={active}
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
    <header className="w-full px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="relative rounded-2xl border border-[#C8A24A]/40 bg-[#FAF6EE] p-4 shadow-sm sm:p-6">
          <div className="grid grid-cols-[72px_minmax(0,1fr)_72px] items-start gap-2 sm:grid-cols-[92px_minmax(0,1fr)_92px]">
            <div className="flex h-16 w-16 items-center justify-center sm:h-22 sm:w-22">
              <TransparentLogo
                src={ieaLogo}
                alt="Islamic Emirate of Afghanistan"
                isDarkBgLogo={true}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="text-center">
              <p className="quranic text-2xl font-bold leading-tight text-[#C8A24A] sm:text-4xl lg:text-5xl">
                {t.bismillah}
              </p>
              <h1 className={`${t.isRtl ? 'nastaliq' : ''} mt-3 text-xl font-bold text-[#0F172A] sm:text-3xl lg:text-4xl`}>
                {t.emirate}
              </h1>
              <div className="pill-gold mx-auto mt-3 max-w-[520px] px-6 py-2.5">
                <h2 className={`${t.isRtl ? 'nastaliq' : ''} m-0 text-lg font-bold text-[#0F172A] sm:text-2xl`}>
                  {t.ministry}
                </h2>
              </div>
              <p className={`${t.isRtl ? 'nastaliq' : ''} mt-3 text-sm font-medium text-[#374151] sm:text-lg`}>
                {t.system}
              </p>
            </div>

            <div className="flex h-16 w-16 items-center justify-center sm:h-22 sm:w-22">
              <TransparentLogo
                src={mudhLogo}
                alt="MUDH Logo"
                isDarkBgLogo={false}
                className="h-full w-full object-contain"
              />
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
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="relative flex min-h-[86px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#C8A24A]/60 bg-gradient-to-b from-[#FFFDF7] to-[#F9F1DF] p-2.5 text-center shadow-sm sm:p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#B8892E] via-[#E5C158] to-[#B8892E]" />
          <span className="mb-1 text-xs font-extrabold tracking-wide text-[#9A6B16] sm:text-sm">
            {weekdayName}
          </span>
          <span
            dir="ltr"
            className="font-mono text-sm font-extrabold tracking-wider text-[#B45309] sm:text-xl"
          >
            {dates.shamsiDate}
          </span>
        </div>

        <div className="relative flex min-h-[86px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-emerald-600/35 bg-gradient-to-b from-[#F7FDFB] to-[#EBF7F2] p-2.5 text-center shadow-sm sm:p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-700 via-emerald-500 to-emerald-700" />
          <span
            dir="ltr"
            className="font-mono text-sm font-extrabold tracking-wider text-emerald-800 sm:text-xl"
          >
            {dates.hijriDate}
          </span>
        </div>

        <div className="relative flex min-h-[86px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-700/35 bg-gradient-to-b from-[#F7FBFF] to-[#EBF3FA] p-2.5 text-center shadow-sm sm:p-4">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-800 via-sky-500 to-sky-800" />
          <span
            dir="ltr"
            className="font-mono text-sm font-extrabold tracking-wider text-sky-900 sm:text-xl"
          >
            {dates.gregorianDate}
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-xs items-center justify-center gap-2.5 rounded-full border border-[#C8A24A]/70 bg-gradient-to-r from-[#FAF4E4] via-[#FFFDF8] to-[#FAF4E4] px-6 py-2.5 text-center shadow-sm">
        <Clock size={18} className="text-[#B8892E] shrink-0" />
        <span
          dir="ltr"
          className="font-mono text-lg font-extrabold tracking-widest text-[#8C6214] sm:text-xl"
        >
          {dates.timeString}
        </span>
      </div>
    </div>
  );
}

function SquareQRCode() {
  return (
    <div className="mx-auto mt-6 flex aspect-square w-full max-w-[220px] flex-col items-center justify-center rounded-2xl border border-[#C8A24A]/40 bg-white p-5 text-center shadow-sm">
      <div className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
        <QRCodeSVG value="https://pages.dev" size={160} level="H" />
      </div>
      <p dir="ltr" className="mt-3 text-sm font-bold tracking-wide text-[#0F172A]">mudhtms.pages.dev</p>
    </div>
  );
}

function OfficialFooter({ t }) {
  return (
    <footer className="mt-10 w-full border-t border-[#C8A24A]/30 bg-[#FAF6EE] px-4 py-6 text-center">
      <div className="mx-auto max-w-5xl space-y-2">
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
  const [email, setEmail] = useState(() => localStorage.getItem('mudh_saved_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const dates = useLiveDateAndTime();

  useEffect(() => {
    localStorage.setItem('mudh_lang', lang);
    document.documentElement.dir = t.dir;
    document.documentElement.lang = t.langCode;
  }, [lang, t.dir, t.langCode]);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (active) {
        setSession(currentSession);
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (active) setSession(currentSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      return;
    }

    const fetchProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      if (data) setProfile(data);
    };

    fetchProfile();
  }, [session]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthLoading(true);
    setError('');

    if (rememberMe) localStorage.setItem('mudh_saved_email', email);
    else localStorage.removeItem('mudh_saved_email');

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(t.login.error);
    setAuthLoading(false);
  };

  if (loading) {
    return (
      <div dir={t.dir} className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#C8A24A] border-t-transparent" />
          <p className="font-medium text-[#0F172A]">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (session) {
    return (
      <Dashboard
        user={session.user}
        profile={profile}
        onLogout={async () => {
          await supabase.auth.signOut();
          setSession(null);
          setProfile(null);
        }}
        lang={lang}
        setLang={setLang}
        t={t}
      />
    );
  }

  return (
    <div
      dir={t.dir}
      className="flex min-h-screen flex-col bg-[#FAF8F2]"
      style={{ fontFamily: t.isRtl ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', Tahoma, serif" : "'Plus Jakarta Sans', Tahoma, sans-serif" }}
    >
      <HeaderBanner t={t} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-4 py-6 sm:px-6 lg:px-8">
        <TripleDates t={t} dates={dates} />

        <div className="mt-8 w-full max-w-md">
          <div className="mb-5 flex justify-center">
            <LanguageSwitcher currentLang={lang} onChange={setLang} />
          </div>

          <div className="card-gold p-6 sm:p-8">
            <h2 className={`${t.isRtl ? 'nastaliq' : ''} mb-6 text-center text-xl font-bold text-[#0F172A] sm:text-2xl`}>
              {t.login.heading}
            </h2>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-center text-sm font-medium text-red-800" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5" noValidate>
              <div>
                <label htmlFor="email" className={`${t.isRtl ? 'nastaliq' : ''} mb-1.5 block text-sm font-medium text-[#374151]`}>
                  {t.login.emailLabel}
                </label>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t.login.emailPlaceholder}
                    className="input-box w-full pl-10 pr-4 text-left text-base"
                  />
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                </div>
              </div>

              <div>
                <label htmlFor="password" className={`${t.isRtl ? 'nastaliq' : ''} mb-1.5 block text-sm font-medium text-[#374151]`}>
                  {t.login.passLabel}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    dir="ltr"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t.login.passPlaceholder}
                    className="input-box w-full pl-10 pr-24 text-left text-base"
                  />
                  <Lock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="pill-gold absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap px-3 py-1 text-xs font-bold"
                  >
                    {showPassword ? t.login.hideBtn : t.login.showBtn}
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-start justify-between gap-3 text-sm sm:flex-row sm:items-center">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#374151]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#C8A24A]"
                  />
                  <span className={t.isRtl ? 'nastaliq' : ''}>{t.login.remember}</span>
                </label>
                <button
                  type="button"
                  onClick={() => alert(t.login.forgotAlert)}
                  className="whitespace-nowrap font-medium text-[#0F172A] underline hover:text-[#C8A24A]"
                >
                  {t.login.forgot}
                </button>
              </div>

              <button type="submit" disabled={authLoading} className="btn-navy w-full py-3 text-base font-bold">
                {authLoading ? t.login.submitting : t.login.submitBtn}
              </button>
            </form>
          </div>

          <SquareQRCode />
        </div>
      </main>

      <OfficialFooter t={t} />
    </div>
  );
}
