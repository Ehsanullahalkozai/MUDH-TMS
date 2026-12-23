export const UNIT_TYPES = [
  { id: 'ministry', ps: 'مقام محترم وزارت', dr: 'مقام محترم وزارت', fa: 'مقام محترم وزارت', en: 'Ministry' },
  { id: 'deputy_ministry', ps: 'معینیت', dr: 'معینیت', fa: 'معینیت', en: 'Deputy Ministry' },
  { id: 'general_directorate', ps: 'عمومي ریاست', dr: 'ریاست عمومی', fa: 'ریاست عمومی', en: 'General Directorate' },
  { id: 'directorate', ps: 'ریاست', dr: 'ریاست', fa: 'ریاست', en: 'Directorate' },
  { id: 'amrit', ps: 'آمریت', dr: 'آمریت', fa: 'آمریت', en: 'Department (Amrit)' },
  { id: 'management', ps: 'مدیریت', dr: 'مدیریت', fa: 'مدیریت', en: 'Management' },
  { id: 'committee', ps: 'بورد / کمېټه', dr: 'بورد / کمیته', fa: 'بورد / کمیته', en: 'Board / Committee' },
];

export const PARENT_TYPES_BY_UNIT_TYPE = {
  deputy_ministry: ['ministry'],
  general_directorate: ['ministry', 'deputy_ministry'],
  directorate: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate'],
  amrit: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit'],
  management: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit'],
  committee: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit'],
};

export function getDefaultChildUnitType(parentType) {
  switch (parentType) {
    case 'ministry':
      return 'directorate';
    case 'deputy_ministry':
      return 'directorate';
    case 'general_directorate':
      return 'directorate';
    case 'directorate':
      return 'amrit';
    case 'amrit':
      return 'management';
    default:
      return 'management';
  }
}

export function classifyMinisterBranch(unit) {
  if (!unit) return 'independent_units';
  const type = String(unit.unit_type || '').toLowerCase();
  const text = `${unit.name || ''} ${unit.name_ps || ''} ${unit.name_dr || ''} ${unit.name_en || ''}`.toLowerCase();

  if (type === 'deputy_ministry' || text.includes('معینیت') || text.includes('deputy ministry')) {
    return 'deputy_ministries';
  }
  if (
    type === 'general_directorate' ||
    text.includes('ریاست عمومی') ||
    text.includes('عمومي ریاست') ||
    text.includes('general directorate')
  ) {
    return 'direct_general_directorates';
  }
  return 'independent_units';
}

export function getUnitLabel(unit, lang = 'ps') {
  if (!unit) return '';
  const key = lang === 'fa' ? 'dr' : lang;
  return unit[`name_${key}`] || unit.name_ps || unit.name_dr || unit.name_en || unit.name || '';
}

export function getUnitPath(units, unitId, lang = 'ps') {
  const byId = new Map(units.map((unit) => [unit.id, unit]));
  const path = [];
  const visited = new Set();
  let unit = byId.get(unitId);

  while (unit && !visited.has(unit.id)) {
    visited.add(unit.id);
    path.unshift(getUnitLabel(unit, lang));
    unit = unit.parent_id ? byId.get(unit.parent_id) : null;
  }

  return path;
}

export function isUnitDescendant(units, candidateId, ancestorId) {
  const byId = new Map(units.map((unit) => [unit.id, unit]));
  const visited = new Set();
  let unit = byId.get(candidateId);

  while (unit && !visited.has(unit.id)) {
    if (unit.id === ancestorId) return true;
    visited.add(unit.id);
    unit = unit.parent_id ? byId.get(unit.parent_id) : null;
  }

  return false;
}

export function flattenUnitTree(units, lang = 'ps') {
  return units.map((unit) => ({
    ...unit,
    path: getUnitPath(units, unit.id, lang),
    label: getUnitLabel(unit, lang),
  }));
}

function normalize(value) {
  return String(value || '').trim().toLocaleLowerCase();
}

