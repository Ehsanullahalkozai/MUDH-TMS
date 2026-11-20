import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Eye, EyeOff, ShieldCheck, AlertCircle, FileText, Plus, LogOut, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const style = document.createElement('style');
style.innerHTML = `
  body { background-color: #0A192F !important; color: #FFFFFF !important; font-family: Tahoma, Arial, sans-serif; margin: 0; padding: 0; }
  .card-navy { background-color: #112240; border: 1px solid rgba(212, 175, 55, 0.4); border-radius: 16px; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.4); }
  .gold-text { color: #D4AF37 !important; }
  .input-dark { background-color: #0A192F !important; color: #FFFFFF !important; border: 1px solid #4B5563 !important; border-radius: 8px; padding: 10px 14px; width: 100%; box-sizing: border-box; margin-top: 6px; margin-bottom: 14px; }
  .input-dark:focus { border-color: #D4AF37 !important; outline: none; }
  .btn-gold { background-color: #D4AF37 !important; color: #0A192F !important; font-weight: bold; border: none; border-radius: 8px; padding: 12px 20px; width: 100%; cursor: pointer; font-size: 15px; }
  .btn-red { background-color: #7F1D1D !important; color: #FECACA !important; border: none; border-radius: 8px; padding: 8px 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { background-color: #0A192F; color: #D4AF37; padding: 12px; text-align: right; border-bottom: 1px solid #374151; }
  td { padding: 12px; border-bottom: 1px solid #1F2937; }
`;
document.head.appendChild(style);

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    if (authError) setError('ایمیل یا پټنوم ناسم دی. مهرباني وکړئ بیا هڅه وکړئ.');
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

  if (loading) return null;
  if (session) {
    const filteredDocs = docs.filter(
      (d) =>
        d.title?.toLowerCase().includes(search.toLowerCase()) ||
        d.doc_number?.toLowerCase().includes(search.toLowerCase()) ||
        d.department?.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div dir="rtl" style={{ minHeight: '100vh', backgroundColor: '#0A192F', color: 'white' }}>
        <nav style={{ backgroundColor: '#112240', borderBottom: '1px solid rgba(212,175,55,0.3)', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={24} color="#D4AF37" />
            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>د کور او ښار جوړولو وزارت — د اسنادو مدیریت</span>
          </div>
          <button onClick={handleSignOut} className="btn-red">
            <LogOut size={16} />
            <span>وتل</span>
          </button>
        </nav>

        <main style={{ maxWidth: '900px', margin: '0 auto', padding: '20px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="د مکتوب شمېرې، موضوع یا ریاست له مخې لټون..."
              className="input-dark"
              style={{ flex: 1, margin: 0 }}
            />
            <button onClick={() => setShowForm(!showForm)} className="btn-gold" style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={18} />
              <span>نوی سند ثبتول</span>
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleAddDoc} className="card-navy" style={{ marginBottom: '20px' }}>
              <h3 className="gold-text" style={{ marginTop: 0 }}>د نوي مکتوب یا حکم ثبت</h3>
              <input type="text" required value={docNumber} onChange={(e) => setDocNumber(e.target.value)} placeholder="د مکتوب ګڼه" className="input-dark" />
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="موضوع / عنوان" className="input-dark" />
              <input type="text" required value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="اړوند ریاست / آمریت" className="input-dark" />
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-dark">
                <option value="تحت اجرا">تحت اجرا</option>
                <option value="اجرا شوی">اجرا شوی</option>
                <option value="عاجل">عاجل</option>
              </select>
              <button type="submit" className="btn-gold">ثبتول</button>
            </form>
          )}

          <div className="card-navy" style={{ padding: '0', overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>ګڼه</th>
                  <th>موضوع</th>
                  <th>اړوند ریاست</th>
                  <th>حالت</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', color: '#9CA3AF', padding: '24px' }}>تر اوسه کوم سند نه دی ثبت شوی.</td></tr>
                ) : (
                  filteredDocs.map((doc) => (
                    <tr key={doc.id}>
                      <td style={{ fontFamily: 'monospace' }}>{doc.doc_number}</td>
                      <td>{doc.title}</td>
                      <td>{doc.department}</td>
                      <td>
                        <span className="gold-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '99px', fontSize: '12px', backgroundColor: '#0A192F', border: '1px solid rgba(212,175,55,0.4)' }}>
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
  const gregorianDate = new Intl.DateTimeFormat('ps-AF', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { year: 'numeric', month: 'long', day: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir="rtl" style={{ minHeight: '100vh', backgroundColor: '#0A192F', color: 'white', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', padding: '20px' }}>
      <header style={{ textAlign: 'center', maxWidth: '600px' }}>
        <p className="gold-text" style={{ fontSize: '26px', margin: '0 0 8px 0' }}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>
        <h1 style={{ fontSize: '22px', margin: '4px 0' }}>امارت اسلامی افغانستان</h1>
        <h2 className="gold-text" style={{ fontSize: '18px', margin: '4px 0' }}>د کور او ښار جوړولو وزارت</h2>
        <p style={{ fontSize: '13px', color: '#D1D5DB', margin: '4px 0' }}>د اسنادو، احکامو او مکتوبونو د تعقیب او مدیریت سیستم</p>
      </header>

      <main className="card-navy" style={{ width: '100%', maxWidth: '400px', margin: '24px 0' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ width: '70px', height: '70px', borderRadius: '50%', backgroundColor: '#0A192F', border: '2px solid #D4AF37', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
            <ShieldCheck size={36} color="#D4AF37" />
          </div>
          <div style={{ backgroundColor: '#0A192F', border: '1px solid rgba(212,175,55,0.25)', borderRadius: '12px', padding: '10px' }}>
            <div className="gold-text" style={{ fontSize: '20px', fontFamily: 'monospace', fontWeight: 'bold' }} dir="ltr">{timeString}</div>
            <div style={{ fontSize: '12px', color: '#D1D5DB', marginTop: '4px' }}>{hijriDate} | {gregorianDate}</div>
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: '14px', padding: '10px', borderRadius: '8px', backgroundColor: 'rgba(127,29,29,0.5)', border: '1px solid #EF4444', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#FECACA' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin}>
          <label style={{ fontSize: '14px', color: '#E5E7EB' }}>رسمي ایمیل پته</label>
          <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@mudh.gov.af" className="input-dark" style={{ textAlign: 'left' }} />

          <label style={{ fontSize: '14px', color: '#E5E7EB' }}>پټنوم (Password)</label>
          <div style={{ position: 'relative' }}>
            <input type={showPassword ? 'text' : 'password'} required dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input-dark" style={{ textAlign: 'left' }} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '16px', background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer' }}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button type="submit" disabled={authLoading} className="btn-gold">
            {authLoading ? 'سیستم ته د ننوتلو په حال کې...' : 'سیستم ته ننوتل'}
          </button>
        </form>

        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #374151', textAlign: 'center' }}>
          <div style={{ backgroundColor: 'white', padding: '8px', borderRadius: '8px', display: 'inline-block' }}>
            <QRCodeSVG value="https://pages.dev" size={84} />
          </div>
          <p style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '8px' }}>د سیستم چټک لاسرسي لپاره QR کوډ سکن کړئ</p>
        </div>
      </main>

      <footer style={{ textAlign: 'center', fontSize: '12px', color: '#9CA3AF' }}>
        <p style={{ margin: '4px 0' }}>دا سیستم یوازې د وزارت د مجازو کارکوونکو لپاره دی.</p>
        <p style={{ margin: '4px 0' }}>تخنیکي ملاتړ: <a href="mailto:mudh@gov.af" className="gold-text">mudh@gov.af</a></p>
      </footer>
    </div>
  );
}
