import React, { useEffect, useState } from 'react';
import {
  Fingerprint,
  Grid3X3,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  ScanFace,
  ShieldAlert,
} from 'lucide-react';
import PatternGrid from './PatternGrid.jsx';
import PinKeypad from './PinKeypad.jsx';
import FaceIdScanner from './FaceIdScanner.jsx';
import { verifyBiometricCredential, verifyLockSecret } from '../utils/appLockCrypto.js';
import {
  clearLockoutState,
  getLockoutState,
  MAX_INTRUDER_ATTEMPTS,
  recordFailedAttempt,
  triggerSilentBreachAlert,
} from '../utils/zeroTrustSecurity.js';
import mudhLogo from '../../MUDH LOGO.jpg';

const LABELS = {
  ps: {
    faceTab: 'فیس آیډي (Face ID)',
    bioTab: 'د ګوتې نښان / سنسر',
    patternTab: 'نقطې (Pattern)',
    pinTab: 'پین کوډ (PIN)',
    bioFailed: 'بایومیټریک تصدیق ناکام شو.',
    bioPromptFailed: 'د ګوتې نښان یا مخ پېژندنې سنسر لغوه یا ناکام شو.',
    patternFailed: 'د نقطو نښلولو بڼه (Pattern) ناسمه ده!',
    pinFailed: 'پین کوډ ناسم دی! مهرباني وکړئ بیا هڅه وکړئ.',
    lockoutBanner: (mmss) =>
      `د پرله‌پسې ناسمو هڅو له امله قفل د ${mmss} لپاره وتړل شو او امنیتي خبرتیا ثبت شوه.`,
    attemptsWarn: (rem) => `خبرداری: یوازې ${rem} هڅه پاتې ده!`,
    waitingBio: 'د وسیلې سنسر فعال دی...',
    tapBio: 'د ګوتې نښان / Windows Hello / Touch ID سره خلاصول',
    bioSub: 'د مبایل یا کمپیوتر اصلي هارډویر سنسر کاروي.',
    drawPattern: 'خپله ثبت شوې بڼه پر نقطو راکاږئ',
    enterPin: (len) => `خپل ${len} عدده پین کوډ ووهئ`,
    forgotHelp: 'که قفل مو هېر شوی وي، له سوپر ادمین (احسان الله الکوزی) څخه د ریسټ غوښتنه وکړئ.',
    signOut: 'له حساب څخه وتل',
  },
  dr: {
    faceTab: 'فیس آیدی (Face ID)',
    bioTab: 'اثر انگشت / سنسور',
    patternTab: 'الگو (Pattern)',
    pinTab: 'کد پین (PIN)',
    bioFailed: 'تأیید بیومتریک ناموفق بود.',
    bioPromptFailed: 'سنسور اثر انگشت یا تشخیص چهره لغو یا ناموفق شد.',
    patternFailed: 'الگوی نقطه‌ها (Pattern) نادرست است!',
    pinFailed: 'کد پین نادرست است! لطفاً دوباره تلاش کنید.',
    lockoutBanner: (mmss) =>
      `به دلیل تلاش‌های ناموفق متوالی، صفحه برای ${mmss} قفل شد و هشدار امنیتی ثبت گردید.`,
    attemptsWarn: (rem) => `هشدار: تنها ${rem} تلاش دیگر باقی مانده است!`,
    waitingBio: 'سنسور دستگاه فعال است...',
    tapBio: 'باز کردن با اثر انگشت / Windows Hello / Touch ID',
    bioSub: 'از سنسور سخت‌افزاری اصلی موبایل یا کمپیوتر استفاده می‌کند.',
    drawPattern: 'الگوی ذخیره‌شده خود را رسم کنید',
    enterPin: (len) => `کد پین ${len} رقمی خود را وارد کنید`,
    forgotHelp: 'در صورت فراموشی قفل، از سوپر ادمین بخواهید قفل شما را بازنشانی کند.',
    signOut: 'خروج از حساب',
  },
  en: {
    faceTab: 'Face ID',
    bioTab: 'Fingerprint / Sensor',
    patternTab: 'Pattern',
    pinTab: 'PIN Code',
    bioFailed: 'Biometric verification failed.',
    bioPromptFailed: 'Biometric prompt was cancelled or failed.',
    patternFailed: 'Incorrect pattern! Please try again.',
    pinFailed: 'Incorrect PIN code! Please try again.',
    lockoutBanner: (mmss) =>
      `Intruder Protection: Locked for ${mmss} after 3 failed attempts. Silent security alert logged.`,
    attemptsWarn: (rem) => `Warning: ${rem} attempt(s) remaining before 15-minute lockout.`,
    waitingBio: 'Waiting for Biometric Sensor...',
    tapBio: 'Tap to Unlock with Fingerprint / Touch ID / Windows Hello',
    bioSub: 'Uses native WebAuthn hardware authenticator.',
    drawPattern: 'Draw your saved unlock pattern',
    enterPin: (len) => `Enter your ${len}-digit PIN`,
    forgotHelp: 'Forgot lock? Ask Super Admin to reset your App Lock.',
    signOut: 'Sign Out',
  },
};

