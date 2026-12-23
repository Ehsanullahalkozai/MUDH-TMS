import { getOrganogramNodeDefaults } from '../data/mudhOrganogram.js';

export const ROOT_SUPER_ADMIN_EMAILS = [
  'alkozai.ahsan@gmail.com',
  'alkozai.ehsan@gmail.com',
];

export const DEFAULT_AVATAR_URL = '/Profile%20Logo.jpg';
export const ORG_SCHEMA_VERSION = '1405.4.0';

export function isRootSuperAdmin(profile, user) {
  const emails = [profile?.email, user?.email]
    .map((e) => String(e || '').trim().toLowerCase())
    .filter(Boolean);
  return emails.some((e) => ROOT_SUPER_ADMIN_EMAILS.includes(e));
}

export const UNIT_TYPES = [
  { id: 'ministry', ps: 'مقام محترم وزارت', dr: 'مقام محترم وزارت', fa: 'مقام محترم وزارت', en: 'Ministry' },
  { id: 'deputy_ministry', ps: 'معینیت', dr: 'معینیت', fa: 'معینیت', en: 'Deputy Ministry' },
  { id: 'general_directorate', ps: 'عمومي ریاست', dr: 'ریاست عمومی', fa: 'ریاست عمومی', en: 'General Directorate' },
  { id: 'directorate', ps: 'ریاست', dr: 'ریاست', fa: 'ریاست', en: 'Directorate' },
  { id: 'amrit', ps: 'آمریت', dr: 'آمریت', fa: 'آمریت', en: 'Department (Amrit)' },
  { id: 'management', ps: 'مدیریت / بست', dr: 'مدیریت / بست', fa: 'مدیریت / بست', en: 'Management / Post' },
  { id: 'committee', ps: 'بورد / کمېټه', dr: 'بورد / کمیته', fa: 'بورد / کمیته', en: 'Board / Committee' },
];

export const POSITION_CATEGORIES = [
  { id: 'leadership', ps: 'رهبري / اداري مشرتابه', dr: 'رهبری / مدیریتی', en: 'Leadership' },
  { id: 'technical', ps: 'مسلکي / تخنیکي', dr: 'مسلکی / تخنیکی', en: 'Technical / Engineering' },
  { id: 'administrative', ps: 'اداري / مالي', dr: 'اداری / مالی', en: 'Administrative' },
  { id: 'support', ps: 'خدمات / اجیر', dr: 'خدمات / اجیر', en: 'Support / Service' },
];

export const PARENT_TYPES_BY_UNIT_TYPE = {
  deputy_ministry: ['ministry'],
  general_directorate: ['ministry', 'deputy_ministry'],
  directorate: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate'],
  amrit: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit'],
  management: ['ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit', 'management', 'committee'],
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
  if (!unit) return 'group_c_boards_and_directorates';
  const type = String(unit.unit_type || '').toLowerCase();
  const text = `${unit.name || ''} ${unit.name_ps || ''} ${unit.name_dr || ''} ${unit.name_en || ''}`.toLowerCase();

  // Group A — بست مافوق رتبه (3 Deputy Ministries)
  if (type === 'deputy_ministry' || text.includes('معینیت') || text.includes('deputy ministry')) {
    return 'group_a_deputies';
  }

  // Group B — بست اول (3 Direct General Directorates under Minister, including New Kabul City even if old cache said Grade 2)
  if (
    type === 'general_directorate' ||
    text.includes('ریاست عمومی') ||
    text.includes('عمومي ریاست') ||
    text.includes('general directorate') ||
    text.includes('کابل جدید') ||
    text.includes('نوی کابل') ||
    text.includes('new kabul')
  ) {
    return 'group_b_general_directorates';
  }

  // Group D — بست سوم و واحدهای غیربودجوی (Technical Archive Grade 3 & Non-Budgetary Operations Unit)
  if (
    type === 'amrit' ||
    text.includes('آرشیف تخنیکی') ||
    text.includes('تخنیکي آرشیف') ||
    text.includes('technical archive') ||
    text.includes('غیر بودجوی') ||
    text.includes('غیر بودجوي') ||
    text.includes('non-budgetary') ||
    text.includes('واحد عملیاتی') ||
    text.includes('عملیاتي واحد')
  ) {
    return 'group_d_grade3_and_nonbudget';
  }

  // Group C — بورد تخصصی و ریاست‌های مستقل بست دوم (including 33 Provincial Directorates)
  return 'group_c_boards_and_directorates';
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
    const label = unit[lang === 'fa' ? 'dr' : lang] || unit.ps || unit.dr || unit.en;
    const branchLabel = branch[lang === 'fa' ? 'dr' : lang] || branch.ps || branch.dr || branch.en;
    return {
      id: `legacy:${branch.id}:${index}`,
      label,
      path: [branchLabel, label],
    };
  }));
}

