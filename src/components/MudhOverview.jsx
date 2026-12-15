import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Globe,
  Calendar,
  Sun,
  Moon,
  Star,
  Send,
  Inbox,
  HelpCircle,
  FileText,
  Hourglass,
  AlertTriangle,
  Bell,
  UserCheck,
  Edit3,
  CheckSquare,
  Package,
  Ban,
  Mail,
  CornerUpLeft,
  RotateCcw,
  CornerUpRight,
  Share2,
  MessageSquare,
  ThumbsUp,
  CheckCircle2,
  MapPin,
} from 'lucide-react';

const UI_TEXT = {
  ps: {
    welcome: 'ښه راغلاست',
    subtitle: 'په یو ځای او روښانه توګه هرڅه تعقیب کړئ',
    periods: {
      today: 'نن ورځ',
      '7d': 'وروستی 7 ورځې',
      '14d': 'وروستی 14 ورځې',
      '1m': 'وروستی 1 میاشت',
      '3m': 'وروستی 3 میاشتې',
      '6m': 'وروستی 6 میاشتې',
      '1y': 'وروستی 1 کال',
      all: 'ټول وخت',
    },
    cards: {
      localTime: 'محلي ساعت',
      localSub: 'Asia/Kabul (GMT +4:30)',
      utcTime: 'د UTC وخت',
      utcSub: 'همغږي شوی نړیوال وخت',
      gregorian: 'میلادی نېټه',
      gregorianSub: 'نړیوال جنترې',
      shamsi: 'هجري شمسي',
      shamsiSub: 'هجري شمسي',
      hijriOfficial: 'رسمي هجري قمري',
      hijriOfficialSub: 'رسمي هجري قمري',
      hijriMadani: 'هجري مدني',
      hijriMadaniSub: 'هجري قمري مدنی',
    },
    kpi: {
      outgoing: 'ټول صادره مکتوبونه',
      incoming: 'ټول وارده مکتوبونه',
      inquiries: 'ټول پوښتنلیکونه',
      proposals: 'ټول وړاندیزونه',
    },
    alerts: {
      header: 'د بېړنیو او تاریخ تېر شویو لیکونو - مکتوبونو نږدې څارنه',
      dueSoonTitle: 'وروستۍ نېټه چې ۵ ورځې کمې وي',
      dueSoonSub: 'هغه مکتوبونه چې وروستۍ نېټې ته نږدې کېږي',
      overdueTitle: 'پای ته رسېدلي ضرب الاجلونه',
      overdueSub: 'بېړني اقدام ته اړتیا ده.',
    },
    departments: {
      outgoingTitle: 'صادره مکتوبونه',
      outgoingSub: 'د صادره مکاتیبو مدیریت',
      incomingTitle: 'وارده مکتوبونه',
      incomingSub: 'د وارده مکتوبونو مدیریت',
      inquiriesTitle: 'پوښتنلیکونه',
      inquiriesSub: 'د پوښتنلیکونو مدیریت',
      proposalsTitle: 'وړاندیزونه',
      proposalsSub: 'د وړاندیزونو مدیریت',
      tiles: {
        pendingConfirm: 'د تایید په انتظار',
        pendingSign: 'لاسليک په انتظار',
        signedDocs: 'امضاشوی مکتوبونه',
        inArchive: 'آرشیف کې',
        cancelled: 'لغوه شوی',
        sentDocs: 'لېږل شوی مکتوبونه',
        receivedDocs: 'ترلاسه شوي مکتوبونه',
        archivedKept: 'حفظ شوی',
        replyDocs: 'ځوابیه مکتوبونه',
        referred: 'راجع شوي',
        forwarded: 'فارورډ مکتوبونه',
        pendingSignSimple: 'امضا په انتظار',
        sentSimple: 'لېږل شوی',
        answeredSimple: 'ځواب شوی',
        pendingSanction: 'د منظوری په انتظار',
        proposalApproved: 'وړاندیز منظور شو',
      },
    },
  },
  dr: {
    welcome: 'خوش آمدید',
    subtitle: 'همه موارد را در یک جا و به گونه شفاف تعقیب نمایید',
    periods: {
      today: 'امروز',
      '7d': '۷ روز گذشته',
      '14d': '۱۴ روز گذشته',
      '1m': '۱ ماه گذشته',
      '3m': '۳ ماه گذشته',
      '6m': '۶ ماه گذشته',
      '1y': '۱ سال گذشته',
      all: 'همه زمان‌ها',
    },
    cards: {
      localTime: 'ساعت محلی',
      localSub: 'Asia/Kabul (GMT +4:30)',
      utcTime: 'ساعت UTC',
      utcSub: 'زمان هماهنگ جهانی',
      gregorian: 'تاریخ میلادی',
      gregorianSub: 'تقویم بین‌المللی',
      shamsi: 'هجری شمسی',
      shamsiSub: 'هجری شمسی',
      hijriOfficial: 'هجری قمری رسمی',
      hijriOfficialSub: 'هجری قمری رسمی',
      hijriMadani: 'هجری مدنی',
      hijriMadaniSub: 'هجری قمری مدنی',
    },
    kpi: {
      outgoing: 'مجموع مکاتیب صادره',
      incoming: 'مجموع مکاتیب وارده',
      inquiries: 'مجموع استعلام‌ها',
      proposals: 'مجموع پیشنهادها',
    },
    alerts: {
      header: 'نظارت نزدیک مکاتیب فوری و منقضی شده',
      dueSoonTitle: 'تاریخ نهایی کمتر از ۵ روز',
      dueSoonSub: 'مکاتیبی که به تاریخ ضرب‌الاجل نزدیک می‌شوند',
      overdueTitle: 'ضرب‌الاجل‌های پایان یافته',
      overdueSub: 'اقدام فوری نیاز است.',
    },
    departments: {
      outgoingTitle: 'مکاتیب صادره',
      outgoingSub: 'مدیریت مکاتیب صادره',
      incomingTitle: 'مکاتیب وارده',
      incomingSub: 'مدیریت مکاتیب وارده',
      inquiriesTitle: 'استعلام‌ها',
      inquiriesSub: 'مدیریت استعلام‌ها',
      proposalsTitle: 'پیشنهادها',
      proposalsSub: 'مدیریت پیشنهادها',
      tiles: {
        pendingConfirm: 'در انتظار تأیید',
        pendingSign: 'در انتظار امضا',
        signedDocs: 'مکاتیب امضا شده',
        inArchive: 'در آرشیف',
        cancelled: 'لغو شده',
        sentDocs: 'مکاتیب ارسال شده',
        receivedDocs: 'مکاتیب دریافت شده',
        archivedKept: 'حفظ شده',
        replyDocs: 'مکاتیب جوابیه',
        referred: 'راجع شده',
        forwarded: 'مکاتیب فوروارد شده',
        pendingSignSimple: 'در انتظار امضا',
        sentSimple: 'ارسال شده',
        answeredSimple: 'پاسخ داده شده',
        pendingSanction: 'در انتظار منظوری',
        proposalApproved: 'پیشنهاد منظور گردید',
      },
    },
  },
  en: {
    welcome: 'Welcome',
    subtitle: 'Track and monitor everything clearly in one place',
    periods: {
      today: 'Today',
      '7d': 'Last 7 Days',
      '14d': 'Last 14 Days',
      '1m': 'Last 1 Month',
      '3m': 'Last 3 Months',
      '6m': 'Last 6 Months',
      '1y': 'Last 1 Year',
      all: 'All Time',
    },
    cards: {
      localTime: 'Local Time',
      localSub: 'Asia/Kabul (GMT +4:30)',
      utcTime: 'UTC Time',
      utcSub: 'Coordinated Universal Time',
      gregorian: 'Gregorian Date',
      gregorianSub: 'International Calendar',
      shamsi: 'Solar Hijri',
      shamsiSub: 'Solar Hijri Calendar',
      hijriOfficial: 'Official Lunar Hijri',
      hijriOfficialSub: 'Umm al-Qura Calendar',
      hijriMadani: 'Madani Hijri',
      hijriMadaniSub: 'Civil Islamic Calendar',
    },
    kpi: {
      outgoing: 'All Outgoing Letters',
      incoming: 'All Incoming Letters',
      inquiries: 'All Inquiries',
      proposals: 'All Proposals',
    },
    alerts: {
      header: 'Close Monitoring of Urgent & Overdue Letters/Documents',
      dueSoonTitle: 'Due within 5 Days',
      dueSoonSub: 'Documents approaching completion deadline',
      overdueTitle: 'Expired Deadlines / Overdue',
      overdueSub: 'Immediate action required.',
    },
    departments: {
      outgoingTitle: 'Outgoing Letters',
      outgoingSub: 'Outgoing Letters Directorate',
      incomingTitle: 'Incoming Letters',
      incomingSub: 'Incoming Letters Directorate',
      inquiriesTitle: 'Inquiries',
      inquiriesSub: 'Inquiries Management',
      proposalsTitle: 'Proposals',
      proposalsSub: 'Proposals Management',
      tiles: {
        pendingConfirm: 'Pending Confirmation',
        pendingSign: 'Pending Signature',
        signedDocs: 'Signed Letters',
        inArchive: 'In Archive',
        cancelled: 'Cancelled',
        sentDocs: 'Sent Letters',
        receivedDocs: 'Received Letters',
        archivedKept: 'Archived / Retained',
        replyDocs: 'Response Letters',
        referred: 'Referred',
        forwarded: 'Forwarded Letters',
        pendingSignSimple: 'Pending Signature',
        sentSimple: 'Sent',
        answeredSimple: 'Answered',
        pendingSanction: 'Pending Approval',
        proposalApproved: 'Proposal Approved',
      },
    },
  },
};

