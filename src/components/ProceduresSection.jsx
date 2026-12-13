import React, { useMemo, useState } from 'react';
import { BookOpen, Search, ShieldCheck, Clock, FileCheck2, GitBranch, Printer, Layers } from 'lucide-react';

const SOP_ARTICLES = [
  {
    id: 'art-1',
    category: 'registration',
    number: '۱ ماده',
    icon: FileCheck2,
    titlePs: 'د رسمي اسنادو، احکامو او مکتوبونو ثبت (Registration)',
    titleDr: 'ثبت رسمی اسناد، احکام و مکاتیب (ماده ۱)',
    titleEn: 'Article 1: Registration of Official Directives & Letters',
    ps: [
      'ټول وارده، صادره مکتوبونه، وړاندیزونه، استعلامونه او د وزارت مقام احکام باید په هماغه ورځ د (نوی حکم / مکتوب) تڼۍ له لارې په سیسټم کې ثبت شي.',
      'د ثبت پر مهال د سند ډول (داخلي یا خارجي)، دقیق نمبر، نېټه، استوونکې مرجع، اړونده ریاست/معینیت، او د اجرا وروستۍ نېټه (Due Date) حتمي درج کیږي.',
      'د هر سند لومړنی سکن شوی کاپي (PDF یا انځور) باید له ثبت سره سم په سیسټم کې پورته شي تر څو د تعقیب په وخت کې د لاسرسي وړ وي.',
    ],
    dr: [
      'تمام مکاتیب وارده، صادره، پیشنهادها، استعلام‌ها و احکام مقام محترم وزارت باید در همان روز از طریق دکمه (حکم / مکتوب جدید) در سیستم ثبت گردد.',
      'در هنگام ثبت، نوعیت سند (داخلی یا خارجی)، شماره دقیق، تاریخ، مرجع ارسال‌کننده، ریاست/معینیت مربوطه و تاریخ نهایی اجرا (Due Date) به‌صورت حتمی درج می‌شود.',
      'نسخه اسکن‌شده اولیه هر سند (PDF یا تصویر) باید همزمان با ثبت در سیستم بارگذاری شود تا در مراحل تعقیب قابل دسترس باشد.',
    ],
  },
  {
    id: 'art-2',
    category: 'tracking',
    number: '۲ ماده',
    icon: GitBranch,
    titlePs: 'پړاو په پړاو ارجاع او د ریاستونو مسؤلیت',
    titleDr: 'ارجاع مرحله‌به‌مرحله و مسئولیت ریاست‌ها (ماده ۲)',
    titleEn: 'Article 2: Step-by-Step Routing & Directorate Responsibility',
    ps: [
      'اړونده ریاستونه مکلف دي چې د سند ترلاسه کولو وروسته خپل اجراآت، رسمي ملاحظات او د اړونده پړاو سکن شوی سند د (تعقیب) برخې له لارې ثبت کړي.',
      'هر ارجاع په اتومات ډول د کارکوونکي د نوم، ډیجیټلي لاسلیک، نېټې او وخت سره په تاریخچه کې خوندي کیږي او د بدلون وړ نه وي.',
      'د سند تر وروستي تکمیل وروسته، اړونده مرجع د (تکمیل شو) انتخاب فعالوي او د تحقق نېټه ثبتوي.',
    ],
    dr: [
      'ریاست‌های مربوطه مکلف‌اند پس از دریافت سند، اجراآت، ملاحظات رسمی و فایل اسکن‌شده مرحله را از طریق بخش (تعقیب) در سیستم ثبت نمایند.',
      'هر ارجاع به‌طور خودکار همراه با نام کارمند، امضای دیجیتال، تاریخ و ساعت در تاریخچه سیستم ذخیره گردیده و قابل تغییر نمی‌باشد.',
      'پس از تکمیل نهایی سند، مرجع مربوطه گزینه (تکمیل شد) را فعال نموده و تاریخ تحقق را ثبت می‌نماید.',
    ],
  },
  {
    id: 'art-3',
    category: 'time',
    number: '۳ ماده',
    icon: Clock,
    titlePs: 'د وخت مدیریت، ضرب‌الاجل (SLA) او د ساعت درول (Clock Pause)',
    titleDr: 'مدیریت زمان، ضرب‌الاجل (SLA) و توقف ساعت (ماده ۳)',
    titleEn: 'Article 3: Time Management, SLA & Revision Clock Pause',
    ps: [
      'سیسټم د هر سند فعال تېر شوی وخت، ټاکل شوی مهلت، او پاتې یا ځنډېدلی وخت په دقیق ډول (کال، میاشت او ورځ) محاسبه کوي.',
      'هغه اسناد چې تر ټاکلي مهلت یې ۵ ورځې یا ۴۸ ساعته کم وخت پاتې وي په ژېړ رنګ (نږدې مهلت) او که مهلت یې تېر شوی وي په سور رنګ (ځنډېدلي) ښودل کیږي.',
      'که سند د اصلاحاتو یا حقوقي کتنې لپاره واستول شي، د تعقیب ټیم د (اصلاحات / ساعت درول) له لارې ساعت دروي تر څو د اصلاحاتو موده د ریاست پر ځنډ حساب نشي.',
    ],
    dr: [
      'سیستم زمان فعال گذشته، مهلت تعیین‌شده و زمان باقی‌مانده یا تأخیر هر سند را به‌صورت دقیق (سال، ماه و روز) محاسبه می‌نماید.',
      'اسنادی که کمتر از ۵ روز یا ۴۸ ساعت به پایان مهلت آن باقی مانده باشد به رنگ زرد و اسناد منقضی‌شده به رنگ سرخ نشان داده می‌شوند.',
      'در صورتی که سند جهت اصلاحات یا بررسی حقوقی ارسال گردد، تیم تعقیب با استفاده از گزینه (توقف ساعت) زمان‌سنج را متوقف می‌سازد تا مدت اصلاحات به‌عنوان تأخیر ریاست محاسبه نشود.',
    ],
  },
  {
    id: 'art-4',
    category: 'security',
    number: '۴ ماده',
    icon: ShieldCheck,
    titlePs: 'د نړیوال امنیتي سټنډرډ (RBAC) او ګډ تایید (Multi-Signature Vault) قواعد',
    titleDr: 'قواعد استاندارد امنیتی (RBAC) و تأیید مشترک چندامضایی (ماده ۴)',
    titleEn: 'Article 4: RBAC & Multi-Signature Safe Box Security',
    ps: [
      'د سوپر ادمین (Super Admin) کنټرول پینل یوازې هغه کاروونکي ته ښکاره کیږي چې رول یې په ډیټابیس کې super_admin وي او ۱۰۰٪ مستقیم واک لري.',
      'د اډمینانو ځانګړی پینل (Admins Panel) یوازې د admin او super_admin رول لرونکو ته لیدل کیږي؛ عادي کارکوونکي ورته لاسرسی نه لري.',
      'د یوه اډمین په انفرادي پرېکړه هیڅ حساس اقدام (لکه د سند حذفول یا وروستی تایید) عملي نشي کولی؛ هره حساسه غوښتنه د ګاو صندوق (multi_admin_approvals) ته ځي او تر هغه نه عملي کیږي تر څو ټول فعال ثبت شوي اډمینان یې تایید نه کړي.',
      'که سوپر ادمین کلیدي امنیتي قفل (Master Security Switch) بند کړي، اډمینان نشي کولی هیڅ حساس اقدام پیل یا تایید کړي.',
    ],
    dr: [
      'پنل کنترول سوپر ادمین (Super Admin) تنها برای کاربری نمایش داده می‌شود که نقش وی در دیتابیس super_admin باشد و دارای صلاحیت مستقیم ۱۰۰٪ است.',
      'پنل ویژه ادمین‌ها (Admins Panel) تنها برای دارندگان نقش admin و super_admin قابل مشاهده بوده و کاربران عادی به آن دسترسی ندارند.',
      'هیچ اقدام حساسی (مانند حذف سند یا تأیید نهایی) با تصمیم یک ادمین به‌تنهایی اجرا نمی‌شود؛ هر درخواست به گاوصندوق (multi_admin_approvals) ثبت گردیده و تا زمانی که تمام ادمین‌های فعال آن را تأیید نکنند، عملی نمی‌گردد.',
      'در صورت بسته شدن قفل امنیتی کلیدی (Master Security Switch) توسط سوپر ادمین، هیچ ادمینی قادر به آغاز یا تأیید اقدامات حساس نخواهد بود.',
    ],
  },
  {
    id: 'art-5',
    category: 'tracking',
    number: '۵ ماده',
    icon: Layers,
    titlePs: 'وزیر صاحب ته د ځنډېدلو اسنادو راجع کول او وروستی تحقق',
    titleDr: 'ارجاع اسناد دارای تأخیر به مقام وزارت و تحقق نهایی (ماده ۵)',
    titleEn: 'Article 5: Escalation to Minister & Final Verification',
    ps: [
      'که کوم حکم یا مکتوب بې له موجه دلیله له ټاکلي ضرب‌الاجل څخه وځنډیږي، د تعقیب ټیم یې د (وزیر صاحب ته د تصمیم لپاره) نښې لاندې راولي.',
      'د مقام محترم وزارت له لارښوونې او تصمیم وروسته، د یاد تصمیم تفصیل په سیسټم کې ثبت او سند بېرته عادي جریان یا وروستي تحقق ته انتقال مومي.',
    ],
    dr: [
      'چنانچه حکمی یا مکتوبی بدون دلیل موجه از ضرب‌الاجل تعیین‌شده تأخیر نماید، تیم تعقیب آن را جهت تصمیم به مقام محترم وزارت نشان‌گذاری می‌کند.',
      'پس از هدایت و تصمیم مقام محترم وزارت، جزئیات تصمیم در سیستم ثبت گردیده و سند به جریان عادی یا تحقق نهایی منتقل می‌شود.',
    ],
  },
];

