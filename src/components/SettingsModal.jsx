import React, { useState } from 'react';
import {
  EyeOff,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Settings,
  Shield,
  UserRound,
  X,
} from 'lucide-react';
import PasswordResetModal from './PasswordResetModal.jsx';
import ProfileLockSettingsModal from './ProfileLockSettingsModal.jsx';
import QuickLoginEnrollmentPanel from './QuickLoginEnrollmentPanel.jsx';

const TAB_IDS = ['profile', 'password', 'quickLogin', 'privacy'];

export default function SettingsModal({
  onClose,
  lang = 'ps',
  user,
  profile,
  appLockEnabled = false,
  lockConfig,
  blurShieldEnabled = true,
  onToggleBlurShield,
  onLockConfigUpdated,
  onHardwarePromptActive,
  onLockNow,
}) {
  const isEnglish = lang === 'en';
  const isDari = lang === 'dr';
  const isRtl = !isEnglish;
  const [activeTab, setActiveTab] = useState('profile');
  const [showScreenLockSettings, setShowScreenLockSettings] = useState(false);

  const text = isEnglish
    ? {
        title: 'Settings',
        profile: 'Profile & Account',
        password: 'Change Password',
        quickLogin: 'Quick Login & Screen Lock',
        privacy: 'Privacy & Blur Shield',
        close: 'Close settings',
        name: 'Full Name',
        email: 'Email',
        department: 'Department',
        role: 'Role',
        notProvided: 'Not provided',
        enabled: 'Enabled',
        disabled: 'Not enabled',
        quickDesc: 'Enroll PIN, pattern, or device biometrics for quick unlock on this device.',
        screenLock: 'Configure on-device Screen Lock',
        screenLockStatus: 'On-device Screen Lock methods',
        lockNow: 'Lock screen now',
        blurTitle: 'Auto Session Blur Shield',
        blurDesc: 'Blur the application when this window loses focus or a screenshot shortcut is detected.',
        on: 'On',
        off: 'Off',
      }
    : isDari
    ? {
        title: 'تنظیمات',
        profile: 'پروفایل و حساب',
        password: 'تغییر رمز عبور',
        quickLogin: 'ورود سریع و قفل صفحه',
        privacy: 'حریم خصوصی و پوشش محو',
        close: 'بستن تنظیمات',
        name: 'نام کامل',
        email: 'ایمیل',
        department: 'بخش',
        role: 'نقش',
        notProvided: 'ثبت نشده',
        enabled: 'فعال',
        disabled: 'فعال نیست',
        quickDesc: 'پین، الگو یا بیومتریک دستگاه را برای بازکردن سریع در این دستگاه ثبت کنید.',
        screenLock: 'تنظیم قفل صفحه این دستگاه',
        screenLockStatus: 'روش‌های قفل صفحه این دستگاه',
        lockNow: 'قفل کردن صفحه',
        blurTitle: 'پوشش خودکار نشست',
        blurDesc: 'هنگام خارج شدن پنجره از تمرکز یا تشخیص میان‌بر تصویرگیری، برنامه محو شود.',
        on: 'فعال',
        off: 'غیرفعال',
      }
    : {
        title: 'تنظیمات',
        profile: 'پروفایل او حساب',
        password: 'پټنوم بدلول',
        quickLogin: 'چټک ننوتل او د سکرین قفل',
        privacy: 'محرمیت او د پردې امنیتي پوښ',
        close: 'تنظیمات بندول',
        name: 'بشپړ نوم',
        email: 'برېښنالیک',
        department: 'څانګه',
        role: 'رول',
        notProvided: 'نه دی ثبت شوی',
        enabled: 'فعال',
        disabled: 'فعال نه دی',
        quickDesc: 'په همدې وسیله د چټک خلاصولو لپاره PIN، بڼه یا بایومیټریک ثبت کړئ.',
        screenLock: 'د همدې وسیلې سکرین قفل تنظیمول',
        screenLockStatus: 'د همدې وسیلې د سکرین قفل طریقې',
        lockNow: 'سکرین همدا اوس قفل کول',
        blurTitle: 'د ناستې اتومات امنیتي پوښ',
        blurDesc: 'کله چې کړکۍ له تمرکزه ووځي یا د سکرین‌شاټ لنډلار وموندل شي، اپلیکیشن پټوي.',
        on: 'فعال',
        off: 'غیرفعال',
      };

  const tabs = [
    { id: TAB_IDS[0], label: text.profile, Icon: UserRound },
    { id: TAB_IDS[1], label: text.password, Icon: KeyRound },
    { id: TAB_IDS[2], label: text.quickLogin, Icon: Fingerprint },
    { id: TAB_IDS[3], label: text.privacy, Icon: Shield },
  ];

  const profileRows = [
    [text.name, profile?.full_name || profile?.full_name_en],
    [text.email, user?.email || profile?.email],
    [text.department, profile?.department || profile?.sector],
    [text.role, profile?.role],
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3 sm:p-6" role="presentation">
      <section
        aria-labelledby="settings-title"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-[#C8A24A]/70 bg-[#FAF8F2] shadow-2xl"
        dir={isRtl ? 'rtl' : 'ltr'}
        role="dialog"
      >
        <header className="flex items-center justify-between border-b border-[#C8A24A]/40 bg-[#0B3A70] px-5 py-4 text-white sm:px-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#E5C158]">
              <Settings size={22} />
            </span>
            <h2 id="settings-title" className="text-lg font-extrabold">{text.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={text.close}
            className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 sm:grid-cols-[220px_1fr]">
          <nav aria-label={text.title} className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-[#F3EFE4] p-3 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-e sm:p-4">
            {tabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-xs font-extrabold transition sm:w-full ${
                  activeTab === id
                    ? 'bg-[#0B3A70] text-[#F4D77A] shadow'
                    : 'text-slate-600 hover:bg-white hover:text-[#0B3A70]'
                }`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="min-h-0 overflow-y-auto p-4 sm:p-7">
            {activeTab === 'profile' && (
              <div>
                <h3 className="mb-4 text-base font-extrabold text-[#0B3A70]">{text.profile}</h3>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {profileRows.map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
                      <dt className="mb-1 text-[11px] font-bold text-slate-500">{label}</dt>
                      <dd className="break-words text-sm font-extrabold text-slate-800">{value || text.notProvided}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {activeTab === 'password' && (
              <PasswordResetModal
                embedded
                onClose={() => {}}
                userEmail={user?.email || profile?.email || ''}
                lang={lang}
              />
            )}

            {activeTab === 'quickLogin' && (
              <div>
                <h3 className="mb-2 text-base font-extrabold text-[#0B3A70]">{text.quickLogin}</h3>
                <p className="mb-5 text-sm leading-relaxed text-slate-600">{text.quickDesc}</p>
                <QuickLoginEnrollmentPanel email={user?.email || profile?.email || ''} lang={lang} />
                <div className="my-6 border-t border-[#C8A24A]/30" />
                <h4 className="mb-3 text-sm font-extrabold text-[#0B3A70]">{text.screenLockStatus}</h4>
                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                  {[
                    [<KeyRound size={18} />, isEnglish ? 'PIN Code' : isDari ? 'پین کد' : 'پین کوډ', lockConfig?.app_lock_pin_hash],
                    [<LockKeyhole size={18} />, isEnglish ? 'Pattern Lock' : isDari ? 'الگو' : 'Pattern Lock', lockConfig?.app_lock_pattern_hash],
                    [
                      <Fingerprint size={18} />,
                      isEnglish ? 'Fingerprint / Face ID' : isDari ? 'اثر انگشت / چهره' : 'ګوته / مخ',
                      (lockConfig?.app_lock_biometric_enabled && lockConfig?.app_lock_webauthn_id) ||
                        (lockConfig?.app_lock_face_enabled && lockConfig?.app_lock_face_descriptor),
                    ],
                  ].map(([icon, label, configured]) => (
                    <div key={label} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
                        {icon}
                        <span>{label}</span>
                      </div>
                      <span className={`text-xs font-bold ${configured ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {configured ? text.enabled : text.disabled}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScreenLockSettings((shown) => !shown)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0B3A70] px-4 py-2.5 text-xs font-extrabold text-[#F4D77A] shadow hover:bg-[#082C56]"
                  >
                    <Fingerprint size={16} />
                    {text.screenLock}
                  </button>
                  {appLockEnabled && onLockNow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLockNow();
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                    >
                      <LockKeyhole size={15} />
                      {text.lockNow}
                    </button>
                  )}
                </div>
                {showScreenLockSettings && (
                  <div className="mt-5">
                    <ProfileLockSettingsModal
                      isOpen
                      embedded
                      user={user}
                      profile={profile}
                      lang={lang}
                      onClose={() => setShowScreenLockSettings(false)}
                      onLockNow={() => {
                        onClose();
                        onLockNow();
                      }}
                      onLockConfigUpdated={onLockConfigUpdated}
                      onHardwarePromptActive={onHardwarePromptActive}
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'privacy' && (
              <div>
                <h3 className="mb-2 text-base font-extrabold text-[#0B3A70]">{text.privacy}</h3>
                <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3A70]/10 text-[#0B3A70]">
                      <EyeOff size={20} />
                    </span>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-800">{text.blurTitle}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{text.blurDesc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={blurShieldEnabled}
                    onClick={onToggleBlurShield}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                      blurShieldEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {blurShieldEnabled ? text.on : text.off}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
