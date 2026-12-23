import React from 'react';
import {
  LayoutGrid,
  Bell,
  LogOut,
  FilePlus2,
  ShieldAlert,
  Settings,
  HelpCircle,
  Clock,
  Globe,
  Menu,
} from 'lucide-react';
import { DEFAULT_AVATAR_URL } from '../utils/ministryHierarchy.js';

const HEADER_TITLES = {
  ps: {
    country: 'د افغانستان اسلامي امارت',
    ministry: 'د کور او ښار جوړولو وزارت',
    system: 'د اسنادو، احکامو او تعقیب سیستم (MUDH-TMS)',
  },
  dr: {
    country: 'امارت اسلامی افغانستان',
    ministry: 'وزارت شهرسازی و مسکن',
    system: 'سیستم مدیریت اسناد، احکام و تعقیب (MUDH-TMS)',
  },
  fa: {
    country: 'امارت اسلامی افغانستان',
    ministry: 'وزارت شهرسازی و مسکن',
    system: 'سیستم مدیریت اسناد، احکام و تعقیب (MUDH-TMS)',
  },
  en: {
    country: 'Islamic Emirate of Afghanistan',
    ministry: 'Ministry of Urban Development and Housing',
    system: 'Document, Decree & Follow-up Tracking System (MUDH-TMS)',
  },
};

