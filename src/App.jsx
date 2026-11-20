import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, AlertCircle, FileText, Plus, Search, LogOut, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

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
      <div dir="rtl" className="min-h-screen bg-[#0A192F] text-white font-sans">
        <nav className="bg-[#112240] border-b border-[#D4AF37]/30 px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-[#D4AF37]" />
            <span className="font-bold text-sm md:text-base">د کور او ښار جوړولو وزارت — د اسنادو مدیریت</span>
          </div>
          <button onClick={handleSignOut} className="flex items-center gap-1 bg-red-900/50 hover:bg-red-800 text-red-200 px-3 py-1.5 rounded-lg text-xs">
            <LogOut className="w-4 h-4" />
            <span>وتل</span>
          </button>
        </nav>

        <main className="max-w-5xl mx-auto p-4 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="د مکتوب شمېرې، موضوع یا ریاست له مخې لټون..."
                className="w-full bg-[#112240] border border-gray-600 focus:border-[#D4AF37] rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
            <button onClick={() => setShowForm(!showForm)} className="bg-[#D4AF37] hover:bg-[#c29f2e] text-[#0A192F] font-bold px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" />
              <span>نوی سند ثبتول</span>
            </button>
          </div>

          {showForm && (
            <form onSubmit={handleAddDoc} className="bg-[#112240] border border-[#D4AF37]/40 rounded-xl p-4 space-y-3">
              <h3 className="font-bold text-[#D4AF37] text-sm">د نوي مکتوب یا حکم ثبت</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input type="text" required value={docNumber} onChange={(e) => setDocNumber(e.target.value)} placeholder="د مکتوب ګڼه" className="bg-[#0A192F] border border-gray-600 rounded-lg p-2 text-sm" />
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="موضوع / عنوان" className="bg-[#0A192F] border border-gray-600 rounded-lg p-2 text-sm" />
                <input type="text" required value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="اړوند ریاست / آمریت" className="bg-[#0A192F] border border-gray-600 rounded-lg p-2 text-sm" />
              </div>
              <div className="flex justify-between items-center pt-2">
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="bg-[#0A192F] border border-gray-600 rounded-lg p-2 text-sm">
                  <option value="تحت اجرا">تحت اجرا</option>
                  <option value="اجرا شوی">اجرا شوی</option>
                  <option value="عاجل">عاجل</option>
                </select>
                <button type="submit" className="bg-[#D4AF37] text-[#0A192F] font-bold px-5 py-2 rounded-lg text-sm">ثبتول</button>
              </div>
            </form>
          )}

          <div className="bg-[#112240] border border-gray-700 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0A192F] text-[#D4AF37] border-b border-gray-700">
                  <tr>
                    <th className="p-3">ګڼه</th>
                    <th className="p-3">موضوع</th>
                    <th className="p-3">اړوند ریاست</th>
                    <th className="p-3">حالت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700/50">
                  {filteredDocs.length === 0 ? (
                    <tr><td colSpan="4" className="p-6 text-center text-gray-400">تر اوسه کوم سند نه دی ثبت شوی.</td></tr>
                  ) : (
                    filteredDocs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-[#0A192F]/50">
                        <td className="p-3 font-mono">{doc.doc_number}</td>
                        <td className="p-3">{doc.title}</td>
                        <td className="p-3">{doc.department}</td>
                        <td className="p-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-[#0A192F] border border-[#D4AF37]/40 text-[#D4AF37]">
                            {doc.status === 'اجرا شوی' ? <CheckCircle className="w-3 h-3" /> : doc.status === 'عاجل' ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {doc.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  }
  const gregorianDate = new Intl.DateTimeFormat('ps-AF', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(currentTime);
  const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { year: 'numeric', month: 'long', day: 'numeric' }).format(currentTime);
  const timeString = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div dir="rtl" className="min-h-screen bg-[#0A192F] text-white flex flex-col justify-between items-center p-4 font-sans">
      <header className="w-full max-w-4xl text-center pt-4 space-y-2">
        <p className="text-2xl md:text-3xl font-serif text-[#D4AF37]">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>
        <h1 className="text-xl md:text-2xl font-bold">امارت اسلامی افغانستان</h1>
        <h2 className="text-base md:text-lg text-[#D4AF37] font-medium">د کور او ښار جوړولو وزارت</h2>
        <p className="text-xs md:text-sm text-gray-300">د اسنادو، احکامو او مکتوبونو د تعقیب او مدیریت سیستم</p>
      </header>

      <main className="w-full max-w-md bg-[#112240] border border-[#D4AF37]/40 rounded-2xl shadow-2xl p-6 md:p-8 my-6">
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full bg-[#0A192F] border-2 border-[#D4AF37] flex items-center justify-center mb-3 shadow-lg">
            <ShieldCheck className="w-10 h-10 text-[#D4AF37]" />
          </div>
          <div className="w-full bg-[#0A192F]/80 border border-[#D4AF37]/20 rounded-xl p-3 text-center space-y-1">
            <div className="text-xl font-mono font-bold text-[#D4AF37]" dir="ltr">{timeString}</div>
            <div className="text-xs text-gray-300 flex justify-center gap-3">
              <span>{hijriDate}</span>
              <span>|</span>
              <span>{gregorianDate}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-900/40 border border-red-500/60 flex items-center gap-2 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-1">رسمي ایمیل پته</label>
            <div className="relative">
              <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@mudh.gov.af" className="w-full bg-[#0A192F] border border-gray-600 focus:border-[#D4AF37] rounded-lg py-2.5 px-4 pl-10 text-white text-left placeholder-gray-500 focus:outline-none" />
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-200 mb-1">پټنوم (Password)</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} required dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-[#0A192F] border border-gray-600 focus:border-[#D4AF37] rounded-lg py-2.5 px-4 pl-10 text-white text-left placeholder-gray-500 focus:outline-none" />
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-400 hover:text-[#D4AF37]">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={authLoading} className="w-full bg-[#D4AF37] hover:bg-[#c29f2e] text-[#0A192F] font-bold py-2.5 rounded-lg shadow-md transition disabled:opacity-50">
            {authLoading ? 'سیستم ته د ننوتلو په حال کې...' : 'سیستم ته ننوتل'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-700/60 flex flex-col items-center">
          <div className="bg-white p-2 rounded-lg shadow">
            <QRCodeSVG value="https://pages.dev" size={84} />
          </div>
          <p className="text-[11px] text-gray-400 mt-2">د سیستم چټک لاسرسي لپاره QR کوډ سکن کړئ</p>
        </div>
      </main>

      <footer className="w-full text-center text-xs text-gray-400 pb-3 space-y-1">
        <p>دا سیستم یوازې د وزارت د مجازو کارکوونکو لپاره دی.</p>
        <p>تخنیکي ملاتړ: <a href="mailto:mudh@gov.af" className="text-[#D4AF37] hover:underline">mudh@gov.af</a></p>
      </footer>
    </div>
  );
}