export const GRADE_OPTIONS = [
  { id: 'outside_grade', ps: 'خارج رتبه بست', dr: 'بست خارج رتبه', en: 'Outside-Grade' },
  { id: 'above_grade', ps: 'مافوق رتبه بست', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { id: '1', ps: 'لومړی بست (۱)', dr: 'بست اول (۱)', en: 'Grade 1' },
  { id: '2', ps: 'دویم بست (۲)', dr: 'بست دوم (۲)', en: 'Grade 2' },
  { id: '3', ps: 'دریم بست (۳)', dr: 'بست سوم (۳)', en: 'Grade 3' },
  { id: '4', ps: 'څلورم بست (۴)', dr: 'بست چهارم (۴)', en: 'Grade 4' },
  { id: '5', ps: 'پنځم بست (۵)', dr: 'بست پنجم (۵)', en: 'Grade 5' },
  { id: '6', ps: 'شپږم بست (۶)', dr: 'بست ششم (۶)', en: 'Grade 6' },
  { id: '7', ps: 'اووم بست (۷)', dr: 'بست هفتم (۷)', en: 'Grade 7' },
  { id: '8', ps: 'اتم بست (۸)', dr: 'بست هشتم (۸)', en: 'Grade 8' },
  { id: 'non_budget', ps: 'غیر بودجوي واحد', dr: 'واحد غیر بودجوی', en: 'Non-Budgetary' },
];

export function extractGradeId(unit, metaOverride = null) {
  if (metaOverride?.grade) return metaOverride.grade;
  const defaults = getOrganogramNodeDefaults(unit);
  if (defaults?.grade) return defaults.grade;

  const combined = `${unit?.name_ps || ''} ${unit?.name_dr || ''} ${unit?.name_en || ''} ${unit?.name || ''}`;
  if (/خارج\s*رتبه|outside-?grade/i.test(combined) || unit?.unit_type === 'ministry') return 'outside_grade';
  if (/مافوق\s*رتبه|above-?grade/i.test(combined) || unit?.unit_type === 'deputy_ministry') return 'above_grade';
  if (/غیر\s*بودج|non-?budget/i.test(combined)) return 'non_budget';

  const digitMap = [
    [/بست\s*(اول|۱|1)\b|لومړی\s*بست|grade\s*1\b/i, '1'],
    [/بست\s*(دوم|۲|2)\b|دویم\s*بست|grade\s*2\b/i, '2'],
    [/بست\s*(سوم|۳|3)\b|دریم\s*بست|grade\s*3\b/i, '3'],
    [/بست\s*(چهارم|۴|4)\b|څلورم\s*بست|grade\s*4\b/i, '4'],
    [/بست\s*(پنجم|۵|5)\b|پنځم\s*بست|grade\s*5\b/i, '5'],
    [/بست\s*(ششم|۶|6)\b|شپږم\s*بست|grade\s*6\b/i, '6'],
    [/بست\s*(هفتم|۷|7)\b|اووم\s*بست|grade\s*7\b/i, '7'],
    [/بست\s*(هشتم|۸|8)\b|اتم\s*بست|grade\s*8\b/i, '8'],
  ];
  for (const [regex, id] of digitMap) {
    if (regex.test(combined)) return id;
  }

  if (unit?.unit_type === 'general_directorate') return '1';
  if (unit?.unit_type === 'directorate') return '2';
  if (unit?.unit_type === 'amrit') return '3';
  if (unit?.unit_type === 'committee') return 'board';
  return '';
}

export function extractGradeBadge(unit, lang = 'ps', metaOverride = null) {
  const gradeId = extractGradeId(unit, metaOverride);
  const isEn = lang === 'en';
  const isDr = lang === 'dr' || lang === 'fa';
  const pick = (ps, dr, en) => (isEn ? en : isDr ? dr : ps);

  if (gradeId === 'outside_grade') return pick('خارج رتبه', 'بست خارج رتبه', 'Outside-Grade');
  if (gradeId === 'above_grade') return pick('مافوق رتبه', 'بست مافوق رتبه', 'Above-Grade');
  if (gradeId === 'board') return pick('تخصصي بورد', 'بورد تخصصی', 'Specialist Board');
  if (gradeId === 'non_budget') return pick('غیر بودجوي', 'غیر بودجوی', 'Non-Budgetary');
  const persianNums = { '1': '۱', '2': '۲', '3': '۳', '4': '۴', '5': '۵', '6': '۶', '7': '۷', '8': '۸' };
  if (persianNums[gradeId]) {
    return pick(`بست ${persianNums[gradeId]}`, `بست ${persianNums[gradeId]}`, `Grade ${gradeId}`);
  }
  return '';
}

export function getGradeRank(unit, metaOverride = null) {
  const text = `${unit?.name || ''} ${unit?.name_ps || ''} ${unit?.name_dr || ''}`.toLowerCase();
  if (/بورد ویزه|ویزې بورد|map visa/i.test(text)) return 1.5;
  const g = extractGradeId(unit, metaOverride);
  switch (g) {
    case 'outside_grade':
      return -1;
    case 'above_grade':
      return 0;
    case '1':
      return 1;
    case 'board':
      return 1.5;
    case '2':
      return 2;
    case '3':
      return 3;
    case '4':
      return 4;
    case '5':
      return 5;
    case '6':
      return 6;
    case '7':
      return 7;
    case '8':
      return 8;
    case 'non_budget':
      return 9;
    default:
      return 5.5;
  }
}

export function inferCategory(unit, metaOverride = null) {
  if (metaOverride?.category) return metaOverride.category;
  const defaults = getOrganogramNodeDefaults(unit);
  if (defaults?.category) return defaults.category;
  const text = `${unit?.name || ''} ${unit?.name_ps || ''} ${unit?.name_dr || ''}`.toLowerCase();
  if (/خانه سامان|راننده|چلوونکی|خدماتي|خدماتی|امربر|بست ۷|بست ۸|custodian|driver|service|courier/i.test(text)) {
    return 'support';
  }
  if (/مهندس|انجنیر|تخنیک|سروې|سروی|لندسکیپ|لابراتوار|ډیزاین|دیزاین|GIS|specialist|engineer|architect/i.test(text)) {
    return 'technical';
  }
  if (unit?.unit_type === 'ministry' || unit?.unit_type === 'deputy_ministry' || unit?.unit_type === 'general_directorate') {
    return 'leadership';
  }
  return 'administrative';
}

export function parseSeatNumber(label) {
  const str = String(label || '');
  const faDigits = '۰۱۲۳۴۵۶۷۸۹';
  const ascii = str.replace(/[۰-۹]/g, (d) => String(faDigits.indexOf(d)));
  const match = ascii.match(/(\d+)\s*(بست|posts?|seats?)/i);
  if (match) {
    const val = parseInt(match[1], 10);
    if (!Number.isNaN(val) && val > 0) return val;
  }
  return null;
}

export function extractSeatCount(unit, metaOverride = null) {
  if (typeof metaOverride?.seatCount === 'number' && metaOverride.seatCount >= 0) {
    return metaOverride.seatCount;
  }
  const fromLabel = parseSeatNumber(unit?.name_dr || unit?.name_ps || unit?.name_en || '');
  if (fromLabel !== null) return fromLabel;
  const defaults = getOrganogramNodeDefaults(unit);
  if (typeof defaults?.seatCount === 'number') return defaults.seatCount;
  return 1;
}

export function updateLabelWithSeatCount(label, newSeatCount, langKey = 'ps') {
  const clean = String(label || '').trim();
  if (!clean) return clean;
  const persianCount = String(newSeatCount).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  // If label already has `(N بست)` or `(بست X — N بست)` or `(N Posts)`, replace the seat count cleanly
  const seatReplaced = clean
    .replace(/([۰-۹\d]+)\s*بست(?=\s*[—–\-)])/g, `${persianCount} بست`)
    .replace(/([۰-۹\d]+)\s*(Posts?|Seats?)/gi, `${newSeatCount} Posts`);
  if (seatReplaced !== clean) return seatReplaced;

  if (newSeatCount <= 1) return clean;
  const tag = langKey === 'en' ? `${newSeatCount} Posts` : `${persianCount} بست`;
  if (clean.endsWith(')')) {
    return clean.slice(0, -1) + ` — ${tag})`;
  }
  return `${clean} (${tag})`;
}

