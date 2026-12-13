import React from 'react';
import {
  LayoutGrid,
  Bell,
  LogOut,
  Crown,
  FilePlus2,
  ShieldAlert,
  KeyRound,
  Lock,
  Fingerprint,
  EyeOff,
} from 'lucide-react';
import mudhLogo from '../../MUDH LOGO.jpg';
import ieaLogo from '../../EMARAT LOGO.webp';

const NAV_TABS = [
  { id: 'overview', ps: 'د معلوماتو صفحه', dr: 'صفحه معلومات', en: 'Overview' },
  { id: 'tracking_center', ps: 'د تعقیب او وخت مدیریت مرکز', dr: 'مرکز تعقیب و مدیریت زمان', en: 'Tracking & Time Center' },
  { id: 'incoming', ps: 'وارده مکتوبونه', dr: 'مکاتیب وارده', en: 'Incoming' },
  { id: 'outgoing', ps: 'صادره مکتوبونه', dr: 'مکاتیب صادره', en: 'Outgoing' },
  { id: 'proposals', ps: 'وړاندیزونه', dr: 'پیشنهادها', en: 'Proposals' },
  { id: 'inquiries', ps: 'استعلامونه', dr: 'استعلام‌ها', en: 'Inquiries' },
  { id: 'decrees', ps: 'احکام او فرامین', dr: 'احکام و فرامین', en: 'Directives' },
  { id: 'reports', ps: 'راپورونه', dr: 'گزارشات', en: 'Reports' },
  { id: 'procedures', ps: 'طرزالعمل', dr: 'طرزالعمل', en: 'Procedures' },
];

