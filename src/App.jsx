import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient.js';
import { Mail, Lock, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import { LANG_DATA, DEFAULT_LANG, LANGUAGES } from './i18n.js';
import mudhLogo from '../MUDH LOG.jpg';
import ieaLogo from '../EMART LOGO.jpg';

// ===== TRIPLE LIVE DATES - PURE NUMBERS ONLY (NO SUFFIXES, NO "B") =====
function useTripleDate() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/\./g, '/');

  // Pure numeric Hijri Lunar date without any stray "B" or suffix
  const hijriDate = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/[^\d/]/g, '');

  const gregorianDate = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/\./g, '/');

  const timeString = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  const dayIndex = currentTime.getDay();
  const dayNamesPashto = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
  const dayNamesDari = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
  const dayNamesEnglish = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return {
    shamsiDate,
    hijriDate,
    gregorianDate,
    timeString,
    dayIndex,
    dayNamesPashto,
    dayNamesDari,
    dayNamesEnglish
  };
}

// ===== LANGUAGE SWITCHER COMPONENT =====
function LanguageSwitcher({ currentLang, onChange, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-1 pill-gold px-1 py-1 rounded-full ${className}`} role="group" aria-label="Select language">
      {LANGUAGES.map(({ code, nativeLabel }, idx) => (
        <React.Fragment key={code}>
          {idx > 0 && <span className="text-[#C8A24A] px-1" aria-hidden="true">|</span>}
          <button
            type="button"
            onClick={() => onChange(code)}
            className={`px-4 py-1.5 rounded-full font-semibold text-sm transition-all duration-200 ${
              currentLang === code
                ? 'bg-[#0F172A] text-white shadow-md'
                : 'text-[#1F2937] bg-transparent hover:bg-[#F1F5F9]'
            }`}
            aria-pressed={currentLang === code}
            aria-label={nativeLabel}
          >
            {nativeLabel}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}

// ===== HEADER BANNER: CREAM BG + TOP-LEFT & TOP-RIGHT CORNER LOGOS =====
function HeaderBanner({ dir, t }) {
  return (
    <header className="w-full py-4 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-[#FAF6EE] rounded-2xl border border-[#C8A24A]/40 p-4 sm:p-6 shadow-sm">
          {/* Top Row: Left Logo, Center Bismillah, Right Logo */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FAF6EE] border border-[#C8A24A]/30 p-1 flex items-center justify-center overflow-hidden shrink-0">
              <img src={ieaLogo} alt="Islamic Emirate of Afghanistan" className="w-full h-full object-contain rounded-xl mix-blend-multiply" />
            </div>

            <p className="quranic text-2xl sm:text-4xl lg:text-5xl font-bold text-[#C8A24A] text-center leading-tight flex-1">
              {t.bismillah}
            </p>

            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FAF6EE] border border-[#C8A24A]/30 p-1 flex items-center justify-center overflow-hidden shrink-0">
              <img src={mudhLogo} alt="MUDH Logo" className="w-full h-full object-contain rounded-xl mix-blend-multiply" />
            </div>
          </div>

          {/* Official Ministry & System Titles */}
          <div className="text-center space-y-3">
            <h1 className={`${dir === 'rtl' ? 'nastaliq' : ''} text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F172A]`}>
              {t.emirate}
            </h1>
            <div className="pill-gold max-w-[520px] mx-auto px-6 py-2.5">
              <h2 className={`${dir === 'rtl' ? 'nastaliq' : ''} text-xl sm:text-2xl font-bold m-0 text-[#0F172A]`}>
                {t.ministry}
              </h2>
            </div>
            <p className={`${dir === 'rtl' ? 'nastaliq' : ''} text-base sm:text-lg font-medium text-[#374151]`}>
              {t.system}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

// ===== TRIPLE LIVE DATES (3 Cards in One Row + Separate Digital Clock Card) =====
function TripleDates({ t, dates }) {
  const { shamsiDate, hijriDate, gregorianDate, timeString, dayIndex, dayNamesPashto, dayNamesDari, dayNamesEnglish } = dates;
  const langCode = t.langCode;
  const dayName = langCode === 'ps' ? dayNamesPashto[dayIndex] : langCode === 'dr' ? dayNamesDari[dayIndex] : dayNamesEnglish[dayIndex];

  return (
    <div className="space-y-4 w-full max-w-4xl mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Solar Hijri Card WITH localized weekday */}
        <div className="date-card flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-[#C8A24A]/40 shadow-sm text-center">
          <span className="text-sm font-bold text-[#C8A24A] mb-1">{dayName}</span>
          <span dir="ltr" className="text-lg font-bold text-[#0F172A] tracking-wide">{shamsiDate}</span>
          <span className="text-xs font-medium text-[#64748B] mt-1">{t.shamsi}</span>
        </div>

        {/* Lunar Hijri Card - Pure Numbers Only (No "B") */}
        <div className="date-card flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-[#C8A24A]/40 shadow-sm text-center">
          <span dir="ltr" className="text-lg font-bold text-[#0F172A] tracking-wide">{hijriDate}</span>
          <span className="text-xs font-medium text-[#64748B] mt-1">{t.hijri}</span>
        </div>

        {/* Gregorian Card */}
        <div className="date-card flex flex-col items-center justify-center p-4 rounded-xl bg-white border border-[#C8A24A]/40 shadow-sm text-center">
          <span dir="ltr" className="text-lg font-bold text-[#0F172A] tracking-wide">{gregorianDate}</span>
          <span className="text-xs font-medium text-[#64748B] mt-1">{t.gregorian}</span>
        </div>
      </div>

      {/* Separate Live Digital Clock Card */}
      <div className="max-w-xs mx-auto bg-[#0F172A] text-white rounded-xl py-2.5 px-6 text-center shadow-md border border-[#C8A24A]/50">
        <span dir="ltr" className="text-xl font-bold tracking-widest font-mono text-[#FAF6EE]">{timeString}</span>
      </div>
    </div>
  );
}
// ===== SQUARE QR CODE CARD (Centered Symmetrically Below Login Card) =====
function SquareQRCode() {
  return (
    <div className="mt-6 p-6 rounded-2xl bg-white border border-[#C8A24A]/40 shadow-sm flex flex-col items-center justify-center text-center">
      <div className="p-3 bg-white rounded-xl border border-slate-200 inline-flex items-center justify-center">
        <QRCodeSVG value="https://pages.dev" size={160} level="H" />
      </div>
      <p dir="ltr" className="mt-3 text-sm font-bold text-[#0F172A] tracking-wide">
        mudhtms.pages.dev
      </p>
    </div>
  );
}

// ===== CLEAN OFFICIAL FOOTER (No Server Status Line) =====
function OfficialFooter({ t }) {
  return (
    <footer className="w-full bg-[#FAF6EE] border-t border-[#C8A24A]/30 py-6 px-4 mt-10 text-center">
      <div className="max-w-5xl mx-auto space-y-2">
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-sm sm:text-base font-bold text-[#0F172A]`}>
          {t.langCode === 'ps' ? t.footer.author_ps : t.langCode === 'dr' ? t.footer.author_dr : t.footer.author_en}
        </p>
        <div className="w-24 h-0.5 bg-[#C8A24A]/40 mx-auto my-2" />
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-xs sm:text-sm font-medium text-[#475569]`}>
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
  const t = LANG_DATA[lang];
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState(() => localStorage.getItem('mudh_saved_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const dates = useTripleDate();

  useEffect(() => {
    localStorage.setItem('mudh_lang', lang);
    document.documentElement.dir = t.dir;
    document.documentElement.lang = t.langCode;
  }, [lang, t.dir, t.langCode]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      fetchProfile();
    } else {
      setProfile(null);
    }
  }, [session]);

  const fetchProfile = async () => {
    if (!session?.user) return;
    const { data } = await supabase
      .from('profiles')
      .select('*, departments(name)')
      .eq('id', session.user.id)
      .single();
    if (data) setProfile(data);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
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
      <div dir={t.dir} className="min-h-screen bg-[#FAF8F2] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#C8A24A] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[#0F172A] font-medium">{t.common.loading}</p>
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
      className="min-h-screen bg-[#FAF8F2] flex flex-col"
      style={{ fontFamily: t.isRtl ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', Tahoma, serif" : "'Plus Jakarta Sans', Tahoma, sans-serif" }}
    >
      <HeaderBanner dir={t.dir} t={t} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center">
        <TripleDates t={t} dates={dates} />

        {/* Login Card + Centered Square QR Card Below */}
        <div className="w-full max-w-md mt-8">
          <div className="flex justify-center mb-4">
            <LanguageSwitcher currentLang={lang} onChange={setLang} />
          </div>

          <div className="card-gold p-6 sm:p-8">
            <h2 className={`${t.isRtl ? 'nastaliq' : ''} text-xl sm:text-2xl font-bold text-[#0F172A] text-center mb-6`}>
              {t.login.heading}
            </h2>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 font-medium text-center text-sm" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5" noValidate>
              <div>
                <label htmlFor="email" className={`${t.isRtl ? 'nastaliq' : ''} block font-medium mb-1.5 text-sm text-[#374151]`}>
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.login.emailPlaceholder}
                    className="input-box w-full pl-10 pr-4 text-left text-base"
                  />
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                </div>
              </div>

              <div>
                <label htmlFor="password" className={`${t.isRtl ? 'nastaliq' : ''} block font-medium mb-1.5 text-sm text-[#374151]`}>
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
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.login.passPlaceholder}
                    className="input-box w-full pr-16 pl-10 text-left text-base"
                  />
                  <Lock size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 pill-gold px-3 py-1 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {showPassword ? t.login.hideBtn : t.login.showBtn}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm">
                <label className="inline-flex items-center gap-2 font-medium text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-[#C8A24A] border-[#CBD5E1] rounded"
                  />
                  <span className={`${t.isRtl ? 'nastaliq' : ''}`}>{t.login.remember}</span>
                </label>
                <button
                  type="button"
                  onClick={() => alert(t.login.forgotAlert)}
                  className="underline hover:text-[#C8A24A] text-[#0F172A] font-medium whitespace-nowrap"
                >
                  {t.login.forgot}
                </button>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="btn-navy w-full py-3 text-base font-bold"
              >
                {authLoading ? t.login.submitting : t.login.submitBtn}
              </button>
            </form>
          </div>

          {/* Centered Square QR Code Card Below Login */}
          <SquareQRCode />
        </div>
      </main>

      <OfficialFooter t={t} />
    </div>
  );
}
