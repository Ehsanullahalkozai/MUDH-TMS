import React, { useState, useEffect } from 'react';

const SHAMSI_MONTHS = [
  '۱- حمل', '۲- ثور', '۳- جوزا', '۴- سرطان', '۵- اسد', '۶- سنبله',
  '۷- میزان', '۸- عقرب', '۹- قوس', '۱۰- جدی', '۱۱- دلو', '۱۲- حوت',
];

const QAMARI_MONTHS = [
  '۱- محرم', '۲- صفر', '۳- ربیع‌الاول', '۴- ربیع‌الثانی', '۵- جمادی‌الاول', '۶- جمادی‌الثانی',
  '۷- رجب', '۸- شعبان', '۹- رمضان', '۱۰- شوال', '۱۱- ذی‌القعده', '۱۲- ذی‌الحجه',
];

const GREG_MONTHS = [
  '1- Jan', '2- Feb', '3- Mar', '4- Apr', '5- May', '6- Jun',
  '7- Jul', '8- Aug', '9- Sep', '10- Oct', '11- Nov', '12- Dec',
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

    return {
      year: parseInt(parts.find((p) => p.type === 'year')?.value || '0', 10),
      month: parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10),
      day: parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10),
    };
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
    return `${targetY}-${String(targetM).padStart(2, '0')}-${String(targetD).padStart(2, '0')}`;
  }
  const approxGregYear = calType === 'shamsi' ? targetY + 621 : Math.round(targetY * 0.97 + 622);
  let cursor = new Date(Date.UTC(approxGregYear, 0, 1, 12, 0, 0));
  for (let i = 0; i < 420; i += 1) {
    const iso = cursor.toISOString().split('T')[0];
    const p = getCalendarParts(iso, calType);
    if (p.year === targetY && p.month === targetM && p.day === targetD) return iso;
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

export default function MultiDateInput({ value, onChange, calType = 'shamsi', lang = 'ps' }) {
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
    onChange(resolveToIso(calType, nextY, nextM, nextD));
  };

  const monthNames =
    calType === 'shamsi' ? SHAMSI_MONTHS : calType === 'qamari' ? QAMARI_MONTHS : GREG_MONTHS;

  const yearOptions =
    calType === 'shamsi'
      ? Array.from({ length: 15 }, (_, i) => 1398 + i)
      : calType === 'qamari'
      ? Array.from({ length: 15 }, (_, i) => 1440 + i)
      : Array.from({ length: 15 }, (_, i) => 2019 + i);

  if (!value) {
    return (
      <button
        type="button"
        onClick={() => onChange(initIso)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-start text-xs font-bold text-slate-500 hover:border-[#C8A24A] hover:text-[#0F172A]"
      >
        {lang === 'en' ? '+ Select Date' : '+ د نېټې ټاکل'}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white p-1">
      <select
        value={day}
        onChange={(e) => handleFieldUpdate(year, month, Number(e.target.value))}
        className="w-12 rounded-lg bg-slate-50 px-1 py-1 text-center text-xs font-bold text-[#0F172A]"
      >
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      <select
        value={month}
        onChange={(e) => handleFieldUpdate(year, Number(e.target.value), day)}
        className="flex-1 rounded-lg bg-slate-50 px-1 py-1 text-center text-xs font-bold text-[#0F172A]"
      >
        {monthNames.map((mName, idx) => (
          <option key={mName} value={idx + 1}>{mName}</option>
        ))}
      </select>

      <select
        value={year}
        onChange={(e) => handleFieldUpdate(Number(e.target.value), month, day)}
        className="w-16 rounded-lg bg-slate-50 px-1 py-1 text-center font-mono text-xs font-bold text-[#0F172A]"
      >
        {yearOptions.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => onChange('')}
        title="Clear"
        className="px-1.5 text-xs font-bold text-slate-400 hover:text-red-600"
      >
        ×
      </button>
    </div>
  );
}
