import React, { useEffect, useMemo, useState } from 'react';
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
  User,
  Award,
  GitBranch,
  Save,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import PatternGrid from './PatternGrid.jsx';
import PinKeypad from './PinKeypad.jsx';
import FaceIdScanner from './FaceIdScanner.jsx';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';
import {
  checkPlatformBiometricAvailable,
  hashLockSecret,
  isWebAuthnSupported,
  registerBiometricCredential,
  resolveEffectiveLockConfig,
  setLocalLockCache,
} from '../utils/appLockCrypto.js';
import { isCameraSupported } from '../utils/faceIdEngine.js';
import {
  DEFAULT_AVATAR_URL,
  findProfileUnit,
  getPermissionsByGrade,
  getUnitPath,
  inferProfileGrade,
} from '../utils/ministryHierarchy.js';

export function getLocalProfileCache(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`mudh_profile_cache_${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setLocalProfileCache(userId, patch) {
  if (!userId || !patch) return;
  try {
    const existing = getLocalProfileCache(userId) || {};
    localStorage.setItem(
      `mudh_profile_cache_${userId}`,
      JSON.stringify({ ...existing, ...patch, updated_at: new Date().toISOString() })
    );
  } catch {}
}

function compressImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfileLockSettingsModal({
  isOpen,
  onClose,
  user,
  profile,
  lang = 'ps',
  initialTab = 'profile',
  embedded = false,
  onLockConfigUpdated,
  onLockNow,
  onHardwarePromptActive,
}) {
  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;
  const tr = (ps, dr, en) => (isPs ? ps : isEn ? en : dr);

  const [mainSection, setMainSection] = useState(initialTab || 'profile'); // 'profile' | 'lock'

  // Profile Editor states
  const [fullName, setFullName] = useState('');
  const [fullNameEn, setFullNameEn] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(DEFAULT_AVATAR_URL);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [units, setUnits] = useState([]);

  // App Lock states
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

  const [pinStep, setPinStep] = useState(1);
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
    setMainSection(initialTab || 'profile');

    const cached = getLocalProfileCache(user?.id) || {};
    const meta = user?.user_metadata || {};

    setFullName(profile?.full_name || cached.full_name || meta.full_name || '');
    setFullNameEn(profile?.full_name_en || cached.full_name_en || meta.full_name_en || '');
    setFatherName(profile?.father_name || cached.father_name || meta.father_name || '');
    setPhoneNumber(profile?.phone_number || cached.phone_number || meta.phone_number || '');
    setPositionTitle(profile?.position_title || profile?.job_title || cached.position_title || meta.position_title || '');
    setAvatarPreview(profile?.avatar_url || cached.avatar_url || meta.avatar_url || DEFAULT_AVATAR_URL);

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

    supabase
      .from('departments')
      .select('id, name, name_ps, name_dr, name_en, unit_type, parent_id')
      .then(({ data }) => {
        if (data) setUnits(data);
      });
  }, [profile, user, isOpen, initialTab]);

  useEffect(() => {
    if (!onHardwarePromptActive) return;
    onHardwarePromptActive(Boolean(isOpen && (enrollingFace || saving)));
    return () => onHardwarePromptActive(false);
  }, [isOpen, enrollingFace, saving, onHardwarePromptActive]);

  const matchedUnit = useMemo(() => findProfileUnit(units, profile), [units, profile]);
  const unitLineage = useMemo(
    () => (matchedUnit ? getUnitPath(units, matchedUnit.id, lang) : []),
    [units, matchedUnit, lang]
  );
  const effectiveGrade = useMemo(
    () => inferProfileGrade({ ...(profile || {}), position_title: positionTitle }, matchedUnit),
    [profile, positionTitle, matchedUnit]
  );
  const gradePermissions = useMemo(
    () => getPermissionsByGrade(effectiveGrade, lang, false),
    [effectiveGrade, lang]
  );

  if (!isOpen) return null;

  const handleAvatarFileSelected = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 256);
      setAvatarPreview(compressedDataUrl);

      if (user?.id) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const storagePath = `avatars/${user.id}_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('documents_scans')
          .upload(storagePath, file, { upsert: true });

        if (!upErr) {
          const { data: pub } = supabase.storage.from('documents_scans').getPublicUrl(storagePath);
          if (pub?.publicUrl) {
            setAvatarPreview(pub.publicUrl);
          }
        }
      }
    } catch {
      setStatusMsg({
        type: 'error',
        text: tr('د انځور پورته کولو کې ستونزه رامنځته شوه.', 'خطا در بارگذاری تصویر.', 'Failed to load selected avatar image.'),
      });
    }
    setUploadingAvatar(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingProfile(true);
    setStatusMsg({ type: '', text: '' });

    const finalAvatar = avatarPreview || DEFAULT_AVATAR_URL;
    const savedPatch = {
      full_name: fullName.trim() || profile?.full_name || user?.email || '',
      first_name: fullName.trim() || profile?.first_name || '',
      full_name_en: fullNameEn.trim() || fullName.trim() || '',
      father_name: fatherName.trim() || null,
      phone_number: phoneNumber.trim() || null,
      position_title: positionTitle.trim() || null,
      job_title: positionTitle.trim() || null,
      avatar_url: finalAvatar,
      updated_at: new Date().toISOString(),
    };

    try {
      // 1. Immediately save to persistent local cache (Zero-Revert guarantee)
      setLocalProfileCache(user.id, savedPatch);

      // 2. Persist inside Supabase auth user_metadata (stores all fields reliably across refreshes)
      await supabase.auth.updateUser({
        data: {
          full_name: savedPatch.full_name,
          full_name_en: savedPatch.full_name_en,
          father_name: savedPatch.father_name,
          phone_number: savedPatch.phone_number,
          position_title: savedPatch.position_title,
          avatar_url: savedPatch.avatar_url,
        },
      });

      // 3. Persist to Supabase `profiles` table (with graceful fallback if optional columns aren't migrated)
      const { error: dbErr } = await supabase
        .from('profiles')
        .update(savedPatch)
        .eq('id', user.id);

      if (dbErr && /column|schema cache/i.test(dbErr.message || '')) {
        const corePatch = {
          full_name: savedPatch.full_name,
          first_name: savedPatch.first_name,
          full_name_en: savedPatch.full_name_en,
          phone_number: savedPatch.phone_number,
          position_title: savedPatch.position_title,
          job_title: savedPatch.job_title,
          avatar_url: savedPatch.avatar_url,
          updated_at: savedPatch.updated_at,
        };
        const { error: retryErr } = await supabase
          .from('profiles')
          .update(corePatch)
          .eq('id', user.id);
        if (retryErr && /avatar_url/i.test(retryErr.message || '')) {
          delete corePatch.avatar_url;
          await supabase.from('profiles').update(corePatch).eq('id', user.id);
        }
      }

      if (onLockConfigUpdated) {
        await onLockConfigUpdated(savedPatch);
      }

      setSavingProfile(false);
      // Auto-close immediately after save per specification
      onClose();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.message || tr('د پروفایل خوندي کولو کې ستونزه.', 'خطا در ذخیره پروفایل.', 'Could not save profile.'),
      });
      setSavingProfile(false);
    }
  };

  // ==================== APP LOCK HANDLERS ====================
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

    if (
      nextState.app_lock_enabled &&
      !nextState.app_lock_pin_hash &&
      !nextState.app_lock_pattern_hash &&
      !(nextState.app_lock_face_enabled && nextState.app_lock_face_descriptor) &&
      !(nextState.app_lock_biometric_enabled && nextState.app_lock_webauthn_id)
    ) {
      setStatusMsg({
        type: 'error',
        text: tr(
          'لومړی لږ تر لږه یو قفل (بایومیټریک، Pattern یا PIN) ثبت کړئ.',
          'لطفاً ابتدا حداقل یک نوع قفل (بیومتریک، الگو یا پین) را ثبت کنید.',
          'Please configure at least one lock method (Biometric, Pattern, or PIN) first.'
        ),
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
          ? `په براوزر کې خوندي شو، خو د Supabase همغږي ستونزه لري: ${error.message}`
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
          ? tr('✓ د سکرین قفل ستاسو په حساب کې فعال شو!', '✓ قفل صفحه در حساب شما فعال شد!', '✓ App Lock enabled!')
          : tr('د سکرین قفل بند شو.', 'قفل صفحه غیرفعال شد.', 'App Lock disabled.'),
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
        text: tr('✓ د ګوتې نښان / Face ID ثبت او فعال شو!', '✓ اثر انگشت / تشخیص چهره ثبت و فعال شد!', '✓ Biometric registered!'),
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.message || tr('بایومیټریک سنسر فعال نشو.', 'سنسور بیومتریک فعال نشد.', 'Could not activate platform biometric sensor.'),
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
      text: tr('هارډویر بایومیټریک قفل لرې شو.', 'قفل بیومتریک حذف شد.', 'Hardware biometric lock removed.'),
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
        text: tr('✓ د کمپیوتر Face ID ثبت شو!', '✓ تشخیص چهره کمپیوتر ثبت شد!', '✓ Computer Face ID enrolled!'),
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
      text: tr('د کمپیوتر Face ID لرې شو.', 'قفل Face ID حذف شد.', 'Computer Face ID removed.'),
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
        text: tr('دواړه پین کوډونه سره سمون نه لري!', 'کدهای پین مطابقت ندارند!', 'PIN codes do not match!'),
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
      text: tr(`✓ ${pinLength} عدده پین ثبت شو!`, `✓ کد پین ${pinLength} رقمی ثبت شد!`, `✓ ${pinLength}-digit PIN saved!`),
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
        text: tr('دواړه د نقطو بڼې سره یو شان نه دي!', 'الگوها مطابقت ندارند!', 'Patterns do not match!'),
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
      text: tr('✓ Pattern قفل ثبت شو!', '✓ قفل الگو ثبت شد!', '✓ Pattern Lock saved!'),
    });
  };

  const handleMethodPreferenceChange = async (method) => {
    setDefaultMethod(method);
    await persistConfig({ app_lock_method: method });
    setStatusMsg({
      type: 'success',
      text: tr('✓ اصلي د خلاصولو طریقه بدله شوه.', '✓ روش اصلی باز کردن تغییر کرد.', '✓ Default unlock method updated.'),
    });
  };

  return (
    <div className={embedded ? 'w-full' : 'fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 sm:p-5'}>
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`w-full overflow-y-auto rounded-3xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl ${
          embedded ? 'max-h-[75vh] max-w-none' : 'my-auto max-h-[92vh] max-w-2xl'
        }`}
      >
        {/* Modal Header */}
        <div className="mb-4 flex items-center justify-between border-b border-[#C8A24A]/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3A70] text-[#E5C158]">
              {mainSection === 'profile' ? <User size={22} /> : <ShieldCheck size={22} />}
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] sm:text-base">
                {mainSection === 'profile'
                  ? tr('د کارکوونکي پروفایل او انځور تنظیمات', 'تنظیمات پروفایل و تصویر کارمند', 'User Profile & Avatar Settings')
                  : tr('د سکرین قفل تنظیمات (بایومیټریک، Pattern او PIN)', 'تنظیمات قفل صفحه (بیومتریک، الگو و پین)', 'App Lock Settings (Biometric, Pattern & PIN)')}
              </h2>
              <p className="text-[11px] text-slate-500">{fullName || profile?.full_name || user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        {/* Top Switcher: Profile & Permissions vs App Lock */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
          <button
            type="button"
            onClick={() => {
              setStatusMsg({ type: '', text: '' });
              setMainSection('profile');
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
              mainSection === 'profile' ? 'bg-[#0B3A70] text-[#F4D77A] shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <User size={15} />
            <span>{tr('پروفایل، انځور او صلاحیتونه', 'پروفایل، عکس و صلاحیت‌ها', 'Profile, Avatar & Duties')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusMsg({ type: '', text: '' });
              setMainSection('lock');
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
              mainSection === 'lock' ? 'bg-[#0B3A70] text-[#F4D77A] shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Lock size={15} />
            <span>{tr('امنیت او د سکرین قفل', 'امنیت و قفل صفحه', 'Security & App Lock')}</span>
          </button>
        </div>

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

        {/* ==================== SECTION 1: PROFILE & CLEAN CLICKABLE AVATAR UX ==================== */}
        {mainSection === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {/* Directly Clickable Circular Avatar (NO extra upload/close buttons) */}
            <div className="flex flex-col items-center rounded-2xl border border-[#C8A24A]/50 bg-white p-5 text-center shadow-xs">
              <label
                className="group relative block h-28 w-28 cursor-pointer overflow-hidden rounded-full border-4 border-[#C8A24A] bg-[#0B3A70] shadow-lg transition hover:scale-105"
                title={tr('د انځور بدلولو لپاره کلک وکړئ', 'برای تغییر عکس کلیک کنید', 'Click avatar to change photo')}
              >
                <img
                  src={avatarPreview || DEFAULT_AVATAR_URL}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR_URL;
                  }}
                  alt={fullName || 'Profile'}
                  className="h-full w-full object-cover"
                />
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleAvatarFileSelected}
                />
              </label>

              <p className="mt-2.5 text-[11px] font-bold text-slate-500">
                {uploadingAvatar
                  ? tr('انځور چمتو کیږي...', 'در حال آماده‌سازی تصویر...', 'Processing image...')
                  : tr('د انځور بدلولو لپاره مستقیم پر دایرې کلک وکړئ', 'برای تغییر تصویر مستقیماً روی دایره کلیک کنید', 'Click directly on the circular photo to change your avatar')}
              </p>
            </div>

            {/* Profile Fields */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
              <label className="font-bold text-slate-700">
                {tr('بشپړ نوم (پښتو / دري) *', 'نام کامل (پشتو / دری) *', 'Full Name (Local) *')}
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-box mt-1 w-full"
                />
              </label>

              <label className="font-bold text-slate-700">
                {tr('انګلیسي نوم', 'نام انگلیسی', 'Full Name (English)')}
                <input
                  type="text"
                  dir="ltr"
                  value={fullNameEn}
                  onChange={(e) => setFullNameEn(e.target.value)}
                  className="input-box mt-1 w-full text-left"
                />
              </label>

              <label className="font-bold text-slate-700">
                {tr('د پلار نوم', 'نام پدر', 'Father’s Name')}
                <input
                  type="text"
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder={tr('اختیاري...', 'اختیاری...', 'Optional...')}
                  className="input-box mt-1 w-full"
                />
              </label>

              <div className="font-bold text-slate-700">
                <span className="mb-1 block">{tr('د موبایل شمېره (+93 🇦🇫)', 'شماره موبایل (+93 🇦🇫)', 'Mobile Number (+93 🇦🇫)')}</span>
                <InternationalPhoneInput value={phoneNumber} onChange={setPhoneNumber} />
              </div>

              <label className="font-bold text-slate-700 sm:col-span-2">
                {tr('دنده / د بست عنوان', 'عنوان وظیفه / بست', 'Position / Bast Title')}
                <input
                  type="text"
                  value={positionTitle}
                  onChange={(e) => setPositionTitle(e.target.value)}
                  className="input-box mt-1 w-full"
                />
              </label>
            </div>

            {/* Automated Role Permissions & Lineage Card */}
            <div className="rounded-2xl border border-[#C8A24A]/45 bg-white p-4 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-1.5 font-extrabold text-[#0B3A70]">
                  <Award size={15} className="text-[#B8892E]" />
                  <span>{tr('تشکیلاتي ځای او اتوماتیک صلاحیتونه', 'جایگاه تشکیلاتی و صلاحیت‌های خودکار', 'Unit Lineage & Grade Permissions')}</span>
                </div>
                <span className="rounded-lg bg-[#0B3A70] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F4D77A]">
                  {gradePermissions.levelLabel}
                </span>
              </div>

              {unitLineage.length > 0 && (
                <div className="flex items-start gap-1.5 rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-900">
                  <GitBranch size={14} className="mt-0.5 shrink-0 text-[#0B3A70]" />
                  <span>{unitLineage.join(' ➔ ')}</span>
                </div>
              )}

              <ul className="space-y-1">
                {gradePermissions.permissions.map((perm, idx) => (
                  <li key={idx} className="flex items-start gap-2 rounded-lg bg-[#FAF8F2] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span>{perm}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Primary Persistent Save Button */}
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingProfile || uploadingAvatar}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3A70] px-6 py-3 text-xs font-black text-[#F4D77A] shadow-md transition hover:bg-[#134E8E] disabled:opacity-60 cursor-pointer"
              >
                <Save size={16} />
                <span>
                  {savingProfile
                    ? '...'
                    : tr('بدلونونه خوندي کړئ', 'ذخیره تغییرات', 'Save Changes')}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SECTION 2: APP LOCK SECURITY ==================== */}
        {mainSection === 'lock' && (
          <>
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
                      ? tr('د مبایل په څېر سکرین قفل فعال دی', 'قفل صفحه فعال است', 'App Lock is Active')
                      : tr('د سکرین قفل غیرفعال دی', 'قفل صفحه غیرفعال است', 'App Lock is Inactive')}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {tr(
                      'کله چې فعال وي، سیسټم ته د ننوتلو پر مهال قفل غوښتل کیږي.',
                      'در صورت فعال بودن، هنگام ورود به سیستم قفل درخواست می‌شود.',
                      'Requires unlock when entering the dashboard.'
                    )}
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
                    {tr('همدا اوس قفل کول', 'قفل کردن فوری', 'Lock Now')}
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
                  {enabled ? tr('بندول', 'غیرفعال کردن', 'Disable') : tr('فعالول', 'فعال کردن', 'Enable')}
                </button>
              </div>
            </div>

            {/* Method Selector */}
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
                      ? tr('ثبت شوی', 'ثبت شده', 'Configured')
                      : tr('ناثبت', 'ثبت نشده', 'Not Set')}
                  </span>
                </div>
                <div className="font-extrabold text-slate-900">
                  {tr('۱. Face ID او بایومیټریک', '۱. فیس آیدی و بیومتریک', '1. Face ID & Biometric')}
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
                    {patternHash ? tr('ثبت شوی', 'ثبت شده', 'Configured') : tr('ناثبت', 'ثبت نشده', 'Not Set')}
                  </span>
                </div>
                <div className="font-extrabold text-slate-900">
                  {tr('۲. د نقطو بڼه (Pattern)', '۲. قفل الگو (Pattern)', '2. Pattern Lock')}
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
                    {pinHash ? tr('ثبت شوی', 'ثبت شده', 'Configured') : tr('ناثبت', 'ثبت نشده', 'Not Set')}
                  </span>
                </div>
                <div className="font-extrabold text-slate-900">
                  {tr('۳. پین کوډ (۴ یا ۶ عدده)', '۳. کد پین (۴ یا ۶ رقمی)', '3. PIN Code (4 / 6 Digits)')}
                </div>
              </button>
            </div>

            {(faceEnabled || bioEnabled || patternHash || pinHash) && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8A24A]/40 bg-white px-4 py-2.5 text-xs">
                <span className="font-bold text-slate-700">
                  {tr('د خلاصولو اصلي طریقه:', 'روش اصلی باز کردن:', 'Default Unlock Method:')}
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
                      {tr('د کمپیوتر Face ID', 'Face ID کمپیوتر', 'Computer Face ID')}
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
                      {tr('ګوته / هارډویر سنسر', 'اثر انگشت / سنسور', 'Sensor / Touch ID')}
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

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              {activeTab === 'biometric' && (
                <div className="space-y-5">
                  <div className="rounded-2xl border-2 border-[#C8A24A]/50 bg-[#FAF6EE]/70 p-4 text-center">
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <Monitor size={18} className="text-[#0B3A70]" />
                      <h3 className="text-sm font-extrabold text-[#0F172A]">
                        {tr('د کمپیوتر او لپټاپ Face ID (د کامرې له لارې)', 'فیس آیدی کمپیوتر و لپ‌تاپ (از طریق دوربین)', 'Computer & Laptop Face ID (Webcam)')}
                      </h3>
                    </div>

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
                              ? tr('د کمپیوتر Face ID بیا ثبتول', 'ثبت مجدد Face ID کمپیوتر', 'Re-enroll Computer Face ID')
                              : tr('د کمپیوتر Face ID ثبتول (کامره)', 'ثبت Face ID کمپیوتر (دوربین)', 'Register Computer Face ID')}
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
                            <span>{tr('لرې کول', 'حذف', 'Remove')}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                    <div className="mb-2 flex items-center justify-center gap-2">
                      <Smartphone size={17} className="text-[#0B3A70]" />
                      <h3 className="text-xs font-extrabold text-[#0F172A]">
                        {tr('د مبایل ګوتې نښان / Windows Hello / Mac Touch ID', 'سنسور سخت‌افزاری (Windows Hello / Touch ID)', 'Hardware Sensor (Windows Hello / Touch ID)')}
                      </h3>
                    </div>

                    {!bioAvailable && (
                      <div className="mt-2 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
                        {tr('هارډویر بایومیټریک سنسر نشته.', 'سنسور سخت‌افزاری در دسترس نیست.', 'Hardware platform sensor unavailable.')}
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
                            ? tr('د هارډویر سنسر بیا ثبتول', 'ثبت مجدد سنسور', 'Re-register Hardware Sensor')
                            : tr('د ګوتې / Windows Hello ثبتول', 'ثبت اثر انگشت / Windows Hello', 'Register Windows Hello / Fingerprint')}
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
                          <span>{tr('لرې کول', 'حذف', 'Remove')}</span>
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
                        ? tr('نوی د نقطو قفل (Pattern) رسم کړئ', 'الگوی جدید را رسم کنید', 'Draw New Pattern (min 4 dots)')
                        : tr('د تایید لپاره هماغه بڼه بیا رسم کړئ', 'برای تأیید، همان الگو را دوباره رسم کنید', 'Draw the same Pattern again')}
                    </h3>
                  </div>

                  <PatternGrid
                    onComplete={handlePatternInputComplete}
                    error={patternError}
                    dark={false}
                    minPoints={4}
                    hintText={
                      patternStep === 1
                        ? tr('لږ تر لږه ۴ نقطې ونښلوئ', 'حداقل ۴ نقطه را وصل کنید', 'Connect at least 4 dots')
                        : tr('دویم ځل رسمول (تایید)', 'مرحله دوم: تأیید', 'Step 2: Confirm pattern')
                    }
                  />
                </div>
              )}

              {activeTab === 'pin' && (
                <div className="flex flex-col items-center py-2">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      {tr('د پین کوډ اوږدوالی:', 'تعداد ارقام پین:', 'PIN Length:')}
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
                      4 {tr('عدده', 'رقمی', 'Digits')}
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
                      6 {tr('عدده', 'رقمی', 'Digits')}
                    </button>
                  </div>

                  <PinKeypad
                    pinLength={pinLength}
                    onComplete={handlePinInputComplete}
                    error={pinError}
                    dark={false}
                    label={
                      pinStep === 1
                        ? tr(`${pinLength} عدده پین کوډ ووهئ`, `کد پین ${pinLength} رقمی را وارد کنید`, `Enter ${pinLength}-digit PIN`)
                        : tr('د تایید لپاره پین کوډ بیا ووهئ', 'برای تأیید، کد پین را دوباره وارد کنید', 'Re-enter PIN to confirm')
                    }
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
