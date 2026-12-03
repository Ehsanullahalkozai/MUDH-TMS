import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Eye, EyeOff, Mail, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './components/Dashboard';

const style = document.createElement('style');
style.innerHTML = `
  @import url('https://googleapis.com');
  * { box-sizing: border-box; }
  body { background-color: #FAF8F2 !important; color: #111827 !important; font-family: 'Plus Jakarta Sans', Tahoma, sans-serif; margin: 0; padding: 0; }
  .nastaliq { font-family: 'Noto Nastaliq Urdu', 'IranNastaliq', Tahoma, serif !important; line-height: 2.1 !important; }
  .pill-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 999px; box-shadow: 0 2px 8px rgba(200,162,74,0.12); }
  .card-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 24px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
  .btn-navy { background-color: #0F172A !important; color: #FFFFFF !important; border: 1.5px solid #C8A24A !important; border-radius: 16px; padding: 14px 20px; width: 100%; cursor: pointer; font-weight: bold; transition: 0.2s; }
  .btn-navy:hover { background-color: #1E293B !important; }
  .input-box { background: #F8FAFC !important; border: 1.5px solid #CBD5E1 !important; border-radius: 14px; padding: 12px 14px; width: 100%; font-size: 14px; color: #0F172A !important; }
  .input-box:focus { border-color: #C8A24A !important; outline: none; background: #FFFFFF !important; }
  .grid-dates { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; width: 100%; max-width: 480px; margin: 14px auto; }
  .date-badge { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 14px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 14px; color: #0F172A; }
  .time-badge { background: #0F172A; border: 1.5px solid #C8A24A; border-radius: 14px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 14px; color: #FFFFFF; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .desktop-wrapper { width: 100%; max-width: 1180px; margin: 0 auto; padding: 20px 24px; min-height: 100vh; display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
  .desktop-grid { width: 100%; display: grid; grid-template-columns: 1fr; gap: 24px; align-items: center; }
  @media (min-width: 900px) {
    .desktop-grid { grid-template-columns: 1.15fr 0.85fr; gap: 36px; }
    .grid-dates { grid-template-columns: repeat(4, 1fr); }
  }
`;
document.head.appendChild(style);

// لوگوی رسمی وزارت شهرسازی و مسکن (مطابق تصویر ارسالی شما)
const MUDHLogoSVG = () => (
  <svg viewBox="0 0 220 220" style={{ width: '100%', height: '100%' }}>
    {/* قاب الماس مانند آبی و طلایی */}
    <path d="M110 18 L158 62 L144 76 L110 45 L76 76 L62 62 Z" fill="#A67438" />
    <path d="M52 72 L18 106 L62 148 L76 134 L46 106 L66 86 Z" fill="#235799" />
    <path d="M168 72 L202 106 L158 148 L144 134 L174 106 L154 86 Z" fill="#235799" />
    {/* برج‌های وسط لوگو */}
    <rect x="82" y="88" width="14" height="44" fill="#1E293B" />
    <rect x="98" y="68" width="16" height="64" fill="#64748B" />
    <rect x="116" y="78" width="14" height="54" fill="#0F172A" />
    {/* سقف خانه‌های مسکونی */}
    <path d="M68 144 L94 122 L120 144" fill="none" stroke="#A67438" strokeWidth="5" />
    <path d="M104 144 L128 125 L152 144" fill="none" stroke="#A67438" strokeWidth="5" />
    <text x="110" y="168" textAnchor="middle" fontSize="22" fontWeight="900" fill="#0F172A" fontFamily="serif">MUDH</text>
    <text x="110" y="185" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0F172A">د کور او ښار جوړولو وزارت</text>
    <text x="110" y="198" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0F172A">وزارت شهرسازی و مسکن</text>
  </svg>
);

