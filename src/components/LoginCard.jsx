import React, { useState } from 'react';
import { supabase } from '../supabaseClient.js';
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';

export default function LoginCard({ lang = 'ps', t, onLoginSuccess, onOpenPasswordReset }) {
  const copy = t.login;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(copy.error);
      setLoading(false);
    } else {
      setLoading(false);
      if (onLoginSuccess) onLoginSuccess(data.session);
    }
  };

  return (
    <div dir={lang === 'en' ? 'ltr' : 'rtl'} className="w-full rounded-2xl border border-[#C8A24A]/40 bg-white p-5 shadow-lg sm:p-7">
      <h2 className="mb-5 text-center text-xl font-extrabold text-[#0F172A]">{copy.heading}</h2>
      {error && (
        <div role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-bold text-slate-700">{copy.emailLabel}</label>
          <div className="relative">
            <input
              id="login-email"
              type="email"
              required
              dir="ltr"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={copy.emailPlaceholder}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-left text-slate-900 outline-none focus:border-[#B8892E] focus:ring-2 focus:ring-[#C8A24A]/20"
            />
            <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
          </div>
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1 block text-sm font-bold text-slate-700">{copy.passLabel}</label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={copy.passPlaceholder}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-10 text-left text-slate-900 outline-none focus:border-[#B8892E] focus:ring-2 focus:ring-[#C8A24A]/20"
            />
            <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? copy.hideBtn : copy.showBtn}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-[#8C6214]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#B8892E] px-4 py-2.5 font-bold text-white transition hover:bg-[#8C6214] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? copy.submitting : copy.submitBtn}
        </button>
      </form>
      <button
        type="button"
        onClick={() => onOpenPasswordReset(email)}
        className="mt-4 w-full text-center text-sm font-semibold text-[#8C6214] hover:underline"
      >
        {copy.forgot}
      </button>
    </div>
  );
}