export default function ProceduresSection({ lang = 'ps' }) {
  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [displayMode, setDisplayMode] = useState('both'); // 'both' | 'ps' | 'dr'

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SOP_ARTICLES.filter((art) => {
      if (category !== 'all' && art.category !== category) return false;
      if (!q) return true;
      const haystack = [
        art.number,
        art.titlePs,
        art.titleDr,
        art.titleEn,
        ...art.ps,
        ...art.dr,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, category]);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C8A24A] bg-gradient-to-r from-[#082C56] via-[#0B3A70] to-[#0F172A] p-5 text-white shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E5C158] text-[#082C56]">
            <BookOpen size={24} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#FAF6EE]">
              {isPs
                ? 'د اسنادو، احکامو او مکتوبونو د تعقیب رسمي طرزالعمل'
                : isEn
                ? 'Official Standard Operating Procedures (SOP)'
                : 'طرزالعمل رسمی پیگیری احکام، مکاتیب و اسناد'}
            </h2>
            <p className="mt-1 text-xs text-sky-200">
              {isPs
                ? 'د کور او ښار جوړولو وزارت — د پښتو او دري بشپړ متن د لټون له اسانتیا سره'
                : isEn
                ? 'Ministry of Urban Development and Housing — Clear Pashto & Dari Procedures with Instant Search'
                : 'وزارت شهرسازی و مسکن — متن واضح پشتو و دری همراه با قابلیت جستجوی سریع'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25"
        >
          <Printer size={15} />
          <span>{isPs ? 'چاپ' : isEn ? 'Print' : 'چاپ'}</span>
        </button>
      </div>

      {/* Search + Category + Pashto/Dari Reading Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-xs">
        <div className="relative w-full max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isPs
                ? 'په طرزالعمل کې لټون (پښتو یا دري)...'
                : isEn
                ? 'Search procedures (Pashto / Dari)...'
                : 'جستجو در طرزالعمل (پشتو یا دری)...'
            }
            className="input-box w-full py-2.5 ps-10 pe-3 text-xs font-semibold"
          />
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-300 bg-[#FAF8F2] px-3 py-2 font-extrabold text-[#0F172A] outline-none"
          >
            <option value="all">{isPs ? 'ټولې مادې' : isEn ? 'All Articles' : 'همه مواد'}</option>
            <option value="registration">{isPs ? 'ثبت او راجسټر' : isEn ? 'Registration' : 'ثبت اسناد'}</option>
            <option value="tracking">{isPs ? 'تعقیب او ارجاع' : isEn ? 'Tracking' : 'تعقیب و ارجاع'}</option>
            <option value="time">{isPs ? 'د وخت مدیریت (SLA)' : isEn ? 'Time & SLA' : 'مدیریت زمان'}</option>
            <option value="security">{isPs ? 'امنیت او ګډ تایید' : isEn ? 'Security & RBAC' : 'امنیت و تأیید مشترک'}</option>
          </select>

          <div className="inline-flex overflow-hidden rounded-xl border border-[#C8A24A]/60 bg-[#FAF6EE] font-extrabold">
            <button
              type="button"
              onClick={() => setDisplayMode('both')}
              className={`px-3 py-2 ${displayMode === 'both' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
            >
              {isPs ? 'پښتو + دري' : isEn ? 'Pashto + Dari' : 'پشتو + دری'}
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('ps')}
              className={`px-3 py-2 ${displayMode === 'ps' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
            >
              پښتو
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('dr')}
              className={`px-3 py-2 ${displayMode === 'dr' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
            >
              دری
            </button>
          </div>
        </div>
      </div>

      {/* Articles List */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs font-bold text-slate-500">
          {isPs
            ? 'ستاسو د لټون مطابق کومه ماده ونه موندل شوه.'
            : isEn
            ? 'No procedure articles match your search.'
            : 'هیچ ماده‌ای مطابق جستجوی شما یافت نشد.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredArticles.map((art) => {
            const Icon = art.icon;
            return (
              <article
                key={art.id}
                className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3A70] text-[#E5C158]">
                      <Icon size={20} />
                    </span>
                    <div>
                      <span className="inline-block rounded-full bg-[#FAF6EE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#B8892E] border border-[#C8A24A]/40">
                        {art.number}
                      </span>
                      <h3 className="mt-1 text-sm font-extrabold text-[#0F172A] sm:text-base">
                        {displayMode === 'dr' ? art.titleDr : isEn ? art.titleEn : art.titlePs}
                      </h3>
                    </div>
                  </div>
                </div>

                <div
                  className={`grid grid-cols-1 gap-4 ${
                    displayMode === 'both' ? 'lg:grid-cols-2' : ''
                  }`}
                >
                  {(displayMode === 'both' || displayMode === 'ps') && (
                    <div dir="rtl" className="rounded-xl border border-slate-200/80 bg-[#FAF8F2] p-4">
                      <div className="mb-2 text-xs font-extrabold text-[#0B3A70]">پښتو متن</div>
                      <ul className="space-y-2 text-xs leading-7 text-slate-800 sm:text-[13px]">
                        {art.ps.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8A24A]" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(displayMode === 'both' || displayMode === 'dr') && (
                    <div dir="rtl" className="rounded-xl border border-slate-200/80 bg-slate-50 p-4">
                      <div className="mb-2 text-xs font-extrabold text-[#0B3A70]">متن دری</div>
                      <ul className="space-y-2 text-xs leading-7 text-slate-800 sm:text-[13px]">
                        {art.dr.map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B3A70]" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
