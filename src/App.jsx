import React, { useEffect, useState } from 'react';
import { Fingerprint, Grid3X3, Hash, Lock, Mail, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';
import PasswordResetModal from './components/PasswordResetModal.jsx';
import { DEFAULT_LANG, LANG_DATA } from './i18n.js';
import { supabase } from './supabaseClient.js';
import {
  clearLockoutState,
  getLockoutState,
  MAX_INTRUDER_ATTEMPTS,
  recordFailedAttempt,
  triggerSilentBreachAlert,
} from './utils/zeroTrustSecurity.js';
import { getLocalLockCache } from './utils/appLockCrypto.js';
import AppLockScreen from './components/AppLockScreen.jsx';
import mudhLogo from '../MUDH LOGO.jpg';
import ieaLogo from '../EMARAT LOGO.webp';

const LANGUAGES = [
  { code: 'ps', nativeLabel: 'پښتو' },
  { code: 'dr', nativeLabel: 'دری' },
  { code: 'en', nativeLabel: 'English' },
];

const AUTH_METHODS = [
  { id: 'password', icon: Lock, ps: 'پاسورډ', dr: 'رمز عبور', en: 'Password' },
  { id: 'pin', icon: Hash, ps: 'پین کوډ', dr: 'پین کد', en: 'PIN Code' },
  { id: 'pattern', icon: Grid3X3, ps: 'الګو / اپلاک', dr: 'الگو / قفل صفحه', en: 'Pattern Lock' },
  { id: 'biometric', icon: Fingerprint, ps: 'ګوته او مخ', dr: 'اثر انگشت و چهره', en: 'Fingerprint & Face ID' },
];

const QUICK_LOGIN_GUIDE = {
  ps: 'مهرباني وکړئ لومړی د برېښنالیک او پټنوم له لارې ننوتل وکړئ، بیا Settings -> Quick Login & Screen Lock (Screen Lock & Biometrics) کې PIN، Pattern یا بایومیټریک فعال کړئ. د فعالې ناستې پر مهال به په همدې وسیله په یوه ټچ خلاصولای شئ.',
  dr: 'لطفاً نخست با ایمیل و رمز عبور وارد شوید، سپس در Settings -> Quick Login & Screen Lock (Screen Lock & Biometrics) پین، الگو یا بیومتریک را فعال کنید. تا زمانی که نشست فعال باشد، در همین دستگاه با یک لمس باز می‌شود.',
  en: 'Please sign in once with your email and password, then enable PIN, Pattern, or Biometrics in Settings -> Quick Login & Screen Lock (Screen Lock & Biometrics). Unlocks on this device then take one tap while your sign-in session remains active.',
};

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
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-2xs sm:h-28 sm:w-28">
              <img src={ieaLogo} alt="IEA" className="h-full w-full object-contain" />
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

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-2xs sm:h-28 sm:w-28">
              <img src={mudhLogo} alt="MUDH" className="h-full w-full object-contain" />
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
  const [email, setEmail] = useState(() => localStorage.getItem('mudh_saved_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [authMethod, setAuthMethod] = useState('password');
  const [quickLoginConfig, setQuickLoginConfig] = useState(null);
  const [quickLoginIdentity, setQuickLoginIdentity] = useState(null);
  const [showQuickLoginGuide, setShowQuickLoginGuide] = useState(false);
  const [loginLockState, setLoginLockState] = useState(() => getLockoutState('login_portal'));
  const dates = useLiveDateAndTime();

  useEffect(() => {
    const timer = setInterval(() => {
      setLoginLockState(getLockoutState('login_portal'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('mudh_lang', lang);
    document.documentElement.dir = t.dir;
    document.documentElement.lang = t.langCode;
  }, [lang, t.dir, t.langCode]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (active) { setSession(s); setLoading(false); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      if (active) {
        setSession(s);
        if (event === 'PASSWORD_RECOVERY') setShowForgotModal(true);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => {
      if (data) setProfile(data);
    });
  }, [session]);

  useEffect(() => {
    if (!session?.user?.id || !session.user.email) return;
    try {
      localStorage.setItem(
        'mudh_quick_login_identity',
        JSON.stringify({ userId: session.user.id, email: session.user.email.toLowerCase() })
      );
    } catch {}
  }, [session?.user?.id, session?.user?.email]);

  const selectAuthMethod = (method) => {
    setAuthMethod(method);
    setError('');
    setShowQuickLoginGuide(false);
    setQuickLoginConfig(null);
    setQuickLoginIdentity(null);
    if (method === 'password') return;

    let identity;
    try {
      identity = JSON.parse(localStorage.getItem('mudh_quick_login_identity') || 'null');
    } catch {
      identity = null;
    }

    if (!email.trim() || !identity?.userId || identity.email !== email.trim().toLowerCase()) {
      setShowQuickLoginGuide(true);
      return;
    }

    const config = getLocalLockCache(identity.userId);
    const hasPin = Boolean(config?.app_lock_pin_hash);
    const hasPattern = Boolean(config?.app_lock_pattern_hash);
    const hasBiometric =
      (config?.app_lock_biometric_enabled && config?.app_lock_webauthn_id) ||
      (config?.app_lock_face_enabled && config?.app_lock_face_descriptor);
    const available =
      (method === 'pin' && hasPin) ||
      (method === 'pattern' && hasPattern) ||
      (method === 'biometric' && hasBiometric);

    if (!available) {
      setShowQuickLoginGuide(true);
      return;
    }

    setQuickLoginIdentity(identity);
    setQuickLoginConfig(config);
  };

  const getQuickLoginPromptConfig = () => {
    if (!quickLoginConfig) return null;
    if (authMethod === 'pin') {
      return {
        ...quickLoginConfig,
        app_lock_method: 'pin',
        app_lock_pattern_hash: null,
        app_lock_biometric_enabled: false,
        app_lock_webauthn_id: null,
        app_lock_face_enabled: false,
        app_lock_face_descriptor: null,
      };
    }
    if (authMethod === 'pattern') {
      return {
        ...quickLoginConfig,
        app_lock_method: 'pattern',
        app_lock_pin_hash: null,
        app_lock_biometric_enabled: false,
        app_lock_webauthn_id: null,
        app_lock_face_enabled: false,
        app_lock_face_descriptor: null,
      };
    }
    return {
      ...quickLoginConfig,
      app_lock_method: quickLoginConfig.app_lock_face_enabled ? 'face' : 'biometric',
      app_lock_pin_hash: null,
      app_lock_pattern_hash: null,
    };
  };

  const handleQuickLoginUnlocked = async () => {
    try {
      const { data, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !data.session || data.session.user.id !== quickLoginIdentity?.userId) {
        setError(
          lang === 'ps'
            ? 'د چټک ننوتلو ناسته فعاله نه ده. مهرباني وکړئ د برېښنالیک او پټنوم له لارې ننوتل وکړئ.'
            : lang === 'dr'
            ? 'نشست ورود سریع فعال نیست. لطفاً با ایمیل و رمز عبور وارد شوید.'
            : 'No active sign-in session is available. Please sign in with your email and password.'
        );
        setQuickLoginConfig(null);
        setAuthMethod('password');
        return;
      }
      clearLockoutState('login_portal');
      setSession(data.session);
    } catch {
      setError(
        lang === 'ps'
          ? 'د چټک ننوتلو ناسته فعاله نه ده. مهرباني وکړئ د برېښنالیک او پټنوم له لارې ننوتل وکړئ.'
          : lang === 'dr'
          ? 'نشست ورود سریع فعال نیست. لطفاً با ایمیل و رمز عبور وارد شوید.'
          : 'No active sign-in session is available. Please sign in with your email and password.'
      );
      setQuickLoginConfig(null);
      setAuthMethod('password');
    }
  };

  const formatMMSS = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (authMethod !== 'password') return;
    const currentLock = getLockoutState('login_portal');
    setLoginLockState(currentLock);
    if (currentLock.isLocked) return;

    setAuthLoading(true);
    setError('');
    if (rememberMe) localStorage.setItem('mudh_saved_email', email);
    else localStorage.removeItem('mudh_saved_email');
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      const next = recordFailedAttempt('login_portal');
      setLoginLockState(next);
      if (next.triggeredLockoutNow) {
        triggerSilentBreachAlert({
          targetUserId: null,
          targetEmail: email.trim().toLowerCase() || 'unknown',
          breachType: 'INTRUDER_LOCKOUT_LOGIN',
          details: `3 failed password login attempts for ${email.trim().toLowerCase() || 'unknown'} — 15-minute lockout enforced`,
          attemptCount: MAX_INTRUDER_ATTEMPTS,
          lockoutMinutes: 15,
        });
      }
      setError(t.login.error);
    } else {
      clearLockoutState('login_portal');
      setLoginLockState(getLockoutState('login_portal'));
    }
    setAuthLoading(false);
  };

  if (loading) {
    return (
      <div dir={t.dir} className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#C8A24A] border-t-transparent" />
      </div>
    );
  }

  if (session) {
    return (
      <>
        <Dashboard
          user={session.user}
          profile={profile}
          onProfileUpdated={(patch) => setProfile((prev) => ({ ...(prev || {}), ...patch }))}
          onLogout={async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); }}
          lang={lang}
          setLang={setLang}
          t={t}
        />
        {showForgotModal && (
          <PasswordResetModal
            onClose={() => setShowForgotModal(false)}
            userEmail={email || session.user.email}
            lang={lang}
          />
        )}
      </>
    );
  }

  const lockedMsg =
    lang === 'ps'
      ? `د ۳ پرله‌پسې ناسمو هڅو له امله د ننوتلو پاڼه د ${formatMMSS(loginLockState.remainingSeconds)} لپاره قفل شوه او امنیتي خبرتیا ثبت شوه.`
      : lang === 'dr'
      ? `به دلیل ۳ تلاش ناموفق متوالی، صفحه ورود برای ${formatMMSS(loginLockState.remainingSeconds)} قفل شد و هشدار امنیتی ثبت گردید.`
      : `Locked for ${formatMMSS(loginLockState.remainingSeconds)} after 3 failed login attempts. Silent security alert logged.`;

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

            <div className="card-gold p-6 sm:p-8">
              <h2 className={`${t.isRtl ? 'nastaliq' : ''} mb-6 text-center text-xl font-bold text-[#0F172A] sm:text-2xl`}>
                {t.login.heading}
              </h2>

              <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Authentication method">
                {AUTH_METHODS.map(({ id, icon: Icon, ps, dr, en }) => {
                  const active = authMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectAuthMethod(id)}
                      aria-pressed={active}
                      className={`flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-center text-[11px] font-extrabold transition sm:text-xs ${
                        active
                          ? 'border-[#C8A24A] bg-gradient-to-br from-[#0B3A70] to-[#082C56] text-[#F4D77A] shadow-md ring-2 ring-[#C8A24A]/25'
                          : 'border-[#C8A24A]/35 bg-[#FFFDF7] text-[#0B3A70] hover:border-[#C8A24A] hover:bg-[#F8F0DA]'
                      }`}
                    >
                      <Icon size={18} />
                      <span>{lang === 'ps' ? ps : lang === 'dr' ? dr : en}</span>
                    </button>
                  );
                })}
              </div>

              {(loginLockState.isLocked || error) && (
                <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-center text-sm font-bold text-red-800">
                  {loginLockState.isLocked ? lockedMsg : error}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[#374151]">{t.login.emailLabel}</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      disabled={loginLockState.isLocked}
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.login.emailPlaceholder}
                      className="input-box w-full pl-10 pr-4 text-left disabled:opacity-60"
                    />
                    <Mail size={19} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                  </div>
                </div>

                {authMethod === 'password' && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-[#374151]">{t.login.passLabel}</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        disabled={loginLockState.isLocked}
                        dir="ltr"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.login.passPlaceholder}
                        className="input-box w-full pl-10 pr-24 text-left disabled:opacity-60"
                      />
                      <Lock size={19} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="pill-gold absolute right-2.5 top-1/2 -translate-y-1/2 px-3 py-1 text-xs font-bold"
                      >
                        {showPassword ? t.login.hideBtn : t.login.showBtn}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  {authMethod === 'password' ? (
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#374151]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded"
                      />
                      <span>{t.login.remember}</span>
                    </label>
                  ) : <span />}
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="font-medium underline hover:text-[#C8A24A]"
                  >
                    {t.login.forgot}
                  </button>
                </div>

                {authMethod === 'password' && (
                  <button
                    type="submit"
                    disabled={authLoading || loginLockState.isLocked}
                    className="btn-navy w-full py-3 text-base font-bold"
                  >
                    {loginLockState.isLocked
                      ? formatMMSS(loginLockState.remainingSeconds)
                      : authLoading
                      ? t.login.submitting
                      : t.login.submitBtn}
                  </button>
                )}
              </form>

              {showQuickLoginGuide && (
                <div className="mt-4 rounded-xl border border-[#C8A24A]/50 bg-[#FFF9E8] p-3 text-center text-xs font-semibold leading-relaxed text-[#334155]">
                  {QUICK_LOGIN_GUIDE[lang] || QUICK_LOGIN_GUIDE.ps}
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto flex aspect-square w-full max-w-[230px] flex-col items-center justify-center rounded-2xl border border-[#C8A24A]/40 bg-white p-5 text-center shadow-sm">
            <div className="rounded-xl border border-slate-200 bg-white p-2">
              <QRCodeSVG value="https://pages.dev" size={150} level="H" />
            </div>
            <p dir="ltr" className="mt-3 text-sm font-bold text-[#0F172A]">mudhtms.pages.dev</p>
          </div>
        </div>
      </main>

      <OfficialFooter t={t} />

      {showForgotModal && (
        <PasswordResetModal
          onClose={() => setShowForgotModal(false)}
          userEmail={email}
          lang={lang}
        />
      )}
      {quickLoginConfig && (
        <AppLockScreen
          lang={lang}
          userId={quickLoginIdentity?.userId || ''}
          userName={email}
          userEmail={email}
          lockConfig={getQuickLoginPromptConfig()}
          onUnlocked={handleQuickLoginUnlocked}
          logoutLabel={lang === 'ps' ? 'بېرته پټنوم ته' : lang === 'dr' ? 'بازگشت به رمز عبور' : 'Back to password'}
          onLogout={() => {
            setQuickLoginConfig(null);
            setQuickLoginIdentity(null);
            setAuthMethod('password');
          }}
        />
      )}
    </div>
  );
}
