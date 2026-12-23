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