export function findProfileUnit(units, profile) {
  const linkedUnit = units.find((unit) => unit.id === profile?.department_id);
  if (linkedUnit) return linkedUnit;

  const candidates = [
    profile?.department,
    profile?.directorate,
    profile?.department_name,
    profile?.sector,
    profile?.deputy_ministry,
  ].map(normalize).filter(Boolean);

  for (const candidate of candidates) {
    const match = units.find((unit) =>
      [unit.name, unit.name_ps, unit.name_dr, unit.name_en]
        .map(normalize)
        .includes(candidate)
    );
    if (match) return match;
  }
  return null;
}

export function getVerticalTargets(units, profile) {
  const currentUnit = findProfileUnit(units, profile);
  if (!currentUnit) return [];

  const byId = new Map(units.map((unit) => [unit.id, unit]));
  const targets = [];
  const visited = new Set([currentUnit.id]);
  let parent = currentUnit.parent_id ? byId.get(currentUnit.parent_id) : null;

  while (parent && !visited.has(parent.id)) {
    visited.add(parent.id);
    targets.push(parent);
    parent = parent.parent_id ? byId.get(parent.parent_id) : null;
  }

  return targets;
}

export function buildLegacyMinistryRecipients(organogram, lang = 'ps') {
  return organogram.flatMap((branch) => (branch.units || []).map((unit, index) => {
    const label = unit[lang] || unit.ps || unit.dr || unit.en;
    const branchLabel = branch[lang] || branch.ps || branch.dr || branch.en;
    return {
      id: `legacy:${branch.id}:${index}`,
      label,
      path: [branchLabel, label],
    };
  }));
}

