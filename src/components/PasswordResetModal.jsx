import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';

const normalizePhone = (phone) => String(phone || '').replace(/\D/g, '');

export default function PasswordResetModal({ onClose, userEmail = '', lang = 'ps', embedded = false }) {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState(userEmail);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isEnglish = lang === 'en';
  const isDari = lang === 'dr';
  const text = isEnglish
    ? {
        title: embedded ? 'Change password' : 'Reset or change password',
        email: 'Registered email',
        phone: 'Registered international phone number',
        password: 'New password',
        confirmPassword: 'Confirm new password',
        submit: session ? 'Change password' : 'Send recovery email',
        close: 'Close',
        sent: 'If this email is registered, a password recovery link has been sent.',
        changed: 'Your password has been changed.',
        passwordMismatch: 'Passwords do not match.',
        passwordLength: 'Password must be at least 8 characters.',
        emailMismatch: 'Enter the email address for your current account.',
        phoneMismatch: 'The phone number does not match your registered profile.',
        profileMissing: 'Your profile could not be found. Contact an administrator.',
      }
    : isDari
    ? {
        title: embedded ? 'تغییر رمز عبور' : 'بازیابی یا تغییر رمز عبور',
        email: 'ایمیل ثبت‌شده',
        phone: 'شماره بین‌المللی ثبت‌شده',
        password: 'رمز عبور جدید',
        confirmPassword: 'تأیید رمز عبور جدید',
        submit: session ? 'تغییر رمز عبور' : 'ارسال ایمیل بازیابی',
        close: 'بستن',
        sent: 'اگر این ایمیل ثبت شده باشد، پیوند بازیابی رمز ارسال شده است.',
        changed: 'رمز عبور شما تغییر کرد.',
        passwordMismatch: 'رمزهای عبور مطابقت ندارند.',
        passwordLength: 'رمز عبور باید حداقل ۸ نویسه باشد.',
        emailMismatch: 'ایمیل حساب فعلی خود را وارد کنید.',
        phoneMismatch: 'شماره با پروفایل ثبت‌شده مطابقت ندارد.',
        profileMissing: 'پروفایل شما پیدا نشد. با مدیر تماس بگیرید.',
      }
    : {
        title: embedded ? 'پټنوم بدلول' : 'د پټنوم بیا تنظیم یا بدلول',
        email: 'ثبت شوی برېښنالیک',
        phone: 'ثبت شوې نړیواله د ټیلیفون شمېره',
        password: 'نوی پټنوم',
        confirmPassword: 'نوی پټنوم بیا ولیکئ',
        submit: session ? 'پټنوم بدلول' : 'د بیا تنظیم برېښنالیک لېږل',
        close: 'بندول',
        sent: 'که دا برېښنالیک ثبت وي، د پټنوم د بیا تنظیم لینک لېږل شوی.',
        changed: 'ستاسو پټنوم بدل شو.',
        passwordMismatch: 'پټنومونه یو شان نه دي.',
        passwordLength: 'پټنوم باید لږ تر لږه ۸ توري ولري.',
        emailMismatch: 'د خپل اوسني حساب برېښنالیک ولیکئ.',
        phoneMismatch: 'شمېره له ثبت شوي پروفایل سره سمون نه لري.',
        profileMissing: 'ستاسو پروفایل ونه موندل شو. له مدیر سره اړیکه ونیسئ.',
      };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data?.session || null);
      if (data?.session?.user?.email) setEmail((currentEmail) => currentEmail || data.session.user.email);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (!session) {
        const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (recoveryError) throw recoveryError;
        setMessage(text.sent);
        return;
      }

      if (email.trim().toLowerCase() !== (session.user.email || '').toLowerCase()) {
        setError(text.emailMismatch);
        return;
      }
      if (password.length < 8) {
        setError(text.passwordLength);
        return;
      }
      if (password !== confirmPassword) {
        setError(text.passwordMismatch);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('email, phone_number')
        .eq('id', session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        setError(text.profileMissing);
        return;
      }
      if ((profile.email || '').toLowerCase() !== email.trim().toLowerCase()) {
        setError(text.emailMismatch);
        return;
      }
      if (!profile.phone_number || normalizePhone(profile.phone_number) !== normalizePhone(phone)) {
        setError(text.phoneMismatch);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage(text.changed);
      setPassword('');
      setConfirmPassword('');
    } catch (submitError) {
      setError(submitError.message || String(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const formContent = (
    <section
      aria-labelledby="password-reset-title"
      aria-modal={embedded ? undefined : 'true'}
      className={`w-full ${embedded ? '' : 'max-w-md rounded-2xl border border-[#C8A24A]/50 bg-[#FAF8F2] p-6 shadow-xl sm:p-8'}`}
      dir={isEnglish ? 'ltr' : 'rtl'}
      role={embedded ? undefined : 'dialog'}
    >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="password-reset-title" className="text-lg font-extrabold text-[#0B3A70]">
            {text.title}
          </h2>
          {!embedded && (
            <button type="button" onClick={onClose} aria-label={text.close} className="rounded-lg p-1.5 hover:bg-slate-200">
              <X size={20} />
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-sm text-slate-600">{isEnglish ? 'Loading…' : isDari ? 'در حال بارگذاری…' : '...'}</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-bold text-slate-700">
              <span>{text.email}</span>
              <input
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input-box w-full text-left"
              />
            </label>

            {session ? (
              <>
                <label className="block space-y-1.5 text-sm font-bold text-slate-700">
                  <span>{text.phone}</span>
                  <InternationalPhoneInput value={phone} onChange={setPhone} />
                </label>
                <label className="block space-y-1.5 text-sm font-bold text-slate-700">
                  <span>{text.password}</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="input-box w-full"
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-bold text-slate-700">
                  <span>{text.confirmPassword}</span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className="input-box w-full"
                  />
                </label>
              </>
            ) : null}

            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{message}</p>}

            <button
              type="submit"
              disabled={submitting || loading || Boolean(message)}
              className="btn-navy w-full py-3 font-bold disabled:opacity-60"
            >
              {submitting ? (isEnglish ? 'Please wait…' : isDari ? 'لطفاً صبر کنید…' : '...') : text.submit}
            </button>
          </form>
        )}
    </section>
  );

  if (embedded) return formContent;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 sm:p-6" role="presentation">
      {formContent}
    </div>
  );
}
