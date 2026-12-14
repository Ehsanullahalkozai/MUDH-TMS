import React, { useEffect, useState } from 'react';
import {
  X,
  Fingerprint,
  Grid3X3,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Trash2,
  ScanFace,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import PatternGrid from './PatternGrid.jsx';
import PinKeypad from './PinKeypad.jsx';
import FaceIdScanner from './FaceIdScanner.jsx';
import {
  checkPlatformBiometricAvailable,
  hashLockSecret,
  isWebAuthnSupported,
  registerBiometricCredential,
  resolveEffectiveLockConfig,
  setLocalLockCache,
} from '../utils/appLockCrypto.js';
import { isCameraSupported } from '../utils/faceIdEngine.js';

export default function ProfileLockSettingsModal({
  isOpen,
  onClose,
  user,
  profile,
  lang = 'ps',
  embedded = false,
  onLockConfigUpdated,
  onLockNow,
  onHardwarePromptActive,
}) {
  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const currentConfig = resolveEffectiveLockConfig(profile, user?.id);

  const [enabled, setEnabled] = useState(Boolean(currentConfig.app_lock_enabled));
  const [defaultMethod, setDefaultMethod] = useState(currentConfig.app_lock_method || 'pin');
  const [pinLength, setPinLength] = useState(currentConfig.app_lock_pin_length === 6 ? 6 : 4);
  const [pinHash, setPinHash] = useState(currentConfig.app_lock_pin_hash || null);
  const [patternHash, setPatternHash] = useState(currentConfig.app_lock_pattern_hash || null);
  const [bioEnabled, setBioEnabled] = useState(Boolean(currentConfig.app_lock_biometric_enabled));
  const [webAuthnId, setWebAuthnId] = useState(currentConfig.app_lock_webauthn_id || null);
  const [webAuthnPub, setWebAuthnPub] = useState(profile?.app_lock_webauthn_pub || null);
  const [faceEnabled, setFaceEnabled] = useState(Boolean(currentConfig.app_lock_face_enabled));
  const [faceDescriptor, setFaceDescriptor] = useState(currentConfig.app_lock_face_descriptor || null);
  const [enrollingFace, setEnrollingFace] = useState(false);

  const [activeTab, setActiveTab] = useState('biometric'); // 'biometric' | 'pattern' | 'pin'
  const [bioAvailable, setBioAvailable] = useState(true);
  const [cameraAvailable] = useState(() => isCameraSupported());
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // 2-step setup states for PIN & Pattern
  const [pinStep, setPinStep] = useState(1); // 1 = enter new, 2 = confirm
  const [pinDraft, setPinDraft] = useState('');
  const [pinError, setPinError] = useState(false);

  const [patternStep, setPatternStep] = useState(1);
  const [patternDraft, setPatternDraft] = useState('');
  const [patternError, setPatternError] = useState(false);

  useEffect(() => {
    checkPlatformBiometricAvailable().then((avail) => setBioAvailable(avail || isWebAuthnSupported()));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const cfg = resolveEffectiveLockConfig(profile, user?.id);
    setEnabled(Boolean(cfg.app_lock_enabled));
    setDefaultMethod(cfg.app_lock_method || 'pin');
    setPinLength(cfg.app_lock_pin_length === 6 ? 6 : 4);
    setPinHash(cfg.app_lock_pin_hash || null);
    setPatternHash(cfg.app_lock_pattern_hash || null);
    setBioEnabled(Boolean(cfg.app_lock_biometric_enabled));
    setWebAuthnId(cfg.app_lock_webauthn_id || null);
    setWebAuthnPub(profile?.app_lock_webauthn_pub || null);
    setFaceEnabled(Boolean(cfg.app_lock_face_enabled));
    setFaceDescriptor(cfg.app_lock_face_descriptor || null);
    setEnrollingFace(false);
    setStatusMsg({ type: '', text: '' });
    setPinStep(1);
    setPinDraft('');
    setPinError(false);
    setPatternStep(1);
    setPatternDraft('');
    setPatternError(false);
  }, [profile, user?.id, isOpen]);

  useEffect(() => {
    if (!onHardwarePromptActive) return;
    onHardwarePromptActive(Boolean(isOpen && (enrollingFace || saving)));
    return () => onHardwarePromptActive(false);
  }, [isOpen, enrollingFace, saving, onHardwarePromptActive]);

  if (!isOpen) return null;

  const persistConfig = async (overrides = {}) => {
    const nextState = {
      app_lock_enabled: overrides.app_lock_enabled !== undefined ? overrides.app_lock_enabled : enabled,
      app_lock_method: overrides.app_lock_method !== undefined ? overrides.app_lock_method : defaultMethod,
      app_lock_pin_hash: overrides.app_lock_pin_hash !== undefined ? overrides.app_lock_pin_hash : pinHash,
      app_lock_pin_length: overrides.app_lock_pin_length !== undefined ? overrides.app_lock_pin_length : pinLength,
      app_lock_pattern_hash: overrides.app_lock_pattern_hash !== undefined ? overrides.app_lock_pattern_hash : patternHash,
      app_lock_biometric_enabled:
        overrides.app_lock_biometric_enabled !== undefined ? overrides.app_lock_biometric_enabled : bioEnabled,
      app_lock_webauthn_id: overrides.app_lock_webauthn_id !== undefined ? overrides.app_lock_webauthn_id : webAuthnId,
      app_lock_webauthn_pub: overrides.app_lock_webauthn_pub !== undefined ? overrides.app_lock_webauthn_pub : webAuthnPub,
      app_lock_face_enabled:
        overrides.app_lock_face_enabled !== undefined ? overrides.app_lock_face_enabled : faceEnabled,
      app_lock_face_descriptor:
        overrides.app_lock_face_descriptor !== undefined ? overrides.app_lock_face_descriptor : faceDescriptor,
      app_lock_updated_at: new Date().toISOString(),
    };

    // Ensure at least one method exists if enabling
    if (
      nextState.app_lock_enabled &&
      !nextState.app_lock_pin_hash &&
      !nextState.app_lock_pattern_hash &&
      !(nextState.app_lock_face_enabled && nextState.app_lock_face_descriptor) &&
      !(nextState.app_lock_biometric_enabled && nextState.app_lock_webauthn_id)
    ) {
      setStatusMsg({
        type: 'error',
        text: isPs
          ? 'لومړی لږ تر لږه یو قفل (بایومیټریک، Pattern یا PIN) ثبت کړئ.'
          : isEn
          ? 'Please configure at least one lock method (Biometric, Pattern, or PIN) first.'
          : 'لطفاً ابتدا حداقل یک نوع قفل (بیومتریک، الگو یا پین) را ثبت کنید.',
      });
      return false;
    }

    setSaving(true);
    setLocalLockCache(user?.id, nextState);

    const { error } = await supabase
      .from('profiles')
      .update(nextState)
      .eq('id', user?.id);

    setSaving(false);

    if (error) {
      setStatusMsg({
        type: 'error',
        text: isPs
          ? `په براوزر کې خوندي شو، خو د Supabase همغږي ستونزه لري (مهاجرت 004 اجرا کړئ): ${error.message}`
          : `Saved locally, but Supabase sync reported: ${error.message}`,
      });
      if (onLockConfigUpdated) await onLockConfigUpdated(nextState);
      return true;
    }

    if (onLockConfigUpdated) await onLockConfigUpdated(nextState);
    return true;
  };

  const handleToggleLockEnabled = async () => {
    const next = !enabled;
    const saved = await persistConfig({ app_lock_enabled: next });
    if (saved) {
      setEnabled(next);
      setStatusMsg({
        type: 'success',
        text: next
          ? isPs
            ? '✓ د سکرین قفل ستاسو په حساب کې فعال شو!'
            : isEn
            ? '✓ App Lock enabled on your account!'
            : '✓ قفل صفحه در حساب شما فعال شد!'
          : isPs
          ? 'د سکرین قفل بند شو.'
          : isEn
          ? 'App Lock disabled.'
          : 'قفل صفحه غیرفعال شد.',
      });
    }
  };

  const handleRegisterBiometric = async () => {
    setSaving(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const { credentialId, publicKeyHint } = await registerBiometricCredential({
        userId: user?.id,
        email: user?.email || profile?.email,
        displayName: profile?.full_name || user?.email,
      });
      setBioEnabled(true);
      setWebAuthnId(credentialId);
      setWebAuthnPub(publicKeyHint);
      setDefaultMethod('biometric');
      setEnabled(true);
      await persistConfig({
        app_lock_enabled: true,
        app_lock_method: 'biometric',
        app_lock_biometric_enabled: true,
        app_lock_webauthn_id: credentialId,
        app_lock_webauthn_pub: publicKeyHint,
      });
      setStatusMsg({
        type: 'success',
        text: isPs
          ? '✓ د ګوتې نښان / Face ID په بریالیتوب سره ثبت او فعال شو!'
          : isEn
          ? '✓ Fingerprint / Face ID registered and activated!'
          : '✓ اثر انگشت / تشخیص چهره با موفقیت ثبت و فعال شد!',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err?.message ||
          (isPs
            ? 'په دې وسیله یا براوزر کې بایومیټریک سنسر فعال نشو.'
            : isEn
            ? 'Could not activate platform biometric sensor on this device.'
            : 'سنسور بیومتریک در این دستگاه فعال نشد.'),
      });
    }
    setSaving(false);
  };

  const handleRemoveBiometric = async () => {
    setBioEnabled(false);
    setWebAuthnId(null);
    setWebAuthnPub(null);
    const nextMethod = faceEnabled && faceDescriptor ? 'face' : patternHash ? 'pattern' : 'pin';
    const hasAnyOther = Boolean((faceEnabled && faceDescriptor) || patternHash || pinHash);
    setDefaultMethod(nextMethod);
    if (!hasAnyOther) setEnabled(false);
    await persistConfig({
      app_lock_enabled: hasAnyOther ? enabled : false,
      app_lock_method: nextMethod,
      app_lock_biometric_enabled: false,
      app_lock_webauthn_id: null,
      app_lock_webauthn_pub: null,
    });
    setStatusMsg({
      type: 'success',
      text: isPs ? 'هارډویر بایومیټریک قفل لرې شو.' : isEn ? 'Hardware biometric lock removed.' : 'قفل بیومتریک سخت‌افزاری حذف شد.',
    });
  };

  const handleComputerFaceEnrolled = async (descriptorJson) => {
    setEnrollingFace(false);
    setFaceEnabled(true);
    setFaceDescriptor(descriptorJson);
    setDefaultMethod('face');
    setEnabled(true);
    const saved = await persistConfig({
      app_lock_enabled: true,
      app_lock_method: 'face',
      app_lock_face_enabled: true,
      app_lock_face_descriptor: descriptorJson,
    });
    if (saved) {
      setStatusMsg({
        type: 'success',
        text: isPs
          ? '✓ د کمپیوتر / لپټاپ Face ID په بریالیتوب سره ثبت او فعال شو!'
          : isEn
          ? '✓ Computer Face ID enrolled and activated!'
          : '✓ تشخیص چهره کمپیوتر (Face ID) با موفقیت ثبت و فعال شد!',
      });
    }
  };

  const handleRemoveComputerFace = async () => {
    setFaceEnabled(false);
    setFaceDescriptor(null);
    const nextMethod = bioEnabled && webAuthnId ? 'biometric' : patternHash ? 'pattern' : 'pin';
    const hasAnyOther = Boolean((bioEnabled && webAuthnId) || patternHash || pinHash);
    setDefaultMethod(nextMethod);
    if (!hasAnyOther) setEnabled(false);
    await persistConfig({
      app_lock_enabled: hasAnyOther ? enabled : false,
      app_lock_method: nextMethod,
      app_lock_face_enabled: false,
      app_lock_face_descriptor: null,
    });
    setStatusMsg({
      type: 'success',
      text: isPs ? 'د کمپیوتر Face ID قفل لرې شو.' : isEn ? 'Computer Face ID removed.' : 'قفل Face ID کمپیوتر حذف شد.',
    });
  };

  const handlePinInputComplete = async (entered) => {
    setPinError(false);
    setStatusMsg({ type: '', text: '' });

    if (pinStep === 1) {
      setPinDraft(entered);
      setPinStep(2);
      return;
    }

    if (entered !== pinDraft) {
      setPinError(true);
      setPinStep(1);
      setPinDraft('');
      setStatusMsg({
        type: 'error',
        text: isPs
          ? 'دواړه پین کوډونه سره سمون نه لري! مهرباني وکړئ بیا هڅه وکړئ.'
          : isEn
          ? 'PIN codes do not match! Please try again.'
          : 'کدهای پین مطابقت ندارند! لطفاً دوباره تلاش کنید.',
      });
      return;
    }

    const hashed = await hashLockSecret(entered);
    setPinHash(hashed);
    setDefaultMethod('pin');
    setEnabled(true);
    setPinStep(1);
    setPinDraft('');
    await persistConfig({
      app_lock_enabled: true,
      app_lock_method: 'pin',
      app_lock_pin_hash: hashed,
      app_lock_pin_length: pinLength,
    });
    setStatusMsg({
      type: 'success',
      text: isPs
        ? `✓ ${pinLength} عدده پین کوډ په بریالیتوب سره ثبت / بدل شو!`
        : isEn
        ? `✓ ${pinLength}-digit PIN saved!`
        : `✓ کد پین ${pinLength} رقمی با موفقیت ثبت شد!`,
    });
  };

  const handlePatternInputComplete = async (patternStr) => {
    setPatternError(false);
    setStatusMsg({ type: '', text: '' });

    if (patternStep === 1) {
      setPatternDraft(patternStr);
      setPatternStep(2);
      return;
    }

    if (patternStr !== patternDraft) {
      setPatternError(true);
      setPatternStep(1);
      setPatternDraft('');
      setStatusMsg({
        type: 'error',
        text: isPs
          ? 'دواړه د نقطو بڼې (Pattern) سره یو شان نه دي! بیا رسم کړئ.'
          : isEn
          ? 'Patterns do not match! Please draw again.'
          : 'الگوها مطابقت ندارند! لطفاً دوباره رسم کنید.',
      });
      return;
    }

    const hashed = await hashLockSecret(patternStr);
    setPatternHash(hashed);
    setDefaultMethod('pattern');
    setEnabled(true);
    setPatternStep(1);
    setPatternDraft('');
    await persistConfig({
      app_lock_enabled: true,
      app_lock_method: 'pattern',
      app_lock_pattern_hash: hashed,
    });
    setStatusMsg({
      type: 'success',
      text: isPs
        ? '✓ د نقطو نښلولو قفل (Pattern) په بریالیتوب سره ثبت / بدل شو!'
        : isEn
        ? '✓ Pattern Lock saved!'
        : '✓ قفل الگو (Pattern) با موفقیت ثبت شد!',
    });
  };

  const handleMethodPreferenceChange = async (method) => {
    setDefaultMethod(method);
    await persistConfig({ app_lock_method: method });
    setStatusMsg({
      type: 'success',
      text: isPs ? '✓ اصلي د خلاصولو طریقه بدله شوه.' : isEn ? '✓ Default unlock method updated.' : '✓ روش اصلی باز کردن تغییر کرد.',
    });
  };

  return (
    <div className={embedded ? 'w-full' : 'fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 sm:p-5'}>
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`w-full overflow-y-auto rounded-3xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl ${
          embedded ? 'max-h-[70vh] max-w-none' : 'my-auto max-h-[92vh] max-w-2xl'
        }`}
      >
        {/* Modal Header */}
        <div className="mb-4 flex items-center justify-between border-b border-[#C8A24A]/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3A70] text-[#E5C158]">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                {isPs
                  ? 'د سکرین قفل تنظیمات (بایومیټریک، Pattern او PIN)'
                  : isEn
                  ? 'App Lock Settings (Biometric, Pattern & PIN)'
                  : 'تنظیمات قفل صفحه (بیومتریک، الگو و پین)'}
              </h2>
              <p className="text-[11px] text-slate-500">{profile?.full_name || user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Enable / Disable Master App Lock Banner */}
        <div
          className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
            enabled ? 'border-emerald-400 bg-emerald-50' : 'border-slate-300 bg-white'
          }`}
        >
          <div className="flex items-center gap-3">
            {enabled ? <Lock size={20} className="text-emerald-700" /> : <Unlock size={20} className="text-slate-500" />}
            <div>
              <div className="text-xs font-extrabold text-[#0F172A]">
                {enabled
                  ? isPs
                    ? 'د مبایل په څېر سکرین قفل فعال دی'
                    : isEn
                    ? 'App Lock is Active'
                    : 'قفل صفحه فعال است'
                  : isPs
                  ? 'د سکرین قفل غیرفعال دی'
                  : isEn
                  ? 'App Lock is Inactive'
                  : 'قفل صفحه غیرفعال است'}
              </div>
              <div className="text-[11px] text-slate-600">
                {isPs
                  ? 'کله چې فعال وي، سیسټم ته د ننوتلو پر مهال قفل غوښتل کیږي.'
                  : isEn
                  ? 'Requires unlock when entering the dashboard.'
                  : 'در صورت فعال بودن، هنگام ورود به سیستم قفل درخواست می‌شود.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {enabled && onLockNow && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLockNow();
                }}
                className="rounded-xl bg-[#0F172A] px-3 py-2 text-xs font-extrabold text-[#E5C158] hover:brightness-110"
              >
                {isPs ? 'همدا اوس قفل کول' : isEn ? 'Lock Now' : 'قفل کردن فوری'}
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={handleToggleLockEnabled}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold text-white ${
                enabled ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {enabled ? (isPs ? 'بندول' : isEn ? 'Disable' : 'غیرفعال کردن') : isPs ? 'فعالول' : isEn ? 'Enable' : 'فعال کردن'}
            </button>
          </div>
        </div>

        {/* Status Summary & Default Method Selector */}
        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('biometric')}
            className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-start transition ${
              activeTab === 'biometric' ? 'border-[#0B3A70] bg-white ring-2 ring-[#0B3A70]/20' : 'border-slate-200 bg-white/70'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <ScanFace size={18} className="text-[#0B3A70]" />
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  (faceEnabled && faceDescriptor) || (bioEnabled && webAuthnId)
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {(faceEnabled && faceDescriptor) || (bioEnabled && webAuthnId)
                  ? isPs
                    ? 'ثبت شوی'
                    : isEn
                    ? 'Configured'
                    : 'ثبت شده'
                  : isPs
                  ? 'ناثبت'
                  : isEn
                  ? 'Not Set'
                  : 'ثبت نشده'}
              </span>
            </div>
            <div className="font-extrabold text-slate-900">
              {isPs ? '۱. Face ID او بایومیټریک' : isEn ? '1. Face ID & Biometric' : '۱. فیس آیدی و بیومتریک'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setPatternStep(1);
              setPatternDraft('');
              setPatternError(false);
              setActiveTab('pattern');
            }}
            className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-start transition ${
              activeTab === 'pattern' ? 'border-[#0B3A70] bg-white ring-2 ring-[#0B3A70]/20' : 'border-slate-200 bg-white/70'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <Grid3X3 size={18} className="text-[#B8892E]" />
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  patternHash ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {patternHash
                  ? isPs
                    ? 'ثبت شوی'
                    : isEn
                    ? 'Configured'
                    : 'ثبت شده'
                  : isPs
                  ? 'ناثبت'
                  : isEn
                  ? 'Not Set'
                  : 'ثبت نشده'}
              </span>
            </div>
            <div className="font-extrabold text-slate-900">
              {isPs ? '۲. د نقطو بڼه (Pattern)' : isEn ? '2. Pattern Lock' : '۲. قفل الگو (Pattern)'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setPinStep(1);
              setPinDraft('');
              setPinError(false);
              setActiveTab('pin');
            }}
            className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-start transition ${
              activeTab === 'pin' ? 'border-[#0B3A70] bg-white ring-2 ring-[#0B3A70]/20' : 'border-slate-200 bg-white/70'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <KeyRound size={18} className="text-emerald-700" />
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  pinHash ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {pinHash
                  ? isPs
                    ? 'ثبت شوی'
                    : isEn
                    ? 'Configured'
                    : 'ثبت شده'
                  : isPs
                  ? 'ناثبت'
                  : isEn
                  ? 'Not Set'
                  : 'ثبت نشده'}
              </span>
            </div>
            <div className="font-extrabold text-slate-900">
              {isPs ? '۳. پین کوډ (۴ یا ۶ عدده)' : isEn ? '3. PIN Code (4 / 6 Digits)' : '۳. کد پین (۴ یا ۶ رقمی)'}
            </div>
          </button>
        </div>

        {/* Default Unlock Preference */}
        {(faceEnabled || bioEnabled || patternHash || pinHash) && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8A24A]/40 bg-white px-4 py-2.5 text-xs">
            <span className="font-bold text-slate-700">
              {isPs ? 'د خلاصولو اصلي طریقه:' : isEn ? 'Default Unlock Method:' : 'روش اصلی باز کردن:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {faceEnabled && faceDescriptor && (
                <button
                  type="button"
                  onClick={() => handleMethodPreferenceChange('face')}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    defaultMethod === 'face' ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isPs ? 'د کمپیوتر Face ID' : isEn ? 'Computer Face ID' : 'Face ID کمپیوتر'}
                </button>
              )}
              {bioEnabled && webAuthnId && (
                <button
                  type="button"
                  onClick={() => handleMethodPreferenceChange('biometric')}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    defaultMethod === 'biometric' ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isPs ? 'ګوته / هارډویر سنسر' : isEn ? 'Sensor / Touch ID' : 'اثر انگشت / سنسور'}
                </button>
              )}
              {patternHash && (
                <button
                  type="button"
                  onClick={() => handleMethodPreferenceChange('pattern')}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    defaultMethod === 'pattern' ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Pattern
                </button>
              )}
              {pinHash && (
                <button
                  type="button"
                  onClick={() => handleMethodPreferenceChange('pin')}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    defaultMethod === 'pin' ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  PIN
                </button>
              )}
            </div>
          </div>
        )}

        {statusMsg.text && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
              statusMsg.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            {statusMsg.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Active Setup Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          {activeTab === 'biometric' && (
            <div className="space-y-5">
              {/* Section A: Computer & Laptop Camera Face ID */}
              <div className="rounded-2xl border-2 border-[#C8A24A]/50 bg-[#FAF6EE]/70 p-4 text-center">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <Monitor size={18} className="text-[#0B3A70]" />
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    {isPs
                      ? 'د کمپیوتر او لپټاپ Face ID (د کامرې له لارې)'
                      : isEn
                      ? 'Computer & Laptop Face ID (Webcam)'
                      : 'فیس آیدی کمپیوتر و لپ‌تاپ (از طریق دوربین)'}
                  </h3>
                </div>
                <p className="mx-auto max-w-md text-xs text-slate-600">
                  {isPs
                    ? 'د کمپیوتر یا لپټاپ د کامرې له لارې خپل مخ ثبت کړئ تر څو پرته له کوم اضافي سنسر څخه سیستم په مخ پېژندنه خلاص کړئ.'
                    : isEn
                    ? 'Enroll your face using your computer webcam to unlock MUDH-TMS hands-free on any desktop or laptop.'
                    : 'چهره خود را با دوربین کمپیوتر یا لپ‌تاپ ثبت کنید تا سیستم را با تشخیص چهره باز کنید.'}
                </p>

                {enrollingFace ? (
                  <div className="mt-4">
                    <FaceIdScanner
                      mode="enroll"
                      lang={lang}
                      dark={false}
                      onEnrolled={handleComputerFaceEnrolled}
                      onCancel={() => setEnrollingFace(false)}
                    />
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={saving || !cameraAvailable}
                      onClick={() => {
                        setStatusMsg({ type: '', text: '' });
                        setEnrollingFace(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0B3A70] px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-[#17569B] disabled:opacity-50"
                    >
                      <ScanFace size={16} />
                      <span>
                        {faceEnabled && faceDescriptor
                          ? isPs
                            ? 'د کمپیوتر Face ID بیا ثبتول'
                            : isEn
                            ? 'Re-enroll Computer Face ID'
                            : 'ثبت مجدد Face ID کمپیوتر'
                          : isPs
                          ? 'د کمپیوتر Face ID ثبتول (کامره)'
                          : isEn
                          ? 'Register Computer Face ID'
                          : 'ثبت Face ID کمپیوتر (دوربین)'}
                      </span>
                    </button>

                    {faceEnabled && faceDescriptor && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleRemoveComputerFace}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 size={14} />
                        <span>{isPs ? 'لرې کول' : isEn ? 'Remove' : 'حذف'}</span>
                      </button>
                    )}
                  </div>
                )}

                {!cameraAvailable && (
                  <p className="mt-2 text-[11px] font-bold text-amber-800">
                    {isPs
                      ? 'په دې براوزر کې د کامرې ملاتړ ونه موندل شو.'
                      : isEn
                      ? 'Camera API not available in this browser.'
                      : 'دسترسی به دوربین در این مرورگر پشتیبانی نمی‌شود.'}
                  </p>
                )}
              </div>

              {/* Section B: Platform Hardware Biometric (Windows Hello / Mac Touch ID / Mobile Fingerprint) */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <Smartphone size={17} className="text-[#0B3A70]" />
                  <h3 className="text-xs font-extrabold text-[#0F172A]">
                    {isPs
                      ? 'د مبایل ګوتې نښان / Windows Hello / Mac Touch ID (WebAuthn)'
                      : isEn
                      ? 'Hardware Sensor (Windows Hello / Touch ID / Mobile Fingerprint)'
                      : 'سنسور سخت‌افزاری (Windows Hello / Touch ID / اثر انگشت موبایل)'}
                  </h3>
                </div>
                <p className="max-w-md text-[11px] text-slate-600">
                  {isPs
                    ? 'که ستاسو کمپیوتر Windows Hello / Touch ID ولري یا په مبایل کې یاست، د وسیلې اصلي هارډویر سنسر هم ثبت کولی شئ.'
                    : isEn
                    ? 'Use your device native platform authenticator (Windows Hello, Touch ID, or mobile sensor).'
                    : 'در صورت داشتن سنسور Windows Hello، Touch ID یا اثر انگشت موبایل می‌توانید آن را نیز ثبت کنید.'}
                </p>

                {!bioAvailable && (
                  <div className="mt-2 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
                    {isPs
                      ? 'ستاسو کمپیوتر هارډویر بایومیټریک سنسر نلري — پورته د کمپیوتر کامرې Face ID وکاروئ.'
                      : isEn
                      ? 'Hardware platform sensor unavailable — use Computer Camera Face ID above.'
                      : 'سنسور بیومتریک سخت‌افزاری در دسترس نیست — از Face ID دوربین بالا استفاده کنید.'}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleRegisterBiometric}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#0B3A70] bg-white px-4 py-2 text-xs font-extrabold text-[#0B3A70] hover:bg-[#0B3A70] hover:text-white disabled:opacity-50"
                  >
                    <Fingerprint size={15} />
                    <span>
                      {bioEnabled && webAuthnId
                        ? isPs
                          ? 'د هارډویر سنسر بیا ثبتول'
                          : isEn
                          ? 'Re-register Hardware Sensor'
                          : 'ثبت مجدد سنسور'
                        : isPs
                        ? 'د ګوتې / Windows Hello ثبتول'
                        : isEn
                        ? 'Register Windows Hello / Fingerprint'
                        : 'ثبت اثر انگشت / Windows Hello'}
                    </span>
                  </button>

                  {bioEnabled && webAuthnId && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleRemoveBiometric}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 size={14} />
                      <span>{isPs ? 'لرې کول' : isEn ? 'Remove' : 'حذف'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pattern' && (
            <div className="flex flex-col items-center py-2">
              <div className="mb-3 text-center">
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  {patternStep === 1
                    ? patternHash
                      ? isPs
                        ? 'نوی د نقطو قفل (Pattern) رسم کړئ'
                        : isEn
                        ? 'Draw New Pattern (min 4 dots)'
                        : 'الگوی جدید را رسم کنید (حداقل ۴ نقطه)'
                      : isPs
                      ? 'خپل د نقطو قفل (Pattern) رسم کړئ (لږ تر لږه ۴ نقطې)'
                      : isEn
                      ? 'Draw Your Pattern (min 4 dots)'
                      : 'الگوی قفل خود را رسم کنید (حداقل ۴ نقطه)'
                    : isPs
                    ? 'د تایید لپاره هماغه بڼه بیا رسم کړئ'
                    : isEn
                    ? 'Draw the same Pattern again to confirm'
                    : 'برای تأیید، همان الگو را دوباره رسم کنید'}
                </h3>
              </div>

              <PatternGrid
                onComplete={handlePatternInputComplete}
                error={patternError}
                dark={false}
                minPoints={4}
                hintText={
                  patternStep === 1
                    ? isPs
                      ? 'لږ تر لږه ۴ نقطې په ګوته یا ماوس سره ونښلوئ'
                      : isEn
                      ? 'Connect at least 4 dots'
                      : 'حداقل ۴ نقطه را به هم وصل کنید'
                    : isPs
                    ? 'دویم ځل رسمول (تایید)'
                    : isEn
                    ? 'Step 2: Confirm pattern'
                    : 'مرحله دوم: رسم مجدد برای تأیید'
                }
              />
            </div>
          )}

          {activeTab === 'pin' && (
            <div className="flex flex-col items-center py-2">
              <div className="mb-3 flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">
                  {isPs ? 'د پین کوډ اوږدوالی:' : isEn ? 'PIN Length:' : 'تعداد ارقام پین:'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPinLength(4);
                    setPinStep(1);
                    setPinDraft('');
                    setPinError(false);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                    pinLength === 4 ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  4 {isPs ? 'عدده' : isEn ? 'Digits' : 'رقمی'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinLength(6);
                    setPinStep(1);
                    setPinDraft('');
                    setPinError(false);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                    pinLength === 6 ? 'bg-[#0B3A70] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  6 {isPs ? 'عدده' : isEn ? 'Digits' : 'رقمی'}
                </button>
              </div>

              <PinKeypad
                pinLength={pinLength}
                onComplete={handlePinInputComplete}
                error={pinError}
                dark={false}
                label={
                  pinStep === 1
                    ? pinHash
                      ? isPs
                        ? `نوی ${pinLength} عدده پین کوډ ووهئ`
                        : isEn
                        ? `Enter new ${pinLength}-digit PIN`
                        : `کد پین ${pinLength} رقمی جدید را وارد کنید`
                      : isPs
                      ? `${pinLength} عدده پین کوډ ووهئ`
                      : isEn
                      ? `Enter ${pinLength}-digit PIN`
                      : `کد پین ${pinLength} رقمی را وارد کنید`
                    : isPs
                    ? 'د تایید لپاره پین کوډ بیا ووهئ'
                    : isEn
                    ? 'Re-enter PIN to confirm'
                    : 'برای تأیید، کد پین را دوباره وارد کنید'
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