export default function DashHeader({
  labels,
  lang,
  setLang,
  userName,
  isSuperAdmin = false,
  isAdminOrSuper = false,
  adminsActionsEnabled = true,
  appLockEnabled = false,
  blurShieldEnabled = true,
  onToggleBlurShield,
  unresolvedBreachCount = 0,
  onOpenLockSettings,
  onLockNow,
  onLogout,
  activeTab = 'overview',
  setActiveTab,
  urgentCount = 0,
  onNewDoc,
  onOpenSuperAdmin,
  isSuperAdminView = false,
  onOpenAdminsPanel,
  isAdminsPanelView = false,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';

  return (
    <header dir={isRtl ? 'rtl' : 'ltr'} className="w-full shadow-md">
      {/* نوار باریک رسمی بالا */}
      <div className="border-b border-white/15 bg-[#082C56] px-3 py-1.5 text-[11px] text-white/90 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img src={ieaLogo} alt="IEA" className="h-5 w-5 rounded-full bg-white/90 object-contain p-0.5" />
            <span className="font-bold">{labels.emirate}</span>
            <span className="text-white/40">|</span>
            <img src={mudhLogo} alt="MUDH" className="h-5 w-5 rounded-full bg-white object-contain p-0.5" />
            <span className="font-bold text-[#E5C158]">{labels.ministry}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Privacy Blur Shield Toggle */}
            {onToggleBlurShield && (
              <button
                type="button"
                onClick={onToggleBlurShield}
                title={
                  lang === 'ps'
                    ? 'د پاڼې د اتوماتیک پټولو پوښ (Blur Shield)'
                    : lang === 'dr'
                    ? 'پوشش محو خودکار صفحه (Blur Shield)'
                    : 'Auto Session Blur Shield'
                }
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold transition ${
                  blurShieldEnabled
                    ? 'bg-sky-600/75 text-white hover:bg-sky-600'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                <EyeOff size={11} />
                <span>
                  {lang === 'ps'
                    ? 'امنیتي پوښ'
                    : lang === 'dr'
                    ? 'پوشش امنیتی'
                    : 'Blur Shield'}
                </span>
              </button>
            )}

            {/* User Profile App Lock Settings Button (Available to every user) */}
            {onOpenLockSettings && (
              <button
                type="button"
                onClick={onOpenLockSettings}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-bold transition ${
                  appLockEnabled
                    ? 'bg-emerald-600/80 text-white hover:bg-emerald-600'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Fingerprint size={12} />
                <span>
                  {lang === 'ps'
                    ? 'د سکرین قفل'
                    : lang === 'dr'
                    ? 'قفل صفحه'
                    : 'App Lock'}
                </span>
              </button>
            )}

            {appLockEnabled && onLockNow && (
              <button
                type="button"
                onClick={onLockNow}
                title={lang === 'ps' ? 'همدا اوس قفل کول' : lang === 'dr' ? 'قفل کردن فوری' : 'Lock Now'}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500/85 px-2 py-0.5 font-bold text-[#082C56] hover:bg-amber-400"
              >
                <Lock size={11} />
                <span>{lang === 'ps' ? 'قفل' : lang === 'dr' ? 'قفل' : 'Lock'}</span>
              </button>
            )}

            {/* Admins Panel button — strictly visible ONLY when DB role is admin or super_admin */}
            {isAdminOrSuper && (
              <button
                type="button"
                onClick={onOpenAdminsPanel}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-bold transition ${
                  isAdminsPanelView
                    ? 'bg-[#E5C158] text-[#082C56]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {!adminsActionsEnabled && !isSuperAdmin ? <Lock size={12} className="text-red-300" /> : <KeyRound size={12} />}
                <span>
                  {lang === 'ps'
                    ? 'د اډمینانو پینل'
                    : lang === 'dr'
                    ? 'پنل ادمین‌ها'
                    : 'Admins Panel'}
                </span>
              </button>
            )}

            {/* Super Admin button — strictly visible ONLY when DB role is super_admin */}
            {isSuperAdmin && (
              <button
                type="button"
                onClick={onOpenSuperAdmin}
                className={`relative inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-bold transition ${
                  isSuperAdminView
                    ? 'bg-[#E5C158] text-[#082C56]'
                    : unresolvedBreachCount > 0
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <ShieldAlert size={12} />
                <span>{lang === 'ps' ? 'سوپر ادمین' : lang === 'dr' ? 'سوپر ادمین' : 'Super Admin'}</span>
                {unresolvedBreachCount > 0 && (
                  <span className="ms-1 rounded-full bg-white px-1.5 text-[10px] font-extrabold text-red-700">
                    {unresolvedBreachCount}
                  </span>
                )}
              </button>
            )}

            <span className="inline-flex items-center gap-1 font-bold">
              {isSuperAdmin && <Crown size={12} className="text-[#E5C158]" />}
              <span>{userName}</span>
            </span>
          </div>
        </div>
      </div>

      {/* نوار آبی اصلی */}
      <div className="bg-[#0B3A70] px-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 py-2 lg:py-0">
          {/* راست: آیکون شبکه و عنوان سیستم */}
          <div className="flex items-center gap-3 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
              <LayoutGrid size={20} />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-wide sm:text-base">
                {lang === 'ps'
                  ? 'د اسنادو او مکاتیبو مدیریت'
                  : lang === 'dr'
                  ? 'مدیریت اسناد و مکاتیب'
                  : 'Document Management'}
              </div>
              <div dir="ltr" className="text-start font-mono text-[10px] text-sky-200">
                MUDH-TMS
              </div>
            </div>
          </div>

          {/* وسط: تب‌های منو */}
          <nav className="flex flex-wrap items-center gap-1">
            {NAV_TABS.map((tab) => {
              const active = !isSuperAdminView && !isAdminsPanelView && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab && setActiveTab(tab.id)}
                  className={`cursor-pointer px-3.5 py-3 text-xs font-bold transition sm:text-[13px] ${
                    active
                      ? 'bg-[#17569B] text-white shadow-inner border-b-2 border-[#E5C158]'
                      : 'text-sky-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab[lang] || tab.ps}
                </button>
              );
            })}
          </nav>

          {/* چپ: ثبت سند جدید، زنگ هشدار، تغییر زبان و خروج */}
          <div className="flex items-center gap-2 py-1.5">
            {onNewDoc && (
              <button
                type="button"
                onClick={onNewDoc}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5C158] px-3 py-1.5 text-xs font-extrabold text-[#082C56] shadow-sm transition hover:brightness-105"
              >
                <FilePlus2 size={14} />
                <span>{labels.newDoc}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab && setActiveTab('decrees')}
              className="relative rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              title={lang === 'ps' ? 'بېړني خبرتیاوې' : 'هشدارهای فوری'}
            >
              <Bell size={16} />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
                  {urgentCount}
                </span>
              )}
            </button>

            <select
              value={lang}
              onChange={(e) => setLang && setLang(e.target.value)}
              className="cursor-pointer rounded-lg border border-white/25 bg-[#082C56] px-2.5 py-1.5 text-xs font-bold text-white outline-none"
            >
              <option value="ps">پښتو</option>
              <option value="dr">دری</option>
              <option value="en">English</option>
            </select>

            <button
              type="button"
              onClick={onLogout}
              title={labels.logout}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600/90 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-600"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">{labels.logout}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
