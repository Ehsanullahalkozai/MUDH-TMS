import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, AlertCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const gregorianDate = new Intl.DateTimeFormat('ps-AF', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(currentTime);

  const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(currentTime);

  const timeString = currentTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError('ایمیل یا پټنوم ناسم دی. مهرباني وکړئ بیا هڅه وکړئ.');
      setLoading(false);
    } else {
      setLoading(false);
      if (onLoginSuccess) onLoginSuccess(data.user);
    }
  };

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
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@mudh.gov.af"
                className="w-full bg-[#0A192F] border border-gray-600 focus:border-[#D4AF37] rounded-lg py-2.5 px-4 pl-10 text-white text-left placeholder-gray-500 focus:outline-none"
              />
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-200 mb-1">پټنوم (Password)</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0A192F] border border-gray-600 focus:border-[#D4AF37] rounded-lg py-2.5 px-4 pl-10 text-white text-left placeholder-gray-500 focus:outline-none"
              />
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-[#D4AF37]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D4AF37] hover:bg-[#c29f2e] text-[#0A192F] font-bold py-2.5 rounded-lg shadow-md transition disabled:opacity-50"
          >
            {loading ? 'سیستم ته د ننوتلو په حال کې...' : 'سیستم ته ننوتل'}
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