export function sortUnits(list, sortMode = 'rank', lang = 'ps', metaMap = {}) {
  const arr = [...(list || [])];
  const locale = lang === 'en' ? 'en' : 'fa';
  const tieBreak = (a, b) => getUnitLabel(a, lang).localeCompare(getUnitLabel(b, lang), locale);

  if (sortMode === 'alpha') {
    return arr.sort(tieBreak);
  }

  if (sortMode === 'position') {
    const typeOrder = {
      ministry: 0,
      deputy_ministry: 1,
      general_directorate: 2,
      committee: 3,
      directorate: 4,
      amrit: 5,
      management: 6,
    };
    return arr.sort((a, b) => {
      const ta = typeOrder[a.unit_type] ?? 7;
      const tb = typeOrder[b.unit_type] ?? 7;
      if (ta !== tb) return ta - tb;
      const ra = getGradeRank(a, metaMap[a.id]);
      const rb = getGradeRank(b, metaMap[b.id]);
      if (ra !== rb) return ra - rb;
      return tieBreak(a, b);
    });
  }

  // Default: 'rank' (Civil Service Grade Priority: خارج رتبه -> مافوق رتبه -> بست ۱ -> بورد -> بست ۲ -> بست ۳ تا ۸ -> غیر بودجوی)
  return arr.sort((a, b) => {
    const ra = getGradeRank(a, metaMap[a.id]);
    const rb = getGradeRank(b, metaMap[b.id]);
    if (ra !== rb) return ra - rb;
    const da = getOrganogramNodeDefaults(a);
    const db = getOrganogramNodeDefaults(b);
    const isProvincialPair =
      da?.canonicalParentName === 'Provincial Directorates of Urban Development and Housing (33 Provinces)' &&
      db?.canonicalParentName === 'Provincial Directorates of Urban Development and Housing (33 Provinces)';
    if (!isProvincialPair && da?.sortOrder !== undefined && db?.sortOrder !== undefined && da.sortOrder !== db.sortOrder) {
      return da.sortOrder - db.sortOrder;
    }
    return tieBreak(a, b);
  });
}