export default function MudhOverview({
  documents = [],
  userName = 'احسان الله الکوزی',
  lang = 'ps',
  onFilterSelect,
  onNavigateTab,
}) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const txt = UI_TEXT[lang] || UI_TEXT.ps;
  const [now, setNow] = useState(() => new Date());
  const [periodFilter, setPeriodFilter] = useState('7d');

  // Live ticking clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Filter documents by time period
  const filteredDocs = useMemo(() => {
    if (periodFilter === 'all' || !Array.isArray(documents)) return documents;
    const nowMs = now.getTime();
    const dayLimits = {
      today: 1,
      '7d': 7,
      '14d': 14,
      '1m': 30,
      '3m': 90,
      '6m': 180,
      '1y': 365,
    };
    const maxDays = dayLimits[periodFilter];
    if (!maxDays) return documents;

    return documents.filter((d) => {
      const dateStr = d.created_at || d.sent_date || d.decree_date || d.arrival_date;
      if (!dateStr) return true;
      const ageDays = (nowMs - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
      return ageDays <= maxDays;
    });
  }, [documents, periodFilter, now]);

  // Department classification
  const isOutgoing = (d) => {
    const dt = (d.doc_type || d.type || '').toLowerCase();
    const sub = (d.subject || '').toLowerCase();
    return dt.includes('صادر') || dt.includes('صادره') || sub.includes('صادر');
  };

  const isIncoming = (d) => {
    const dt = (d.doc_type || d.type || '').toLowerCase();
    const sub = (d.subject || '').toLowerCase();
    if (isOutgoing(d) || isInquiry(d) || isProposal(d)) return false;
    return dt.includes('وارد') || dt.includes('وارده') || dt.includes('مکتوب') || sub.includes('وارد');
  };

  const isInquiry = (d) => {
    const dt = (d.doc_type || d.type || '').toLowerCase();
    const sub = (d.subject || '').toLowerCase();
    return dt.includes('استعلام') || dt.includes('پوښتنلیک') || sub.includes('استعلام');
  };

  const isProposal = (d) => {
    const dt = (d.doc_type || d.type || '').toLowerCase();
    const sub = (d.subject || '').toLowerCase();
    return dt.includes('پیشنهاد') || dt.includes('وړانديز') || dt.includes('وړاندیز') || dt.includes('درخواستی') || sub.includes('پیشنهاد');
  };

  const outgoingDocs = useMemo(() => filteredDocs.filter(isOutgoing), [filteredDocs]);
  const incomingDocs = useMemo(() => filteredDocs.filter(isIncoming), [filteredDocs]);
  const inquiryDocs = useMemo(() => filteredDocs.filter(isInquiry), [filteredDocs]);
  const proposalDocs = useMemo(() => filteredDocs.filter(isProposal), [filteredDocs]);

  // Urgent counts
  const dueSoonDocs = useMemo(() => {
    const nowMs = now.getTime();
    return filteredDocs.filter((d) => {
      if (!d.due_date || d.completion_date) return false;
      const exec = (d.execution_status || d.status || '').toLowerCase();
      if (['completed', 'completed_ontime', 'completed_delayed', 'done', 'verified_approved'].includes(exec)) return false;
      const diffMs = new Date(d.due_date + 'T23:59:59').getTime() - nowMs;
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 5;
    });
  }, [filteredDocs, now]);

  const overdueDocs = useMemo(() => {
    const nowMs = now.getTime();
    return filteredDocs.filter((d) => {
      if (!d.due_date || d.completion_date) return false;
      const exec = (d.execution_status || d.status || '').toLowerCase();
      if (['completed', 'completed_ontime', 'completed_delayed', 'done', 'verified_approved'].includes(exec)) return false;
      return new Date(d.due_date + 'T23:59:59').getTime() < nowMs;
    });
  }, [filteredDocs, now]);

  // Department tile counter helper
  const countByStatus = (docsList, statusKey) => {
    return docsList.filter((d) => {
      const s = (d.status || '').toLowerCase();
      const exec = (d.execution_status || '').toLowerCase();
      const combined = `${s} ${exec}`;

      switch (statusKey) {
        case 'pendingConfirm':
          return (
            combined.includes('تایید') ||
            combined.includes('pending') ||
            combined.includes('جریان') ||
            combined.includes('wait') ||
            (!d.status && !d.execution_status)
          );
        case 'pendingSign':
        case 'pendingSignSimple':
          return combined.includes('امضا') || combined.includes('لاسليک') || combined.includes('sign');
        case 'signedDocs':
          return combined.includes('امضاشوی') || combined.includes('امضا شوی') || combined.includes('signed');
        case 'inArchive':
        case 'archivedKept':
          return combined.includes('آرشیف') || combined.includes('حفظ') || combined.includes('archive');
        case 'cancelled':
          return combined.includes('لغوه') || combined.includes('cancel') || combined.includes('باطل');
        case 'sentDocs':
        case 'sentSimple':
          return combined.includes('لېږل') || combined.includes('ارسال') || combined.includes('sent');
        case 'receivedDocs':
          return combined.includes('ترلاسه') || combined.includes('دریافت') || combined.includes('received') || combined.includes('وارد');
        case 'replyDocs':
        case 'answeredSimple':
          return combined.includes('ځواب') || combined.includes('جواب') || combined.includes('replied');
        case 'referred':
          return combined.includes('راجع') || combined.includes('ارجاع') || combined.includes('referred');
        case 'forwarded':
          return combined.includes('فارورډ') || combined.includes('forward');
        case 'pendingSanction':
          return combined.includes('منظوری') || combined.includes('منظور') || combined.includes('sanction');
        case 'proposalApproved':
          return combined.includes('منظور شو') || combined.includes('تایید') || combined.includes('approved');
        default:
          return false;
      }
    }).length;
  };

  // Clock formatters
  const localTimeString = useMemo(() => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kabul',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).formatToParts(now);

      const dayPeriod = parts.find((p) => p.type === 'dayPeriod')?.value || 'PM';
      const hour = parts.find((p) => p.type === 'hour')?.value || '12';
      const minute = parts.find((p) => p.type === 'minute')?.value || '00';
      const second = parts.find((p) => p.type === 'second')?.value || '00';

      return `${dayPeriod} ${hour}:${minute}:${second}`;
    } catch {
      return now.toLocaleTimeString('en-US', { timeZone: 'Asia/Kabul', hour12: true });
    }
  }, [now]);

  const utcTimeString = useMemo(() => {
    try {
      return now.toLocaleTimeString('en-GB', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return '16:00:00';
    }
  }, [now]);

  const gregorianDateString = useMemo(() => {
    try {
      return now.toLocaleDateString('en-US', {
        timeZone: 'Asia/Kabul',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return 'Tuesday, December 15, 2026';
    }
  }, [now]);

  const solarHijriString = useMemo(() => {
    try {
      const psFormatter = new Intl.DateTimeFormat(lang === 'dr' ? 'fa-AF-u-ca-persian' : 'ps-AF-u-ca-persian', {
        timeZone: 'Asia/Kabul',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      });
      return psFormatter.format(now).replace('AP ', '');
    } catch {
      return '۱۴۰۵ لیندۍ ۲۴، سه‌شنبه';
    }
  }, [now, lang]);

  const lunarHijriOfficialString = useMemo(() => {
    try {
      const arFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        timeZone: 'Asia/Kabul',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      });
      return arFormatter.format(now);
    } catch {
      return 'الثلاثاء، ۶ رجب ۱۴۴۸ هـ';
    }
  }, [now]);

  const lunarHijriMadaniString = useMemo(() => {
    try {
      const civilFormatter = new Intl.DateTimeFormat('ar-u-ca-islamic-civil', {
        timeZone: 'Asia/Kabul',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      });
      return civilFormatter.format(now);
    } catch {
      return 'الثلاثاء، ۵ رجب ۱۴۴۸ هـ';
    }
  }, [now]);

  const handleTileClick = (tabId, statusFilterKey = null) => {
    if (onNavigateTab) {
      onNavigateTab(tabId, statusFilterKey);
    } else if (onFilterSelect) {
      onFilterSelect(statusFilterKey || tabId);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6 pb-12">
      {/* ============================================================== */}
      {/* 1. TOP MAIN DASHBOARD CONTAINER (Screenshot 1)                 */}
      {/* ============================================================== */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7">
        {/* Header Greeting & Filter Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
          <div className="text-start">
            <h1 className="text-2xl font-extrabold text-[#1D4ED8] sm:text-3xl">
              {txt.welcome} {userName}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">
              {txt.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-slate-800 shadow-xs outline-none transition hover:border-[#1D4ED8] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/10"
            >
              <option value="today">{txt.periods.today}</option>
              <option value="7d">{txt.periods['7d']}</option>
              <option value="14d">{txt.periods['14d']}</option>
              <option value="1m">{txt.periods['1m']}</option>
              <option value="3m">{txt.periods['3m']}</option>
              <option value="6m">{txt.periods['6m']}</option>
              <option value="1y">{txt.periods['1y']}</option>
              <option value="all">{txt.periods.all}</option>
            </select>
          </div>
        </div>

        {/* 6 Multi-Calendar & Clock Cards (Screenshot 1) */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Card 1: Local Kabul Time */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.localTime}
              </span>
              <div dir="ltr" className="my-0.5 text-start font-mono text-xl font-extrabold text-slate-900 sm:text-2xl">
                {localTimeString}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <span>{txt.cards.localSub}</span>
                <MapPin size={12} className="text-[#2563EB]" />
              </div>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Clock size={22} />
            </div>
          </div>

          {/* Card 2: UTC Time */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.utcTime}
              </span>
              <div dir="ltr" className="my-0.5 text-start font-mono text-xl font-extrabold text-slate-900 sm:text-2xl">
                {utcTimeString}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {txt.cards.utcSub}
              </span>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Globe size={22} />
            </div>
          </div>

          {/* Card 3: Gregorian Date */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.gregorian}
              </span>
              <div dir="ltr" className="my-0.5 text-start text-sm font-extrabold text-slate-900 sm:text-base">
                {gregorianDateString}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {txt.cards.gregorianSub}
              </span>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Calendar size={22} />
            </div>
          </div>

          {/* Card 4: Solar Hijri */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.shamsi}
              </span>
              <div className="my-0.5 text-sm font-extrabold text-slate-900 sm:text-base">
                {solarHijriString}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {txt.cards.shamsiSub}
              </span>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Sun size={22} />
            </div>
          </div>

          {/* Card 5: Official Lunar Hijri */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.hijriOfficial}
              </span>
              <div className="my-0.5 text-sm font-extrabold text-slate-900 sm:text-base">
                {lunarHijriOfficialString}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {txt.cards.hijriOfficialSub}
              </span>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Moon size={22} />
            </div>
          </div>

          {/* Card 6: Madani Hijri */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:shadow-sm">
            <div className="text-start">
              <span className="text-[11px] font-bold text-slate-400">
                {txt.cards.hijriMadani}
              </span>
              <div className="my-0.5 text-sm font-extrabold text-slate-900 sm:text-base">
                {lunarHijriMadaniString}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {txt.cards.hijriMadaniSub}
              </span>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
              <Star size={22} />
            </div>
          </div>
        </div>

        {/* 4 Top Summary KPI Cards (Screenshots 1 & 2) */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* KPI 1: All Outgoing Letters */}
          <button
            type="button"
            onClick={() => handleTileClick('outgoing')}
            className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-start shadow-xs transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="font-mono text-3xl font-extrabold text-slate-900">
                {outgoingDocs.length}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-700">
                {txt.kpi.outgoing}
              </div>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-xs">
              <Send size={20} />
            </div>
          </button>

          {/* KPI 2: All Incoming Letters */}
          <button
            type="button"
            onClick={() => handleTileClick('incoming')}
            className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-start shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="font-mono text-3xl font-extrabold text-slate-900">
                {incomingDocs.length}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-700">
                {txt.kpi.incoming}
              </div>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#059669] text-white shadow-xs">
              <Inbox size={22} />
            </div>
          </button>

          {/* KPI 3: All Inquiries */}
          <button
            type="button"
            onClick={() => handleTileClick('inquiries')}
            className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-start shadow-xs transition hover:-translate-y-0.5 hover:border-amber-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="font-mono text-3xl font-extrabold text-slate-900">
                {inquiryDocs.length}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-700">
                {txt.kpi.inquiries}
              </div>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D97706] text-white shadow-xs">
              <HelpCircle size={22} />
            </div>
          </button>

          {/* KPI 4: All Proposals */}
          <button
            type="button"
            onClick={() => handleTileClick('proposals')}
            className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-start shadow-xs transition hover:-translate-y-0.5 hover:border-purple-500 hover:shadow-md cursor-pointer"
          >
            <div>
              <div className="font-mono text-3xl font-extrabold text-slate-900">
                {proposalDocs.length}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-700">
                {txt.kpi.proposals}
              </div>
            </div>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#7C3AED] text-white shadow-xs">
              <FileText size={22} />
            </div>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. URGENT & OVERDUE ALERT SECTION (Screenshot 2)                */}
      {/* ============================================================== */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7 space-y-4">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#6366F1] text-white shadow-xs">
              <Bell size={20} />
            </div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              {txt.alerts.header}
            </h2>
          </div>
        </div>

        {/* Alert 1: Due within 5 days (Amber) */}
        <button
          type="button"
          onClick={() => handleTileClick('reports', 'due_soon')}
          className="flex w-full items-center justify-between rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-5 text-start transition hover:shadow-sm cursor-pointer"
        >
          <div className="text-start">
            <span className="text-xs font-bold text-amber-900">
              {txt.alerts.dueSoonTitle}
            </span>
            <div className="my-1 font-mono text-2xl font-black text-amber-950 sm:text-3xl">
              {dueSoonDocs.length}
            </div>
            <span className="text-xs font-medium text-amber-700">
              {txt.alerts.dueSoonSub}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F97316] text-white shadow-xs">
            <Hourglass size={24} />
          </div>
        </button>

        {/* Alert 2: Expired Deadlines / Overdue (Red) */}
        <button
          type="button"
          onClick={() => handleTileClick('reports', 'overdue')}
          className="flex w-full items-center justify-between rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-start transition hover:shadow-sm cursor-pointer"
        >
          <div className="text-start">
            <span className="text-xs font-bold text-red-900">
              {txt.alerts.overdueTitle}
            </span>
            <div className="my-1 font-mono text-2xl font-black text-red-950 sm:text-3xl">
              {overdueDocs.length}
            </div>
            <span className="text-xs font-medium text-red-700">
              {txt.alerts.overdueSub}
            </span>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EF4444] text-white shadow-xs">
            <AlertTriangle size={24} />
          </div>
        </button>
      </div>

      {/* ============================================================== */}
      {/* 3. FOUR COLORED DEPARTMENTAL STATUS GRIDS (Screenshot 3)        */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* DEPARTMENT 1: Outgoing Letters (Top Accent Blue) */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 border-t-4 border-t-blue-600 bg-white p-5 shadow-xs sm:p-6">
          <div className="border-b border-slate-100 pb-3 text-start">
            <h3 className="text-base font-extrabold text-slate-900">
              {txt.departments.outgoingTitle}
            </h3>
            <p className="text-xs font-medium text-slate-500">
              {txt.departments.outgoingSub}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Tile 1: Pending Confirm (Blue) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'pendingConfirm')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-blue-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingConfirm}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'pendingConfirm')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <UserCheck size={16} />
                </span>
              </div>
            </button>

            {/* Tile 2: Pending Sign (Green) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'pendingSign')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-emerald-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingSign}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'pendingSign')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Edit3 size={16} />
                </span>
              </div>
            </button>

            {/* Tile 3: Signed Docs (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'signedDocs')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.signedDocs}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'signedDocs')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <CheckSquare size={16} />
                </span>
              </div>
            </button>

            {/* Tile 4: In Archive (Purple) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'inArchive')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-purple-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.inArchive}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'inArchive')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED] text-white">
                  <Package size={16} />
                </span>
              </div>
            </button>

            {/* Tile 5: Cancelled (Red) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'cancelled')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-red-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.cancelled}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'cancelled')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white">
                  <Ban size={16} />
                </span>
              </div>
            </button>

            {/* Tile 6: Sent Docs (Cyan) */}
            <button
              type="button"
              onClick={() => handleTileClick('outgoing', 'sentDocs')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-cyan-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.sentDocs}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(outgoingDocs, 'sentDocs')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0891B2] text-white">
                  <Send size={16} />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* DEPARTMENT 2: Incoming Letters (Top Accent Green) */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 border-t-4 border-t-emerald-500 bg-white p-5 shadow-xs sm:p-6">
          <div className="border-b border-slate-100 pb-3 text-start">
            <h3 className="text-base font-extrabold text-slate-900">
              {txt.departments.incomingTitle}
            </h3>
            <p className="text-xs font-medium text-slate-500">
              {txt.departments.incomingSub}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Tile 1: Received Docs (Blue) */}
            <button
              type="button"
              onClick={() => handleTileClick('incoming', 'receivedDocs')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-blue-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.receivedDocs}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(incomingDocs, 'receivedDocs')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Mail size={16} />
                </span>
              </div>
            </button>

            {/* Tile 2: Archived / Retained (Green) */}
            <button
              type="button"
              onClick={() => handleTileClick('incoming', 'archivedKept')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-emerald-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.archivedKept}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(incomingDocs, 'archivedKept')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Inbox size={16} />
                </span>
              </div>
            </button>

            {/* Tile 3: Reply Docs (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('incoming', 'replyDocs')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.replyDocs}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(incomingDocs, 'replyDocs')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <CornerUpLeft size={16} />
                </span>
              </div>
            </button>

            {/* Tile 4: Referred (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('incoming', 'referred')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.referred}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(incomingDocs, 'referred')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <RotateCcw size={16} />
                </span>
              </div>
            </button>

            {/* Tile 5: Forwarded (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('incoming', 'forwarded')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer sm:col-span-2 md:col-span-1"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.forwarded}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(incomingDocs, 'forwarded')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <CornerUpRight size={16} />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* DEPARTMENT 3: Inquiries (Top Accent Amber) */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 border-t-4 border-t-amber-500 bg-white p-5 shadow-xs sm:p-6">
          <div className="border-b border-slate-100 pb-3 text-start">
            <h3 className="text-base font-extrabold text-slate-900">
              {txt.departments.inquiriesTitle}
            </h3>
            <p className="text-xs font-medium text-slate-500">
              {txt.departments.inquiriesSub}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Tile 1: Pending Confirm (Blue) */}
            <button
              type="button"
              onClick={() => handleTileClick('inquiries', 'pendingConfirm')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-blue-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingConfirm}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(inquiryDocs, 'pendingConfirm')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Clock size={16} />
                </span>
              </div>
            </button>

            {/* Tile 2: Pending Sign (Green) */}
            <button
              type="button"
              onClick={() => handleTileClick('inquiries', 'pendingSignSimple')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-emerald-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingSignSimple}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(inquiryDocs, 'pendingSignSimple')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Edit3 size={16} />
                </span>
              </div>
            </button>

            {/* Tile 3: Sent (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('inquiries', 'sentSimple')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.sentSimple}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(inquiryDocs, 'sentSimple')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <Share2 size={16} />
                </span>
              </div>
            </button>

            {/* Tile 4: Answered (Cyan) */}
            <button
              type="button"
              onClick={() => handleTileClick('inquiries', 'answeredSimple')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-cyan-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.answeredSimple}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(inquiryDocs, 'answeredSimple')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0891B2] text-white">
                  <MessageSquare size={16} />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* DEPARTMENT 4: Proposals (Top Accent Purple) */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 border-t-4 border-t-purple-500 bg-white p-5 shadow-xs sm:p-6">
          <div className="border-b border-slate-100 pb-3 text-start">
            <h3 className="text-base font-extrabold text-slate-900">
              {txt.departments.proposalsTitle}
            </h3>
            <p className="text-xs font-medium text-slate-500">
              {txt.departments.proposalsSub}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Tile 1: Pending Confirm (Blue) */}
            <button
              type="button"
              onClick={() => handleTileClick('proposals', 'pendingConfirm')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-blue-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingConfirm}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(proposalDocs, 'pendingConfirm')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <Hourglass size={16} />
                </span>
              </div>
            </button>

            {/* Tile 2: Pending Sign (Green) */}
            <button
              type="button"
              onClick={() => handleTileClick('proposals', 'pendingSign')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-emerald-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingSign}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(proposalDocs, 'pendingSign')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <Edit3 size={16} />
                </span>
              </div>
            </button>

            {/* Tile 3: Pending Sanction (Amber) */}
            <button
              type="button"
              onClick={() => handleTileClick('proposals', 'pendingSanction')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-amber-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.pendingSanction}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(proposalDocs, 'pendingSanction')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D97706] text-white">
                  <ThumbsUp size={16} />
                </span>
              </div>
            </button>

            {/* Tile 4: Proposal Approved (Teal) */}
            <button
              type="button"
              onClick={() => handleTileClick('proposals', 'proposalApproved')}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-start transition hover:border-teal-400 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-700">
                {txt.departments.tiles.proposalApproved}
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-slate-900">
                  {countByStatus(proposalDocs, 'proposalApproved')}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D9488] text-white">
                  <CheckCircle2 size={16} />
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
