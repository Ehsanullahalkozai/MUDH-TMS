import React, { useEffect, useState } from 'react';
import { Fingerprint, Grid3X3, KeyRound, Trash2 } from 'lucide-react';
import PatternGrid from './PatternGrid.jsx';
import {
  enrollQuickLoginBiometric,
  enrollQuickLoginSecret,
  getQuickLoginErrorMessage,
  getQuickLoginStatus,
  removeQuickLoginBiometrics,
  removeQuickLoginSecret,
  setLocalQuickLoginAvailability,
} from '../utils/quickLoginAuth.js';

const LABELS = {
  en: {
    title: 'Account Quick Login',
    description: 'These credentials are verified by the server and can create a new session after sign-out.',
    pin: 'PIN Code',
    pattern: 'Pattern Lock',
    biometric: 'Fingerprint / Face ID',
    enabled: 'Enrolled',
    disabled: 'Not enrolled',
    pinLabel: 'Choose a 4- or 6-digit PIN',
    pinConfirm: 'Confirm PIN',
    savePin: 'Save PIN for Quick Login',
    savePattern: 'Save Pattern for Quick Login',
    drawPattern: 'Draw a pattern with at least 4 points',
    repeatPattern: 'Draw the same pattern again to confirm',
    enrollBiometric: 'Enroll this device',
    remove: 'Remove',
    removeAll: 'Remove all',
    loading: 'Loading enrollment status…',
    success: 'Quick-login credential updated.',
    pinMismatch: 'PINs do not match.',
    patternMismatch: 'Patterns do not match. Draw them again.',
    useDevice: 'Use your platform biometric (Windows Hello, Touch ID, or device fingerprint).',
  },
  dr: {
    title: 'ورود سریع حساب',
    description: 'این اطلاعات در سرور تأیید می‌شوند و پس از خروج نیز نشست جدید ایجاد می‌کنند.',
    pin: 'کد پین',
    pattern: 'قفل الگو',
    biometric: 'اثر انگشت / Face ID',
    enabled: 'ثبت شده',
    disabled: 'ثبت نشده',
    pinLabel: 'یک پین ۴ یا ۶ رقمی انتخاب کنید',
    pinConfirm: 'تأیید پین',
    savePin: 'ذخیره پین برای ورود سریع',
    savePattern: 'ذخیره الگو برای ورود سریع',
    drawPattern: 'الگویی با حداقل ۴ نقطه رسم کنید',
    repeatPattern: 'برای تأیید همان الگو را دوباره رسم کنید',
    enrollBiometric: 'ثبت این دستگاه',
    remove: 'حذف',
    removeAll: 'حذف همه',
    loading: 'در حال بارگذاری وضعیت ثبت…',
    success: 'اطلاعات ورود سریع به‌روز شد.',
    pinMismatch: 'پین‌ها مطابقت ندارند.',
    patternMismatch: 'الگوها مطابقت ندارند. دوباره رسم کنید.',
    useDevice: 'از بیومتریک دستگاه (Windows Hello، Touch ID یا اثر انگشت) استفاده کنید.',
  },
  ps: {
    title: 'د حساب چټک ننوتل',
    description: 'دا معلومات په سرور کې تاییدېږي او له وتلو وروسته هم نوې ناسته جوړولای شي.',
    pin: 'پین کوډ',
    pattern: 'Pattern قفل',
    biometric: 'ګوته / Face ID',
    enabled: 'ثبت شوی',
    disabled: 'ثبت شوی نه دی',
    pinLabel: '۴ یا ۶ عدده پین وټاکئ',
    pinConfirm: 'پین بیا ولیکئ',
    savePin: 'د چټک ننوتلو لپاره پین ثبتول',
    savePattern: 'د چټک ننوتلو لپاره بڼه ثبتول',
    drawPattern: 'لږ تر لږه د ۴ نقطو بڼه رسم کړئ',
    repeatPattern: 'د تایید لپاره هماغه بڼه بیا رسم کړئ',
    enrollBiometric: 'دا وسیله ثبتول',
    remove: 'لرې کول',
    removeAll: 'ټول لرې کول',
    loading: 'د ثبت حالت لوډ کېږي…',
    success: 'د چټک ننوتلو معلومات نوي شول.',
    pinMismatch: 'پینونه یو شان نه دي.',
    patternMismatch: 'بڼې یو شان نه دي. بیا یې رسم کړئ.',
    useDevice: 'د وسیلې بایومیټریک وکاروئ (Windows Hello، Touch ID یا د ګوتې نښان).',
  },
};

