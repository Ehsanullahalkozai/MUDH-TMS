import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient.js';
import { Eye, EyeOff, Mail, Clock, CheckCircle2, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './MainDash.jsx';

const LANG_DATA = {
  ps: { dir: 'rtl', isRtl: true, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'د افغانستان اسلامي امارت', ministry: 'د کور او ښار جوړولو وزارت', system: 'د کور او ښار جوړولو وزارت د احکامو او هدایاتو د تعقیب او څارنې مدیریت سیستم', motto: 'مستند راپور د حساب ورکونې بنسټ', loginHeading: 'سیستم ته ننوتل', emailLabel: 'برېښنالیک', passLabel: 'پټنوم', passPlaceholder: 'Enter your password', showBtn: 'ښکاره', hideBtn: 'پټ', remember: 'ثبت', forgot: 'پټنوم مو هېر شوی؟', forgotAlert: 'د پټنوم د بیا تنظیم لپاره له تخنیکي مدیریت (mudh@gov.af) سره اړیکه ونیسئ.', submitBtn: 'ننوتل', submitting: 'د ننوتلو په حال کې...', err: 'برېښنالیک یا پټنوم ناسم دی.', trackTitle: 'د حکم / مکتوب چټک تعقیب (استعلام)', trackPlaceholder: 'د حکم یا مکتوب ګڼه ولیکئ...', trackBtn: 'تعقیب', trackNotFound: 'په دې ګڼه کوم سند ونه موندل شو.', author: 'ترتیبونکی: انجنیر احسان الله الکوزی د مهندسي، مسکن او ساختماني چارو سلاکار', address: 'ادرس: د کور او ښار جوړولو وزارت، درېم مکروریان، کابل، افغانستان', serverOnline: 'مرکزي سرور فعال دی' },
  dr: { dir: 'rtl', isRtl: true, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'امارت اسلامی افغانستان', ministry: 'وزارت شهرسازی و مسکن', system: 'سیستم مدیریت پیگیری و نظارت بر احکام و هدایات وزارت امور شهرسازی و مسکن', motto: 'گزارش مستند، بنیاد پاسخگویی', loginHeading: 'ورود به سیستم', emailLabel: 'ایمیل', passLabel: 'رمز عبور', passPlaceholder: 'Enter your password', showBtn: 'نمایش', hideBtn: 'پنهان', remember: 'ثبت', forgot: 'رمز عبور را فراموش کرده اید؟', forgotAlert: 'برای بازیابی رمز عبور با مدیریت تخنیکی وزارت (mudh@gov.af) تماس بگیرید.', submitBtn: 'ورود', submitting: 'در حال ورود...', err: 'ایمیل یا رمز عبور اشتباه است.', trackTitle: 'پیگیری سریع حکم / مکتوب (استعلام)', trackPlaceholder: 'شماره حکم یا مکتوب را وارد کنید...', trackBtn: 'استعلام', trackNotFound: 'سندی با این شماره یافت نشد.', author: 'تهیه کننده: انجنیر احسان الله الکوزی، مشاور مهندسی، مسکن و امور ساختمانی', address: 'ادرس: وزارت شهرسازی و مسکن، مکروریان سوم، کابل، افغانستان', serverOnline: 'سرور مرکزی فعال است' },
  en: { dir: 'ltr', isRtl: false, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'Islamic Emirate of Afghanistan', ministry: 'Ministry of Urban Development and Housing', system: 'Management System for Tracking and Monitoring Orders and Directives of the Ministry of Urban Development and Housing', motto: 'Documented Report — Foundation of Accountability', loginHeading: 'Login to System', emailLabel: 'Email', passLabel: 'Password', passPlaceholder: 'Enter your password', showBtn: 'Show', hideBtn: 'Hide', remember: 'Remember email', forgot: 'Forgot password?', forgotAlert: 'Contact MUDH IT Support at mudh@gov.af.', submitBtn: 'Login', submitting: 'Logging in...', err: 'Invalid email or password.', trackTitle: 'Quick Order / Letter Verification', trackPlaceholder: 'Enter Order or Letter Number...', trackBtn: 'Verify', trackNotFound: 'No document found.', author: 'Prepared by: Engineer Ahsanullah Alokozai, Advisor for Engineering, Housing and Construction Affairs', address: 'Address: Ministry of Urban Development and Housing, 3rd Makrorayan, Kabul, Afghanistan', serverOnline: 'Central Server Online' }
};

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('mudh_lang') || 'ps');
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
  const [currentTime, setCurrentTime] = useState(new Date());
  const [trackNo, setTrackNo] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackMsg, setTrackMsg] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => { localStorage.setItem('mudh_lang', lang); }, [lang]);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => { setSession(session); setLoading(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setSession(session));
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => { subscription.unsubscribe(); clearInterval(timer); };
  }, []);

  // Fetch user profile when session changes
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
    e.preventDefault(); setAuthLoading(true); setError('');
    if (rememberMe) localStorage.setItem('mudh_saved_email', email); else localStorage.removeItem('mudh_saved_email');
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(t.err); setAuthLoading(false);
  };

  const handleQuickTrack = async (e) => {
    e.preventDefault(); if (!trackNo.trim()) return; setTracking(true); setTrackResult(null); setTrackMsg('');
    const { data } = await supabase.from('documents').select('letter_number, subject, sender_receiver, execution_status, status, due_date').ilike('letter_number', `%${trackNo.trim()}%`).limit(1);
    if (data && data.length > 0) setTrackResult(data[0]); else setTrackMsg(t.trackNotFound);
    setTracking(false);
  };

  if (loading) return null;
  if (session) return <Dashboard user={session.user} profile={profile} onLogout={async () => { await supabase.auth.signOut(); setSession(null); setProfile(null); }} />;
  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('en-GB-u-ca-islamic', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const gregorianDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir={t.dir} className="desktop-wrapper">
      <div className="w-full text-center">
        <div className="pill-gold inline-flex items-center px-3 py-1 gap-2">
          {[['en', 'EN'], ['dr', 'دري'], ['ps', 'پښتو']].map(([code, label], idx) => (
            <React.Fragment key={code}>
              {idx > 0 && <span className="text-[#C8A24A]">|</span>}
              <button
                type="button"
                onClick={() => setLang(code)}
                className={`px-5 py-1.5 rounded-full font-bold transition-colors ${
                  lang === code ? 'bg-[#0F172A] text-white' : 'text-[#1F2937] bg-transparent hover:bg-[#F1F5F9]'
                }`}
              >
                {label}
              </button>
            </React.Fragment>
          ))}
        </div>
        <div className="nastaliq text-4xl font-bold text-[#C8A24A] my-3">{t.bismillah}</div>
      </div>

      <div className="desktop-grid">
        <div className="text-center">
          <h1 className={`${t.isRtl ? 'nastaliq' : ''} text-2xl font-bold mb-2`}>{t.emirate}</h1>
          <div className="pill-gold max-w-[500px] mx-auto mb-4 px-5 py-2">
            <h2 className={`${t.isRtl ? 'nastaliq' : ''} text-xl font-bold m-0`}>{t.ministry}</h2>
          </div>
          <div className="flex justify-center gap-6 mb-3">
            <div className="w-24 h-24 rounded-full border-2 border-[#C8A24A] bg-white p-1.5 overflow-hidden">
              <img src="https://githubusercontent.com" alt="MUDH" className="w-full h-full object-contain" />
            </div>
            <div className="w-24 h-24 rounded-full border-2 border-[#C8A24A] bg-white p-1.5 overflow-hidden">
              <img src="https://githubusercontent.com" alt="IEA" className="w-full h-full object-contain" />
            </div>
          </div>
          <p className={`${t.isRtl ? 'nastaliq' : ''} text-lg font-bold mx-auto mb-2 max-w-[520px]`}>{t.system}</p>
          <div className="grid-dates" dir="ltr">
            <div className="date-badge">{shamsiDate}</div>
            <div className="date-badge">{hijriDate}</div>
            <div className="time-badge"><Clock size={16} className="text-[#C8A24A]" /><span>{timeString}</span></div>
            <div className="date-badge">{gregorianDate}</div>
          </div>
          <div className="pill-gold max-w-[460px] mx-auto my-2 px-5 py-2">
            <span className={`${t.isRtl ? 'nastaliq' : ''} text-base font-bold`}>{t.motto}</span>
          </div>
          <div className="card-gold max-w-[300px] mx-auto p-4">
            <QRCodeSVG value="https://pages.dev" size={140} level="H" />
            <div className="mt-2 text-xs text-[#64748B] font-semibold">mudhtms.pages.dev</div>
          </div>
        </div>

        <div className="w-full max-w-[460px] mx-auto flex flex-col gap-4">
          <main className="card-gold p-6">
            <h2 className={`${t.isRtl ? 'nastaliq' : ''} text-2xl font-bold text-center mb-4`}>{t.loginHeading}</h2>
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 font-bold text-center">
                {error}
              </div>
            )}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={`${t.isRtl ? 'nastaliq' : ''} block font-bold mb-1`}>{t.emailLabel}</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alkozai.ahsan@gmail.com"
                    className="input-box pl-10 text-left"
                  />
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                </div>
              </div>
              <div>
                <label className={`${t.isRtl ? 'nastaliq' : ''} block font-bold mb-1`}>{t.passLabel}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passPlaceholder}
                    className="input-box pr-20 text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="pill-gold absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 text-xs font-bold cursor-pointer"
                  >
                    {showPassword ? t.hideBtn : t.showBtn}
                  </button>
                </div>
              </div>
              <div className="flex justify-between text-sm">
                <label className="inline-flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 text-[#C8A24A] border-[#CBD5E1] rounded focus:ring-[#C8A24A]"
                  />
                  <span>{t.remember}</span>
                </label>
                <button
                  type="button"
                  onClick={() => alert(t.forgotAlert)}
                  className="underline hover:text-[#C8A24A] text-[#0F172A]"
                >
                  {t.forgot}
                </button>
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="btn-navy w-full"
              >
                {authLoading ? t.submitting : t.submitBtn}
              </button>
            </form>
          </main>

          <section className="card-gold p-4">
            <div className="flex items-center gap-2 mb-2 font-bold text-sm">
              <ShieldCheck size={18} className="text-[#C8A24A]" /><span>{t.trackTitle}</span>
            </div>
            <form onSubmit={handleQuickTrack} className="flex gap-2">
              <input
                type="text"
                value={trackNo}
                onChange={(e) => setTrackNo(e.target.value)}
                placeholder={t.trackPlaceholder}
                className="input-box flex-1 py-2"
              />
              <button
                type="submit"
                disabled={tracking}
                className="btn-navy w-auto px-4"
              >
                {t.trackBtn}
              </button>
            </form>
            {trackMsg && (
              <p className="mt-2 text-xs text-red-700 font-bold">{trackMsg}</p>
            )}
            {trackResult && (
              <div className="mt-3 p-3 rounded-lg border border-[#C8A24A] bg-[#F8FAFC] text-xs">
                <strong>{trackResult.letter_number}</strong> — {trackResult.subject}<br />
                {trackResult.sender_receiver} ({trackResult.execution_status || trackResult.status})
              </div>
            )}
          </section>
        </div>
      </div>

      <footer className="w-full text-center pt-5 mt-5 border-t border-[#C8A24A]/30">
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-base font-bold mb-1`}>{t.author}</p>
        <p className={`${t.isRtl ? 'nastaliq' : ''} text-sm mb-1`}>{t.address} | <a href="mailto:mudh@gov.af" className="font-bold underline hover:text-[#C8A24A]">mudh@gov.af</a></p>
        <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-bold">
          <CheckCircle2 size={13} /><span>{t.serverOnline}</span>
        </div>
      </footer>
    </div>
  );
}