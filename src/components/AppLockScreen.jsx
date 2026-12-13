import React, { useEffect, useState } from 'react';
import { Fingerprint, Grid3X3, KeyRound, Lock, LogOut, ShieldCheck, AlertTriangle, ScanFace } from 'lucide-react';
import PatternGrid from './PatternGrid.jsx';
import PinKeypad from './PinKeypad.jsx';
import FaceIdScanner from './FaceIdScanner.jsx';
import { verifyBiometricCredential, verifyLockSecret } from '../utils/appLockCrypto.js';
import mudhLogo from '../../MUDH LOGO.jpg';

export default function AppLockScreen({
  lang = 'ps',
  userName = '',
  userEmail = '',
  lockConfig,
  onUnlocked,
  onLogout,
}) {
  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const hasFaceCamera = Boolean(lockConfig?.app_lock_face_enabled && lockConfig?.app_lock_face_descriptor);
  const hasBiometric = Boolean(lockConfig?.app_lock_biometric_enabled && lockConfig?.app_lock_webauthn_id);
  const hasPattern = Boolean(lockConfig?.app_lock_pattern_hash);
  const hasPin = Boolean(lockConfig?.app_lock_pin_hash);
  const pinLength = lockConfig?.app_lock_pin_length === 6 ? 6 : 4;

  const getDefaultTab = () => {
    const pref = lockConfig?.app_lock_method;
    if (pref === 'face' && hasFaceCamera) return 'face';
    if (pref === 'biometric' && hasBiometric) return 'biometric';
    if (pref === 'pattern' && hasPattern) return 'pattern';
    if (pref === 'pin' && hasPin) return 'pin';
    if (hasFaceCamera) return 'face';
    if (hasBiometric) return 'biometric';
    if (hasPattern) return 'pattern';
    return 'pin';
  };

  const [activeMethod, setActiveMethod] = useState(getDefaultTab);
  const [errorMsg, setErrorMsg] = useState('');
  const [hasError, setHasError] = useState(false);
  const [verifyingBio, setVerifyingBio] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec]);

  const registerFailure = (msg) => {
    const nextCount = failedAttempts + 1;
    setFailedAttempts(nextCount);
    setHasError(true);
    setErrorMsg(msg);
    if (nextCount >= 5) {
      setCooldownSec(30);
      setFailedAttempts(0);
    }
    setTimeout(() => setHasError(false), 900);
  };

  const handleBiometricUnlock = async () => {
    if (cooldownSec > 0 || verifyingBio) return;
    setVerifyingBio(true);
    setErrorMsg('');
    try {
      const ok = await verifyBiometricCredential(lockConfig.app_lock_webauthn_id);
      if (ok) {
        onUnlocked();
      } else {
        registerFailure(
          isPs
            ? 'بایومیټریک تصدیق ناکام شو.'
            : isEn
            ? 'Biometric verification failed.'
            : 'تأیید بیومتریک ناموفق بود.'
        );
      }
    } catch (err) {
      registerFailure(
        err?.message ||
          (isPs
            ? 'د ګوتې نښان یا مخ پېژندنې سنسر لغوه یا ناکام شو.'
            : isEn
            ? 'Biometric prompt was cancelled or failed.'
            : 'سنسور اثر انگشت یا تشخیص چهره لغو یا ناموفق شد.')
      );
    }
    setVerifyingBio(false);
  };

  const handlePatternComplete = async (patternStr) => {
    if (cooldownSec > 0) return;
    const ok = await verifyLockSecret(patternStr, lockConfig.app_lock_pattern_hash);
    if (ok) {
      onUnlocked();
    } else {
      registerFailure(
        isPs
          ? 'د نقطو نښلولو بڼه (Pattern) ناسمه ده!'
          : isEn
          ? 'Incorrect pattern! Please try again.'
          : 'الگوی نقطه‌ها (Pattern) نادرست است!'
      );
    }
  };

  const handlePinComplete = async (pinStr) => {
    if (cooldownSec > 0) return;
    const ok = await verifyLockSecret(pinStr, lockConfig.app_lock_pin_hash);
    if (ok) {
      onUnlocked();
    } else {
      registerFailure(
        isPs
          ? 'پین کوډ ناسم دی! مهرباني وکړئ بیا هڅه وکړئ.'
          : isEn
          ? 'Incorrect PIN code!'
          : 'کد پین نادرست است!'
      );
    }
  };

  const timeFormatted = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#061428] via-[#0B254A] to-[#081529] px-4 py-6 text-white"
    >
      {/* Top Status & Clock */}
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-2 flex items-center gap-2 rounded-full border border-[#C8A24A]/50 bg-white/10 px-4 py-1 text-[11px] font-bold text-[#E5C158]">
          <Lock size={13} />
          <span>MUDH-TMS</span>
        </div>

        <div dir="ltr" className="font-mono text-3xl font-extrabold tracking-wider text-white sm:text-4xl">
          {timeFormatted}
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5">
          <img src={mudhLogo} alt="MUDH" className="h-9 w-9 rounded-full bg-white object-contain p-0.5" />
          <div className="text-start">
            <div className="text-xs font-extrabold text-white">{userName}</div>
            <div dir="ltr" className="text-start font-mono text-[10px] text-sky-200/80">
              {userEmail}
            </div>
          </div>
        </div>
      </div>

      {/* Main Unlock Card */}
      <div className="my-5 w-full max-w-md rounded-3xl border-2 border-[#C8A24A]/60 bg-[#0F2342]/90 p-5 shadow-2xl backdrop-blur-md">
        {/* Method Switcher Tabs (only show configured methods) */}
        <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
          {hasFaceCamera && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setActiveMethod('face');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeMethod === 'face'
                  ? 'bg-[#E5C158] text-[#082C56] shadow'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              <ScanFace size={15} />
              <span>{isPs ? 'فیس آیډي (Face ID)' : isEn ? 'Face ID' : 'فیس آیدی (Face ID)'}</span>
            </button>
          )}

          {hasBiometric && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setActiveMethod('biometric');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeMethod === 'biometric'
                  ? 'bg-[#E5C158] text-[#082C56] shadow'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              <Fingerprint size={15} />
              <span>{isPs ? 'ګوته / سنسر' : isEn ? 'Fingerprint / Hello' : 'اثر انگشت / سنسور'}</span>
            </button>
          )}

          {hasPattern && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setActiveMethod('pattern');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeMethod === 'pattern'
                  ? 'bg-[#E5C158] text-[#082C56] shadow'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              <Grid3X3 size={15} />
              <span>{isPs ? 'نقطې (Pattern)' : isEn ? 'Pattern' : 'الگو (Pattern)'}</span>
            </button>
          )}

          {hasPin && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setActiveMethod('pin');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                activeMethod === 'pin'
                  ? 'bg-[#E5C158] text-[#082C56] shadow'
                  : 'bg-white/10 text-sky-100 hover:bg-white/20'
              }`}
            >
              <KeyRound size={15} />
              <span>{isPs ? 'پین کوډ (PIN)' : isEn ? 'PIN Code' : 'کد پین (PIN)'}</span>
            </button>
          )}
        </div>

        {/* Error or Cooldown Banner */}
        {(errorMsg || cooldownSec > 0) && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-red-400/60 bg-red-900/50 px-3 py-2 text-center text-xs font-bold text-red-100">
            <AlertTriangle size={15} className="shrink-0 text-red-300" />
            <span>
              {cooldownSec > 0
                ? isPs
                  ? `زیاتې ناسمې هڅې! ${cooldownSec} ثانیې انتظار وکړئ.`
                  : isEn
                  ? `Too many attempts! Wait ${cooldownSec}s.`
                  : `تلاش‌های ناموفق زیاد! ${cooldownSec} ثانیه صبر کنید.`
                : errorMsg}
            </span>
          </div>
        )}

        {/* Active Method Area */}
        {activeMethod === 'face' && hasFaceCamera && (
          <div className="py-2">
            <FaceIdScanner
              mode="verify"
              storedDescriptor={lockConfig.app_lock_face_descriptor}
              lang={lang}
              dark={true}
              disabled={cooldownSec > 0}
              onVerified={() => onUnlocked()}
              onFailed={(msg) => registerFailure(msg)}
            />
          </div>
        )}

        {activeMethod === 'biometric' && hasBiometric && (
          <div className="flex flex-col items-center py-6 text-center">
            <button
              type="button"
              disabled={verifyingBio || cooldownSec > 0}
              onClick={handleBiometricUnlock}
              className="group flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-[#E5C158] bg-[#E5C158]/15 text-[#E5C158] shadow-[0_0_30px_rgba(229,193,88,0.25)] transition hover:scale-105 hover:bg-[#E5C158] hover:text-[#082C56] disabled:opacity-50"
            >
              <Fingerprint size={48} />
            </button>
            <h3 className="mt-4 text-sm font-extrabold text-white">
              {verifyingBio
                ? isPs
                  ? 'د مبایل سنسر فعال دی...'
                  : isEn
                  ? 'Waiting for Biometric Sensor...'
                  : 'در انتظار سنسور بیومتریک...'
                : isPs
                ? 'د ګوتې نښان یا Face ID سره خلاصول'
                : isEn
                ? 'Tap to Unlock with Fingerprint / Face ID'
                : 'برای باز کردن با اثر انگشت یا چهره لمس کنید'}
            </h3>
            <p className="mt-1 text-[11px] text-sky-200/80">
              {isPs
                ? 'پورته تڼۍ ووهئ تر څو ستاسو د مبایل اصلي سنسر فعال شي.'
                : isEn
                ? 'Uses native WebAuthn platform biometric sensor.'
                : 'با فشردن دکمه بالا سنسور اصلی موبایل فعال می‌شود.'}
            </p>
          </div>
        )}

        {activeMethod === 'pattern' && hasPattern && (
          <div className="py-1">
            <PatternGrid
              onComplete={handlePatternComplete}
              error={hasError}
              disabled={cooldownSec > 0}
              dark={true}
              hintText={
                isPs
                  ? 'خپله ثبت شوې کرښه پر نقطو راکاږئ'
                  : isEn
                  ? 'Draw your saved unlock pattern'
                  : 'الگوی ذخیره‌شده خود را رسم کنید'
              }
            />
          </div>
        )}

        {activeMethod === 'pin' && hasPin && (
          <div className="py-1">
            <PinKeypad
              pinLength={pinLength}
              onComplete={handlePinComplete}
              error={hasError}
              disabled={cooldownSec > 0}
              dark={true}
              label={
                isPs
                  ? `خپل ${pinLength} عدده پین کوډ ووهئ`
                  : isEn
                  ? `Enter your ${pinLength}-digit PIN`
                  : `کد پین ${pinLength} رقمی خود را وارد کنید`
              }
            />
          </div>
        )}
      </div>

      {/* Bottom Help & Logout */}
      <div className="flex w-full max-w-md flex-col items-center gap-2 text-center">
        <p className="flex items-center gap-1.5 text-[11px] text-sky-200/75">
          <ShieldCheck size={13} className="text-[#E5C158]" />
          <span>
            {isPs
              ? 'که قفل مو هېر شوی وي، له سوپر اډمین (احسان الله الکوزی) څخه د ریسټ غوښتنه وکړئ.'
              : isEn
              ? 'Forgot lock? Ask Super Admin to reset your App Lock.'
              : 'در صورت فراموشی قفل، از سوپر ادمین بخواهید قفل شما را ریست کند.'}
          </span>
        </p>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-600/20 px-4 py-2 text-xs font-bold text-red-200 hover:bg-red-600/40"
        >
          <LogOut size={14} />
          <span>{isPs ? 'له حساب څخه وتل' : isEn ? 'Sign Out' : 'خروج از حساب'}</span>
        </button>
      </div>
    </div>
  );
}
