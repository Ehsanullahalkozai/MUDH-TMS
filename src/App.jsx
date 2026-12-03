import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Eye, EyeOff, Mail, Clock, Search, CheckCircle2, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Dashboard from './components/Dashboard.jsx';
const style = document.createElement('style');
style.innerHTML = `
  @import url('https://googleapis.com');  
  * { box-sizing: border-box; }
  body { background-color: #FAF8F2 !important; color: #111827 !important; font-family: 'Plus Jakarta Sans', Tahoma, sans-serif; margin: 0; padding: 0; }
  .nastaliq { font-family: 'Noto Nastaliq Urdu', 'IranNastaliq', Tahoma, serif !important; line-height: 2.1 !important; }
  .pill-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 999px; box-shadow: 0 2px 8px rgba(200,162,74,0.12); }
  .card-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 24px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
  .btn-navy { background-color: #0F172A !important; color: #FFFFFF !important; border: 1.5px solid #C8A24A !important; border-radius: 16px; padding: 14px 20px; width: 100%; cursor: pointer; font-weight: bold; }
  .input-box { background: #F8FAFC !important; border: 1.5px solid #CBD5E1 !important; border-radius: 14px; padding: 12px 14px; width: 100%; font-size: 14px; color: #0F172A !important; }
  .grid-dates { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; width: 100%; max-width: 480px; margin: 14px auto; }
  .date-badge { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 14px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 14px; }
  .time-badge { background: #0F172A; border: 1.5px solid #C8A24A; border-radius: 14px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 14px; color: #FFFFFF; display: flex; align-items: center; justify-content: center; gap: 6px; }
  .desktop-wrapper { width: 100%; max-width: 1180px; margin: 0 auto; padding: 20px 24px; min-height: 100vh; display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
  .desktop-grid { width: 100%; display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
  @media (min-width: 900px) { .desktop-grid { grid-template-columns: 1.15fr 0.85fr; gap: 36px; } .grid-dates { grid-template-columns: repeat(4, 1fr); } }
`;
document.head.appendChild(style);
const LANG_DATA = {
  ps: { dir: 'rtl', isRtl: true, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'د افغانستان اسلامي امارت', ministry: 'د کور او ښار جوړولو وزارت', system: 'د کور او ښار جوړولو وزارت د احکامو او هدایاتو د تعقیب او څارنې مدیریت سیستم', motto: 'مستند راپور د حساب ورکونې بنسټ', loginHeading: 'سیستم ته ننوتل', emailLabel: 'برېښنالیک', passLabel: 'پټنوم', passPlaceholder: 'Enter your password', showBtn: 'ښکاره', hideBtn: 'پټ', remember: 'ثبت', forgot: 'پټنوم مو هېر شوی؟', forgotAlert: 'د پټنوم د بیا تنظیم لپاره له تخنیکي مدیریت (mudh@gov.af) سره اړیکه ونیسئ.', submitBtn: 'ننوتل', submitting: 'د ننوتلو په حال کې...', err: 'برېښنالیک یا پټنوم ناسم دی.', trackTitle: 'د حکم / مکتوب چټک تعقیب (استعلام)', trackPlaceholder: 'د حکم یا مکتوب ګڼه ولیکئ...', trackBtn: 'تعقیب', trackNotFound: 'په دې ګڼه کوم سند ونه موندل شو.', author: 'ترتیبونکی: انجنیر احسان الله الکوزی د مهندسي، مسکن او ساختماني چارو سلاکار', address: 'ادرس: د کور او ښار جوړولو وزارت، درېم مکروریان، کابل، افغانستان', serverOnline: 'مرکزي سرور فعال دی' },
  dr: { dir: 'rtl', isRtl: true, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'امارت اسلامی افغانستان', ministry: 'وزارت شهرسازی و مسکن', system: 'سیستم مدیریت پیگیری و نظارت بر احکام و هدایات وزارت امور شهرسازی و مسکن', motto: 'گزارش مستند، بنیاد پاسخگویی', loginHeading: 'ورود به سیستم', emailLabel: 'ایمیل', passLabel: 'رمز عبور', passPlaceholder: 'Enter your password', showBtn: 'نمایش', hideBtn: 'پنهان', remember: 'ثبت', forgot: 'رمز عبور را فراموش کرده اید؟', forgotAlert: 'برای بازیابی رمز عبور با مدیریت تخنیکی وزارت (mudh@gov.af) تماس بگیرید.', submitBtn: 'ورود', submitting: 'در حال ورود...', err: 'ایمیل یا رمز عبور اشتباه است.', trackTitle: 'پیگیری سریع حکم / مکتوب (استعلام)', trackPlaceholder: 'شماره حکم یا مکتوب را وارد کنید...', trackBtn: 'استعلام', trackNotFound: 'سندی با این شماره یافت نشد.', author: 'تهیه کننده: انجنیر احسان الله الکوزی، مشاور مهندسی، مسکن و امور ساختمانی', address: 'ادرس: وزارت شهرسازی و مسکن، مکروریان سوم، کابل، افغانستان', serverOnline: 'سرور مرکزی فعال است' },
  en: { dir: 'ltr', isRtl: false, bismillah: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ', emirate: 'Islamic Emirate of Afghanistan', ministry: 'Ministry of Urban Development and Housing', system: 'Management System for Tracking and Monitoring Orders and Directives of the Ministry of Urban Development and Housing', motto: 'Documented Report — Foundation of Accountability', loginHeading: 'Login to System', emailLabel: 'Email', passLabel: 'Password', passPlaceholder: 'Enter your password', showBtn: 'Show', hideBtn: 'Hide', remember: 'Remember email', forgot: 'Forgot password?', forgotAlert: 'Contact MUDH IT Support at mudh@gov.af.', submitBtn: 'Login', submitting: 'Logging in...', err: 'Invalid email or password.', trackTitle: 'Quick Order / Letter Verification', trackPlaceholder: 'Enter Order or Letter Number...', trackBtn: 'Verify', trackNotFound: 'No document found.', author: 'Prepared by: Engineer Ahsanullah Alokozai, Advisor for Engineering, Housing and Construction Affairs', address: 'Address: Ministry of Urban Development and Housing, 3rd Makrorayan, Kabul, Afghanistan', serverOnline: 'Central Server Online' }
};

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('mudh_lang') || 'ps');
  const t = LANG_DATA[lang];
  const [session, setSession] = useState(null);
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
  if (session) return <Dashboard user={session.user} onLogout={async () => { await supabase.auth.signOut(); setSession(null); }} />;
  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('en-GB-u-ca-islamic', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const gregorianDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir={t.dir} className="desktop-wrapper">
      <div style={{ width: '100%', textAlign: 'center' }}>
        <div className="pill-gold" style={{ display: 'inline-flex', alignItems: 'center', padding: '5px 8px', gap: '6px' }}>
          {[['en', 'EN'], ['dr', 'دري'], ['ps', 'پښتو']].map(([code, label], idx) => (
            <React.Fragment key={code}>
              {idx > 0 && <span style={{ color: '#C8A24A' }}>|</span>}
              <button type="button" onClick={() => setLang(code)} style={{ padding: '6px 20px', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 'bold', backgroundColor: lang === code ? '#0F172A' : 'transparent', color: lang === code ? '#FFFFFF' : '#1F2937' }}>{label}</button>
            </React.Fragment>
          ))}
        </div>
        <div className="nastaliq" style={{ fontSize: '30px', color: '#C8A24A', fontWeight: 'bold', margin: '10px 0 4px 0' }}>{t.bismillah}</div>
      </div>

      <div className="desktop-grid">
        <div style={{ textAlign: 'center' }}>
          <h1 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 10px 0' }}>{t.emirate}</h1>
          <div className="pill-gold" style={{ maxWidth: '500px', margin: '0 auto 14px auto', padding: '10px 20px' }}>
            <h2 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>{t.ministry}</h2>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginBottom: '12px' }}>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #C8A24A', backgroundColor: '#FFF', padding: '6px', overflow: 'hidden' }}>
              <img src="https://githubusercontent.com" alt="MUDH" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #C8A24A', backgroundColor: '#FFF', padding: '6px', overflow: 'hidden' }}>
              <img src="https://githubusercontent.com" alt="IEA" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
          </div>
          <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '18px', fontWeight: 'bold', margin: '6px auto 10px auto', maxWidth: '520px' }}>{t.system}</p>
          <div className="grid-dates" dir="ltr">
            <div className="date-badge">{shamsiDate}</div>
            <div className="date-badge">{hijriDate}</div>
            <div className="time-badge"><Clock size={16} color="#C8A24A" /><span>{timeString}</span></div>
            <div className="date-badge">{gregorianDate}</div>
          </div>
          <div className="pill-gold" style={{ maxWidth: '460px', margin: '8px auto 14px auto', padding: '8px 18px' }}>
            <span className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '16px', fontWeight: 'bold' }}>{t.motto}</span>
          </div>
          <div className="card-gold" style={{ maxWidth: '300px', margin: '0 auto', padding: '14px' }}>
            <QRCodeSVG value="https://pages.dev" size={140} level="H" />
            <div style={{ marginTop: '6px', fontSize: '12px', color: '#64748B', fontWeight: '600' }}>mudhtms.pages.dev</div>
          </div>
        </div>

        <div style={{ width: '100%', maxWidth: '460px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <main className="card-gold" style={{ padding: '26px 24px' }}>
            <h2 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '24px', fontWeight: 'bold', textAlign: 'center', margin: '0 0 16px 0' }}>{t.loginHeading}</h2>
            {error && <div style={{ marginBottom: '14px', padding: '10px', borderRadius: '12px', backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 'bold', textAlign: 'center' }}>{error}</div>}
            <form onSubmit={handleLogin}>
              <label className={t.isRtl ? 'nastaliq' : ''} style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>{t.emailLabel}</label>
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alkozai.ahsan@gmail.com" className="input-box" style={{ paddingLeft: '36px', textAlign: 'left' }} />
                <Mail size={18} color="#94A3B8" style={{ position: 'absolute', top: '13px', left: '12px' }} />
              </div>
              <label className={t.isRtl ? 'nastaliq' : ''} style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>{t.passLabel}</label>
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <input type={showPassword ? 'text' : 'password'} required dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.passPlaceholder} className="input-box" style={{ paddingRight: '80px', textAlign: 'left' }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="pill-gold" style={{ position: 'absolute', top: '7px', right: '8px', padding: '4px 10px', fontSize: '12px', cursor: 'pointer', fontWeight: 'bold' }}>{showPassword ? t.hideBtn : t.showBtn}</button>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '18px', fontSize: '13px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 'bold' }}><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /><span>{t.remember}</span></label>
                <button type="button" onClick={() => alert(t.forgotAlert)} style={{ background: 'none', border: 'none', textDecoration: 'underline', cursor: 'pointer' }}>{t.forgot}</button>
              </div>
              <button type="submit" disabled={authLoading} className="btn-navy">{authLoading ? t.submitting : t.submitBtn}</button>
            </form>
          </main>

          <section className="card-gold" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontWeight: 'bold', fontSize: '14px' }}><ShieldCheck size={18} color="#C8A24A" /><span>{t.trackTitle}</span></div>
            <form onSubmit={handleQuickTrack} style={{ display: 'flex', gap: '8px' }}>
              <input type="text" value={trackNo} onChange={(e) => setTrackNo(e.target.value)} placeholder={t.trackPlaceholder} className="input-box" style={{ padding: '9px 12px' }} />
              <button type="submit" disabled={tracking} className="btn-navy" style={{ width: 'auto', padding: '9px 16px' }}>{t.trackBtn}</button>
            </form>
            {trackMsg && <p style={{ fontSize: '12px', color: '#B91C1C', margin: '8px 0 0 0', fontWeight: 'bold' }}>{trackMsg}</p>}
            {trackResult && <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px solid #C8A24A', fontSize: '12px' }}><strong>{trackResult.letter_number}</strong> — {trackResult.subject}<br />{trackResult.sender_receiver} ({trackResult.execution_status || trackResult.status})</div>}
          </section>
        </div>
      </div>

      <footer style={{ width: '100%', textAlign: 'center', paddingTop: '18px', borderTop: '1px solid rgba(200,162,74,0.3)', marginTop: '18px' }}>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '15px', fontWeight: 'bold', margin: '4px 0' }}>{t.author}</p>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: '14px', margin: '4px 0' }}>{t.address} | <a href="mailto:mudh@gov.af" style={{ fontWeight: 'bold', textDecoration: 'none' }}>mudh@gov.af</a></p>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#047857', fontWeight: 'bold' }}><CheckCircle2 size={13} /><span>{t.serverOnline}</span></div>
      </footer>
    </div>
  );
}