export const GRADE_OPTIONS = [
  { id: 'above_grade', ps: 'مافوق رتبه بست', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { id: '1', ps: 'لومړی بست (۱)', dr: 'بست اول (۱)', en: 'Grade 1' },
  { id: '2', ps: 'دویم بست (۲)', dr: 'بست دوم (۲)', en: 'Grade 2' },
  { id: '3', ps: 'دریم بست (۳)', dr: 'بست سوم (۳)', en: 'Grade 3' },
  { id: '4', ps: 'څلورم بست (۴)', dr: 'بست چهارم (۴)', en: 'Grade 4' },
  { id: '5', ps: 'پنځم بست (۵)', dr: 'بست پنجم (۵)', en: 'Grade 5' },
  { id: '6', ps: 'شپږم بست (۶)', dr: 'بست ششم (۶)', en: 'Grade 6' },
  { id: '7', ps: 'اووم بست (۷)', dr: 'بست هفتم (۷)', en: 'Grade 7' },
  { id: '8', ps: 'اتم بست (۸)', dr: 'بست هشتم (۸)', en: 'Grade 8' },
];

export function extractGradeBadge(unit, lang = 'ps') {
  const combined = `${unit?.name_ps || ''} ${unit?.name_dr || ''} ${unit?.name_en || ''} ${unit?.name || ''}`;
  const isEn = lang === 'en';
  const isDr = lang === 'dr' || lang === 'fa';
  const pick = (ps, dr, en) => (isEn ? en : isDr ? dr : ps);

  if (/مافوق\s*رتبه|above-?grade/i.test(combined)) {
    return pick('مافوق رتبه', 'بست مافوق رتبه', 'Above-Grade');
  }
  const digitMap = [
    [/بست\s*(اول|۱|1)\b|لومړی\s*بست|grade\s*1\b/i, '۱', '1'],
    [/بست\s*(دوم|۲|2)\b|دویم\s*بست|grade\s*2\b/i, '۲', '2'],
    [/بست\s*(سوم|۳|3)\b|دریم\s*بست|grade\s*3\b/i, '۳', '3'],
    [/بست\s*(چهارم|۴|4)\b|څلورم\s*بست|grade\s*4\b/i, '۴', '4'],
    [/بست\s*(پنجم|۵|5)\b|پنځم\s*بست|grade\s*5\b/i, '۵', '5'],
    [/بست\s*(ششم|۶|6)\b|شپږم\s*بست|grade\s*6\b/i, '۶', '6'],
    [/بست\s*(هفتم|۷|7)\b|اووم\s*بست|grade\s*7\b/i, '۷', '7'],
    [/بست\s*(هشتم|۸|8)\b|اتم\s*بست|grade\s*8\b/i, '۸', '8'],
  ];
  for (const [regex, persianNum, asciiNum] of digitMap) {
    if (regex.test(combined)) {
      return pick(`بست ${persianNum}`, `بست ${persianNum}`, `Grade ${asciiNum}`);
    }
  }
  return '';
}

const PHRASE_GLOSSARY = [
  { ps: 'بست مافوق رتبه', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { ps: 'مافوق رتبه بست', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { ps: 'لومړی بست', dr: 'بست اول', en: 'Grade 1' },
  { ps: 'دویم بست', dr: 'بست ۲', en: 'Grade 2' },
  { ps: 'دریم بست', dr: 'بست ۳', en: 'Grade 3' },
  { ps: 'څلورم بست', dr: 'بست ۴', en: 'Grade 4' },
  { ps: 'پنځم بست', dr: 'بست ۵', en: 'Grade 5' },
  { ps: 'شپږم بست', dr: 'بست ۶', en: 'Grade 6' },
  { ps: 'اووم بست', dr: 'بست ۷', en: 'Grade 7' },
  { ps: 'اتم بست', dr: 'بست ۸', en: 'Grade 8' },
  { ps: 'بست ۵', dr: 'بست ۵', en: 'Grade 5' },
  { ps: 'بست ۶', dr: 'بست ۶', en: 'Grade 6' },
  { ps: 'بست ۷', dr: 'بست ۷', en: 'Grade 7' },
  { ps: 'بست ۸', dr: 'بست ۸', en: 'Grade 8' },
  { ps: 'بست 5', dr: 'بست ۵', en: 'Grade 5' },
  { ps: 'بست 6', dr: 'بست ۶', en: 'Grade 6' },
  { ps: 'بست 7', dr: 'بست ۷', en: 'Grade 7' },
  { ps: 'بست 8', dr: 'بست ۸', en: 'Grade 8' },
  { ps: 'بست اول', dr: 'بست اول', en: 'Grade 1' },
  { ps: 'بست دوم', dr: 'بست دوم', en: 'Grade 2' },
  { ps: 'بست سوم', dr: 'بست سوم', en: 'Grade 3' },
  { ps: 'بست چهارم', dr: 'بست چهارم', en: 'Grade 4' },
  { ps: 'بست پنجم', dr: 'بست پنجم', en: 'Grade 5' },
  { ps: 'بست ششم', dr: 'بست ششم', en: 'Grade 6' },
  { ps: 'بست هفتم', dr: 'بست هفتم', en: 'Grade 7' },
  { ps: 'بست هشتم', dr: 'بست هشتم', en: 'Grade 8' },
  { ps: 'عمومي ریاست', dr: 'ریاست عمومی', en: 'General Directorate' },
  { ps: 'ریاست عمومی', dr: 'ریاست عمومی', en: 'General Directorate' },
  { ps: 'معینیت', dr: 'معینیت', en: 'Deputy Ministry' },
  { ps: 'ریاست', dr: 'ریاست', en: 'Directorate' },
  { ps: 'آمریت', dr: 'آمریت', en: 'Department (Amrit)' },
  { ps: 'مدیریت عمومی', dr: 'مدیریت عمومی', en: 'General Management' },
  { ps: 'مدیریت', dr: 'مدیریت', en: 'Management' },
  { ps: 'مشورتي بورد', dr: 'بورد مشورتی', en: 'Advisory Board' },
  { ps: 'بورد', dr: 'بورد', en: 'Board' },
  { ps: 'کمېټه', dr: 'کمیته', en: 'Committee' },
  { ps: 'تنظیم امور سرمایه‌گذاری', dr: 'تنظیم امور سرمایه‌گذاری', en: 'Investment Affairs Regulation' },
  { ps: 'سرمایه‌گذاری', dr: 'سرمایه‌گذاری', en: 'Investment' },
  { ps: 'پانګونه', dr: 'سرمایه‌گذاری', en: 'Investment' },
  { ps: 'طرح مهندسی و لندسکیپ', dr: 'طرح مهندسی و لندسکیپ', en: 'Architecture & Landscape Design' },
  { ps: 'تاسیسات ساختمانی', dr: 'تاسیسات ساختمانی', en: 'Structural Facilities' },
  { ps: 'ودانیز تاسیسات', dr: 'تاسیسات ساختمانی', en: 'Structural Facilities' },
  { ps: 'زیربناهای تخنیکی', dr: 'زیربناهای تخنیکی', en: 'Technical Infrastructure' },
  { ps: 'تخنیکي زیربناوې', dr: 'زیربناهای تخنیکی', en: 'Technical Infrastructure' },
  { ps: 'سنجش و برآورد', dr: 'سنجش و برآورد', en: 'Estimation & Surveying' },
  { ps: 'کنترول کیفیت', dr: 'کنترول کیفیت', en: 'Quality Control' },
  { ps: 'کیفیت کنټرول', dr: 'کنترول کیفیت', en: 'Quality Control' },
  { ps: 'تخلفات شهری', dr: 'تخلفات شهری', en: 'Urban Violations' },
  { ps: 'ښاري تخلفات', dr: 'تخلفات شهری', en: 'Urban Violations' },
  { ps: 'شهر کابل جدید', dr: 'شهر کابل جدید', en: 'New Kabul City' },
  { ps: 'نوی کابل ښار', dr: 'شهر کابل جدید', en: 'New Kabul City' },
  { ps: 'انسجام املاک و پروژه‌ها', dr: 'انسجام املاک و پروژه‌ها', en: 'Property & Projects Coordination' },
  { ps: 'پالیسی و پلان', dr: 'پالیسی و پلان', en: 'Policy & Planning' },
  { ps: 'پالیسۍ او پلان', dr: 'پالیسی و پلان', en: 'Policy & Planning' },
  { ps: 'تفتیش داخلی', dr: 'تفتیش داخلی', en: 'Internal Audit' },
  { ps: 'داخلي تفتیش', dr: 'تفتیش داخلی', en: 'Internal Audit' },
  { ps: 'آرشیف تخنیکی', dr: 'آرشیف تخنیکی', en: 'Technical Archive' },
  { ps: 'تخنیکي آرشیف', dr: 'آرشیف تخنیکی', en: 'Technical Archive' },
  { ps: 'منابع بشری', dr: 'منابع بشری', en: 'Human Resources' },
  { ps: 'بشري سرچینې', dr: 'منابع بشری', en: 'Human Resources' },
  { ps: 'مالی و اداری', dr: 'مالی و اداری', en: 'Finance & Administration' },
  { ps: 'مالي او اداري', dr: 'مالی و اداری', en: 'Finance & Administration' },
  { ps: 'تکنالوژی معلوماتی', dr: 'تکنالوژی معلوماتی', en: 'Information Technology' },
  { ps: 'معلوماتي ټکنالوژي', dr: 'تکنالوژی معلوماتی', en: 'Information Technology' },
  { ps: 'امور شهری', dr: 'امور شهری', en: 'Urban Affairs' },
  { ps: 'ښاري چارې', dr: 'امور شهری', en: 'Urban Affairs' },
  { ps: 'مسکن و امور ساختمانی', dr: 'مسکن و امور ساختمانی', en: 'Housing & Construction' },
  { ps: 'مسکن او ودانیزې چارې', dr: 'مسکن و امور ساختمانی', en: 'Housing & Construction' },
  { ps: 'ساختمان', dr: 'ساختمان', en: 'Building' },
  { ps: 'ودانۍ', dr: 'ساختمان', en: 'Building' },
  { ps: 'دیزاین', dr: 'دیزاین', en: 'Design' },
  { ps: 'طرح', dr: 'طرح', en: 'Planning & Design' },
  { ps: 'تدارکات', dr: 'تدارکات', en: 'Procurement' },
  { ps: 'حقوقی', dr: 'حقوقی', en: 'Legal Affairs' },
  { ps: 'حقوقي', dr: 'حقوقی', en: 'Legal Affairs' },
  { ps: 'تخنیکي', dr: 'تخنیکی', en: 'Technical' },
  { ps: 'تخنیکی', dr: 'تخنیکی', en: 'Technical' },
  { ps: 'مهندسي', dr: 'مهندسی', en: 'Architecture' },
  { ps: 'مهندسی', dr: 'مهندسی', en: 'Architecture' },
  { ps: 'لنداسکیپ', dr: 'لندسکیپ', en: 'Landscape' },
  { ps: 'لندسکیپ', dr: 'لندسکیپ', en: 'Landscape' },
  { ps: 'سروې', dr: 'سروی', en: 'Survey' },
  { ps: 'سروی', dr: 'سروی', en: 'Survey' },
  { ps: 'انجنیر', dr: 'انجنیر', en: 'Engineer' },
  { ps: 'کارشناس', dr: 'کارشناس', en: 'Specialist' },
  { ps: 'متخصص', dr: 'متخصص', en: 'Specialist' },
  { ps: 'مامور', dr: 'مامور', en: 'Administrative Officer' },
  { ps: 'معتمد', dr: 'معتمد', en: 'Custodian' },
  { ps: 'اجیر', dr: 'اجیر', en: 'Support Staff' },
  { ps: 'دفتر', dr: 'دفتر', en: 'Office' },
  { ps: 'ولايتي', dr: 'ولایتی', en: 'Provincial' },
  { ps: 'ولایتی', dr: 'ولایتی', en: 'Provincial' },
  { ps: 'عمومي', dr: 'عمومی', en: 'General' },
  { ps: 'عمومی', dr: 'عمومی', en: 'General' },
  { ps: 'او', dr: 'و', en: 'and' },
  { ps: 'د', dr: '', en: 'of' },
];

export function autoTranslateUnitName(sourceText, sourceLang = 'ps') {
  const clean = String(sourceText || '').trim();
  if (!clean) return { name_ps: '', name_dr: '', name_en: '', name: '' };

  const normSource = sourceLang === 'fa' ? 'dr' : sourceLang;
  const convert = (targetLang) => {
    if (targetLang === normSource) return clean;
    let output = clean;
    const sorted = [...PHRASE_GLOSSARY].sort(
      (a, b) => (b[normSource] || '').length - (a[normSource] || '').length
    );

    sorted.forEach((entry) => {
      const from = entry[normSource];
      const to = entry[targetLang];
      if (!from || to === undefined) return;
      if (normSource === 'en') {
        const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        output = output.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), to);
      } else if (from === 'د' || from === 'او') {
        output = output.replace(new RegExp(`(^|\\s)${from}(\\s|$)`, 'g'), `$1${to}$2`);
      } else {
        output = output.split(from).join(to);
      }
    });

    output = output.replace(/\s+/g, ' ').trim();
    if (targetLang === 'en') {
      output = output
        .replace(/^of\s+/i, '')
        .replace(/\s+and\s+$/i, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    return output;
  };

  const name_ps = normSource === 'ps' ? clean : convert('ps');
  const name_dr = normSource === 'dr' ? clean : convert('dr');
  const name_en = normSource === 'en' ? clean : convert('en');

  return {
    name_ps,
    name_dr,
    name_en,
    name: name_en || clean,
  };
}

