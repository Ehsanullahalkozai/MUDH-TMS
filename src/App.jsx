import React, { useEffect, useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import { DEFAULT_LANG, LANG_DATA } from './i18n.js';
import { supabase } from './supabaseClient.js';
import mudhLogo from '../MUDH LOG.jpg';
import ieaLogo from '../EMART LOGO.jpg';

const LANGUAGES = [
  { code: 'ps', nativeLabel: 'پښتو' },
  { code: 'dr', nativeLabel: 'دری' },
  { code: 'en', nativeLabel: 'English' },
];

function useLiveDateAndTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Format strictly as DD/MM/YYYY (Day / Month / Year) in pure digits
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
      // fallback below
    }
    return '';
  };

  const shamsiDate = formatDDMMYYYY(currentTime, 'persian');
  const hijriDate = formatDDMMYYYY(currentTime, 'islamic-umalqura');
  const gregorianDate = formatDDMMYYYY(currentTime, 'gregory');

  return {
    shamsiDate,
    hijriDate,
    gregorianDate,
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
    <div className="pill-gold inline-flex items-center gap-1 rounded-full px-1 py-1" role="group" aria-label="Select language">
      {LANGUAGES.map(({ code, nativeLabel }, index) => (
        <React.Fragment key={code}>
          {index > 0 && <span className="px-1 text-[#C8A24A]" aria-hidden="true">|</span>}
          <button
            type="button"
            onClick={() => onChange(code)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
              currentLang === code
                ? 'bg-[#0F172A] text-white shadow-md'
                : 'bg-transparent text-[#1F2937] hover:bg-[#F1F5F9]'
            }`}
            aria-pressed={currentLang === code}
          >
            {nativeLabel}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

function HeaderBanner({ t }) {
  return (
    <header className="w-full px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="relative rounded-2xl border border-[#C8A24A]/40 bg-[#FAF6EE] p-4 shadow-sm sm:p-6">
          <div className="grid grid-cols-[68px_minmax(0,1fr)_68px] items-start gap-3 sm:grid-cols-[84px_minmax(0,1fr)_84px]">
            {/* Islamic Emirate Emblem - Styled cleanly without black background box */}
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#C8A24A]/50 bg-[#F4EDE0] p-1.5 shadow-inner sm:h-20 sm:w-20">
              <img
                src={ieaLogo}
                alt="Islamic Emirate of Afghanistan"
                className="h-full w-full rounded-full object-contain mix-blend-multiply contrast-125 brightness-110"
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

            {/* MUDH Logo */}
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#C8A24A]/50 bg-[#F4EDE0] p-1.5 shadow-inner sm:h-20 sm:w-20">
              <img
                src={mudhLogo}
                alt="MUDH Logo"
                className="h-full w-full rounded-full object-contain mix-blend-multiply"
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function TripleDates({ t, dates }) {
  const weekdayLocale = t.langCode === 'ps' ? 'ps-AF' : t.langCode === 'dr' ? 'fa-AF' : 'en-US';
  const weekdayName = new Intl.DateTimeFormat(weekdayLocale, { weekday: 'long' }).format(new Date());

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {/* Solar Hijri Card: Weekday + DD/MM/YYYY */}
        <div className="date-card flex min-h-[96px] flex-col items-center justify-center rounded-xl border border-[#C8A24A]/40 bg-white p-2 text-center shadow-sm sm:p-4">
          <span className="mb-1 text-xs font-bold text-[#C8A24A] sm:text-sm">{weekdayName}</span>
          <span dir="ltr" className="text-sm font-bold tracking-wide text-[#0F172A] sm:text-lg">
            {dates.shamsiDate}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#64748B] sm:text-xs">{t.shamsi}</span>
        </div>

        {/* Lunar Hijri Card: DD/MM/YYYY */}
        <div className="date-card flex min-h-[96px] flex-col items-center justify-center rounded-xl border border-[#C8A24A]/40 bg-white p-2 text-center shadow-sm sm:p-4">
          <span dir="ltr" className="text-sm font-bold tracking-wide text-[#0F172A] sm:text-lg">
            {dates.hijriDate}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#64748B] sm:text-xs">{t.hijri}</span>
        </div>

        {/* Gregorian Card: DD/MM/YYYY */}
        <div className="date-card flex min-h-[96px] flex-col items-center justify-center rounded-xl border border-[#C8A24A]/40 bg-white p-2 text-center shadow-sm sm:p-4">
          <span dir="ltr" className="text-sm font-bold tracking-wide text-[#0F172A] sm:text-lg">
            {dates.gregorianDate}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#64748B] sm:text-xs">{t.gregorian}</span>
        </div>
      </div>

      {/* Separate Live Digital Clock */}
      <div className="mx-auto max-w-xs rounded-xl border border-[#C8A24A]/50 bg-[#0F172A] px-6 py-2.5 text-center shadow-md">
        <span dir="ltr" className="font-mono text-xl font-bold tracking-widest text-[#FAF6EE]">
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
          <div className="mb-4 flex justify-center">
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
