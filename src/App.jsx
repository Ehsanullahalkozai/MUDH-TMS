import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient.js';
import { Mail, Clock, CheckCircle2, ShieldCheck, Globe, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import { LANG_DATA, DEFAULT_LANG } from './i18n.js';
import mudhLogo from '../MUDH LOG.jpg';
import ieaLogo from '../EMART LOGO.jpg';

// Language definitions - pure formal administrative
const LANGUAGES = [
  { code: 'ps', label: 'پښتو', nativeLabel: 'پښتو', isRtl: true },
  { code: 'dr', label: 'دری', nativeLabel: 'دری', isRtl: true },
  { code: 'en', label: 'English', nativeLabel: 'English', isRtl: false },
];

// ===== TRIPLE LIVE DATES - PURE NUMBERS ONLY (NO SUFFIXES) =====
// Solar Hijri: YYYY/MM/DD, Lunar Hijri: YYYY/MM/DD, Gregorian: YYYY/MM/DD
function useTripleDate() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Solar Hijri (persian) - pure numbers, no suffix
  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/\./g, '/');

  // Lunar Hijri (Islamic) - pure numbers, no suffix
  const hijriDate = new Intl.DateTimeFormat('en-GB-u-ca-islamic', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/\./g, '/');

  // Gregorian - pure numbers, no suffix
  const gregorianDate = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(currentTime).replace(/\./g, '/');

  // Live digital clock - HH:MM:SS
  const timeString = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });

  return { shamsiDate, hijriDate, gregorianDate, timeString };
}