// =============================================================================
// AUTOMATED ROLE PERMISSIONS & RESPONSIBILITIES BY CIVIL SERVICE GRADE (بست ۱-۸)
// =============================================================================
export function getPermissionsByGrade(gradeId, lang = 'ps', directBypass = false) {
  const isEn = lang === 'en';
  const isDr = lang === 'dr' || lang === 'fa';
  const pick = (ps, dr, en) => (isEn ? en : isDr ? dr : ps);

  const bypassBadge = directBypass
    ? pick(
        'مستقیم استثنا (Direct Bypass — له عادي سلسلې بهر مستقیم راپور/ارجاع)',
        'استثنای مستقیم (Direct Bypass — گزارش/ارجاع مستقیم بدون سلسله مراتب)',
        'Direct Bypass Enabled (Reports & routes directly to Head / Minister)'
      )
    : '';

  const matrix = {
    outside_grade: {
      levelLabel: pick('مقام محترم وزارت (خارج رتبه)', 'مقام محترم وزارت (بست خارج رتبه)', 'Minister (Outside-Grade)'),
      canApprove: true,
      canSignDecree: true,
      canDispatch: true,
      permissions: [
        pick('د وزارت عالي واک او وروستی حکم (خاص حکم)', 'صلاحیت عالی وزارت و صدور حکم خاص', 'Supreme Ministry Authority & Special Decree (Khas Hukm)'),
        pick('د مکتوبونو، وزارتي پلانونو او مینوټونو وروستی لاسلیک', 'امضای نهایی مکاتیب، پلان‌ها و مینوټ‌ها', 'Final Signature on Official Letters, Plans & Minutes'),
        pick('د معینیتونو او مستقیمو ریاستونو ترمنځ مستقیم تعدیل او ارجاع', 'تعدیل و ارجاع مستقیم میان معینیت‌ها و ریاست‌ها', 'Direct Cross-Ministry Routing & Tasking'),
      ],
    },
    above_grade: {
      levelLabel: pick('معین صاحب (بست مافوق رتبه)', 'معین (بست مافوق رتبه)', 'Deputy Minister (Above-Grade)'),
      canApprove: true,
      canSignDecree: true,
      canDispatch: true,
      permissions: [
        pick('د معینیت اړوند اسنادو منظوري او مقام وزارت ته سپارښتنه', 'منظوری اسناد معینیت و پیشنهاد به مقام وزارت', 'Deputy-Level Approval & Ministerial Escalation'),
        pick('د عمومي ریاستونو او ریاستونو د مینوټونو تایید', 'تأیید مینوټ‌های ریاست‌های عمومی و ریاست‌ها', 'Minuting Approval for General Directorates & Directorates'),
        pick('ماتحت څانګو ته د رسمي صادره بېرته لېږل', 'بازگشت اسناد تاییدشده جهت صدور رسمی', 'Authorize Return-to-Origin for Official Dispatch'),
      ],
    },
    '1': {
      levelLabel: pick('عمومي رئیس (بست ۱)', 'رئیس عمومی (بست ۱)', 'General Director (Grade 1)'),
      canApprove: true,
      canSignDecree: false,
      canDispatch: true,
      permissions: [
        pick('د عمومي ریاست کچې اسنادو منظوري او مینوټ تایید', 'تأیید مینوټ و منظوری اسناد در سطح ریاست عمومی', 'General Directorate Approval & Minuting Sign-off'),
        pick('معینیت / مقام وزارت ته رسمي وړاندیز او مکتوب استول', 'ارسال پیشنهاد و مکتوب به معینیت / مقام وزارت', 'Escalate Proposals & Letters to Deputy / Minister'),
        pick('ریاستونو (بست ۲) ته د عملي کولو او صادره امر', 'دستور اجرا و صدور به ریاست‌های بست دوم', 'Dispatch Execution Orders to Grade 2 Directorates'),
      ],
    },
    board: {
      levelLabel: pick('تخصصي بورد (مستقل)', 'بورد تخصصی (مستقل)', 'Specialist Board'),
      canApprove: true,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د نقشو تخنیکي ویزه، ارزونه او نظر ورکونه', 'ویزه تخنیکی نقشه‌ها، ارزیابی و ابراز نظر تخصصی', 'Technical Map Visa, Review & Expert Endorsement'),
        pick('مقام محترم وزارت ته مستقیم تخنیکي راپور', 'گزارش‌دهی تخنیکی مستقیم به مقام وزارت', 'Direct Technical Reporting to the Minister'),
      ],
    },
    '2': {
      levelLabel: pick('رئیس (بست ۲)', 'رئیس (بست ۲)', 'Director (Grade 2)'),
      canApprove: true,
      canSignDecree: false,
      canDispatch: true,
      permissions: [
        pick('د ریاست د مینوټ رسمي تایید او عمومي ریاست / معین ته سپارل', 'تأیید مینوټ ریاست و ارجاع به ریاست عمومی / معینیت', 'Approve Directorate Minutes & Route Upward'),
        pick('د لاسلیک شوي مکتوب رسمي صادره (شماره او نېټه ورکول)', 'صدور رسمی مکتوب امضاشده (صادره)', 'Authorize Official Outgoing Dispatch (Sadira)'),
        pick('آمریتونو او مدیریتونو ته کاري تقسیمات', 'تقسیم کار به آمریت‌ها و مدیریت‌ها', 'Assign Operational Tasks to Grade 3–6 Staff'),
      ],
    },
    '3': {
      levelLabel: pick('آمر / متخصص (بست ۳)', 'آمر / متخصص (بست ۳)', 'Amir / Senior Specialist (Grade 3)'),
      canApprove: true,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د مینوټ مسلکي کتنې، تخنیکي تائید او بست ۲ رئیس ته استول', 'بررسی مسلکی مینوټ، تأیید تخنیکی و ارسال به رئیس بست ۲', 'Technical Review & Minuting Endorsement to Grade 2 Director'),
        pick('د عمومي مدیر او مدیرانو (بست ۴-۵) مسوده سمول', 'اصلاح پیش‌نویس مدیران عمومی و مدیران (بست ۴ و ۵)', 'Edit & Vet Drafts from Grade 4–5 Officers'),
      ],
    },
    '4': {
      levelLabel: pick('عمومي مدیر / انجنیر / مهندس (بست ۴)', 'مدیر عمومی / انجنیر / مهندس (بست ۴)', 'General Manager / Engineer (Grade 4)'),
      canApprove: false,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د تخنیکي / اداري سند چمتو کول او بست ۳ آمر ته مینوټ استول', 'تهیه سند تخنیکی/اداری و ارسال مینوټ به آمر بست ۳', 'Prepare Technical/Admin Submissions & Route to Grade 3 Amir'),
        pick('د بست ۵ و ۶ کارمندانو لومړني مکتوبونه کتل', 'بررسی اولیه مکاتیب بست‌های ۵ و ۶', 'Review Initial Drafts from Grade 5–6 Staff'),
      ],
    },
    '5': {
      levelLabel: pick('اجرائیه مدیر / مرستیال انجنیر (بست ۵)', 'مدیر اجرائیه / معاون انجنیر (بست ۵)', 'Executive Manager / Assistant Engineer (Grade 5)'),
      canApprove: false,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د وارده او صادره مکتوبونو ثبت، مسوده لیکل او مافوق (بست ۴/۳) ته استول', 'ثبت وارده/صادره، تهیه مسوده و ارسال به مافوق (بست ۴ یا ۳)', 'Register Letters, Draft Correspondence & Route to Grade 4/3'),
        pick('د تایید شوي مینوټ پر بنسټ د صادره مکتوب چاپ او لیږد', 'چاپ و صدور مکتوب پس از تأیید نهایی مینوټ', 'Execute Final Dispatch After Upward Approval'),
      ],
    },
    '6': {
      levelLabel: pick('مامور / اجرائیوي کارمند (بست ۶)', 'مامور / کارمند اجرایی (بست ۶)', 'Officer / Clerk (Grade 6)'),
      canApprove: false,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د لومړنۍ مسودې (Draft) ترتیب او بست ۵ مدیر ته استول', 'تهیه پیش‌نویس اولیه و ارسال به مدیر بست ۵', 'Create Initial Document Draft & Route to Grade 5 Manager'),
        pick('د اسنادو سکن، فایل‌بندي او آرشیف ته سپارل', 'اسکن، فایل‌بندی و تحویل‌دهی به آرشیف', 'Scan, File & Archive Completed Correspondence'),
      ],
    },
    '7': {
      levelLabel: pick('خانه سامان / چلوونکی (بست ۷)', 'خانه سامان / راننده (بست ۷)', 'Custodian / Driver (Grade 7)'),
      canApprove: false,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د تحویلخانې، وسایطو او تجهیزاتو ساتنه او اړوند مدیریت ته راپور', 'نگهداری تحویلخانه و وسایط و گزارش به مدیریت مربوطه', 'Custodial / Transport Operations & Reporting to Manager'),
      ],
    },
    '8': {
      levelLabel: pick('خدماتي کارکوونکی / امربر (بست ۸)', 'کارکن خدماتی / امربر (بست ۸)', 'Service Staff / Courier (Grade 8)'),
      canApprove: false,
      canSignDecree: false,
      canDispatch: false,
      permissions: [
        pick('د داخلي مکتوبونو لېږد، امربري او د دفتر خدمات', 'انتقال مکاتیب داخلی (امربری) و خدمات دفتری', 'Physical Dispatch / Courier Delivery & Office Support'),
      ],
    },
  };

  const entry = matrix[gradeId] || {
    levelLabel: pick('د وزارت کارکوونکی', 'کارمند وزارت', 'Ministry Staff'),
    canApprove: false,
    canSignDecree: false,
    canDispatch: false,
    permissions: [
      pick('د اسنادو ثبت، تعقیب او مافوق ته لېږل', 'ثبت، پیگیری و ارسال اسناد به مرجع مافوق', 'Register, Track & Route Documents Upward'),
    ],
  };

  return {
    ...entry,
    directBypass,
    bypassNote: bypassBadge,
  };
}

