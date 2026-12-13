import React, { useState } from 'react';
import { ShieldAlert, Cpu, Fingerprint, RefreshCw, LogOut, CheckCircle2, Lock } from 'lucide-react';
import { registerBiometricCredential, isWebAuthnSupported } from '../utils/appLockCrypto.js';

const TEXT = {
  ps: {
    badge: 'د صفر-باور (Zero-Trust) امنیتي دروازه',
    titlePending: 'نامعلومه وسیله ودرول شوه — د سوپر ادمین اجازه اړینه ده',
    titleRevoked: 'د دې وسیلې لاسرسی بند شوی دی',
    descPending:
      'که څه هم ایمیل او پاسورډ سم دي، خو دا مبایل یا کمپیوتر ستاسو د تایید شوي وسایلو (Device DNA) په لیست کې نشته. تر هغه چې سوپر ادمین دا وسیله تایید نه کړي، سیستم ته داخلېدلی نشئ.',
    descRevoked:
      'دا وسیله د سوپر ادمین لخوا لغوه او بنده شوې ده. سیستم ته د ننوتلو اجازه نلرئ.',
    dnaLabel: 'د وسیلې کوډ شوی هویت (Device DNA - SHA-512)',
    deviceLabel: 'وسیله او براوزر',
    bindHwBtn: 'د دې وسیلې هارډویر کلید (WebAuthn) تړل',
    bindHwOk: 'د دې وسیلې هارډویر کلید خوندي شو؛ اوس د سوپر ادمین تایید ته انتظار وکړئ.',
    recheckBtn: 'د سوپر ادمین تایید بیا کتل',
    checking: 'کتنه روانه ده...',
    logoutBtn: 'له حساب څخه وتل',
  },
  dr: {
    badge: 'دروازه امنیتی اعتماد صفر (Zero-Trust)',
    titlePending: 'دستگاه ناشناس متوقف شد — تأیید سوپر ادمین ضروری است',
    titleRevoked: 'دسترسی این دستگاه مسدود شده است',
    descPending:
      'با وجود صحت ایمیل و رمز عبور، این موبایل یا کمپیوتر در فهرست دستگاه‌های معتبر (Device DNA) ثبت نشده است. تا زمانی که سوپر ادمین این دستگاه را تأیید نکند، اجازه ورود به سیستم را ندارید.',
    descRevoked:
      'این دستگاه توسط سوپر ادمین لغو و مسدود گردیده است. اجازه ورود به سیستم وجود ندارد.',
    dnaLabel: 'شناسه رمزنگاری‌شده دستگاه (Device DNA - SHA-512)',
    deviceLabel: 'دستگاه و مرورگر',
    bindHwBtn: 'اتصال کلید سخت‌افزاری این دستگاه (WebAuthn)',
    bindHwOk: 'کلید سخت‌افزاری ثبت شد؛ اکنون منتظر تأیید سوپر ادمین بمانید.',
    recheckBtn: 'بررسی مجدد تأیید سوپر ادمین',
    checking: 'در حال بررسی...',
    logoutBtn: 'خروج از حساب',
  },
  en: {
    badge: 'Zero-Trust Device DNA Gate',
    titlePending: 'Unrecognized Device Blocked — Super Admin Approval Required',
    titleRevoked: 'Access Revoked for This Device',
    descPending:
      'Even with valid credentials, this device is not registered in the approved Hardware-Bound Device DNA list. Access remains blocked until the Super Admin authorizes this device.',
    descRevoked:
      'This device has been permanently revoked by the Super Admin and cannot access privileged controls.',
    dnaLabel: 'Encrypted Device DNA (SHA-512)',
    deviceLabel: 'Device & Browser',
    bindHwBtn: 'Bind WebAuthn Hardware Key',
    bindHwOk: 'Hardware key attached; waiting for Super Admin approval.',
    recheckBtn: 'Check Approval Status',
    checking: 'Checking...',
    logoutBtn: 'Sign Out',
  },
};

