import React, { useEffect } from 'react';
import {
  X,
  LayoutDashboard,
  Inbox,
  Send,
  FileText,
  HelpCircle,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const DRAWER_ITEMS = [
  {
    id: 'overview',
    icon: LayoutDashboard,
    ps: 'معلوماتو صفحه',
    dr: 'صفحه معلومات',
    en: 'Overview Page',
  },
  {
    id: 'incoming',
    icon: Inbox,
    ps: 'وارده مکتوبونه',
    dr: 'مکاتیب وارده',
    en: 'Incoming Letters',
  },
  {
    id: 'outgoing',
    icon: Send,
    ps: 'صادره مکتوبونه',
    dr: 'مکاتیب صادره',
    en: 'Outgoing Letters',
  },
  {
    id: 'proposals',
    icon: FileText,
    ps: 'وړانديز',
    dr: 'پیشنهاد',
    en: 'Proposals',
  },
  {
    id: 'inquiries',
    icon: HelpCircle,
    ps: 'پوښتنلیک',
    dr: 'استعلام',
    en: 'Inquiries',
  },
  {
    id: 'reports',
    icon: BarChart3,
    ps: 'راپورونه',
    dr: 'گزارشات',
    en: 'Reports',
  },
  {
    id: 'procedures',
    icon: BookOpen,
    ps: 'د نظام لارښود',
    dr: 'رهنمای سیستم',
    en: 'System Guidelines',
  },
];

export default function NavigationDrawer({
  isOpen,
  onClose,
  activeTab = 'overview',
  onSelectTab,
  userName = 'احسان الله الکوزی',
  userEmail = '',
  avatarUrl = null,
  lang = 'ps',
  isSuperAdmin = false,
  onOpenSuperAdmin,
  onOpenSettings,
  onLogout,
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

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Drawer Container */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className={`fixed inset-y-0 ${
          isRtl ? 'right-0' : 'left-0'
        } z-50 flex w-full max-w-xs sm:max-w-sm flex-col bg-white shadow-2xl transition-transform animate-in duration-200 ${
          isRtl ? 'slide-in-from-right' : 'slide-in-from-left'
        }`}
      >
        {/* Top Header of Drawer (Matching Screenshot 4) */}
        <div className="flex items-center justify-between border-b border-slate-200/90 px-5 py-4">
          {/* User Profile on the prominent side */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#C8A24A]/70 bg-gradient-to-br from-[#0B3A70] to-[#1E3A8A] text-white shadow-xs">
              {avatarUrl ? (
                <img src={avatarUrl} alt={userName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm font-black">
                  {(userName || 'U').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="text-start">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <span>{userName}</span>
                {isRtl ? (
                  <span className="text-xs text-slate-400">◀</span>
                ) : (
                  <span className="text-xs text-slate-400">▶</span>
                )}
              </div>
              <div className="text-[11px] font-medium text-slate-500 truncate max-w-[170px]">
                {isSuperAdmin
                  ? lang === 'ps'
                    ? 'سوپر اډمین — MUDH'
                    : lang === 'dr'
                    ? 'سوپر ادمین — MUDH'
                    : 'Super Admin — MUDH'
                  : userEmail || 'MUDH Officer'}
              </div>
            </div>
          </div>

          {/* Close button X */}
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'en' ? 'Close menu' : 'بندول'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu Items List (Exact clean single-line rows with subtle divider lines) */}
        <nav className="flex-1 overflow-y-auto divide-y divide-slate-100 py-1">
          {DRAWER_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const label = item[lang] || item.ps;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (onSelectTab) onSelectTab(item.id);
                  onClose();
                }}
                className={`group flex w-full items-center justify-between px-6 py-4 text-start transition ${
                  active
                    ? 'bg-sky-50/80 font-extrabold text-[#0B3A70]'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-semibold'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                      active
                        ? 'bg-[#0B3A70] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 group-hover:bg-[#0B3A70]/10 group-hover:text-[#0B3A70]'
                    }`}
                  >
                    <Icon size={17} />
                  </span>
                  <span className="text-sm">{label}</span>
                </div>
                {active && (
                  <span className="h-2 w-2 rounded-full bg-[#0B3A70]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Actions in Drawer */}
        <div className="border-t border-slate-200/90 bg-[#FAF8F2] p-4 space-y-2">
          {isSuperAdmin && onOpenSuperAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenSuperAdmin();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 shadow-xs transition hover:bg-amber-100"
            >
              <ShieldCheck size={16} className="text-amber-600" />
              <span>{lang === 'en' ? 'Super Admin Console' : 'د سوپر اډمین کنټرول پینل'}</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <Settings size={15} className="text-slate-500" />
              <span>{lang === 'en' ? 'Security & Profile Settings' : 'امنیت او پروفایل تنظیمات'}</span>
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-bold text-red-600 shadow-xs transition hover:bg-red-50"
            >
              <LogOut size={15} />
              <span>{lang === 'en' ? 'Sign Out' : 'له سیسټم څخه وتل'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