export default function AppLockScreen({
  lang = 'ps',
  userId = '',
  userName = '',
  userEmail = '',
  lockConfig,
  onUnlocked,
  onLogout,
  logoutLabel,
  onHardwarePromptActive,
}) {
  const L = LABELS[lang] || LABELS.ps;
  const isRtl = lang !== 'en';
  const lockoutScope = `applock_${userId || userEmail || 'user'}`;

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
  const [lockState, setLockState] = useState(() => getLockoutState(lockoutScope));
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date());
      setLockState(getLockoutState(lockoutScope));
    }, 1000);
    return () => clearInterval(t);
  }, [lockoutScope]);

  // Notify global blur shield while camera Face ID is active
  useEffect(() => {
    if (!onHardwarePromptActive) return;
    onHardwarePromptActive(activeMethod === 'face' || verifyingBio);
    return () => onHardwarePromptActive(false);
  }, [activeMethod, verifyingBio, onHardwarePromptActive]);

  const handleSuccessUnlock = () => {
    clearLockoutState(lockoutScope);
    if (onHardwarePromptActive) onHardwarePromptActive(false);
    onUnlocked();
  };

  const registerFailure = (msg, methodType) => {
    const next = recordFailedAttempt(lockoutScope);
    setLockState(next);
    setHasError(true);
    setErrorMsg(msg);

    if (next.triggeredLockoutNow) {
      const typeMap = {
        pin: 'INTRUDER_LOCKOUT_PIN',
        pattern: 'INTRUDER_LOCKOUT_PATTERN',
        face: 'INTRUDER_LOCKOUT_FACE',
        biometric: 'INTRUDER_LOCKOUT_BIOMETRIC',
      };
      triggerSilentBreachAlert({
        targetUserId: userId || null,
        targetEmail: userEmail || 'unknown',
        breachType: typeMap[methodType] || 'INTRUDER_LOCKOUT',
        details: `3 failed ${methodType} unlock attempts triggered 15-minute intruder lockout`,
        attemptCount: MAX_INTRUDER_ATTEMPTS,
        lockoutMinutes: 15,
      });
    }

    setTimeout(() => setHasError(false), 900);
  };

  const handleBiometricUnlock = async () => {
    if (lockState.isLocked || verifyingBio) return;
    setVerifyingBio(true);
    setErrorMsg('');
    try {
      const ok = await verifyBiometricCredential(lockConfig.app_lock_webauthn_id);
      if (ok) {
        handleSuccessUnlock();
      } else {
        registerFailure(L.bioFailed, 'biometric');
      }
    } catch {
      registerFailure(L.bioPromptFailed, 'biometric');
    }
    setVerifyingBio(false);
  };

  const handlePatternComplete = async (patternStr) => {
    if (lockState.isLocked) return;
    const ok = await verifyLockSecret(patternStr, lockConfig.app_lock_pattern_hash);
    if (ok) {
      handleSuccessUnlock();
    } else {
      registerFailure(L.patternFailed, 'pattern');
    }
  };

  const handlePinComplete = async (pinStr) => {
    if (lockState.isLocked) return;
    const ok = await verifyLockSecret(pinStr, lockConfig.app_lock_pin_hash);
    if (ok) {
      handleSuccessUnlock();
    } else {
      registerFailure(L.pinFailed, 'pin');
    }
  };

  const formatCountdown = (totalSec) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const timeFormatted = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const remainingTries = Math.max(0, MAX_INTRUDER_ATTEMPTS - lockState.attempts);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#061428] via-[#0B254A] to-[#081529] px-4 py-6 text-white select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
    >
      {/* Top Status & Clock */}
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-2 flex items-center gap-2 rounded-full border border-[#C8A24A]/50 bg-white/10 px-4 py-1 text-[11px] font-bold text-[#E5C158]">
          <Lock size={13} />
          <span>MUDH-TMS • ZERO-TRUST</span>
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
              <span>{L.faceTab}</span>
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
              <span>{L.bioTab}</span>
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
              <span>{L.patternTab}</span>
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
              <span>{L.pinTab}</span>
            </button>
          )}
        </div>

        {/* 15-Minute Intruder Lockout OR Attempt Warning */}
        {(lockState.isLocked || errorMsg) && (
          <div className="mb-4 flex flex-col items-center gap-1.5 rounded-xl border border-red-400/70 bg-red-900/55 px-3 py-2.5 text-center text-xs font-bold text-red-100">
            <div className="flex items-center justify-center gap-2">
              {lockState.isLocked ? (
                <ShieldAlert size={16} className="shrink-0 text-red-300" />
              ) : (
                <AlertTriangle size={15} className="shrink-0 text-red-300" />
              )}
              <span>
                {lockState.isLocked
                  ? L.lockoutBanner(formatCountdown(lockState.remainingSeconds))
                  : errorMsg}
              </span>
            </div>
            {!lockState.isLocked && lockState.attempts > 0 && (
              <div className="text-[11px] font-extrabold text-amber-300">
                {L.attemptsWarn(remainingTries)}
              </div>
            )}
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
              disabled={lockState.isLocked}
              onVerified={() => handleSuccessUnlock()}
              onFailed={(msg) => registerFailure(msg, 'face')}
            />
          </div>
        )}

        {activeMethod === 'biometric' && hasBiometric && (
          <div className="flex flex-col items-center py-6 text-center">
            <button
              type="button"
              disabled={verifyingBio || lockState.isLocked}
              onClick={handleBiometricUnlock}
              className="group flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-[#E5C158] bg-[#E5C158]/15 text-[#E5C158] shadow-[0_0_30px_rgba(229,193,88,0.25)] transition hover:scale-105 hover:bg-[#E5C158] hover:text-[#082C56] disabled:opacity-50"
            >
              <Fingerprint size={48} />
            </button>
            <h3 className="mt-4 text-sm font-extrabold text-white">
              {verifyingBio ? L.waitingBio : L.tapBio}
            </h3>
            <p className="mt-1 text-[11px] text-sky-200/80">{L.bioSub}</p>
          </div>
        )}

        {activeMethod === 'pattern' && hasPattern && (
          <div className="py-1">
            <PatternGrid
              onComplete={handlePatternComplete}
              error={hasError}
              disabled={lockState.isLocked}
              dark={true}
              hintText={L.drawPattern}
            />
          </div>
        )}

        {activeMethod === 'pin' && hasPin && (
          <div className="py-1">
            <PinKeypad
              pinLength={pinLength}
              onComplete={handlePinComplete}
              error={hasError}
              disabled={lockState.isLocked}
              dark={true}
              label={L.enterPin(pinLength)}
            />
          </div>
        )}
      </div>

      {/* Bottom Help & Logout */}
      <div className="flex w-full max-w-md flex-col items-center gap-2 text-center">
        <p className="flex items-center gap-1.5 text-[11px] text-sky-200/75">
          <ShieldCheck size={13} className="text-[#E5C158]" />
          <span>{L.forgotHelp}</span>
        </p>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-600/20 px-4 py-2 text-xs font-bold text-red-200 hover:bg-red-600/40"
        >
          <LogOut size={14} />
          <span>{logoutLabel || L.signOut}</span>
        </button>
      </div>
    </div>
  );
}
