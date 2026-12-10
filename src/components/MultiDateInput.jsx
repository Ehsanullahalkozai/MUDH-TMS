import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';

const SHAMSI_MONTHS = [
  'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
  'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت',
];

const QAMARI_MONTHS = [
  'محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه',
];

const GREG_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function getCalendarParts(isoStr, calType) {
  const baseDate = isoStr ? new Date(isoStr + 'T12:00:00') : new Date();
  if (Number.isNaN(baseDate.getTime())) return { year: 1405, month: 1, day: 1 };

  try {
    const locale =
      calType === 'shamsi'
        ? 'en-u-ca-persian'
        : calType === 'qamari'
        ? 'en-u-ca-islamic-umalqura'
        : 'en-u-ca-gregory';
    const parts = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(baseDate);

    const y = parseInt(parts.find((p) => p.type === 'year')?.value || '0', 10);
    const m = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
    const d = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
    return { year: y, month: m, day: d };
  } catch {
    return {
      year: baseDate.getFullYear(),
      month: baseDate.getMonth() + 1,
      day: baseDate.getDate(),
    };
  }
}

function resolveToIso(calType, targetY, targetM, targetD) {
  if (calType === 'gregorian') {
    const mm = String(targetM).padStart(2, '0');
    const dd = String(targetD).padStart(2, '0');
    return `${targetY}-${mm}-${dd}`;
  }
  const approxGregYear = calType === 'shamsi' ? targetY + 621 : Math.round(targetY * 0.97 + 622);
  let cursor = new Date(Date.UTC(approxGregYear, 0, 1, 12, 0, 0));
  for (let i = 0; i < 420; i += 1) {
    const iso = cursor.toISOString().split('T')[0];
    const p = getCalendarParts(iso, calType);
    if (p.year === targetY && p.month === targetM && p.day === targetD) {
      return iso;
    }
    if (
      p.year > targetY ||
      (p.year === targetY && p.month > targetM) ||
      (p.year === targetY && p.month === targetM && p.day > targetD)
    ) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  return new Date().toISOString().split('T')[0];
}

function formatDualSummary(isoStr) {
  if (!isoStr) return '';
  const sh = getCalendarParts(isoStr, 'shamsi');
  const qm = getCalendarParts(isoStr, 'qamari');
  const gr = getCalendarParts(isoStr, 'gregorian');
  return `شمسي: ${sh.day} ${SHAMSI_MONTHS[sh.month - 1] || sh.month} ${sh.year} | قمري: ${qm.day} ${QAMARI_MONTHS[qm.month - 1] || qm.month} ${qm.year} | م: ${gr.year}/${String(gr.month).padStart(2, '0')}/${String(gr.day).padStart(2, '0')}`;
}

export default function MultiDateInput({ value, onChange, lang = 'ps' }) {
  const [calType, setCalType] = useState('shamsi');
  const initIso = value || new Date().toISOString().split('T')[0];
  const initParts = getCalendarParts(initIso, calType);

  const [year, setYear] = useState(initParts.year);
  const [month, setMonth] = useState(initParts.month);
  const [day, setDay] = useState(initParts.day);

  useEffect(() => {
    if (!value) return;
    const p = getCalendarParts(value, calType);
    setYear(p.year);
    setMonth(p.month);
    setDay(p.day);
  }, [value, calType]);

  const handleFieldUpdate = (nextY, nextM, nextD) => {
    setYear(nextY);
    setMonth(nextM);
    setDay(nextD);
    const newIso = resolveToIso(calType, nextY, nextM, nextD);
    onChange(newIso);
  };

  const monthNames =
    calType === 'shamsi'
      ? SHAMSI_MONTHS
      : calType === 'qamari'
      ? QAMARI_MONTHS
      : GREG_MONTHS;

  const yearOptions =
    calType === 'shamsi'
      ? Array.from({ length: 15 }, (_, i) => 1398 + i)
      : calType === 'qamari'
      ? Array.from({ length: 15 }, (_, i) => 1440 + i)
      : Array.from({ length: 15 }, (_, i) => 2019 + i);

  return (
    <div className="rounded-xl border border-[#C8A24A]/60 bg-[#FAF8F2] p-2">
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B8892E]">
          <Calendar size={11} />
          <span>{lang === 'en' ? 'Calendar:' : 'تقویم:'}</span>
        </span>
        <div className="inline-flex overflow-hidden rounded-lg border border-[#C8A24A]/50 bg-white text-[10px] font-extrabold">
          <button
            type="button"
            onClick={() => setCalType('shamsi')}
            className={`px-2 py-0.5 ${calType === 'shamsi' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
          >
            شمسي
          </button>
          <button
            type="button"
            onClick={() => setCalType('qamari')}
            className={`border-x border-[#C8A24A]/40 px-2 py-0.5 ${calType === 'qamari' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
          >
            قمري
          </button>
          <button
            type="button"
            onClick={() => setCalType('gregorian')}
            className={`px-2 py-0.5 ${calType === 'gregorian' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
          >
            میلادي
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1">
        <select
          value={day}
          onChange={(e) => handleFieldUpdate(year, month, Number(e.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-bold text-[#0F172A]"
        >
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={month}
          onChange={(e) => handleFieldUpdate(year, Number(e.target.value), day)}
          className="rounded-lg border border-slate-300 bg-white px-1 py-1 text-[11px] font-bold text-[#0F172A]"
        >
          {monthNames.map((mName, idx) => (
            <option key={mName} value={idx + 1}>
              {mName}
            </option>
          ))}
        </select>

        <select
          value={year}
          onChange={(e) => handleFieldUpdate(Number(e.target.value), month, day)}
          className="rounded-lg border border-slate-300 bg-white px-1 py-1 font-mono text-[11px] font-bold text-[#0F172A]"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      {value ? (
        <div className="mt-1 truncate text-[9.5px] font-semibold text-slate-600" title={formatDualSummary(value)}>
          {formatDualSummary(value)}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onChange(initIso)}
          className="mt-1 text-[10px] font-bold text-[#B8892E] underline"
        >
          {lang === 'en' ? 'Set today' : 'د نن نېټه ټاکل'}
        </button>
      )}
    </div>
  );
}
