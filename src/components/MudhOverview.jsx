import React, { useEffect, useState } from 'react';
import {
  Clock,
  Globe,
  Calendar,
  Send,
  Inbox,
  FileQuestion,
  AlertTriangle,
  Hourglass,
  CheckCircle2,
  History,
  Scale,
  ArrowUpRight,
  Archive,
  XCircle,
  FileSignature,
  UserCheck,
  Bell,
} from 'lucide-react';

const SHAMSI_MONTHS = [
  '۱- حمل', '۲- ثور', '۳- جوزا', '۴- سرطان', '۵- اسد', '۶- سنبله',
  '۷- میزان', '۸- عقرب', '۹- قوس', '۱۰- جدی', '۱۱- دلو', '۱۲- حوت',
];

const QAMARI_MONTHS = [
  '۱- محرم', '۲- صفر', '۳- ربیع‌الاول', '۴- ربیع‌الثانی', '۵- جمادی‌الاول', '۶- جمادی‌الثانی',
  '۷- رجب', '۸- شعبان', '۹- رمضان', '۱۰- شوال', '۱۱- ذی‌القعده', '۱۲- ذی‌الحجه',
];

const WEEKDAYS_LOCAL = {
  Sunday: 'یکشنبه',
  Monday: 'دوشنبه',
  Tuesday: 'سه‌شنبه',
  Wednesday: 'چهارشنبه',
  Thursday: 'پنجشنبه',
  Friday: 'جمعه',
  Saturday: 'شنبه',
};

function formatCalendarWithNum(dateObj, calType) {
  try {
    const locale =
      calType === 'shamsi'
        ? 'en-US-u-ca-persian'
        : calType === 'qamari_official'
        ? 'en-US-u-ca-islamic-umalqura'
        : 'en-US-u-ca-islamic-civil';

    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Kabul',
      weekday: 'long',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(dateObj);

    const wkEn = parts.find((p) => p.type === 'weekday')?.value || '';
    const y = parts.find((p) => p.type === 'year')?.value || '';
    const m = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
    const d = parts.find((p) => p.type === 'day')?.value || '';
    const wkLocal = WEEKDAYS_LOCAL[wkEn] || wkEn;
    const mName =
      calType === 'shamsi'
        ? SHAMSI_MONTHS[m - 1] || m
        : QAMARI_MONTHS[m - 1] || m;

    return `${wkLocal}، ${d} (${mName}) ${y}`;
  } catch {
    return '';
  }
}

