import React, { useState } from 'react';
import {
  Bell,
  HelpCircle,
  Globe,
  Menu,
  X,
  CheckCircle2,
  ChevronRight,
  User,
  LayoutDashboard,
  Scale,
  Inbox,
  Send,
  FileQuestion,
  BarChart3,
  BookOpen,
} from 'lucide-react';

export default function MudhTopPopovers({
  documents = [],
  userName = 'احسان الله الکوزی',
  lang = 'ps',
  setLang,
  onSelectCategory,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [openMenu, setOpenMenu] = useState(null); // 'guide' | 'notif' | 'lang' | 'drawer' | null
  const [completedGuides, setCompletedGuides] = useState(['general']);

  const toggleMenu = (name) => {
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const toggleGuideDone = (id) => {
    setCompletedGuides((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Live urgent & overdue notifications
  const now = new Date();
  const alerts = documents.filter((d) => {
    if (!d.due_date || d.completion_date) return false;
    const diffDays = (new Date(d.due_date) - now) / (1000 * 60 * 60 * 24);
    return diffDays <= 5;
  });

  const guideItems = [
    {
      id: 'general',
      ps: 'عمومي لارښود (MUDH-TMS)',
      dr: 'رهنمایی عمومی (MUDH-TMS)',
      en: 'General Guide (MUDH-TMS)',
    },
    {
      id: 'decrees',
      ps: 'د احکامو او وارده مکتوبونو لارښود',
      dr: 'رهنمایی احکام و وارده',
      en: 'Directives & Incoming Guide',
    },
    {
      id: 'inquiry',
      ps: 'د استعلام او پیشنهاد لارښود',
      dr: 'رهنمایی استعلام و پیشنهاد',
      en: 'Inquiry & Proposal Guide',
    },
    {
      id: 'reports',
      ps: 'د وخت مدیریت او راپورونو لارښود',
      dr: 'رهنمایی مدیریت زمان و گزارشات',
      en: 'Time Management & Reports Guide',
    },
  ];
  const drawerItems = [
    {
      key: 'all',
      icon: LayoutDashboard,
      ps: 'د معلوماتو عمومي صفحه',
      dr: 'صفحه معلومات',
      en: 'Overview Dashboard',
    },
    {
      key: 'decrees',
      icon: Scale,
      ps: 'احکام او فرامین (تعقیب)',
      dr: 'احکام و فرامین (تعقیب)',
      en: 'Directives & Decrees',
    },
    {
      key: 'incoming',
      icon: Inbox,
      ps: 'وارده مکتوبونه',
      dr: 'مکاتیب وارده',
      en: 'Incoming Letters',
    },
    {
      key: 'outgoing',
      icon: Send,
      ps: 'صادره مکتوبونه',
      dr: 'مکاتیب صادره',
      en: 'Outgoing Letters',
    },
    {
      key: 'proposals',
      icon: FileQuestion,
      ps: 'وړاندیزونه او استعلامونه',
      dr: 'پیشنهادها و استعلام‌ها',
      en: 'Proposals & Inquiries',
    },
    {
      key: 'overdue',
      icon: BarChart3,
      ps: 'راپورونه او ځنډېدلي اسناد',
      dr: 'گزارشات و اسناد دارای تأخیر',
      en: 'Reports & Delayed Items',
    },
    {
      key: 'guide',
      icon: BookOpen,
      ps: 'زده‌کړې او کاري لارښود',
      dr: 'آموزش‌ها و رهنمود کاری',
      en: 'Tutorials & User Guide',
    },
  ];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative mb-4">
      {/* Compact Utility Bar (Side Drawer Button + Lang + Notifications + Help Guide) */}
      <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/50 bg-[#0F172A] px-3 py-2 text-white shadow-md">
        <div className="flex items-center gap-2">
          {/* Drawer Menu Button */}
          <button
            type="button"
            onClick={() => toggleMenu('drawer')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold text-[#E5C158] hover:bg-white/20"
          >
            <Menu size={16} />
            <span>{lang === 'ps' ? 'مینو' : lang === 'dr' ? 'منو' : 'Menu'}</span>
          </button>

          {/* Language Switcher Popover Trigger */}
          <button
            type="button"
            onClick={() => toggleMenu('lang')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <Globe size={15} className="text-[#E5C158]" />
            <span>{lang === 'ps' ? 'پښتو' : lang === 'dr' ? 'دری' : 'English'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifications Bell Trigger */}
          <button
            type="button"
            onClick={() => toggleMenu('notif')}
            className="relative rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
            title={lang === 'ps' ? 'خبرتیاوې' : 'اطلاعیه‌ها'}
          >
            <Bell size={16} />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-extrabold text-white">
                {alerts.length}
              </span>
            )}
          </button>

          {/* Interactive Guide (?) Trigger */}
          <button
            type="button"
            onClick={() => toggleMenu('guide')}
            className="rounded-xl bg-white/10 p-2 text-[#E5C158] hover:bg-white/20"
            title={lang === 'ps' ? 'لارښود' : 'رهنمایی'}
          >
            <HelpCircle size={16} />
          </button>
        </div>
      </div>
      {/* 1. Interactive Guide Popover (?) */}
      {openMenu === 'guide' && (
        <div className="mt-2 rounded-2xl border-2 border-[#C8A24A] bg-white p-4 text-xs shadow-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0F172A]">
              {lang === 'ps'
                ? 'د لارښوونې یوه برخه انتخاب کړئ'
                : lang === 'dr'
                ? 'یک بخش رهنمایی را انتخاب کنید'
                : 'Select a Guide Section'}
            </span>
            <button type="button" onClick={() => setOpenMenu(null)} className="text-slate-400">
              <X size={16} />
            </button>
          </div>
          <div className="space-y-2">
            {guideItems.map((g) => {
              const done = completedGuides.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGuideDone(g.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#FAF8F2] px-3 py-2 text-start hover:border-[#C8A24A]"
                >
                  <span className="font-bold text-[#0F172A]">{g[lang] || g.ps}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      done ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {done
                      ? lang === 'ps'
                        ? 'بشپړ شو'
                        : lang === 'dr'
                        ? 'تکمیل شد'
                        : 'Completed'
                      : lang === 'ps'
                      ? 'نه دی لوستل شوی'
                      : lang === 'dr'
                      ? 'نادیده گرفته شده'
                      : 'Unread'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Live Notifications Popover (🔔) */}
      {openMenu === 'notif' && (
        <div className="mt-2 rounded-2xl border-2 border-[#C8A24A] bg-white p-4 text-xs shadow-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-extrabold text-[#0F172A]">
              {lang === 'ps' ? 'خبرتیاوې' : lang === 'dr' ? 'اطلاعیه‌ها' : 'Notifications'} ({alerts.length})
            </span>
            <button type="button" onClick={() => setOpenMenu(null)} className="text-slate-400">
              <X size={16} />
            </button>
          </div>
          {alerts.length === 0 ? (
            <p className="py-4 text-center text-slate-500">
              {lang === 'ps'
                ? 'تر اوسه کومه بېړنۍ خبرتیا نشته.'
                : lang === 'dr'
                ? 'هنوز اعلانی وجود ندارد.'
                : 'No urgent notifications right now.'}
            </p>
          ) : (
            <div className="space-y-2">
              {alerts.slice(0, 5).map((item) => (
                <div key={item.id} className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                  <div className="font-extrabold text-amber-950">
                    {item.letter_number} — {item.subject}
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-800">
                    {lang === 'ps' ? 'وروستۍ نېټه:' : 'ضرب‌الاجل:'} {item.due_date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Language Switcher Popover (🌐) */}
      {openMenu === 'lang' && (
        <div className="mt-2 rounded-2xl border-2 border-[#C8A24A] bg-white p-3 text-xs shadow-xl">
          <div className="grid grid-cols-3 gap-2">
            {[
              { code: 'ps', label: 'پښتو' },
              { code: 'dr', label: 'دری' },
              { code: 'en', label: 'English (US)' },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => {
                  if (setLang) setLang(l.code);
                  setOpenMenu(null);
                }}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 font-extrabold ${
                  lang === l.code
                    ? 'border-[#C8A24A] bg-[#FAF6EE] text-[#0F172A]'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <span>{l.label}</span>
                {lang === l.code && <CheckCircle2 size={14} className="text-emerald-600" />}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* 4. Slide-Out Side Navigation Drawer */}
      {openMenu === 'drawer' && (
        <div className="fixed inset-0 z-50 flex bg-black/50">
          <div className="h-full w-72 bg-white p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0F172A] text-[#E5C158]">
                  <User size={18} />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-[#0F172A]">{userName}</div>
                  <div className="text-[10px] font-bold text-[#B8892E]">MUDH-TMS</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenMenu(null)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1 text-xs">
              {drawerItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (item.key === 'guide') {
                        setOpenMenu('guide');
                        return;
                      }
                      if (onSelectCategory) onSelectCategory(item.key);
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 font-bold text-slate-700 hover:bg-[#FAF6EE] hover:text-[#0F172A]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} className="text-[#B8892E]" />
                      <span>{item[lang] || item.ps}</span>
                    </span>
                    <ChevronRight size={14} className={isRtl ? 'rotate-180 text-slate-400' : 'text-slate-400'} />
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex-1" onClick={() => setOpenMenu(null)} />
        </div>
      )}
    </div>
  );
}