export default function ZeroTrustDeviceGate({
  lang = 'ps',
  user,
  profile,
  status = 'pending', // 'pending' | 'revoked'
  deviceInfo,
  onRecheck,
  onLogout,
}) {
  const t = TEXT[lang] || TEXT.ps;
  const isRtl = lang !== 'en';
  const [checking, setChecking] = useState(false);
  const [hwMsg, setHwMsg] = useState('');
  const [hwKeyId, setHwKeyId] = useState('');

  const handleBindHardwareKey = async () => {
    setHwMsg('');
    try {
      const { credentialId } = await registerBiometricCredential({
        userId: user?.id,
        email: user?.email || profile?.email,
        displayName: profile?.full_name || user?.email,
      });
      setHwKeyId(credentialId);
      setHwMsg(t.bindHwOk);
      if (onRecheck) await onRecheck(credentialId);
    } catch (err) {
      setHwMsg(err?.message || 'Hardware key registration cancelled.');
    }
  };

  const handleCheckAgain = async () => {
    if (!onRecheck) return;
    setChecking(true);
    await onRecheck(hwKeyId || null);
    setChecking(false);
  };

  const shortDna = deviceInfo?.deviceDnaHash
    ? `${deviceInfo.deviceDnaHash.slice(0, 20)}...${deviceInfo.deviceDnaHash.slice(-20)}`
    : '—';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[110] flex min-h-screen items-center justify-center overflow-y-auto bg-gradient-to-b from-[#050E1D] via-[#0B2040] to-[#061224] p-4 text-white"
    >
      <div className="w-full max-w-lg rounded-3xl border-2 border-red-500/70 bg-[#0D1E38]/95 p-6 shadow-2xl backdrop-blur-md">
        <div className="mb-4 flex items-center justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-red-400/50 bg-red-500/15 px-4 py-1 text-xs font-extrabold text-red-200">
            <ShieldAlert size={15} />
            <span>{t.badge}</span>
          </span>
        </div>

        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#E5C158]/60 bg-[#E5C158]/10 text-[#E5C158]">
          {status === 'revoked' ? <Lock size={34} className="text-red-400" /> : <Cpu size={34} />}
        </div>

        <h1 className="text-center text-base font-extrabold text-white sm:text-lg">
          {status === 'revoked' ? t.titleRevoked : t.titlePending}
        </h1>

        <p className="mt-2 text-center text-xs leading-relaxed text-sky-100/85">
          {status === 'revoked' ? t.descRevoked : t.descPending}
        </p>

        <div className="mt-5 space-y-2.5 rounded-2xl border border-white/15 bg-black/30 p-4 text-xs">
          <div>
            <div className="text-[10px] font-bold text-sky-300/80">{t.deviceLabel}</div>
            <div className="mt-0.5 font-bold text-white">{deviceInfo?.deviceLabel || 'Unknown'}</div>
            <div dir="ltr" className="text-start font-mono text-[10px] text-sky-200/70">
              {deviceInfo?.platformInfo}
            </div>
          </div>
          <div className="border-t border-white/10 pt-2">
            <div className="text-[10px] font-bold text-[#E5C158]">{t.dnaLabel}</div>
            <div dir="ltr" className="mt-0.5 break-all text-start font-mono text-[11px] font-bold text-emerald-300">
              {shortDna}
            </div>
          </div>
        </div>

        {hwMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/60 p-2.5 text-xs font-bold text-emerald-200">
            <CheckCircle2 size={15} />
            <span>{hwMsg}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {status !== 'revoked' && (
            <>
              <button
                type="button"
                disabled={checking}
                onClick={handleCheckAgain}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E5C158] px-4 py-2.5 text-xs font-extrabold text-[#082C56] shadow hover:brightness-105 disabled:opacity-60"
              >
                <RefreshCw size={15} className={checking ? 'animate-spin' : ''} />
                <span>{checking ? t.checking : t.recheckBtn}</span>
              </button>

              {isWebAuthnSupported() && (
                <button
                  type="button"
                  onClick={handleBindHardwareKey}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C8A24A]/60 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  <Fingerprint size={15} className="text-[#E5C158]" />
                  <span>{t.bindHwBtn}</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/50 bg-red-600/20 px-4 py-2 text-xs font-bold text-red-200 hover:bg-red-600/35"
          >
            <LogOut size={15} />
            <span>{t.logoutBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