// ===== LANGUAGE SWITCHER COMPONENT =====
function LanguageSwitcher({ currentLang, onChange, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-1 pill-gold px-1 py-1 rounded-full ${className}`} role="group" aria-label="Select language">
      {LANGUAGES.map(({ code, nativeLabel, isRtl }, idx) => (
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

// ===== DUAL LOGO BADGES COMPONENT (Top-Left & Top-Right) =====
function DualLogos({ dir }) {
  return (
    <div className="flex items-center justify-between w-full mb-3">
      {/* Left Logo: MUDH */}
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#C8A24A] overflow-hidden flex-shrink-0">
        <img src={mudhLogo} alt="MUDH" className="w-full h-full object-cover" />
      </div>
      {/* Right Logo: IEA */}
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-[#C8A24A] overflow-hidden flex-shrink-0">
        <img src={ieaLogo} alt="IEA" className="w-full h-full object-cover" />
      </div>
    </div>
  );
}

// ===== QURANIC HEADER COMPONENT =====
function QuranicHeader({ dir }) {
  return (
    <div className="text-center flex-col sm:flex-row items-center justify-center w-full">
      {/* Quranic Basmillah at center - Amiri/Scheherazade New font */}
      <p className={`quranic text-3xl sm:text-4xl lg:text-5xl font-bold text-[#C8A24A] leading-tight`}>
        بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ
      </p>
    </div>
  );
}

// ===== OFFICIAL TITLES COMPONENT =====
function OfficialTitles({ t, dir }) {
  return (
    <div className="w-full text-center mb-6">
      <h1 className={`${t.isRtl ? 'nastaliq' : ''} text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-3`}>
        {t.emirate}
      </h1>
      <div className="pill-gold max-w-[500px] mx-auto px-6 py-3 mb-4">
        <h2 className={`${t.isRtl ? 'nastaliq' : ''} text-xl sm:text-2xl font-bold m-0 text-center`}>
          {t.ministry}
        </h2>
      </div>
      <p className={`${t.isRtl ? 'nastaliq' : ''} text-base sm:text-lg font-medium text-[#374151]`}>
        {t.system}
      </p>
    </div>
  );
}

// ===== TRIPLE LIVE DATES COMPONENT (3 Cards in Row + Separate Clock) =====
const dayNamesPashto = ['پېشمه', 'یمنه', 'دونۍ', 'سروه', 'مرکشمه', 'پانه', 'جمعه'];
const dayNamesDari = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
const dayNamesEnglish = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function TripleDates({ dir, t }) {
  const { shamsiDate, hijriDate, gregorianDate, timeString } = useTripleDate();
  const currentTime = new Date();
  const dayIndex = currentTime.getDay();
  const dayName = t.langCode === 'ps' ? dayNamesPashto[dayIndex] : 
                  t.langCode === 'dr' ? dayNamesDari[dayIndex] : 
                  dayNamesEnglish[dayIndex];
  
  return (
    <div className="space-y-4">
      {/* Date Cards Row - 3 cards in horizontal layout */}
      <div className="flex gap-3 sm:gap-4 justify-center flex-wrap">
        {/* Solar Hijri Card */}
        <div className="date-card flex-1 min-w-[140px] flex-col">
          <span className="day-name">{dayName}</span>
          <span className="date-numbers">{shamsiDate}</span>
          <span className="suffix-free">{t.shamsi}</span>
        </div>
        
        {/* Lunar Hijri Card - pure numbers only */}
        <div className="date-card flex-1 min-w-[140px] flex-col">
          <span className="day-name">{dayName}</span>
          <span className="date-numbers">{hijriDate}</span>
          <span className="suffix-free">{t.hijri}</span>
        </div>
        
        {/* Gregorian Card */}
        <div className="date-card flex-1 min-w-[140px] flex-col">
          <span className="day-name">{dayName}</span>
          <span className="date-numbers">{gregorianDate}</span>
          <span className="suffix-free">{t.gregorian}</span>
        </div>
      </div>
      
      {/* Separate Live Digital Clock - below the date row */}
      <div className="live-clock">
        <span className="clock-time">{timeString}</span>
      </div>
    </div>
  );
}

// ===== QR CODE COMPONENT =====
function VerificationQRCode() {
  return (
    <div className="qr-container">
      <QRCodeSVG value="https://mudhtms.pages.dev" size={120} level="H" />
      <div className="mt-2 text-xs text-[#64748B] font-semibold text-center">mudhtms.pages.dev</div>
    </div>
  );
}

// ===== OFFICIAL FOOTER COMPONENT (Clean - No Server Status Line) =====
function OfficialFooter({ t }) {
  return (
    <footer className="clean-footer">
      <div className="max-w-7xl mx-auto px-4 py-2">
        {/* Developer Credit in 3 languages */}
        <div className="developer-credit flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-center">
          <span>{t.footer.author_ps}</span>
          <span>{t.footer.author_dr}</span>
          <span>{t.footer.author_en}</span>
        </div>
        
        {/* Divider */}
        <div className="divider" />
        
        {/* Official Address in 3 languages */}
        <p className="address-line text-center flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
          <span>{t.footer.address_ps}</span>
          <span>{t.footer.address_dr}</span>
          <span>{t.footer.address_en}</span>
        </p>
        
        {/* Email contact */}
        <p className="mudh-email text-center">
          <a href="mailto:mudh@gov.af">mudh@gov.af</a>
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
  const [trackNo, setTrackNo] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackMsg, setTrackMsg] = useState('');
  const [tracking, setTracking] = useState(false);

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
    return () => {
      subscription.unsubscribe();
    };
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

  const handleQuickTrack = async (e) => {
    e.preventDefault();
    if (!trackNo.trim()) return;
    setTracking(true);
    setTrackResult(null);
    setTrackMsg('');
    const { data } = await supabase
      .from('documents')
      .select('letter_number, subject, sender_receiver, execution_status, status, due_date')
      .ilike('letter_number', `%${trackNo.trim()}%`)
      .limit(1);
    if (data && data.length > 0) setTrackResult(data[0]);
    else setTrackMsg(t.track.notFound);
    setTracking(false);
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
    <div dir={t.dir} className="min-h-screen bg-[#FAF8F2] flex flex-col" style={{ fontFamily: t.isRtl ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', Tahoma, serif" : "'Plus Jakarta Sans', Tahoma, sans-serif" }}>
      {/* ===== TOP-HEADER: DUAL LOGOS + QURANIC HEADER + OFFICIAL TITLES ===== */}
      <header className="w-full py-4 px-4 sm:px-6 lg:px-8 border-b border-[#C8A24A]/20 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <DualLogos dir={t.dir} />
          <QuranicHeader dir={t.dir} />
          <OfficialTitles t={t} dir={t.dir} />
        </div>
      </header>

      {/* ===== MAIN CONTENT: TRIPLE DATES + LOGIN CARD ===== */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col items-center">
        {/* Triple Live Dates + Digital Clock */}
        <TripleDates t={t} dir={t.dir} />
        
        {/* Login Section */}
        <div className="w-full max-w-md mt-8 sm:mt-12">
          <div className="text-center mb-6 sm:mb-8">
            <LanguageSwitcher currentLang={lang} onChange={setLang} className="w-full max-w-xs mx-auto" />
          </div>

          {/* ===== LOGIN CARD ===== */}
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
                    aria-describedby="email-hint"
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
                    className="input-box w-full pr-14 pl-4 text-left text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 pill-gold px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                    aria-label={showPassword ? t.login.hideBtn : t.login.showBtn}
                  >
                    {showPassword ? t.login.hideBtn : t.login.showBtn}
                  </button>
                  <Mail size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm">
                <label className="inline-flex items-center gap-2 font-medium text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-[#C8A24A] border-[#CBD5E1] rounded focus:ring-2 focus:ring-[#C8A24A] focus:ring-offset-2"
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

            {/* ===== QUICK ORDER / LETTER VERIFICATION ===== */}
            <div className="square-qr-code mt-6">
              <div className="flex items-center justify-center gap-2 mb-3 font-medium text-sm">
                <ShieldCheck size={18} className="text-[#C8A24A]" />
                <span className={`${t.isRtl ? 'nastaliq' : ''}`}>{t.track.title}</span>
              </div>
              <form onSubmit={handleQuickTrack} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={trackNo}
                  onChange={(e) => setTrackNo(e.target.value)}
                  placeholder={t.track.placeholder}
                  className="input-box flex-1 py-2.5 text-base"
                />
                <button
                  type="submit"
                  disabled={tracking}
                  className="btn-navy w-full sm:w-auto px-5 py-2.5 whitespace-nowrap"
                >
                  {t.track.btn}
                </button>
              </form>
              {trackMsg && (
                <p className="mt-3 text-xs text-red-700 font-medium text-center" role="status">{trackMsg}</p>
              )}
              {trackResult && (
                <div className="mt-4 p-3 rounded-lg border border-[#C8A24A] bg-[#F8FAFC] text-xs">
                  <strong className={`${t.isRtl ? 'nastaliq' : ''}`}>{trackResult.letter_number}</strong> — {trackResult.subject}<br />
                  <span className={`${t.isRtl ? 'nastaliq' : ''}`}>{trackResult.sender_receiver} ({trackResult.execution_status || trackResult.status})</span>
                </div>
              )}
            </div>

            {/* ===== QR CODE VERIFICATION ===== */}
            <div className="mt-6 p-4 card-gold text-center">
              <h3 className={`${t.isRtl ? 'nastaliq' : ''} text-base sm:text-lg font-bold text-[#0F172A] mb-3`}>
                {t.track.title} - QR verification
              </h3>
              <VerificationQRCode />
            </div>
          </div>
        </div>
      </main>

      {/* ===== OFFICIAL FOOTER ===== */}
      <OfficialFooter t={t} />
    </div>
  );
}