export default function QuickLoginEnrollmentPanel({ email, lang = 'ps' }) {
  const text = LABELS[lang] || LABELS.ps;
  const [status, setStatus] = useState({ pin: false, pattern: false, biometric: false });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pin, setPin] = useState('');
  const [pinConfirmation, setPinConfirmation] = useState('');
  const [patternStep, setPatternStep] = useState(1);
  const [patternDraft, setPatternDraft] = useState('');

  const persistStatus = (nextStatus) => {
    setStatus(nextStatus);
    setLocalQuickLoginAvailability(email, nextStatus);
  };

  useEffect(() => {
    let active = true;
    getQuickLoginStatus()
      .then((result) => {
        if (active) persistStatus(result);
      })
      .catch((statusError) => {
        if (active) setError(getQuickLoginErrorMessage(statusError, lang));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [email, lang]);

  const saveSecret = async (method, secret) => {
    setBusy(method);
    setError('');
    setMessage('');
    try {
      await enrollQuickLoginSecret(method, secret);
      const next = { ...status, [method]: true };
      persistStatus(next);
      setMessage(text.success);
      if (method === 'pin') {
        setPin('');
        setPinConfirmation('');
      } else {
        setPatternStep(1);
        setPatternDraft('');
      }
    } catch (enrollError) {
      setError(getQuickLoginErrorMessage(enrollError, lang));
    } finally {
      setBusy('');
    }
  };

  const removeSecret = async (method) => {
    setBusy(method);
    setError('');
    setMessage('');
    try {
      await removeQuickLoginSecret(method);
      const next = { ...status, [method]: false };
      persistStatus(next);
      setMessage(text.success);
    } catch (removeError) {
      setError(getQuickLoginErrorMessage(removeError, lang));
    } finally {
      setBusy('');
    }
  };

  const onPinSubmit = (event) => {
    event.preventDefault();
    if (pin !== pinConfirmation) {
      setError(text.pinMismatch);
      return;
    }
    saveSecret('pin', pin);
  };

  const onPatternComplete = (pattern) => {
    setError('');
    if (patternStep === 1) {
      setPatternDraft(pattern);
      setPatternStep(2);
      return;
    }
    if (pattern !== patternDraft) {
      setPatternStep(1);
      setPatternDraft('');
      setError(text.patternMismatch);
      return;
    }
    saveSecret('pattern', pattern);
  };

  const enrollBiometric = async () => {
    setBusy('biometric');
    setError('');
    setMessage('');
    try {
      await enrollQuickLoginBiometric();
      const next = { ...status, biometric: true };
      persistStatus(next);
      setMessage(text.success);
    } catch (enrollError) {
      setError(getQuickLoginErrorMessage(enrollError, lang));
    } finally {
      setBusy('');
    }
  };

  const removeBiometrics = async () => {
    setBusy('biometric');
    setError('');
    setMessage('');
    try {
      await removeQuickLoginBiometrics();
      const next = { ...status, biometric: false };
      persistStatus(next);
      setMessage(text.success);
    } catch (removeError) {
      setError(getQuickLoginErrorMessage(removeError, lang));
    } finally {
      setBusy('');
    }
  };

  const cardClass = 'rounded-2xl border border-slate-200 bg-white p-4';
  const statusClass = (enabled) => `rounded-full px-2 py-1 text-[10px] font-extrabold ${enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`;

  return (
    <section className="space-y-4" dir={lang === 'en' ? 'ltr' : 'rtl'}>
      <div>
        <h3 className="text-sm font-extrabold text-[#0B3A70]">{text.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{text.description}</p>
        {loading && <p className="mt-2 text-xs text-slate-500">{text.loading}</p>}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><KeyRound size={17} />{text.pin}</h4>
            <span className={statusClass(status.pin)}>{status.pin ? text.enabled : text.disabled}</span>
          </div>
          <form onSubmit={onPinSubmit} className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-600">
              <span>{text.pinLabel}</span>
              <input
                type="password"
                required
                inputMode="numeric"
                autoComplete="new-password"
                minLength={4}
                maxLength={6}
                pattern="(?:\d{4}|\d{6})"
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="input-box mt-1 w-full text-center font-mono tracking-[0.4em]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              <span>{text.pinConfirm}</span>
              <input
                type="password"
                required
                inputMode="numeric"
                autoComplete="new-password"
                minLength={4}
                maxLength={6}
                pattern="(?:\d{4}|\d{6})"
                value={pinConfirmation}
                onChange={(event) => setPinConfirmation(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="input-box mt-1 w-full text-center font-mono tracking-[0.4em]"
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={busy !== '' || loading} className="btn-navy flex-1 py-2 text-xs font-bold disabled:opacity-50">
                {busy === 'pin' ? '…' : text.savePin}
              </button>
              {status.pin && (
                <button type="button" disabled={busy !== ''} onClick={() => removeSecret('pin')} aria-label={text.remove} className="rounded-lg border border-red-200 px-3 text-red-700 hover:bg-red-50">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </form>
        </div>

        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Grid3X3 size={17} />{text.pattern}</h4>
            <span className={statusClass(status.pattern)}>{status.pattern ? text.enabled : text.disabled}</span>
          </div>
          <p className="mb-2 text-xs font-bold text-slate-600">
            {patternStep === 1 ? text.drawPattern : text.repeatPattern}
          </p>
          <PatternGrid
            onComplete={onPatternComplete}
            disabled={busy !== '' || loading}
            dark={false}
            hintText={patternStep === 1 ? text.drawPattern : text.repeatPattern}
          />
          {status.pattern && (
            <button type="button" disabled={busy !== ''} onClick={() => removeSecret('pattern')} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">
              <Trash2 size={14} />{text.remove}
            </button>
          )}
        </div>

        <div className={`${cardClass} lg:col-span-2`}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><Fingerprint size={17} />{text.biometric}</h4>
            <span className={statusClass(status.biometric)}>{status.biometric ? text.enabled : text.disabled}</span>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-slate-600">{text.useDevice}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy !== '' || loading} onClick={enrollBiometric} className="rounded-xl bg-[#0B3A70] px-4 py-2 text-xs font-extrabold text-[#F4D77A] disabled:opacity-50">
              {busy === 'biometric' ? '…' : text.enrollBiometric}
            </button>
            {status.biometric && (
              <button type="button" disabled={busy !== ''} onClick={removeBiometrics} className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50">
                <Trash2 size={14} />{text.removeAll}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-bold text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-xs font-bold text-emerald-800">{message}</p>}
    </section>
  );
}