// نشان رسمی امارت اسلامی افغانستان (مطابق تصویر ارسالی شما)
const IEAEmblemSVG = () => (
  <svg viewBox="0 0 220 220" style={{ width: '100%', height: '100%' }}>
    <circle cx="110" cy="110" r="102" fill="none" stroke="#0F172A" strokeWidth="2.5" />
    {/* خوشه‌های گندم */}
    <path d="M52 155 C26 120, 30 62, 68 35" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
    <path d="M168 155 C194 120, 190 62, 152 35" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
    {/* پرتو خورشید و کتاب قرآن */}
    <line x1="110" y1="18" x2="110" y2="38" stroke="#0F172A" strokeWidth="3" />
    <line x1="90" y1="24" x2="98" y2="42" stroke="#0F172A" strokeWidth="2.5" />
    <line x1="130" y1="24" x2="122" y2="42" stroke="#0F172A" strokeWidth="2.5" />
    <path d="M78 52 Q110 64 110 48 Q110 64 142 52 L142 78 Q110 88 110 74 Q110 88 78 78 Z" fill="none" stroke="#0F172A" strokeWidth="3.5" />
    {/* محراب و منبر */}
    <path d="M84 134 L84 104 Q110 78 136 104 L136 134" fill="none" stroke="#0F172A" strokeWidth="3.5" />
    <path d="M108 134 L108 112 L124 112" fill="none" stroke="#0F172A" strokeWidth="3" />
    {/* کتیبه و تاریخ ۱۴۱۵ هـ ق */}
    <rect x="54" y="134" width="112" height="18" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
    <text x="110" y="167" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0F172A">۱۴۱۵ هـ ق</text>
    <text x="110" y="185" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#0F172A">د افغانستان اسلامي امارت</text>
  </svg>
);
const LANG_DATA = {
  ps: {
    dir: 'rtl',
    isRtl: true,
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    emirate: 'د افغانستان اسلامي امارت',
    ministry: 'د کور او ښار جوړولو وزارت',
    system: 'د کور او ښار جوړولو وزارت د احکامو او هدایاتو د تعقیب او څارنې مدیریت سیستم',
    motto: 'مستند راپور د حساب ورکونې بنسټ',
    loginHeading: 'سیستم ته ننوتل',
    emailLabel: 'برېښنالیک',
    passLabel: 'پټنوم',
    passPlaceholder: 'Enter your password',
    showBtn: 'ښکاره',
    hideBtn: 'پټ',
    remember: 'ثبت',
    forgot: 'پټنوم مو هېر شوی؟',
    forgotAlert: 'د پټنوم د بیا تنظیم لپاره مهرباني وکړئ د وزارت له تخنیکي مدیریت (mudh@gov.af) سره اړیکه ونیسئ.',
    submitBtn: 'ننوتل',
    submitting: 'د ننوتلو په حال کې...',
    err: 'برېښنالیک یا پټنوم ناسم دی. مهرباني وکړئ بیا هڅه وکړئ.',
    author: 'ترتیبونکی: انجنیر احسان الله الکوزی د مهندسي، مسکن او ساختماني چارو سلاکار',
    address: 'ادرس: د کور او ښار جوړولو وزارت، درېم مکروریان، کابل، افغانستان'
  },
  dr: {
    dir: 'rtl',
    isRtl: true,
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    emirate: 'امارت اسلامی افغانستان',
    ministry: 'وزارت شهرسازی و مسکن',
    system: 'سیستم مدیریت پیگیری و نظارت بر احکام و هدایات وزارت امور شهرسازی و مسکن',
    motto: 'گزارش مستند، بنیاد پاسخگویی',
    loginHeading: 'ورود به سیستم',
    emailLabel: 'ایمیل',
    passLabel: 'رمز عبور',
    passPlaceholder: 'Enter your password',
    showBtn: 'نمایش',
    hideBtn: 'پنهان',
    remember: 'ثبت',
    forgot: 'رمز عبور را فراموش کرده اید؟',
    forgotAlert: 'برای بازیابی رمز عبور لطفاً با مدیریت تخنیکی وزارت (mudh@gov.af) به تماس شوید.',
    submitBtn: 'ورود',
    submitting: 'در حال ورود...',
    err: 'ایمیل یا رمز عبور اشتباه است. لطفاً دوباره تلاش کنید.',
    author: 'تهیه کننده: انجنیر احسان الله الکوزی، مشاور مهندسی، مسکن و امور ساختمانی',
    address: 'ادرس: وزارت شهرسازی و مسکن، مکروریان سوم، کابل، افغانستان'
  },
  en: {
    dir: 'ltr',
    isRtl: false,
    bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    emirate: 'Islamic Emirate of Afghanistan',
    ministry: 'Ministry of Urban Development and Housing',
    system: 'Management System for Tracking and Monitoring Orders and Directives of the Ministry of Urban Development and Housing',
    motto: 'Documented Report — Foundation of Accountability',
    loginHeading: 'Login to System',
    emailLabel: 'Email',
    passLabel: 'Password',
    passPlaceholder: 'Enter your password',
    showBtn: 'Show',
    hideBtn: 'Hide',
    remember: 'Remember password',
    forgot: 'Forgot password?',
    forgotAlert: 'To reset your password, please contact MUDH IT Support at mudh@gov.af.',
    submitBtn: 'Login',
    submitting: 'Logging in...',
    err: 'Invalid email or password. Please try again.',
    author: 'Prepared by: Engineer Ahsanullah Alokozai, Advisor for Engineering, Housing and Construction Affairs',
    address: 'Address: Ministry of Urban Development and Housing, 3rd Makrorayan, Kabul, Afghanistan'
  }
};