export default function MudhOverview({
  documents = [],
  userName = 'احسان الله الکوزی',
  lang = 'ps',
  onFilterSelect,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [now, setNow] = useState(new Date());
  const [periodFilter, setPeriodFilter] = useState('7d');

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const filteredByPeriod = documents.filter((d) => {
    if (periodFilter === 'all' || !d.created_at) return true;
    const diffDays = (now.getTime() - new Date(d.created_at).getTime()) / (1000 * 60 * 60 * 24);
    const maxDaysMap = {
      today: 1,
      '7d': 7,
      '14d': 14,
      '1m': 30,
      '2m': 60,
      '3m': 90,
      '6m': 180,
      '1y': 365,
      '2y': 730,
      '3y': 1095,
      '4y': 1460,
      '5y': 1825,
    };
    const limit = maxDaysMap[periodFilter];
    return limit ? diffDays <= limit : true;
  });
  const isDecree = (d) =>
    (d.doc_type || '').includes('حکم') || (d.doc_type || '').includes('مصوبه') || !d.doc_type;
  const isIncoming = (d) =>
    (d.doc_type || '').includes('مکتوب') || (d.doc_type || '').includes('استعلام');
  const isOutgoing = (d) =>
    (d.doc_type || '').includes('قرارداد') || (d.doc_type || '').includes('ګزارش');
  const isProposal = (d) =>
    (d.doc_type || '').includes('پیشنهاد') || (d.doc_type || '').includes('درخواستی');

  const decreesList = filteredByPeriod.filter(isDecree);
  const incomingList = filteredByPeriod.filter(isIncoming);
  const outgoingList = filteredByPeriod.filter(isOutgoing);
  const proposalsList = filteredByPeriod.filter(isProposal);

  const urgentUnder5Days = filteredByPeriod.filter((d) => {
    if (!d.due_date || d.completion_date) return false;
    const diffDays = (new Date(d.due_date) - now) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 5;
  }).length;

  const overdueCount = filteredByPeriod.filter((d) => {
    if (!d.due_date || d.completion_date) return false;
    return new Date(d.due_date + 'T23:59:59') < now;
  }).length;

  const kaboulTime = now.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kabul',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const utcTime = now.toLocaleTimeString('en-GB', { timeZone: 'UTC' });
  const gregorianStr = now.toLocaleDateString('en-US', {
    timeZone: 'Asia/Kabul',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const shamsiStr = formatCalendarWithNum(now, 'shamsi') || gregorianStr;
  const hijriOfficialStr = formatCalendarWithNum(now, 'qamari_official') || gregorianStr;
  const hijriCivilStr = formatCalendarWithNum(now, 'qamari_civil') || gregorianStr;

  const StatusTile = ({ title, count, bgHex, icon: Icon, filterKey }) => (
    <button
      type="button"
      onClick={() => onFilterSelect && onFilterSelect(filterKey)}
      className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-start shadow-xs transition hover:-translate-y-0.5 hover:border-[#C8A24A] hover:shadow-md"
    >
      <span className="text-[11px] font-bold text-slate-700">{title}</span>
      <div className="flex items-center gap-2">
        <span className="text-base font-extrabold text-[#0F172A]">{count}</span>
        <span
          style={{ backgroundColor: bgHex }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
        >
          <Icon size={16} />
        </span>
      </div>
    </button>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="mb-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A] sm:text-xl">
            {lang === 'ps'
              ? `ښه راغلاست، ${userName}`
              : lang === 'dr'
              ? `خوش آمدید، ${userName}`
              : `Welcome, ${userName}`}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {lang === 'ps'
              ? 'ټول موضوعات په یوه صفحه کې وګورئ او معلومات ترلاسه کړئ.'
              : lang === 'dr'
              ? 'تمام موضوعات را در یک صفحه مشاهده و معلومات حاصل نمایید.'
              : 'View and monitor all ministry directives and letters in one unified overview.'}
          </p>
        </div>

        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-[#FAF8F2] px-4 py-2 text-xs font-extrabold text-[#0F172A] shadow-xs"
        >
          <option value="today">{lang === 'ps' ? 'نن ورځ' : lang === 'dr' ? 'امروز' : 'Today'}</option>
          <option value="7d">{lang === 'ps' ? '۷ ورځې' : lang === 'dr' ? '۷ روز گذشته' : '7 Days'}</option>
          <option value="14d">{lang === 'ps' ? '۱۴ ورځې' : lang === 'dr' ? '۱۴ روز گذشته' : '14 Days'}</option>
          <option value="1m">{lang === 'ps' ? '۱ میاشت' : lang === 'dr' ? '۱ ماه گذشته' : '1 Month'}</option>
          <option value="2m">{lang === 'ps' ? '۲ میاشتې' : lang === 'dr' ? '۲ ماه گذشته' : '2 Months'}</option>
          <option value="3m">{lang === 'ps' ? '۳ میاشتې' : lang === 'dr' ? '۳ ماه گذشته' : '3 Months'}</option>
          <option value="6m">{lang === 'ps' ? '۶ میاشتې' : lang === 'dr' ? '۶ ماه گذشته' : '6 Months'}</option>
          <option value="1y">{lang === 'ps' ? '۱ کال' : lang === 'dr' ? '۱ سال گذشته' : '1 Year'}</option>
          <option value="2y">{lang === 'ps' ? '۲ کاله' : lang === 'dr' ? '۲ سال گذشته' : '2 Years'}</option>
          <option value="3y">{lang === 'ps' ? '۳ کاله' : lang === 'dr' ? '۳ سال گذشته' : '3 Years'}</option>
          <option value="4y">{lang === 'ps' ? '۴ کاله' : lang === 'dr' ? '۴ سال گذشته' : '4 Years'}</option>
          <option value="5y">{lang === 'ps' ? '۵ کاله' : lang === 'dr' ? '۵ سال گذشته' : '5 Years'}</option>
          <option value="all">{lang === 'ps' ? 'ټول وخت' : lang === 'dr' ? 'همه زمان‌ها' : 'All Time'}</option>
        </select>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'محلي ساعت' : lang === 'dr' ? 'ساعت محلی' : 'Local Time'}
            </div>
            <div dir="ltr" className="mt-1 text-start font-mono text-sm font-extrabold text-[#0F172A]">
              {kaboulTime}
            </div>
            <div dir="ltr" className="text-start text-[11px] text-slate-500">
              Asia/Kabul (GMT+4:30)
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 text-sky-600">
            <Clock size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'نړیوال ساعت' : lang === 'dr' ? 'ساعت جهانی' : 'Universal Time'}
            </div>
            <div dir="ltr" className="mt-1 text-start font-mono text-sm font-extrabold text-[#0F172A]">
              {utcTime}
            </div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ps' ? 'نړیوال همغږی وخت' : lang === 'dr' ? 'زمان هماهنگ جهانی' : 'UTC Standard'}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <Globe size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'میلادي' : lang === 'dr' ? 'میلادی' : 'Gregorian'}
            </div>
            <div dir="ltr" className="mt-1 text-start text-xs font-extrabold text-[#0F172A]">
              {gregorianStr}
            </div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ps' ? 'نړیوال تقویم' : lang === 'dr' ? 'تقویم جهانی' : 'International Calendar'}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Calendar size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'هجري شمسي' : lang === 'dr' ? 'هجری شمسی' : 'Solar Hijri'}
            </div>
            <div className="mt-1 text-xs font-extrabold text-[#0F172A]">{shamsiStr}</div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ps' ? 'افغاني هجري شمسي تقویم' : lang === 'dr' ? 'تقویم هجری شمسی افغانی' : 'Afghan Solar Calendar'}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-[#B8892E]">
            <Calendar size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'رسمي هجري قمري' : lang === 'dr' ? 'هجری قمری رسمی' : 'Official Lunar Hijri'}
            </div>
            <div className="mt-1 text-xs font-extrabold text-[#0F172A]">{hijriOfficialStr}</div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ps' ? 'رسمي قمري تقویم' : lang === 'dr' ? 'هجری قمری رسمی' : 'Official Lunar'}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-50 text-purple-600">
            <Calendar size={18} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/40 bg-white p-3.5 shadow-sm">
          <div>
            <div className="text-[11px] font-bold text-slate-400">
              {lang === 'ps' ? 'مدني هجري قمري' : lang === 'dr' ? 'هجری قمری مدنی' : 'Civil Lunar Hijri'}
            </div>
            <div className="mt-1 text-xs font-extrabold text-[#0F172A]">
              {hijriCivilStr}
            </div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ps' ? 'اسلامي مدني تقویم' : lang === 'dr' ? 'تقویم اسلامی (مدنی)' : 'Islamic Civil'}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <Calendar size={18} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onFilterSelect && onFilterSelect('all')}
          className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/50 bg-white p-4 text-start shadow-sm hover:bg-[#FAF6EE]"
        >
          <div>
            <div className="text-2xl font-extrabold text-[#0F172A]">{decreesList.length}</div>
            <div className="mt-1 text-xs font-bold text-slate-600">
              {lang === 'ps' ? 'ټول احکام او فرامین' : lang === 'dr' ? 'مجموع احکام و فرامین' : 'Total Directives'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Scale size={22} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onFilterSelect && onFilterSelect('all')}
          className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/50 bg-white p-4 text-start shadow-sm hover:bg-[#FAF6EE]"
        >
          <div>
            <div className="text-2xl font-extrabold text-[#0F172A]">{incomingList.length}</div>
            <div className="mt-1 text-xs font-bold text-slate-600">
              {lang === 'ps' ? 'ټول وارده مکتوبونه' : lang === 'dr' ? 'مجموع مکاتیب وارده' : 'Incoming Letters'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Inbox size={22} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onFilterSelect && onFilterSelect('all')}
          className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/50 bg-white p-4 text-start shadow-sm hover:bg-[#FAF6EE]"
        >
          <div>
            <div className="text-2xl font-extrabold text-[#0F172A]">{outgoingList.length}</div>
            <div className="mt-1 text-xs font-bold text-slate-600">
              {lang === 'ps' ? 'ټول صادره مکتوبونه' : lang === 'dr' ? 'مجموع مکاتیب صادره' : 'Outgoing Letters'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Send size={22} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onFilterSelect && onFilterSelect('all')}
          className="flex items-center justify-between rounded-2xl border border-[#C8A24A]/50 bg-white p-4 text-start shadow-sm hover:bg-[#FAF6EE]"
        >
          <div>
            <div className="text-2xl font-extrabold text-[#0F172A]">{proposalsList.length}</div>
            <div className="mt-1 text-xs font-bold text-slate-600">
              {lang === 'ps' ? 'ټول وړاندیزونه او استعلامونه' : lang === 'dr' ? 'مجموع پیشنهادها و استعلام‌ها' : 'Proposals & Inquiries'}
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
            <FileQuestion size={22} />
          </div>
        </button>
      </div>
      <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Bell size={16} />
          </span>
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            {lang === 'ps'
              ? 'پر بېړنیو او پای ته رسېدلو ضرب‌الاجلونو دقیق نظارت'
              : lang === 'dr'
              ? 'نظارت دقیق بر مکاتیب و احکام فوری و دارای اعتبار پایان‌یافته'
              : 'Strict Monitoring on Urgent & Expired Deadlines'}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onFilterSelect && onFilterSelect('due_soon')}
            className="flex items-center justify-between rounded-2xl border border-amber-300 bg-[#FFFDF7] p-4 text-start transition hover:bg-amber-50"
          >
            <div>
              <div className="text-xs font-extrabold text-amber-900">
                {lang === 'ps'
                  ? 'هغه احکام او مکتوبونه چې تر ۵ ورځو کم وخت لري'
                  : lang === 'dr'
                  ? 'مکاتیب و احکامی که کمتر از ۵ روز وقت دارد'
                  : 'Less than 5 Days Remaining'}
              </div>
              <div className="mt-1 text-[11px] text-amber-700">
                {lang === 'ps' ? 'د مهلت پای ته نږدې اسناد' : lang === 'dr' ? 'مکاتیب نزدیک به پایان مهلت' : 'Approaching deadline'}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl font-extrabold text-amber-800">{urgentUnder5Days}</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Hourglass size={20} />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onFilterSelect && onFilterSelect('overdue')}
            className="flex items-center justify-between rounded-2xl border border-red-300 bg-[#FFF8F8] p-4 text-start transition hover:bg-red-50"
          >
            <div>
              <div className="text-xs font-extrabold text-red-900">
                {lang === 'ps'
                  ? 'پای ته رسېدلي ضرب‌الاجلونه'
                  : lang === 'dr'
                  ? 'مهلت‌های منقضی شده'
                  : 'Expired / Overdue Deadlines'}
              </div>
              <div className="mt-1 text-[11px] text-red-700">
                {lang === 'ps' ? 'بېړنۍ رسیدګي الزامي ده' : lang === 'dr' ? 'رسیدگی فوری الزامی است' : 'Immediate action required'}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl font-extrabold text-red-700">{overdueCount}</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white">
                <AlertTriangle size={20} />
              </span>
            </div>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {lang === 'ps' ? 'احکام او فرامین (د تعقیب برخه)' : lang === 'dr' ? 'احکام و فرامین (بخش تعقیب)' : 'Directives & Decrees'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {lang === 'ps' ? 'د احکامو پړاو په پړاو تعقیب' : lang === 'dr' ? 'مدیریت و پیگیری احکام' : 'Step-by-step decree tracking'}
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
              {decreesList.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <StatusTile title={lang === 'ps' ? 'تر کار لاندې' : 'تحت کار'} count={decreesList.filter((d) => !d.completion_date).length} bgHex="#0284C7" icon={Clock} filterKey="in_progress" />
            <StatusTile title={lang === 'ps' ? 'پر وخت تحقق' : 'تحقق به‌موقع'} count={decreesList.filter((d) => d.status === 'completed_ontime').length} bgHex="#16A34A" icon={CheckCircle2} filterKey="completed_ontime" />
            <StatusTile title={lang === 'ps' ? 'له ځنډ سره تحقق' : 'تحقق با تأخیر'} count={decreesList.filter((d) => d.status === 'completed_delayed').length} bgHex="#D97706" icon={History} filterKey="completed_delayed" />
            <StatusTile title={lang === 'ps' ? 'معلق / حقوقي' : 'معلق / بررسی حقوقی'} count={decreesList.filter((d) => d.status === 'suspended').length} bgHex="#7C3AED" icon={Scale} filterKey="suspended" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {lang === 'ps' ? 'وارده مکتوبونه' : lang === 'dr' ? 'مکاتیب وارده' : 'Incoming Letters'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {lang === 'ps' ? 'د وارده مکتوبونو مدیریت' : lang === 'dr' ? 'مدیریت مکاتیب وارده' : 'Incoming correspondence'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
              {incomingList.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <StatusTile title={lang === 'ps' ? 'ترلاسه شوي مکتوبونه' : 'مکاتیب دریافت شده'} count={incomingList.length} bgHex="#2563EB" icon={Inbox} filterKey="all" />
            <StatusTile title={lang === 'ps' ? 'ځواب شوي مکتوبونه' : 'مکاتیب جواب شده'} count={incomingList.filter((d) => Boolean(d.completion_date)).length} bgHex="#EA580C" icon={CheckCircle2} filterKey="completed_ontime" />
            <StatusTile title={lang === 'ps' ? 'راجع او فارورډ شوي' : 'راجع شده / فارورد'} count={incomingList.filter((d) => Boolean(d.sender_receiver)).length} bgHex="#F59E0B" icon={ArrowUpRight} filterKey="in_progress" />
            <StatusTile title={lang === 'ps' ? 'حفظ او آرشیف شوي' : 'حفظ شده'} count={incomingList.filter((d) => d.status === 'suspended').length} bgHex="#16A34A" icon={Archive} filterKey="suspended" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {lang === 'ps' ? 'صادره مکتوبونه' : lang === 'dr' ? 'مکاتیب صادره' : 'Outgoing Letters'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {lang === 'ps' ? 'د صادره مکتوبونو مدیریت' : lang === 'dr' ? 'مدیریت مکاتیب صادره' : 'Outgoing workflow'}
              </p>
            </div>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-extrabold text-sky-800">
              {outgoingList.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <StatusTile title={lang === 'ps' ? 'د تایید په انتظار' : 'منتظر تاییدی'} count={outgoingList.filter((d) => !d.completion_date).length} bgHex="#0284C7" icon={UserCheck} filterKey="in_progress" />
            <StatusTile title={lang === 'ps' ? 'د امضا په انتظار' : 'منتظر امضا'} count={0} bgHex="#16A34A" icon={FileSignature} filterKey="in_progress" />
            <StatusTile title={lang === 'ps' ? 'امضا شوي' : 'امضاشده'} count={outgoingList.filter((d) => Boolean(d.completion_date)).length} bgHex="#EAB308" icon={CheckCircle2} filterKey="completed_ontime" />
            <StatusTile title={lang === 'ps' ? 'په آرشیف کې' : 'در آرشیف'} count={0} bgHex="#9333EA" icon={Archive} filterKey="all" />
            <StatusTile title={lang === 'ps' ? 'لېږل شوي' : 'ارسال شده'} count={outgoingList.length} bgHex="#06B6D4" icon={Send} filterKey="all" />
            <StatusTile title={lang === 'ps' ? 'لغوه شوي' : 'لغو شده'} count={0} bgHex="#DC2626" icon={XCircle} filterKey="suspended" />
          </div>
        </div>

        <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {lang === 'ps' ? 'وړاندیزونه او استعلامونه' : lang === 'dr' ? 'پیشنهادها و استعلام‌ها' : 'Proposals & Inquiries'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {lang === 'ps' ? 'د وړاندیزونو او استعلامونو څار' : lang === 'dr' ? 'پیگیری پیشنهادها و استعلام‌ها' : 'Proposals tracking'}
              </p>
            </div>
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-extrabold text-purple-800">
              {proposalsList.length}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <StatusTile title={lang === 'ps' ? 'تر غور لاندې' : 'تحت بررسی'} count={proposalsList.filter((d) => !d.completion_date).length} bgHex="#0284C7" icon={Clock} filterKey="in_progress" />
            <StatusTile title={lang === 'ps' ? 'منظور شوي' : 'منظور شده'} count={proposalsList.filter((d) => Boolean(d.completion_date)).length} bgHex="#16A34A" icon={CheckCircle2} filterKey="completed_ontime" />
            <StatusTile title={lang === 'ps' ? 'تعدیل یا نظر غوښتنه' : 'نیازمند اصلاح'} count={proposalsList.filter((d) => d.status === 'suspended').length} bgHex="#D97706" icon={History} filterKey="suspended" />
            <StatusTile title={lang === 'ps' ? 'رد شوي' : 'رد شده'} count={0} bgHex="#DC2626" icon={XCircle} filterKey="overdue" />
          </div>
        </div>
      </div>
    </div>
  );
}