// =============================================================================
// TWO-WAY OFFICIAL DOCUMENT ROUTING ENGINE (مینوټ تایید ➔ بېرته صادره)
// =============================================================================
export function inferProfileGrade(profile, matchedUnit, metaMap = {}) {
  if (profile?.bast_grade) return String(profile.bast_grade);
  const titleText = `${profile?.position_title || ''} ${profile?.job_title || ''}`;
  const titleGrade = extractGradeId({ name: titleText, name_ps: titleText, name_dr: titleText, name_en: titleText });
  if (titleGrade) return titleGrade;
  if (matchedUnit) {
    const uGrade = extractGradeId(matchedUnit, metaMap[matchedUnit.id]);
    if (uGrade) return uGrade;
  }
  const role = String(profile?.role || '').toLowerCase();
  if (role === 'super_admin') return 'outside_grade';
  if (role === 'director') return '2';
  if (role === 'admin') return '3';
  if (role === 'officer') return '4';
  return '6';
}

export function buildUpwardMinutingChain(units, profile, currentUnit, lang = 'ps', metaMap = {}) {
  const byId = new Map((units || []).map((u) => [u.id, u]));
  const chain = [];
  const defaults = getOrganogramNodeDefaults(currentUnit);
  const meta = currentUnit ? metaMap[currentUnit.id] : null;
  const directBypass = Boolean(meta?.directBypass || defaults?.directBypass);

  const ancestors = [];
  let cursor = currentUnit;
  const visited = new Set();
  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id);
    ancestors.push(cursor);
    cursor = cursor.parent_id ? byId.get(cursor.parent_id) : null;
  }

  const rootUnit = (units || []).find((u) => u.unit_type === 'ministry') || (units || []).find((u) => !u.parent_id);
  const startGrade = inferProfileGrade(profile, currentUnit, metaMap);
  const currentRank = getGradeRank({ name: '' }, { grade: startGrade });

  // Build hierarchical chain from current user upward through ancestors
  if (ancestors.length > 0) {
    ancestors.forEach((unit, idx) => {
      const rank = getGradeRank(unit, metaMap[unit.id]);
      if (idx === 0 && rank >= currentRank && rank <= 5) {
        // Skip self folder if user is already head of this folder
        if (ancestors.length > 1) return;
      }
      chain.push({
        id: unit.id,
        unit,
        label: getUnitLabel(unit, lang),
        gradeBadge: extractGradeBadge(unit, lang, metaMap[unit.id]),
        rank,
        isDirectBypass: directBypass && idx === 0,
      });
    });
  } else if (rootUnit) {
    chain.push({
      id: rootUnit.id,
      unit: rootUnit,
      label: getUnitLabel(rootUnit, lang),
      gradeBadge: extractGradeBadge(rootUnit, lang),
      rank: -1,
      isDirectBypass: false,
    });
  }

  // Always include immediate next civil-service step label even if individual Grade 5/4 sub-nodes weren't expanded
  const immediateNext = chain[0] || null;
  const ministerStep = chain[chain.length - 1] || null;

  return {
    chain,
    immediateNext,
    ministerStep,
    directBypass,
    startGrade,
  };
}

