export const WORKFLOW_TEMPLATES = {
  urban_plan: {
    ps: '۱. د ښاري پلانونو سلسله',
    dr: '۱. سلسله پلان‌های شهری',
    stages: [
      { ps: 'سروې او معلومات راټولول', dr: 'سروی و جمع‌آوری معلومات', defaultDays: 7 },
      { ps: 'شهري ماستر پلان', dr: 'ماستر پلان شهری', defaultDays: 30 },
      { ps: 'تفصیلي پلان', dr: 'پلان تفصیلی', defaultDays: 20 },
      { ps: 'بهسازي پلان', dr: 'پلان بهسازی', defaultDays: 15 },
      { ps: 'تخنیکي ارزونه او منظوري', dr: 'ارزیابی تخنیکی و منظوری', defaultDays: 7 },
    ],
  },
  engineering: {
    ps: '۲. د مهندسۍ او ساختماني ډیزاین سلسله',
    dr: '۲. سلسله مهندسی و دیزاین ساختمانی',
    stages: [
      { ps: 'ساحوي سروې او جیوتخنیک', dr: 'سروی ساحوی و جیوتخنیک', defaultDays: 5 },
      { ps: 'مهندسي نقشه', dr: 'مهندسی و نقشه', defaultDays: 10 },
      { ps: 'ساختمانی ډیزاین', dr: 'دیزاین ساختمانی', defaultDays: 12 },
      { ps: 'برآورد او مشخصات', dr: 'برآورد و مشخصات', defaultDays: 7 },
      { ps: 'تخنیکي ویزه', dr: 'ویزه تخنیکی', defaultDays: 5 },
    ],
  },
  legal_land: {
    ps: '۳. د املاکي او حقوقي چارو سلسله',
    dr: '۳. سلسله امور املاکی و حقوقی',
    stages: [
      { ps: 'ابتدایي بررسي او ثبت', dr: 'بررسی ابتدایی و ثبت', defaultDays: 3 },
      { ps: 'د ملکیت تصفیه او کادستر', dr: 'تصفیه ملکیت و کدستر', defaultDays: 10 },
      { ps: 'حقوقي ارزونه', dr: 'ارزیابی حقوقی', defaultDays: 7 },
      { ps: 'نهايي پرېکړه او اجراء', dr: 'فیصله نهایی و اجراء', defaultDays: 5 },
    ],
  },
  admin: {
    ps: '۴. د عادي اداري مکاتیبو سلسله',
    dr: '۴. سلسله مکاتیب عادی اداری',
    stages: [
      { ps: 'مواصلت او د مقام هدایت', dr: 'مواصلت و هدایت مقام', defaultDays: 2 },
      { ps: 'اړونده ریاست ته ارجاع', dr: 'ارجاع به ریاست مربوطه', defaultDays: 3 },
      { ps: 'ځواب او نهايي راپور', dr: 'پاسخ و گزارش نهایی', defaultDays: 2 },
    ],
  },
};

export function formatDurationExact(totalDays, lang = 'ps') {
  const daysNum = Math.max(0, Math.floor(Number(totalDays) || 0));
  const years = Math.floor(daysNum / 365);
  const remAfterYears = daysNum % 365;
  const months = Math.floor(remAfterYears / 30);
  const days = remAfterYears % 30;

  const parts = [];
  if (years > 0) parts.push(lang === 'ps' ? `${years} کاله` : lang === 'dr' ? `${years} سال` : `${years}y`);
  if (months > 0) parts.push(lang === 'ps' ? `${months} میاشتې` : lang === 'dr' ? `${months} ماه` : `${months}m`);
  if (days > 0 || parts.length === 0) parts.push(lang === 'ps' ? `${days} ورځې` : lang === 'dr' ? `${days} روز` : `${days}d`);

  const sep = lang === 'en' ? ', ' : ' او ';
  if (parts.length <= 1) return parts[0] || '';
  const last = parts.pop();
  return `${parts.join('، ')}${sep}${last}`;
}

export function calculateAutoEstimatedDays({ complexity = 'medium', areaSqm = 0, docType = '' }) {
  const dt = (docType || '').toLowerCase();
  if (dt.includes('ماستر') || dt.includes('تفصیلي') || dt.includes('بهسازي')) return 45;
  if (dt.includes('ډیزاین') || dt.includes('مهندسي') || dt.includes('برآورد')) return 25;
  let base = complexity === 'high' ? 15 : complexity === 'low' ? 3 : 7;
  const area = Number(areaSqm) || 0;
  if (area > 50000) base += 15;
  else if (area > 10000) base += 7;
  return base;
}

export function analyzeDocumentTime(doc, steps = [], lang = 'ps') {
  const startRaw = doc.sent_date || doc.decree_date || doc.arrival_date || doc.created_at;
  const startMs = startRaw ? new Date(startRaw).getTime() : Date.now();
  const isCompleted =
    Boolean(doc.completion_date) ||
    ['completed_ontime', 'completed_delayed', 'completed', 'done'].includes(
      (doc.execution_status || doc.status || '').toLowerCase()
    );

  const endMs = doc.completion_date ? new Date(doc.completion_date).getTime() : Date.now();
  const elapsedDays = Math.max(0, Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)));

  let plannedDays = Number(doc.estimated_days) || 0;
  if (!plannedDays && doc.due_date && startRaw) {
    plannedDays = Math.max(1, Math.floor((new Date(doc.due_date).getTime() - startMs) / (1000 * 60 * 60 * 24)));
  }
  if (!plannedDays) plannedDays = 10;

  let delayDays = 0;
  if (doc.due_date) {
    const dueMs = new Date(doc.due_date + 'T23:59:59').getTime();
    if (endMs > dueMs) delayDays = Math.max(1, Math.floor((endMs - dueMs) / (1000 * 60 * 60 * 24)));
  } else if (elapsedDays > plannedDays) {
    delayDays = elapsedDays - plannedDays;
  }

  let bottleneckLabel = doc.current_stage || doc.sender_receiver || '—';
  let maxStepDays = 0;

  if (Array.isArray(steps) && steps.length > 0) {
    for (let i = 0; i < steps.length; i++) {
      const sStart = new Date(steps[i].created_at).getTime();
      const sEnd = i + 1 < steps.length ? new Date(steps[i + 1].created_at).getTime() : endMs;
      const d = Math.max(0, Math.floor((sEnd - sStart) / (1000 * 60 * 60 * 24)));
      if (d >= maxStepDays) {
        maxStepDays = d;
        bottleneckLabel = `${steps[i].to_entity} ➔ ${steps[i].routing_type} (${formatDurationExact(d, lang)})`;
      }
    }
  } else {
    bottleneckLabel = `${doc.sender_receiver || '—'} (${formatDurationExact(elapsedDays, lang)})`;
  }

  return {
    isCompleted,
    elapsedDays,
    elapsedFormatted: formatDurationExact(elapsedDays, lang),
    plannedDays,
    plannedFormatted: formatDurationExact(plannedDays, lang),
    isDelayed: delayDays > 0,
    delayDays,
    delayFormatted: formatDurationExact(delayDays, lang),
    bottleneckLabel,
  };
}
