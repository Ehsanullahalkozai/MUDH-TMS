import React, { useState } from 'react';
import { Fingerprint, KeyRound, X } from 'lucide-react';
import PatternGrid from './PatternGrid.jsx';
import { getQuickLoginErrorMessage } from '../utils/quickLoginAuth.js';

const LABELS = {
  ps: {
    pin: 'خپل پین کوډ ولیکئ',
    pattern: 'خپله ثبت شوې Pattern رسم کړئ',
    biometric: 'د ګوتې نښان / Face ID وکاروئ',
    submit: 'ننوتل',
    cancel: 'بېرته',
    pinLabel: 'پین کوډ (۴ یا ۶ عدده)',
  },
  dr: {
    pin: 'کد پین خود را وارد کنید',
    pattern: 'الگوی ثبت‌شده خود را رسم کنید',
    biometric: 'از اثر انگشت / Face ID استفاده کنید',
    submit: 'ورود',
    cancel: 'بازگشت',
    pinLabel: 'کد پین (۴ یا ۶ رقم)',
  },
  en: {
    pin: 'Enter your PIN code',
    pattern: 'Draw your saved Pattern',
    biometric: 'Use Fingerprint / Face ID',
    submit: 'Sign in',
    cancel: 'Back',
    pinLabel: 'PIN Code (4 or 6 digits)',
  },
};

export default function QuickLoginPrompt({ email, method, lang = 'ps', onCancel, onAuthenticate }) {
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const text = LABELS[lang] || LABELS.ps;

  const authenticate = async (value) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onAuthenticate(value);
    } catch (authError) {
      setError(getQuickLoginErrorMessage(authError, lang));
    } finally {
      setBusy(false);
      setSecret('');
    }
  };

  return (
    <section
      aria-label={method === 'pin' ? text.pin : method === 'pattern' ? text.pattern : text.biometric}
      className="mt-4 rounded-2xl border-2 border-[#C8A24A]/50 bg-gradient-to-br from-[#082C56] to-[#0B3A70] p-4 text-white shadow-lg"
      dir={lang === 'en' ? 'ltr' : 'rtl'}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#F4D77A]">
          {method === 'biometric' ? <Fingerprint size={19} /> : <KeyRound size={18} />}
          <span>{method === 'pin' ? text.pin : method === 'pattern' ? text.pattern : text.biometric}</span>
        </div>
        <button type="button" onClick={onCancel} aria-label={text.cancel} className="rounded-lg p-1.5 hover:bg-white/10">
          <X size={17} />
        </button>
      </div>

      <p dir="ltr" className="mb-3 text-center font-mono text-[11px] text-sky-100">{email}</p>

      {method === 'pin' && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (/^(?:\d{4}|\d{6})$/.test(secret)) authenticate(secret);
          }}
          className="space-y-3"
        >
          <label className="block text-center text-xs font-bold text-sky-100">
            <span className="mb-2 block">{text.pinLabel}</span>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              minLength={4}
              pattern="(?:\d{4}|\d{6})"
              value={secret}
              onChange={(event) => setSecret(event.target.value.replace(/\D/g, '').slice(0, 6))}
              className="input-box mx-auto w-full max-w-xs text-center font-mono tracking-[0.5em]"
              required
            />
          </label>
          <button type="submit" disabled={busy || !/^(?:\d{4}|\d{6})$/.test(secret)} className="btn-navy w-full py-2.5 text-sm font-bold disabled:opacity-50">
            {busy ? '…' : text.submit}
          </button>
        </form>
      )}

      {method === 'pattern' && (
        <PatternGrid
          onComplete={authenticate}
          disabled={busy}
          dark
          hintText={text.pattern}
        />
      )}

      {method === 'biometric' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => authenticate()}
          className="mx-auto flex h-24 w-24 flex-col items-center justify-center gap-2 rounded-full border-2 border-[#E5C158] bg-[#E5C158]/15 text-[#F4D77A] transition hover:bg-[#E5C158] hover:text-[#082C56] disabled:opacity-50"
        >
          <Fingerprint size={42} />
          <span className="text-[10px] font-bold">{busy ? '…' : text.submit}</span>
        </button>
      )}

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-950/60 p-2 text-center text-xs font-bold text-red-100">{error}</p>}
    </section>
  );
}