export function buildDownwardDispatchChain(units, history = [], originatingUnit = null, lang = 'ps') {
  // Reconstruct originating path in reverse (from highest approver back down to the originating unit for Sadira dispatch)
  const routeSteps = (history || []).filter(
    (h) =>
      h.routing_type === 'MINUTE_APPROVE_UP' ||
      h.routing_type === 'VERTICAL_APPROVAL' ||
      h.routing_type === 'VERTICAL_SIGNATURE'
  );

  const reverseLabels = [];
  for (let i = routeSteps.length - 1; i >= 0; i--) {
    const fromLbl = String(routeSteps[i].from_entity || '').trim();
    if (fromLbl && !reverseLabels.includes(fromLbl)) {
      reverseLabels.push(fromLbl);
    }
  }

  if (reverseLabels.length === 0 && originatingUnit) {
    reverseLabels.push(getUnitLabel(originatingUnit, lang));
  }

  return reverseLabels.map((label, idx) => {
    const matched = (units || []).find((u) =>
      [u.name, u.name_ps, u.name_dr, u.name_en].map(normalize).includes(normalize(label))
    );
    return {
      step: idx + 1,
      label,
      unit: matched || null,
    };
  });
}

// =============================================================================
// TRILINGUAL AUTO-TRANSLATION ENGINE (PS <-> DR/FA <-> EN)
// =============================================================================
const PHRASE_GLOSSARY = [
  { ps: 'خارج رتبه بست', dr: 'بست خارج رتبه', en: 'Outside-Grade' },
  { ps: 'بست خارج رتبه', dr: 'بست خارج رتبه', en: 'Outside-Grade' },
  { ps: 'بست مافوق رتبه', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { ps: 'مافوق رتبه بست', dr: 'بست مافوق رتبه', en: 'Above-Grade' },
  { ps: 'لومړی بست', dr: 'بست اول', en: 'Grade 1' },
  { ps: 'دویم بست', dr: 'بست دوم', en: 'Grade 2' },
  { ps: 'دریم بست', dr: 'بست سوم', en: 'Grade 3' },
  { ps: 'څلورم بست', dr: 'بست چهارم', en: 'Grade 4' },
  { ps: 'پنځم بست', dr: 'بست پنجم', en: 'Grade 5' },
  { ps: 'شپږم بست', dr: 'بست ششم', en: 'Grade 6' },
  { ps: 'اووم بست', dr: 'بست هفتم', en: 'Grade 7' },
  { ps: 'اتم بست', dr: 'بست هشتم', en: 'Grade 8' },
  { ps: 'بست ۱', dr: 'بست ۱', en: 'Grade 1' },
  { ps: 'بست ۲', dr: 'بست ۲', en: 'Grade 2' },
  { ps: 'بست ۳', dr: 'بست ۳', en: 'Grade 3' },
  { ps: 'بست ۴', dr: 'بست ۴', en: 'Grade 4' },
  { ps: 'بست ۵', dr: 'بست ۵', en: 'Grade 5' },
  { ps: 'بست ۶', dr: 'بست ۶', en: 'Grade 6' },
  { ps: 'بست ۷', dr: 'بست ۷', en: 'Grade 7' },
  { ps: 'بست ۸', dr: 'بست ۸', en: 'Grade 8' },
  { ps: 'بست 1', dr: 'بست ۱', en: 'Grade 1' },
  { ps: 'بست 2', dr: 'بست ۲', en: 'Grade 2' },
  { ps: 'بست 3', dr: 'بست ۳', en: 'Grade 3' },
  { ps: 'بست 4', dr: 'بست ۴', en: 'Grade 4' },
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
  { ps: 'اجرائیه عمومي مدیریت', dr: 'مدیریت عمومی اجرائیه', en: 'General Executive Management' },
  { ps: 'اجرائیه مدیریت', dr: 'مدیریت اجرائیه', en: 'Executive Management' },
  { ps: 'مدیریت', dr: 'مدیریت', en: 'Management' },
  { ps: 'مشورتي بورد', dr: 'بورد مشورتی', en: 'Advisory Board' },
  { ps: 'بورد ویزه نقشه‌ها', dr: 'بورد ویزه نقشه‌ها', en: 'Map Visa Board' },
  { ps: 'بورد', dr: 'بورد', en: 'Board' },
  { ps: 'کمېټه', dr: 'کمیته', en: 'Committee' },
  { ps: 'سکرتریت', dr: 'سکرتریت', en: 'Secretariat' },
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
  { ps: 'پلان او پالیسۍ', dr: 'پلان و پالیسی', en: 'Planning & Policy' },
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
  { ps: 'مرستیال انجنیر', dr: 'معاون انجنیر', en: 'Assistant Engineer' },
  { ps: 'مرستیال مهندس', dr: 'معاون مهندس', en: 'Assistant Architect' },
  { ps: 'کارشناس', dr: 'کارشناس', en: 'Specialist' },
  { ps: 'متخصص', dr: 'متخصص', en: 'Specialist' },
  { ps: 'آمر', dr: 'آمر', en: 'Department Head (Amir)' },
  { ps: 'رئیس', dr: 'رئیس', en: 'Director' },
  { ps: 'مامور', dr: 'مامور', en: 'Administrative Officer' },
  { ps: 'معتمد', dr: 'معتمد', en: 'Custodian' },
  { ps: 'خانه سامان', dr: 'خانه سامان', en: 'Custodian / Storekeeper' },
  { ps: 'چلوونکی', dr: 'راننده', en: 'Driver' },
  { ps: 'خدماتي کارکوونکی', dr: 'کارکن خدماتی', en: 'Service Worker' },
  { ps: 'امربر', dr: 'امربر', en: 'Messenger / Courier' },
  { ps: 'اجیر', dr: 'اجیر', en: 'Support Staff' },
  { ps: 'آبرسانی و کانالیزاسیون', dr: 'آبرسانی و کانالیزاسیون', en: 'Water Supply & Sewerage' },
  { ps: 'آبرسانۍ او کانالیزاسیون', dr: 'آبرسانی و کانالیزاسیون', en: 'Water Supply & Sewerage' },
  { ps: 'تهویه و تسخین', dr: 'تهویه و تسخین', en: 'HVAC' },
  { ps: 'برق قوی و ضعیف', dr: 'برق قوی و ضعیف', en: 'HV & LV Electrical' },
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