export default function App() {
  const [lang, setLang] = useState('ps');
  const t = LANG_DATA[lang];

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      subscription.unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(t.err);
    setAuthLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const LangBar = () => (
    <div className="pill-gold" style={{ display: 'inline-flex', alignItems: 'center', padding: '5px 8px', gap: '6px' }}>
      {[['en', 'EN'], ['dr', 'دري'], ['ps', 'پښتو']].map(([code, label], idx) => (
        <React.Fragment key={code}>
          {idx > 0 && <span style={{ color: '#C8A24A', fontSize: '14px' }}>|</span>}
          <button
            type="button"
            onClick={() => setLang(code)}
            style={{
              padding: '6px 20px',
              borderRadius: '999px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '14px',
              backgroundColor: lang === code ? '#0F172A' : 'transparent',
              color: lang === code ? '#FFFFFF' : '#1F2937'
            }}
          >
            {label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );

  if (loading) return null;

  if (session) {
    return <Dashboard user={session.user} onLogout={handleSignOut} />;
  }
  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('en-GB-u-ca-islamic', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const gregorianDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir={t.dir} className="desktop-wrapper">
      <div style={{ width: '100%', textAlign: 'center' }}>
        <LangBar />
        <div className="nastaliq" style={{ fontSize: '30px', color: '#C8A24A', fontWeight: 'bold', textAlign: 'center', margin: '10px 0 4px 0' }}>
          {t.bismillah}
        </div>
      </div>

      <div className="desktop-grid">
        <div style={{ textAlign: 'center' }}>
          <h1 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '22px' : '20px', fontWeight: 'bold', margin: '0 0 10px 0', color: '#0F172A' }}>
            {t.emirate}
          </h1>

          <div className="pill-gold" style={{ width: '100%', maxWidth: '500px', margin: '0 auto 14px auto', padding: '10px 20px', textAlign: 'center' }}>
            <h2 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '20px' : '18px', fontWeight: 'bold', margin: 0, color: '#0F172A' }}>
              {t.ministry}
            </h2>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginBottom: '12px' }}>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #C8A24A', backgroundColor: '#FFFFFF', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
              <MUDHLogoSVG />
            </div>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #C8A24A', backgroundColor: '#FFFFFF', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
              <IEAEmblemSVG />
            </div>
          </div>

          <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '18px' : '16px', fontWeight: 'bold', textAlign: 'center', color: '#0F172A', margin: '6px auto 10px auto', maxWidth: '520px' }}>
            {t.system}
          </p>

          <div className="grid-dates" dir="ltr">
            <div className="date-badge">{shamsiDate}</div>
            <div className="date-badge">{hijriDate}</div>
            <div className="time-badge">
              <Clock size={16} color="#C8A24A" />
              <span>{timeString}</span>
            </div>
            <div className="date-badge">{gregorianDate}</div>
          </div>

          <div className="pill-gold" style={{ width: '100%', maxWidth: '460px', margin: '8px auto 14px auto', padding: '8px 18px', textAlign: 'center' }}>
            <span className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '16px' : '14px', fontWeight: 'bold', color: '#0F172A' }}>
              {t.motto}
            </span>
          </div>

          <div className="card-gold" style={{ width: '100%', maxWidth: '300px', margin: '0 auto', padding: '14px', textAlign: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-block', backgroundColor: '#FFFFFF', padding: '6px', borderRadius: '12px' }}>
              <QRCodeSVG value="https://pages.dev" size={140} level="H" />
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', backgroundColor: '#0F172A', border: '1.5px solid #C8A24A', borderRadius: '8px', padding: '2px 6px', textAlign: 'center', lineHeight: 1.1 }}>
                <div style={{ color: '#FDE68A', fontSize: '9px', fontWeight: 'bold' }}>MUDH</div>
                <div style={{ color: '#FDE68A', fontSize: '8px', fontWeight: 'bold' }}>TMS</div>
              </div>
            </div>
            <div style={{ marginTop: '6px', fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
              mudhtms.pages.dev
            </div>
          </div>
        </div>

        <main className="card-gold" style={{ width: '100%', maxWidth: '460px', margin: '0 auto', padding: '28px 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h2 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '24px' : '22px', fontWeight: 'bold', margin: '0 0 6px 0', color: '#0F172A' }}>
              {t.loginHeading}
            </h2>
            <div style={{ width: '48px', height: '3px', backgroundColor: '#C8A24A', margin: '0 auto', borderRadius: '99px' }} />
          </div>

          {error && (
            <div style={{ marginBottom: '14px', padding: '10px', borderRadius: '12px', backgroundColor: '#FEE2E2', border: '1px solid #EF4444', fontSize: '13px', color: '#991B1B', fontWeight: 'bold', textAlign: 'center' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <label className={t.isRtl ? 'nastaliq' : ''} style={{ display: 'block', fontSize: '15px', fontWeight: 'bold', color: '#0F172A', marginBottom: '6px' }}>
              {t.emailLabel}
            </label>
            <div style={{ position: 'relative', marginBottom: '16px' }}>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alkozai.ahsan@gmail.com"
                className="input-box"
                style={{ paddingLeft: t.isRtl ? '14px' : '40px', paddingRight: t.isRtl ? '40px' : '14px', textAlign: 'left' }}
              />
              <Mail size={18} color="#94A3B8" style={{ position: 'absolute', top: '13px', right: t.isRtl ? '12px' : 'auto', left: t.isRtl ? 'auto' : '12px' }} />
            </div>

            <label className={t.isRtl ? 'nastaliq' : ''} style={{ display: 'block', fontSize: '15px', fontWeight: 'bold', color: '#0F172A', marginBottom: '6px' }}>
              {t.passLabel}
            </label>
            <div style={{ position: 'relative', marginBottom: '14px' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.passPlaceholder}
                className="input-box"
                style={{ paddingLeft: t.isRtl ? '85px' : '14px', paddingRight: t.isRtl ? '14px' : '85px', textAlign: 'left' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="pill-gold"
                style={{ position: 'absolute', top: '7px', left: t.isRtl ? '8px' : 'auto', right: t.isRtl ? 'auto' : '8px', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', cursor: 'pointer', color: '#0F172A', fontWeight: 'bold' }}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showPassword ? t.hideBtn : t.showBtn}</span>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', fontSize: '13px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#1F2937' }}>
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} style={{ accentColor: '#2563EB', width: '16px', height: '16px' }} />
                <span className={t.isRtl ? 'nastaliq' : ''}>{t.remember}</span>
              </label>
              <button
                type="button"
                onClick={() => alert(t.forgotAlert)}
                className={t.isRtl ? 'nastaliq' : ''}
                style={{ background: 'none', border: 'none', color: '#1F2937', textDecoration: 'underline', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
              >
                {t.forgot}
              </button>
            </div>

            <button type="submit" disabled={authLoading} className="btn-navy">
              <span className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '18px' : '16px' }}>
                {authLoading ? t.submitting : t.submitBtn}
              </span>
            </button>
          </form>
        </main>
      </div>

      <footer style={{ width: '100%', textAlign: 'center', paddingTop: '20px', paddingBottom: '10px', color: '#1F2937', borderTop: '1px solid rgba(200,162,74,0.3)', marginTop: '20px' }}>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '15px' : '13px', fontWeight: 'bold', margin: '4px 0' }}>
          {t.author}
        </p>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '14px' : '12px', margin: '4px 0' }}>
          {t.address} | <a href="mailto:mudh@gov.af" style={{ color: '#0F172A', fontWeight: 'bold', textDecoration: 'none' }}>mudh@gov.af</a>
        </p>
      </footer>
    </div>
  );
}
