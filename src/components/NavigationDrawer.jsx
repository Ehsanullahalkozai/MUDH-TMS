import React, { useEffect } from 'react';
import {
  X,
  LayoutDashboard,
  Inbox,
  Send,
  FileText,
  HelpCircle,
  Scale,
  BarChart3,
  GitBranch,
  Clock,
  BookOpen,
  LogOut,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Hourglass,
  Layers,
  CalendarClock,
  FolderTree,
} from 'lucide-react';
import { DEFAULT_AVATAR_URL } from '../utils/ministryHierarchy.js';

export default function NavigationDrawer({
  isOpen,
  onClose,
  activeTab = 'overview',
  onSelectTab,
  userName = 'احسان الله الکوزی',
  userEmail = '',
  avatarUrl = DEFAULT_AVATAR_URL,
  lang = 'ps',
  isSuperAdmin = false,
  onOpenSuperAdmin,
  onOpenSettings,
  onOpenProfile,
  onLogout,
  counts = {},
}) {
  const isRtl = lang === 'ps' || lang === 'dr';

  // Close on ESC key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Module 1: Document Exchange (DLMS)
  const module1Items = [
    {
      id: 'overview',
      icon: LayoutDashboard,
      ps: 'معلوماتو صفحه',
      dr: 'صفحه معلومات',
      en: 'Main DLMS Dashboard',
      countKey: null,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      id: 'incoming',
      icon: Inbox,
      ps: 'وارده مکتوبونه',
      dr: 'مکاتیب وارده',
      en: 'Incoming Letters',
      countKey: 'incoming',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      id: 'outgoing',
      icon: Send,
      ps: 'صادره مکتوبونه',
      dr: 'مکاتیب صادره',
      en: 'Outgoing Letters',
      countKey: 'outgoing',
      color: 'text-sky-600 bg-sky-50',
    },
    {
      id: 'proposals',
      icon: FileText,
      ps: 'وړاندیزونه',
      dr: 'پیشنهادها',
      en: 'Proposals',
      countKey: 'proposals',
      color: 'text-purple-600 bg-purple-50',
    },
    {
      id: 'inquiries',
      icon: HelpCircle,
      ps: 'پوښتنلیکونه',
      dr: 'استعلام‌ها',
      en: 'Inquiries',
      countKey: 'inquiries',
      color: 'text-amber-600 bg-amber-50',
    },
    {
      id: 'decrees',
      icon: Scale,
      ps: 'احکام او فرامین',
      dr: 'احکام و فرامین',
      en: 'Decrees & Directives',
      countKey: 'decrees',
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      id: 'reports',
      icon: BarChart3,
      ps: 'راپورونه',
      dr: 'گزارشات',
      en: 'Reports & Analytics',
      countKey: 'total',
      color: 'text-slate-600 bg-slate-100',
    },
  ];

  // Module 2: Time Management & Follow-up Team
  const module2Items = [
    {
      id: 'tracking_center',
      icon: GitBranch,
      ps: 'د تعقیب ټیم چارې',
      dr: 'اقدامات تیم تعقیب و ارجاع',
      en: 'Follow-up Team Workspace',
      countKey: 'inProgress',
      color: 'text-teal-600 bg-teal-50',
    },
    {
      id: 'deadlines',
      icon: CalendarClock,
      ps: 'د وخت مدیریت او ضرب‌الاجلونه',
      dr: 'مدیریت زمان و ضرب‌الاجل‌ها',
      en: 'Time & Deadlines Tracker',
      countKey: 'urgent',
      color: 'text-rose-600 bg-rose-50',
      isUrgent: true,
    },
    {
      id: 'organogram',
      icon: FolderTree,
      ps: 'تشکیلاتي جوړښت (۱۴۰۵)',
      dr: 'ساختار تشکیلاتی (۱۴۰۵)',
      en: '1405 Ministry Organogram',
      countKey: null,
      color: 'text-[#0B3A70] bg-sky-50',
    },
    {
      id: 'procedures',
      icon: BookOpen,
      ps: 'د نظام لارښود',
      dr: 'رهنمای سیستم',
      en: 'System Guide',
      countKey: null,
      color: 'text-[#B8892E] bg-amber-50',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Semi-transparent Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Drawer Container */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`fixed inset-y-0 ${
          isRtl ? 'right-0' : 'left-0'
        } z-50 flex w-full max-w-sm flex-col bg-white shadow-2xl transition-transform animate-in duration-200 ${
          isRtl ? 'slide-in-from-right' : 'slide-in-from-left'
        }`}
      >
        {/* TOP: User Profile Card (Matching Screenshot 4) */}
        <div className="border-b border-slate-200/90 bg-gradient-to-b from-[#FAF8F2] to-white p-5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onOpenProfile) onOpenProfile();
                else if (onOpenSettings) onOpenSettings();
              }}
              className="flex items-center gap-3 text-start min-w-0 cursor-pointer group"
              title={lang === 'en' ? 'Open Profile & Avatar' : 'پروفایل او انځور خلاصول'}
            >
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#C8A24A] bg-[#0B3A70] text-white shadow-md transition group-hover:scale-105">
                <img
                  src={avatarUrl || DEFAULT_AVATAR_URL}
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR_URL;
                  }}
                  alt={userName}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-0 end-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </div>

              <div className="text-start min-w-0">
                <div className="flex items-center gap-1.5 text-base font-extrabold text-slate-900 truncate">
                  <span>{userName}</span>
                  <span className="text-xs text-slate-400">{isRtl ? '◀' : '▶'}</span>
                </div>
                <div className="text-xs font-semibold text-[#B8892E] truncate">
                  {isSuperAdmin
                    ? lang === 'ps'
                      ? 'د سیسټم عمومي مدیر (Super Admin)'
                      : lang === 'dr'
                      ? 'مدیر عمومی سیستم (Super Admin)'
                      : 'Super Administrator'
                    : userEmail || 'MUDH Officer'}
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  MUDH-TMS v1.0 • Live
                </div>
              </div>
            </button>

            {/* Close Button X */}
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'en' ? 'Close menu' : 'بندول'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* DRAWER BODY: The Two Interconnected Modules */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {/* ============================================================== */}
          {/* MODULE 1: د اسنادو او مکاتیبو تبادله (Document Exchange - DLMS) */}
          {/* ============================================================== */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 px-2 text-start">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#0B3A70] text-[#E5C158]">
                <Layers size={13} />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-[#0B3A70]">
                {lang === 'ps'
                  ? '۱. د اسنادو او مکاتیبو تبادله (DLMS)'
                  : lang === 'dr'
                  ? '۱. تبادل اسناد و مکاتیب (DLMS)'
                  : '1. Document Exchange (DLMS)'}
              </span>
            </div>

            <div className="space-y-1 rounded-2xl border border-slate-100 bg-[#FAF8F2]/60 p-1.5">
              {module1Items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const label = item[lang] || item.ps;
                const count = item.countKey ? counts[item.countKey] : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (onSelectTab) onSelectTab(item.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start transition cursor-pointer ${
                      active
                        ? 'bg-[#0B3A70] font-extrabold text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white hover:text-slate-900 font-bold'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                          active
                            ? 'bg-white/20 text-[#E5C158]'
                            : item.color
                        }`}
                      >
                        <Icon size={16} />
                      </span>
                      <span className="text-xs sm:text-[13px] truncate">{label}</span>
                    </div>

                    {typeof count === 'number' && (
                      <span
                        className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ============================================================== */}
          {/* MODULE 2: د وخت مدیریت او تعقیب ټیم (Time & Follow-up Team)    */}
          {/* ============================================================== */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 px-2 text-start">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-600 text-white">
                <Clock size={13} />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-amber-900">
                {lang === 'ps'
                  ? '۲. د وخت مدیریت او تعقیب ټیم'
                  : lang === 'dr'
                  ? '۲. مدیریت زمان و تیم تعقیب'
                  : '2. Time Management & Follow-up Team'}
              </span>
            </div>

            <div className="space-y-1 rounded-2xl border border-amber-100 bg-amber-50/40 p-1.5">
              {module2Items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const label = item[lang] || item.ps;
                const count = item.countKey ? counts[item.countKey] : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (onSelectTab) onSelectTab(item.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start transition cursor-pointer ${
                      active
                        ? 'bg-amber-600 font-extrabold text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white hover:text-slate-900 font-bold'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.color
                        }`}
                      >
                        <Icon size={16} />
                      </span>
                      <span className="text-xs sm:text-[13px] truncate">{label}</span>
                    </div>

                    {typeof count === 'number' && (
                      <span
                        className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.isUrgent && count > 0
                            ? 'bg-red-500 text-white animate-pulse'
                            : 'bg-amber-200 text-amber-900'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BOTTOM: System Controls */}
        <div className="border-t border-slate-200/90 bg-[#FAF8F2] p-4 space-y-2">
          {isSuperAdmin && onOpenSuperAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenSuperAdmin();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 shadow-xs transition hover:bg-amber-100 cursor-pointer"
            >
              <ShieldCheck size={16} className="text-amber-600" />
              <span>{lang === 'en' ? 'Super Admin Console' : 'د سوپر اډمین کنټرول پینل'}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  onOpenSettings();
                  onClose();
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
              >
                <Settings size={14} className="text-slate-500" />
                <span>{lang === 'en' ? 'Settings' : 'تنظیمات'}</span>
              </button>
            )}

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 shadow-xs transition hover:bg-red-50 cursor-pointer"
              >
                <LogOut size={14} />
                <span>{lang === 'en' ? 'Sign Out' : 'خروج'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