export default function DashHeader({
  labels,
  lang = 'ps',
  setLang,
  userName = '',
  avatarUrl = DEFAULT_AVATAR_URL,
  isSuperAdmin,
  onLogout,
  setActiveTab,
  urgentCount = 0,
  onNewDoc,
  onOpenLockSettings,
  onOpenProfile,
  onOpenSuperAdmin,
  isSuperAdminView = false,
  onToggleDrawer,
}) {
  const isRtl = lang === 'ps' || lang === 'dr' || lang === 'fa';
  const currentTitle = HEADER_TITLES[lang] || HEADER_TITLES.ps;
  const resolvedAvatar = avatarUrl || DEFAULT_AVATAR_URL;

  return (
    <header dir={isRtl ? 'rtl' : 'ltr'} className="w-full shadow-md sticky top-0 z-40">
      {/* 1. COMPACT OFFICIAL HEADER BANNER (Single-Language Dynamic) */}
      <div className="border-b border-[#C8A24A]/40 bg-[#FAF6EE] px-3 py-2 sm:px-6 sm:py-2.5">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4">
          {/* Start Logo: Islamic Emirate Emblem inside compact circular frame (44px mobile, 56px desktop) */}
          <div className="flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full border border-[#C8A24A]/60 bg-white p-1 shadow-xs transition hover:scale-105">
            <img
              src="/EMARAT%20LOGO.webp"
              alt="Islamic Emirate Emblem"
              className="h-full w-full object-contain"
            />
          </div>

          {/* Center: Arabic Calligraphic Gold Bismillah + Clean Single-Language Titles */}
          <div className="min-w-0 flex-1 text-center px-1">
            <p className="quranic text-base sm:text-2xl font-bold leading-tight text-[#B8892E] drop-shadow-xs">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
            <h1 className={`${isRtl ? 'nastaliq' : ''} text-xs sm:text-base font-extrabold text-[#0F172A] leading-tight mt-0.5`}>
              {currentTitle.country}
            </h1>
            <h2 className={`${isRtl ? 'nastaliq' : ''} text-[11px] sm:text-sm font-bold text-[#8C6214] leading-snug`}>
              {currentTitle.ministry}
            </h2>
            <p className={`${isRtl ? 'nastaliq' : ''} text-[9px] sm:text-xs font-semibold text-slate-600 truncate`}>
              {currentTitle.system}
            </p>
          </div>

          {/* End Logo: MUDH Logo inside compact circular frame (44px mobile, 56px desktop) */}
          <div className="flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full border border-[#C8A24A]/60 bg-white p-1 shadow-xs transition hover:scale-105">
            <img
              src="/MUDH%20LOGO.jpg"
              alt="MUDH Logo"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
        </div>
      </div>

      {/* 2. ONE SINGLE COMPACT NAVY UTILITY BAR */}
      <div className="bg-[#0B3A70] px-3 py-2 text-white sm:px-6 shadow-inner">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          {/* Start Cluster: Grid Drawer Toggle, Quick Guide, Time/Deadlines, Notifications */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Grid Drawer Toggle (☰ / LayoutGrid) */}
            <button
              type="button"
              onClick={onToggleDrawer}
              title={lang === 'en' ? 'Open navigation menu' : 'د سیسټم عمومي مینو'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-2.5 sm:px-3 text-xs font-extrabold text-white transition hover:bg-white/20 hover:text-[#E5C158] cursor-pointer"
            >
              <LayoutGrid size={18} className="text-[#E5C158]" />
              <span className="hidden sm:inline">
                {lang === 'ps' ? 'عمومي مینو' : lang === 'dr' || lang === 'fa' ? 'منوی عمومی' : 'Menu'}
              </span>
            </button>

            {/* Quick Guide ? */}
            <button
              type="button"
              onClick={() => setActiveTab && setActiveTab('procedures')}
              title={lang === 'en' ? 'System Guidelines' : 'د نظام کاري لارښود'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
            >
              <HelpCircle size={17} />
            </button>

            {/* Time / Deadlines Shortcut */}
            <button
              type="button"
              onClick={() => setActiveTab && setActiveTab('deadlines')}
              title={lang === 'en' ? 'Time & Deadlines Tracker' : 'د وخت مدیریت او ضرب‌الاجلونه'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#FBBF24] transition hover:bg-white/20 cursor-pointer"
            >
              <Clock size={17} />
            </button>

            {/* Notifications Bell with live unread badge */}
            <button
              type="button"
              onClick={() => setActiveTab && setActiveTab('deadlines')}
              title={lang === 'en' ? 'Urgent Notifications' : 'بېړني اسناد او خبرتیاوې'}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
            >
              <Bell size={17} />
              {urgentCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-xs">
                  {urgentCount}
                </span>
              )}
            </button>

            {/* Super Admin Console toggle (if super admin) */}
            {isSuperAdmin && onOpenSuperAdmin && (
              <button
                type="button"
                onClick={onOpenSuperAdmin}
                className={`inline-flex h-9 items-center gap-1 rounded-xl px-2.5 sm:px-3 text-xs font-bold transition cursor-pointer ${
                  isSuperAdminView
                    ? 'bg-[#E5C158] text-[#082C56] font-extrabold shadow-sm'
                    : 'bg-white/10 text-amber-300 hover:bg-white/20'
                }`}
              >
                <ShieldAlert size={14} />
                <span className="hidden md:inline">
                  {lang === 'en' ? 'Super Admin' : 'سوپر اډمین'}
                </span>
              </button>
            )}
          </div>

          {/* End Cluster: Language, Settings, Sign out, + New Document */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Language Selector Dropdown (ps / dr / en) */}
            <div className="relative inline-flex items-center">
              <select
                value={lang === 'fa' ? 'dr' : lang}
                onChange={(e) => setLang && setLang(e.target.value)}
                aria-label={lang === 'en' ? 'Language' : 'تغییر ژبه'}
                className="h-9 cursor-pointer appearance-none rounded-xl border border-white/20 bg-white/10 ps-7 pe-3 text-xs font-bold text-white outline-none transition hover:bg-white/20 focus:border-[#E5C158]"
              >
                <option value="ps" className="bg-[#0B3A70] text-white">پښتو</option>
                <option value="dr" className="bg-[#0B3A70] text-white">دری</option>
                <option value="en" className="bg-[#0B3A70] text-white">English</option>
              </select>
              <Globe size={13} className="pointer-events-none absolute start-2 text-sky-200" />
            </div>

            {/* Clickable Circular User Avatar (opens Profile & Avatar directly) */}
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                title={userName || (lang === 'en' ? 'Profile & Avatar' : 'پروفایل او انځور')}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#E5C158] bg-[#082C56] shadow-xs transition hover:scale-105 cursor-pointer"
              >
                <img
                  src={resolvedAvatar}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR_URL;
                  }}
                  alt={userName || 'User'}
                  className="h-full w-full object-cover"
                />
              </button>
            )}

            {/* Settings Button */}
            <button
              type="button"
              onClick={onOpenLockSettings}
              title={lang === 'en' ? 'Settings' : 'تنظیمات'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-2.5 sm:px-3 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
            >
              <Settings size={14} />
              <span className="hidden lg:inline">
                {lang === 'en' ? 'Settings' : 'تنظیمات'}
              </span>
            </button>

            {/* Sign Out Button */}
            <button
              type="button"
              onClick={onLogout}
              title={lang === 'en' ? 'Sign out' : 'خروج'}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-600/90 px-2.5 sm:px-3 text-xs font-bold text-white transition hover:bg-red-700 cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden lg:inline">
                {lang === 'en' ? 'Sign out' : 'خروج'}
              </span>
            </button>

            {/* + New Registration Button */}
            {onNewDoc && (
              <button
                type="button"
                onClick={onNewDoc}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E5C158] px-3 sm:px-4 text-xs font-black text-[#082C56] shadow-md transition hover:bg-[#F3D77E] hover:scale-[1.02] cursor-pointer"
              >
                <FilePlus2 size={16} />
                <span>
                  {labels?.newDoc || (lang === 'ps' ? '+ نوی ثبت' : lang === 'dr' || lang === 'fa' ? '+ ثبت جدید' : '+ New Entry')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
