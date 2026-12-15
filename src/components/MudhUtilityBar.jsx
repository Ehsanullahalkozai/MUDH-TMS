import React, { useState } from 'react';
import {
  Bell,
  HelpCircle,
  Globe,
  Clock,
  LayoutGrid,
  CheckCircle2,
  X,
  SidebarClose,
  PanelLeftClose,
} from 'lucide-react';

export default function MudhUtilityBar({
  documents = [],
  lang = 'ps',
  setLang,
  onToggleDrawer,
  onNavigateTab,
  urgentCount = 0,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [openPopover, setOpenPopover] = useState(null); // 'lang' | 'notif' | 'help' | null

  const togglePopover = (name) => {
    setOpenPopover((prev) => (prev === name ? null : name));
  };

  // Urgent docs list
  const now = new Date();
  const urgentDocs = (documents || []).filter((d) => {
    if (!d.due_date || d.completion_date) return false;
    const diffDays = (new Date(d.due_date) - now) / (1000 * 60 * 60 * 24);
    return diffDays <= 5;
  });

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative mb-5">
      {/* Top Sub-Nav Bar (Exact match to Screenshot 1) */}
      <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-[#08284D] px-4 py-2.5 text-white shadow-md">
        {/* Left cluster (LTR) / Right cluster (RTL) */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* 1. Slide-out Navigation Drawer Toggle */}
          <button
            type="button"
            onClick={onToggleDrawer}
            title={lang === 'en' ? 'Open navigation drawer' : 'د مینو خلاصول'}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 hover:text-[#E5C158] cursor-pointer"
          >
            <PanelLeftClose size={18} className={isRtl ? 'rotate-180' : ''} />
          </button>

          {/* 2. Globe Language Switcher */}
          <button
            type="button"
            onClick={() => togglePopover('lang')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20 cursor-pointer"
          >
            <Globe size={15} className="text-[#38BDF8]" />
            <span>{lang === 'ps' ? 'پښتو' : lang === 'dr' ? 'دری' : 'English'}</span>
          </button>

          {/* 3. Notifications Bell */}
          <button
            type="button"
            onClick={() => togglePopover('notif')}
            title={lang === 'en' ? 'Urgent Notifications' : 'بېړني خبرتیاوې'}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          >
            <Bell size={16} />
            {urgentCount > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white">
                {urgentCount}
              </span>
            )}
          </button>

          {/* 4. Clock / Tracking Shortcut */}
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('tracking_center')}
            title={lang === 'en' ? 'Tracking & Time Center' : 'د اسنادو او وخت مدیریت مرکز'}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          >
            <Clock size={16} className="text-[#FBBF24]" />
          </button>

          {/* 5. Help / Guide Question Mark */}
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('procedures')}
            title={lang === 'en' ? 'System Guidelines' : 'د نظام کاري لارښود'}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          >
            <HelpCircle size={16} />
          </button>
        </div>

        {/* Right side: 9-Dot App Drawer Grid (LayoutGrid) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDrawer}
            title={lang === 'en' ? 'Navigation Menu' : 'د نظام عمومي منو'}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 hover:text-[#E5C158] cursor-pointer"
          >
            <LayoutGrid size={19} />
          </button>
        </div>
      </div>

      {/* Language Switcher Popover */}
      {openPopover === 'lang' && (
        <div className="absolute top-14 start-0 z-30 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-800">
              {lang === 'en' ? 'Select System Language' : 'د ژبې انتخاب'}
            </span>
            <button
              type="button"
              onClick={() => setOpenPopover(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          </div>
          <div className="space-y-1.5 text-xs">
            {[
              { code: 'ps', label: 'پښتو (Pashto)' },
              { code: 'dr', label: 'دری (Dari)' },
              { code: 'en', label: 'English' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  if (setLang) setLang(item.code);
                  setOpenPopover(null);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start font-bold transition ${
                  lang === item.code
                    ? 'bg-blue-50 text-[#1D4ED8]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
                {lang === item.code && <CheckCircle2 size={14} />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Notifications Popover */}
      {openPopover === 'notif' && (
        <div className="absolute top-14 start-10 z-30 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-extrabold text-slate-900">
              {lang === 'en' ? 'Urgent Notifications' : 'بېړني اسناد او خبرتیاوې'} ({urgentDocs.length})
            </span>
            <button
              type="button"
              onClick={() => setOpenPopover(null)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          </div>
          {urgentDocs.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              {lang === 'en' ? 'No urgent letters at this time.' : 'دا مهال کوم بېړنی سند نشته.'}
            </p>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2">
              {urgentDocs.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (onNavigateTab) onNavigateTab('reports', 'due_soon');
                    setOpenPopover(null);
                  }}
                  className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs transition hover:bg-amber-100 cursor-pointer"
                >
                  <div className="font-extrabold text-amber-950">
                    {item.letter_number || 'Doc'} — {item.subject || 'Letter'}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-amber-800">
                    <span>{item.sender_receiver || item.doc_type || 'MUDH'}</span>
                    <span className="font-mono font-bold">{item.due_date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
