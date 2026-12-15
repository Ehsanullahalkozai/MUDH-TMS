import {
  LayoutGrid,
  Bell,
  LogOut,
  Crown,
  FilePlus2,
  ShieldAlert,
  Settings,
} from 'lucide-react';

const NAV_TABS = [
  { id: 'overview', ps: 'د معلوماتو صفحه', dr: 'صفحه معلومات', en: 'Overview' },
  { id: 'incoming', ps: 'وارده مکتوبونه', dr: 'مکاتیب وارده', en: 'Incoming' },
  { id: 'outgoing', ps: 'صادره مکتوبونه', dr: 'مکاتیب صادره', en: 'Outgoing' },
  { id: 'proposals', ps: 'وړاندیزونه', dr: 'پیشنهادها', en: 'Proposals' },
  { id: 'inquiries', ps: 'استعلامونه', dr: 'استعلام‌ها', en: 'Inquiries' },
  { id: 'decrees', ps: 'احکام او فرامین', dr: 'احکام و فرامین', en: 'Directives' },
  { id: 'reports', ps: 'راپورونه', dr: 'گزارشات', en: 'Reports' },
];

export default function DashHeader({
  labels,
  lang,
  setLang,
  userName,
  isSuperAdmin,
  onLogout,
  activeTab = 'overview',
  setActiveTab,
  urgentCount = 0,
  onNewDoc,
  onOpenLockSettings,
  onOpenSuperAdmin,
  isSuperAdminView = false,
  onToggleDrawer,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';

  return (
    <header dir={isRtl ? 'rtl' : 'ltr'} className="w-full shadow-md">
      <div className="border-b border-[#C8A24A]/40 bg-[#FAF6EE] px-3 py-3 sm:px-6 sm:py-4">
        <div dir="ltr" className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 sm:gap-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#C8A24A]/40 bg-white p-1.5 shadow-sm sm:h-24 sm:w-24">
            <img src="/MUDH%20LOGO.jpg" alt="MUDH" className="h-full w-full object-contain" />
          </div>
          <div dir="rtl" className="min-w-0 flex-1 text-center">
            <p className="quranic mb-1 text-lg font-bold leading-tight text-[#B8892E] sm:text-3xl lg:text-4xl">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
            <div className="space-y-0.5 text-[9px] font-bold leading-snug text-[#0F172A] sm:text-sm">
              <p className="flex flex-wrap items-center justify-center gap-x-1.5">امارت اسلامی افغانستان <span className="text-[#B8892E]">|</span> د افغانستان اسلامي امارت <span className="text-[#B8892E]">|</span> Islamic Emirate of Afghanistan</p>
              <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-[#8C6214]">وزارت شهرسازی و مسکن <span className="text-[#B8892E]">|</span> د کور او ښار جوړولو وزارت <span className="text-[#B8892E]">|</span> Ministry of Urban Development and Housing</p>
            </div>
            <p dir="ltr" className="mt-1 font-mono text-[9px] font-bold tracking-widest text-[#64748B] sm:text-[11px]">
              MUDH-TMS
            </p>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#C8A24A]/40 bg-white p-1.5 shadow-sm sm:h-24 sm:w-24">
            <img src="/EMARAT%20LOGO.webp" alt="Islamic Emirate emblem" className="h-full w-full object-contain" />
          </div>
        </div>
      </div>

      <div className="bg-[#082C56] px-3 py-2 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenLockSettings}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold transition hover:bg-white/20"
            >
              <Settings size={14} />
              <span>{lang === 'en' ? 'Settings' : 'تنظیمات'}</span>
            </button>
            <select
              value={lang}
              onChange={(e) => setLang && setLang(e.target.value)}
              aria-label={lang === 'en' ? 'Language' : 'تغییر زبان'}
              className="h-9 cursor-pointer rounded-full border border-white/25 bg-[#0B3A70] px-4 text-xs font-bold text-white outline-none transition hover:bg-white/20"
            >
              <option value="ps">پښتو</option>
              <option value="dr">دری</option>
              <option value="en">English</option>
            </select>
            <button
              type="button"
              onClick={onLogout}
              title={lang === 'en' ? 'Sign out' : 'خروج'}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-400/40 bg-red-600 px-4 text-xs font-bold text-white transition hover:bg-red-700"
            >
              <LogOut size={14} />
              <span>{lang === 'en' ? 'Sign out' : 'خروج'}</span>
            </button>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-white/90">
            {isSuperAdmin && (
              <button
                type="button"
                onClick={onOpenSuperAdmin}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition ${
                  isSuperAdminView ? 'bg-[#E5C158] text-[#082C56]' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <ShieldAlert size={13} />
                <span>{lang === 'en' ? 'Super Admin' : 'سوپر ادمین'}</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1">
              {isSuperAdmin && <Crown size={13} className="text-[#E5C158]" />}
              <span>{userName}</span>
            </span>
          </div>
        </div>
      </div>

      {/* نوار آبی اصلی دقیقاً مطابق تصویر DLMS */}
      <div className="bg-[#0B3A70] px-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 py-2 lg:py-0">
          {/* راست: آیکون شبکه و عنوان سیستم */}
          <div className="flex items-center gap-3 py-2">
            <button
              type="button"
              onClick={onToggleDrawer}
              title={lang === 'en' ? 'Open navigation drawer' : 'خلاصولو منو'}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
            >
              <LayoutGrid size={20} />
            </button>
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
              const active = !isSuperAdminView && activeTab === tab.id;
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

          </div>
        </div>
      </div>
    </header>
  );
}
