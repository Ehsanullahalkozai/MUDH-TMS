import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Eye, EyeOff, Mail, Clock, FileText, Plus, LogOut, CheckCircle, AlertTriangle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const style = document.createElement('style');
style.innerHTML = `
  @import url('https://googleapis.com');
  * { box-sizing: border-box; }
  body { background-color: #FAF8F2 !important; color: #111827 !important; font-family: 'Plus Jakarta Sans', Tahoma, sans-serif; margin: 0; padding: 0; }
  .nastaliq { font-family: 'Noto Nastaliq Urdu', 'IranNastaliq', Tahoma, serif !important; line-height: 2.1 !important; }
  .pill-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 999px; box-shadow: 0 2px 8px rgba(200,162,74,0.1); }
  .card-gold { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 24px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
  .btn-navy { background-color: #0F172A !important; color: #FFFFFF !important; border: 1.5px solid #C8A24A !important; border-radius: 16px; padding: 14px 20px; width: 100%; cursor: pointer; font-weight: bold; }
  .input-box { background: #F8FAFC !important; border: 1.5px solid #CBD5E1 !important; border-radius: 14px; padding: 12px 14px; width: 100%; font-size: 14px; color: #0F172A !important; }
  .input-box:focus { border-color: #C8A24A !important; outline: none; background: #FFFFFF !important; }
  .grid-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; max-width: 420px; margin: 14px auto; }
  .date-badge { background: #FFFFFF; border: 1.5px solid #C8A24A; border-radius: 16px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 15px; color: #0F172A; }
  .time-badge { background: #0F172A; border: 1.5px solid #C8A24A; border-radius: 16px; padding: 10px 8px; text-align: center; font-weight: bold; font-size: 15px; color: #FFFFFF; display: flex; align-items: center; justify-content: center; gap: 6px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #0F172A; color: #FDE68A; padding: 12px; }
  td { padding: 12px; border-bottom: 1px solid #E5E7EB; }
`;
document.head.appendChild(style);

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
    address: 'ادرس: د کور او ښار جوړولو وزارت، درېم مکروریان، کابل، افغانستان',
    searchPh: 'د حکم یا مکتوب شمېرې، موضوع یا ریاست له مخې لټون...',
    newDoc: 'نوی حکم / سند ثبتول',
    docNum: 'د حکم / مکتوب ګڼه',
    docTitle: 'موضوع / هدایت',
    docDept: 'اړوند ریاست / آمریت',
    saveBtn: 'ثبتول',
    logout: 'وتل',
    noDocs: 'تر اوسه کوم حکم یا سند نه دی ثبت شوی.',
    colNum: 'ګڼه',
    colTitle: 'موضوع',
    colDept: 'اړوند ریاست',
    colStatus: 'حالت',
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
    address: 'ادرس: وزارت شهرسازی و مسکن، مکروریان سوم، کابل، افغانستان',
    searchPh: 'جستجو بر اساس شماره حکم، موضوع یا ریاست...',
    newDoc: 'ثبت حکم / سند جدید',
    docNum: 'شماره حکم / مکتوب',
    docTitle: 'موضوع / هدایت',
    docDept: 'ریاست / آمریت مربوطه',
    saveBtn: 'ثبت کردن',
    logout: 'خروج',
    noDocs: 'تا هنوز هیچ حکم یا سندی ثبت نشده است.',
    colNum: 'شماره',
    colTitle: 'موضوع',
    colDept: 'ریاست مربوطه',
    colStatus: 'حالت',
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
    address: 'Address: Ministry of Urban Development and Housing, 3rd Makrorayan, Kabul, Afghanistan',
    searchPh: 'Search by order number, subject, or department...',
    newDoc: 'Register New Order',
    docNum: 'Order / Letter No.',
    docTitle: 'Subject / Directive',
    docDept: 'Department / Directorate',
    saveBtn: 'Save Record',
    logout: 'Logout',
    noDocs: 'No orders or directives recorded yet.',
    colNum: 'No.',
    colTitle: 'Subject',
    colDept: 'Department',
    colStatus: 'Status',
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

  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('تحت اجرا');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
      if (session) fetchDocs();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchDocs();
    });

    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      subscription.unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const fetchDocs = async () => {
    const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (data) setDocs(data);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(t.err);
    setAuthLoading(false);
  };

  const handleAddDoc = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('documents').insert([
      { title, doc_number: docNumber, department, status, created_by: session?.user?.email }
    ]);
    if (!error) {
      setTitle('');
      setDocNumber('');
      setDepartment('');
      setShowForm(false);
      fetchDocs();
    }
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
              color: lang === code ? '#FFFFFF' : '#1F2937',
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
    const filteredDocs = docs.filter(
      (d) =>
        d.title?.toLowerCase().includes(search.toLowerCase()) ||
        d.doc_number?.toLowerCase().includes(search.toLowerCase()) ||
        d.department?.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div dir={t.dir} style={{ minHeight: '100vh', backgroundColor: '#FAF8F2' }}>
        <nav style={{ backgroundColor: '#FFFFFF', borderBottom: '1.5px solid #C8A24A', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={24} color="#0F172A" />
            <span className={t.isRtl ? 'nastaliq' : ''} style={{ fontWeight: 'bold', fontSize: '16px', color: '#0F172A' }}>{t.ministry}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <LangBar />
            <button onClick={handleSignOut} style={{ backgroundColor: '#991B1B', color: '#FFF', border: 'none', borderRadius: '12px', padding: '8px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 'bold' }}>
              <LogOut size={16} />
              <span>{t.logout}</span>
            </button>
          </div>
        </nav>

        <main style={{ maxWidth: '960px', margin: '0 auto', padding: '20px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchPh} className="input-box" style={{ flex: 1, minWidth: '220px' }} />
            <button onClick={() => setShowForm(!showForm)} className="btn-navy" style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={18} color="#FDE68A" />
              <span>{t.newDoc}</span>
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleAddDoc} className="card-gold" style={{ padding: '20px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ margin: 0, color: '#0F172A' }}>{t.newDoc}</h3>
              <input type="text" required value={docNumber} onChange={(e) => setDocNumber(e.target.value)} placeholder={t.docNum} className="input-box" />
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.docTitle} className="input-box" />
              <input type="text" required value={department} onChange={(e) => setDepartment(e.target.value)} placeholder={t.docDept} className="input-box" />
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-box">
                <option value="تحت اجرا">تحت اجرا</option>
                <option value="اجرا شوی">اجرا شوی</option>
                <option value="عاجل">عاجل</option>
              </select>
              <button type="submit" className="btn-navy">{t.saveBtn}</button>
            </form>
          )}

          <div className="card-gold" style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ textAlign: t.isRtl ? 'right' : 'left' }}>{t.colNum}</th>
                  <th style={{ textAlign: t.isRtl ? 'right' : 'left' }}>{t.colTitle}</th>
                  <th style={{ textAlign: t.isRtl ? 'right' : 'left' }}>{t.colDept}</th>
                  <th style={{ textAlign: t.isRtl ? 'right' : 'left' }}>{t.colStatus}</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', color: '#6B7280', padding: '24px' }}>{t.noDocs}</td></tr>
                ) : (
                  filteredDocs.map((doc) => (
                    <tr key={doc.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{doc.doc_number}</td>
                      <td>{doc.title}</td>
                      <td>{doc.department}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '99px', fontSize: '12px', fontWeight: 'bold', backgroundColor: '#FEF3C7', color: '#92400E', border: '1px solid #C8A24A' }}>
                          {doc.status === 'اجرا شوی' ? <CheckCircle size={12} /> : doc.status === 'عاجل' ? <AlertTriangle size={12} /> : <Clock size={12} />}
                          {doc.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    );
  }
  const shamsiDate = new Intl.DateTimeFormat('fa-AF-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('en-GB-u-ca-islamic', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const gregorianDate = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 16px', maxWidth: '480px', margin: '0 auto' }}>
      <LangBar />

      <div className="nastaliq" style={{ fontSize: '32px', color: '#C8A24A', fontWeight: 'bold', textAlign: 'center', margin: '14px 0 6px 0' }}>
        {t.bismillah}
      </div>

      <h1 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '22px' : '20px', fontWeight: 'bold', textAlign: 'center', margin: '4px 0 12px 0', color: '#0F172A' }}>
        {t.emirate}
      </h1>

      <div className="pill-gold" style={{ width: '100%', padding: '10px 20px', textAlign: 'center', marginBottom: '16px' }}>
        <h2 className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '20px' : '18px', fontWeight: 'bold', margin: 0, color: '#0F172A' }}>
          {t.ministry}
        </h2>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '14px' }}>
        <div style={{ width: '88px', height: '88px', borderRadius: '50%', border: '1.5px solid #C8A24A', backgroundColor: '#FFFFFF', padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <img src="/IMG_3283.png" alt="MUDH Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none'; }} />
        </div>
        <div style={{ width: '88px', height: '88px', borderRadius: '50%', border: '1.5px solid #C8A24A', backgroundColor: '#FFFFFF', padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <img src="/IMG_3301.png" alt="IEA Emblem" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none'; }} />
        </div>
      </div>

      <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '18px' : '16px', fontWeight: 'bold', textAlign: 'center', color: '#0F172A', margin: '6px 0 12px 0' }}>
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

      <div className="pill-gold" style={{ width: '100%', padding: '8px 18px', textAlign: 'center', margin: '6px 0 16px 0' }}>
        <span className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '16px' : '14px', fontWeight: 'bold', color: '#0F172A' }}>
          {t.motto}
        </span>
      </div>

      <div className="card-gold" style={{ width: '100%', padding: '22px', textAlign: 'center', marginBottom: '18px' }}>
        <div style={{ position: 'relative', display: 'inline-block', backgroundColor: '#FFFFFF', padding: '10px', borderRadius: '16px' }}>
          <QRCodeSVG value="https://pages.dev" size={210} level="H" />
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', backgroundColor: '#0F172A', border: '1.5px solid #C8A24A', borderRadius: '12px', padding: '4px 10px', textAlign: 'center', lineHeight: 1.1 }}>
            <div style={{ color: '#FDE68A', fontSize: '10px', fontWeight: 'bold' }}>MUDH</div>
            <div style={{ color: '#FDE68A', fontSize: '9px', fontWeight: 'bold' }}>TMS</div>
          </div>
        </div>
        <div style={{ marginTop: '10px', fontSize: '13px', color: '#64748B', fontWeight: '500' }}>
          https://pages.dev
        </div>
      </div>

      <main className="card-gold" style={{ width: '100%', padding: '24px 20px', marginBottom: '20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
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

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', fontSize: '13px' }}>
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

      <footer style={{ width: '100%', textAlign: 'center', paddingBottom: '16px', color: '#1F2937' }}>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '15px' : '13px', fontWeight: 'bold', margin: '4px 0' }}>
          {t.author}
        </p>
        <p className={t.isRtl ? 'nastaliq' : ''} style={{ fontSize: t.isRtl ? '14px' : '12px', margin: '4px 0' }}>
          {t.address}
        </p>
        <p style={{ fontSize: '13px', fontWeight: 'bold', margin: '4px 0 14px 0' }}>
          <a href="mailto:mudh@gov.af" style={{ color: '#0F172A', textDecoration: 'none' }}>mudh@gov.af</a>
        </p>
        <a href="https://pages.dev" className="btn-navy" style={{ display: 'block', textDecoration: 'none', color: '#FDE68A', fontSize: '15px' }}>
          mudhtms.pages.dev
        </a>
      </footer>
    </div>
  );
}
