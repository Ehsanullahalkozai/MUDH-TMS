import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  ArrowDownUp,
  ArrowLeftRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderTree,
  GitBranch,
  KeyRound,
  Languages,
  Layers,
  List,
  Lock,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { supabase, supabaseAnonKey, supabaseUrl } from '../supabaseClient.js';
import { ORGANOGRAM_1405_TREE, getOrganogramNodeDefaults } from '../data/mudhOrganogram.js';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';
import {
  DEFAULT_AVATAR_URL,
  GRADE_OPTIONS,
  ORG_SCHEMA_VERSION,
  PARENT_TYPES_BY_UNIT_TYPE,
  POSITION_CATEGORIES,
  UNIT_TYPES,
  autoTranslateUnitName,
  buildUpwardMinutingChain,
  classifyMinisterBranch,
  extractGradeBadge,
  extractGradeId,
  extractSeatCount,
  flattenUnitTree,
  getDefaultChildUnitType,
  getPermissionsByGrade,
  getUnitLabel,
  getUnitPath,
  inferCategory,
  isRootSuperAdmin,
  isUnitDescendant,
  sortUnits,
  updateLabelWithSeatCount,
} from '../utils/ministryHierarchy.js';

const SCHEMA_VERSION_KEY = 'ORG_SCHEMA_VERSION';
const META_STORAGE_KEY = 'mudh_org_meta_v1';
const ROSTER_STORAGE_KEY = 'mudh_position_roster_v1';

const EMPTY_FORM = {
  id: null,
  name: '',
  name_ps: '',
  name_dr: '',
  name_en: '',
  unit_type: 'directorate',
  parent_id: '',
  grade: '',
  category: 'technical',
  seatCount: 1,
};

const MASTER_FOLDERS = [
  {
    id: 'group_a_deputies',
    ps: 'الف) بست مافوق رتبه — ۳ معینیتونه (مستقیم تر مقام وزارت لاندې)',
    dr: 'الف) بست مافوق رتبه — ۳ معینیت (مستقیماً تحت مقام محترم وزارت)',
    en: 'Group A — Above-Grade (3 Deputy Ministries under Minister)',
    desc_ps: 'معینیت امور شهری، معینیت مسکن او ودانیزې چارې، مالي او اداري معینیت — د خلاصولو لپاره کلک وکړئ',
    desc_dr: 'معینیت امور شهری، معینیت مسکن و امور ساختمانی، معینیت مالی و اداری — برای باز کردن کلیک کنید',
    desc_en: 'Urban Affairs, Housing & Construction, Finance & Admin — click any folder to drill down',
    defaultUnitType: 'deputy_ministry',
    cardClass: 'border-[#0B3A70]/40 bg-white',
    headerClass: 'bg-gradient-to-r from-[#0B3A70]/[0.09] via-[#0B3A70]/[0.04] to-[#C8A24A]/[0.14] border-b border-[#0B3A70]/15',
    badgeClass: 'bg-[#0B3A70] text-white',
    subBadgeClass: 'bg-[#C8A24A]/20 text-[#0B3A70] border border-[#C8A24A]/50',
    iconColor: 'text-[#0B3A70]',
    connectorClass: 'border-[#0B3A70]/35',
  },
  {
    id: 'group_b_general_directorates',
    ps: 'ب) لومړی بست (بست ۱) — ۳ مستقیم عمومي ریاستونه',
    dr: 'ب) بست اول — ۳ ریاست عمومی مستقیم تحت مقام محترم وزارت',
    en: 'Group B — Grade 1 (3 Direct General Directorates under Minister)',
    desc_ps: 'املاکو او پروژو انسجام، نوی کابل ښار، کیفیت کنټرول او ښاري تخلفات (له معینیتونو بهر)',
    desc_dr: 'ریاست عمومی انسجام املاک و پروژه‌ها، انکشاف شهر کابل جدید، کنترول کیفیت و تخلفات شهری',
    desc_en: 'Property & Projects, New Kabul City, Quality Control & Urban Violations (outside deputies)',
    defaultUnitType: 'general_directorate',
    cardClass: 'border-emerald-500/45 bg-white',
    headerClass: 'bg-gradient-to-r from-emerald-600/12 via-emerald-500/5 to-teal-500/10 border-b border-emerald-500/20',
    badgeClass: 'bg-emerald-700 text-white',
    subBadgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    iconColor: 'text-emerald-700',
    connectorClass: 'border-emerald-500/45',
  },
  {
    id: 'group_c_boards_and_directorates',
    ps: 'ج) تخصصي بورد او مستقل ریاستونه (بست ۲ — دفتر، تفتیش، ولایات...)',
    dr: 'ج) بورد تخصصی و ریاست‌های مستقل بست دوم (دفتر، تفتیش، ۳۳ ولایت...)',
    en: 'Group C — Specialist Board & Independent Grade 2 Directorates (including 33 Provinces)',
    desc_ps: 'بورد ویزه نقشه‌ها (۱۶ بست)، ریاست دفتر (۲۳ بست)، پلان او پالیسي، تفتیش، ولایات (۳۳ بست) او نور مستقل ریاستونه',
    desc_dr: 'بورد ویزه نقشه‌ها (۱۶ بست)، ریاست دفتر (۲۳ بست)، پالیسی و پلان، تفتیش، ۳۳ ریاست ولایتی و مستقل',
    desc_en: 'Map Visa Board (16), Chief of Staff (23), Policy, Audit, Legal, 33 Provincial Directorates',
    defaultUnitType: 'directorate',
    cardClass: 'border-amber-500/45 bg-white',
    headerClass: 'bg-gradient-to-r from-amber-500/12 via-amber-400/5 to-orange-400/10 border-b border-amber-500/20',
    badgeClass: 'bg-amber-700 text-white',
    subBadgeClass: 'bg-amber-100 text-amber-950 border border-amber-300',
    iconColor: 'text-amber-700',
    connectorClass: 'border-amber-500/45',
  },
  {
    id: 'group_d_grade3_and_nonbudget',
    ps: 'د) دریم بست (بست ۳) او غیر بودجوي عملیاتي واحدونه',
    dr: 'د) بست سوم و واحدهای غیر بودجوی (تحت مقام وزارت)',
    en: 'Group D — Grade 3 Departments & Non-Budgetary Operational Units',
    desc_ps: 'د تخنیکي آرشیف آمریت (بست ۳) او د مسکن او ښار جوړولو پراختیا عملیاتي واحد (غیر بودجوي)',
    desc_dr: 'آمریت آرشیف تخنیکی (بست ۳) و واحد عملیاتی انکشاف مسکن و شهرسازی (غیر بودجوی)',
    desc_en: 'Technical Archive Department (Grade 3) & Housing/Urban Operations Unit (Non-Budgetary)',
    defaultUnitType: 'amrit',
    cardClass: 'border-violet-500/40 bg-white',
    headerClass: 'bg-gradient-to-r from-violet-600/10 via-purple-500/5 to-indigo-500/10 border-b border-violet-500/20',
    badgeClass: 'bg-violet-700 text-white',
    subBadgeClass: 'bg-violet-100 text-violet-900 border border-violet-300',
    iconColor: 'text-violet-700',
    connectorClass: 'border-violet-500/40',
  },
];

const UNIT_BADGE_STYLES = {
  ministry: 'bg-[#0B3A70] text-[#F4D77A] border border-[#C8A24A]',
  deputy_ministry: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
  general_directorate: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  directorate: 'bg-sky-100 text-sky-900 border border-sky-300',
  amrit: 'bg-amber-100 text-amber-900 border border-amber-300',
  management: 'bg-violet-100 text-violet-900 border border-violet-300',
  committee: 'bg-rose-100 text-rose-900 border border-rose-300',
};

const CATEGORY_BADGE_STYLES = {
  leadership: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
  technical: 'bg-teal-50 text-teal-800 border border-teal-200',
  administrative: 'bg-amber-50 text-amber-900 border border-amber-200',
  support: 'bg-slate-100 text-slate-700 border border-slate-300',
};

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, ' ');
}

function appendGradeToLabel(text, gradeId, langKey) {
  const clean = String(text || '').trim();
  if (!clean || !gradeId) return clean;
  if (/بست|grade|غیر\s*بودج|non-budget/i.test(clean)) return clean;
  const g = GRADE_OPTIONS.find((item) => item.id === gradeId);
  if (!g) return clean;
  if (langKey === 'en') return `${clean} (${g.en})`;
  if (langKey === 'dr') return `${clean} (${g.dr})`;
  return `${clean} (${g.ps})`;
}

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function clearStaleOrgCacheIfNeeded() {
  try {
    const currentVer = localStorage.getItem(SCHEMA_VERSION_KEY);
    if (currentVer !== ORG_SCHEMA_VERSION) {
      localStorage.removeItem(META_STORAGE_KEY);
      localStorage.removeItem('mudh_org_expanded_v1');
      localStorage.removeItem('mudh_org_tree_cache');
      return true;
    }
  } catch {}
  return false;
}

// Pure canonical reconciliation: guarantees all 18 direct branches under MUDH-TOP
// (plus full sub-trees, Grade 1 New Kabul City, and direct 33 Provinces) render cleanly
// without hiding any custom user-created unit.
function reconcileWithCanonical1405(rawRows = []) {
  const pool = (rawRows || []).map((r) => ({ ...r }));
  const norm = normalizeText;

  // 1. Pre-reserve rows matching canonical node.name strictly so alias matches never collide
  const canonicalNodes = [];
  const collectCanonical = (node) => {
    canonicalNodes.push(node);
    if (Array.isArray(node.children)) node.children.forEach(collectCanonical);
  };
  collectCanonical(ORGANOGRAM_1405_TREE);

  const canonicalNamesSet = new Set(canonicalNodes.map((n) => norm(n.name)));
  const reservedByCanon = new Map();
  pool.forEach((row) => {
    const cn = norm(row.name);
    if (canonicalNamesSet.has(cn) && !reservedByCanon.has(cn)) {
      reservedByCanon.set(cn, row);
    }
  });

  const usedIds = new Set();
  const findBestDbMatch = (node) => {
    const cKey = norm(node.name);
    const reserved = reservedByCanon.get(cKey);
    if (reserved && !usedIds.has(reserved.id)) {
      usedIds.add(reserved.id);
      return reserved;
    }
    const keys = [node.name, ...(node.aliases || []), node.name_ps, node.name_dr, node.name_en]
      .map(norm)
      .filter(Boolean);
    const hit = pool.find(
      (row) =>
        !usedIds.has(row.id) &&
        !canonicalNamesSet.has(norm(row.name)) &&
        [row.name, row.name_ps, row.name_dr, row.name_en].map(norm).some((v) => v && keys.includes(v))
    );
    if (hit) {
      usedIds.add(hit.id);
      return hit;
    }
    return null;
  };

  const reconciled = [];
  const reconciledIds = new Set();
  const metaUpdates = {};
  let resolvedRootId = null;

  const visitCanonical = (node, parentId, pathKey, depth = 0) => {
    const matched = findBestDbMatch(node);
    const id = matched?.id || `canonical:${pathKey}`;
    if (depth === 0) resolvedRootId = id;

    const merged = matched
      ? {
          ...matched,
          name_ps: node.name_ps,
          name_dr: node.name_dr,
          name_en: node.name_en,
          unit_type: node.unit_type,
          // Always enforce authoritative parent for top-level 18 branches & moved 1405 nodes
          parent_id: depth <= 1 ? parentId : matched.parent_id || parentId,
        }
      : {
          id,
          name: node.name,
          name_ps: node.name_ps,
          name_dr: node.name_dr,
          name_en: node.name_en,
          unit_type: node.unit_type,
          parent_id: parentId,
          is_virtual_canonical: true,
        };

    // Enforce Provincial Directorates directly under MUDH-TOP (never under Coordination)
    if (node.name === 'Provincial Directorates of Urban Development and Housing (33 Provinces)') {
      merged.parent_id = resolvedRootId;
    }

    reconciled.push(merged);
    reconciledIds.add(id);
    metaUpdates[id] = {
      grade: node.grade || '',
      seatCount: typeof node.seatCount === 'number' ? node.seatCount : 1,
      category: node.category || 'administrative',
      directBypass: Boolean(node.directBypass),
    };

    if (Array.isArray(node.children)) {
      node.children.forEach((child, idx) =>
        visitCanonical(child, id, `${pathKey}.${idx}`, depth + 1)
      );
    }
  };

  visitCanonical(ORGANOGRAM_1405_TREE, null, 'MUDH-TOP', 0);

  // Preserve any custom/extra DB rows that were added manually by Root Super Admin
  const duplicateRootRows = new Set(
    pool
      .filter(
        (r) =>
          !reconciledIds.has(r.id) &&
          ['ministry office', 'ministry organization', 'مقام محترم وزارت'].includes(norm(r.name))
      )
      .map((r) => r.id)
  );

  pool.forEach((row) => {
    if (reconciledIds.has(row.id) || duplicateRootRows.has(row.id)) return;
    const fixedParent =
      !row.parent_id || duplicateRootRows.has(row.parent_id) ? resolvedRootId : row.parent_id;
    reconciled.push({ ...row, parent_id: fixedParent });
    reconciledIds.add(row.id);
  });

  return { units: reconciled, metaUpdates, rootId: resolvedRootId };
}

export default function AdminOrgManagementPanel({ lang = 'ps', profile, user, onOrgChanged }) {
  const isEnglish = lang === 'en';
  const isDari = lang === 'dr' || lang === 'fa';
  const isRtl = !isEnglish;
  const canEditStructure = isRootSuperAdmin(profile, user);
  const tr = (ps, dr, en) => (isEnglish ? en : isDari ? dr : ps);

  const [units, setUnits] = useState([]);
  const [staffProfiles, setStaffProfiles] = useState([]);
  const [unitMetaMap, setUnitMetaMap] = useState(() => {
    const stale = clearStaleOrgCacheIfNeeded();
    return stale ? {} : readJsonStorage(META_STORAGE_KEY, {});
  });
  const [rosterMap, setRosterMap] = useState(() => readJsonStorage(ROSTER_STORAGE_KEY, {}));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingOrganogram, setSyncingOrganogram] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem('mudh_org_panel_view');
      if (saved === 'tree' || saved === 'list' || saved === 'staff') return saved;
    } catch {}
    return 'tree';
  }); // 'tree' | 'list' | 'staff'
  useEffect(() => {
    try {
      localStorage.setItem('mudh_org_panel_view', view);
    } catch {}
  }, [view]);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('rank'); // 'rank' | 'alpha' | 'position'

  // Collapsed-by-default for all sub-folders under Minister
  const [expanded, setExpanded] = useState({});
  const [masterExpanded, setMasterExpanded] = useState({
    group_a_deputies: true,
    group_b_general_directorates: true,
    group_c_boards_and_directorates: true,
    group_d_grade3_and_nonbudget: true,
  });

  // Add / Edit Folder / Post Modal state
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editorTab, setEditorTab] = useState('subfolder'); // 'subfolder' | 'post'
  const [form, setForm] = useState(EMPTY_FORM);
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [showTranslationOverrides, setShowTranslationOverrides] = useState(false);
  const [showStaffTranslationOverrides, setShowStaffTranslationOverrides] = useState(false);
  const [touchedFields, setTouchedFields] = useState({ ps: false, dr: false, en: false, name: false });
  const [targetStaffUnit, setTargetStaffUnit] = useState(null);

  // Move Unit Modal state
  const [moveTargetUnit, setMoveTargetUnit] = useState(null);
  const [moveParentId, setMoveParentId] = useState('');
  const [moveUnitType, setMoveUnitType] = useState('directorate');
  const [movingSaving, setMovingSaving] = useState(false);

  // Delete Confirmation Modal state
  const [deleteTargetUnit, setDeleteTargetUnit] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Staff Registration Form (Bottom-Up & Top-Down Tab)
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    fatherName: '',
    bastTitlePs: '',
    bastTitleDr: '',
    bastTitleEn: '',
    bastTouched: { ps: false, dr: false, en: false },
    category: 'technical',
    grade: '5',
    email: '',
    phoneNumber: '',
    departmentId: '',
    createLoginUser: false,
    tempPassword: '',
    role: 'user',
  });
  const [registeringStaff, setRegisteringStaff] = useState(false);

  const persistMetaMap = (updater) => {
    setUnitMetaMap((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(META_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const persistRosterMap = (updater) => {
    setRosterMap((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const ministryRoot = useMemo(
    () => units.find((unit) => unit.unit_type === 'ministry') || units.find((unit) => !unit.parent_id) || null,
    [units]
  );

  const loadUnits = async (skipAutoMigrate = false) => {
    setLoading(true);
    const isStaleVersion = clearStaleOrgCacheIfNeeded();

    const [deptRes, profileRes] = await Promise.all([
      supabase.from('departments').select('*').order('name', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, full_name_en, email, role, position_title, job_title, phone_number, department_id, department, directorate, deputy_ministry, sector, is_active, avatar_url')
        .order('full_name', { ascending: true }),
    ]);

    if (!profileRes.error && profileRes.data) {
      setStaffProfiles(profileRes.data);
    }

    if (deptRes.error) {
      setError(deptRes.error.message);
      // Even if DB fetch failed, render canonical 18-branch 1405 tree
      const fallback = reconcileWithCanonical1405([]);
      setUnits(fallback.units);
      persistMetaMap(fallback.metaUpdates);
      setLoading(false);
      return;
    }

    const rawRows = deptRes.data || [];
    const rawRoot =
      rawRows.find((u) => normalizeText(u.name) === 'ministry organization') ||
      rawRows.find((u) => u.unit_type === 'ministry') ||
      rawRows.find((u) => !u.parent_id);

    const rawRootChildren = rawRoot
      ? rawRows.filter((u) => u.parent_id === rawRoot.id)
      : [];

    const nkcRow = rawRows.find((u) =>
      /new kabul|کابل جدید|نوی کابل/i.test(`${u.name || ''} ${u.name_dr || ''} ${u.name_ps || ''}`)
    );
    const provRow = rawRows.find((u) =>
      /33|ولایات|ولایتونو|provincial directorates/i.test(`${u.name || ''} ${u.name_dr || ''} ${u.name_ps || ''}`)
    );

    const needsDbRepair =
      !rawRoot ||
      rawRootChildren.length < 18 ||
      (nkcRow && (nkcRow.unit_type !== 'general_directorate' || /بست\s*۲|grade\s*2/i.test(`${nkcRow.name_dr || ''} ${nkcRow.name_ps || ''}`))) ||
      (provRow && provRow.parent_id !== rawRoot.id);

    // Automatically migrate stale cache & repair/seed all 18 official branches into Supabase for Root Super Admin
    if (!skipAutoMigrate && canEditStructure && (isStaleVersion || needsDbRepair)) {
      await sync1405OrganogramToSupabase({ silent: true, reloadAfter: false });
      const { data: refreshedRows } = await supabase
        .from('departments')
        .select('*')
        .order('name', { ascending: true });
      const finalRows = refreshedRows || rawRows;
      const { units: mergedUnits, metaUpdates, rootId } = reconcileWithCanonical1405(finalRows);
      setUnits(mergedUnits);
      persistMetaMap((prev) => ({ ...prev, ...metaUpdates }));
      try {
        localStorage.setItem(SCHEMA_VERSION_KEY, ORG_SCHEMA_VERSION);
      } catch {}
      setExpanded(rootId ? { [rootId]: true } : {});
      setError('');
      setLoading(false);
      return;
    }

    const { units: mergedUnits, metaUpdates, rootId } = reconcileWithCanonical1405(rawRows);
    setUnits(mergedUnits);
    persistMetaMap((prev) => (isStaleVersion ? metaUpdates : { ...metaUpdates, ...prev }));
    try {
      localStorage.setItem(SCHEMA_VERSION_KEY, ORG_SCHEMA_VERSION);
    } catch {}
    setError('');

    setForm((current) =>
      current.id || current.parent_id || !rootId ? current : { ...current, parent_id: rootId }
    );
    setStaffForm((current) =>
      current.departmentId || !rootId ? current : { ...current, departmentId: rootId }
    );
    setExpanded((current) => {
      const next = isStaleVersion ? {} : { ...current };
      mergedUnits.forEach((unit) => {
        if (next[unit.id] === undefined) {
          next[unit.id] = unit.unit_type === 'ministry';
        }
      });
      return next;
    });
    setLoading(false);
  };

  useEffect(() => {
    loadUnits();
  }, [canEditStructure]);

  const unitOptions = useMemo(() => flattenUnitTree(units, lang), [units, lang]);

  const childrenByParent = useMemo(() => {
    const map = new Map();
    units.forEach((unit) => {
      const key = unit.parent_id || null;
      map.set(key, [...(map.get(key) || []), unit]);
    });
    map.forEach((children, parentKey) => {
      map.set(parentKey, sortUnits(children, sortMode, lang, unitMetaMap));
    });
    return map;
  }, [units, sortMode, lang, unitMetaMap]);

  // Combined Staff Roster per unit (Supabase profiles + local non-login position roster entries)
  const staffByUnitId = useMemo(() => {
    const map = new Map();
    units.forEach((unit) => map.set(unit.id, []));

    const labelLookup = new Map();
    units.forEach((unit) => {
      [unit.name, unit.name_ps, unit.name_dr, unit.name_en].forEach((n) => {
        const norm = normalizeText(n);
        if (norm && !labelLookup.has(norm)) labelLookup.set(norm, unit.id);
      });
    });

    staffProfiles.forEach((person) => {
      let matchedId = person.department_id && map.has(person.department_id) ? person.department_id : null;
      if (!matchedId) {
        const candidates = [person.department, person.directorate, person.deputy_ministry]
          .map(normalizeText)
          .filter(Boolean);
        for (const candidate of candidates) {
          const hit = labelLookup.get(candidate);
          if (hit && map.has(hit)) {
            matchedId = hit;
            break;
          }
        }
      }
      if (matchedId) {
        map.get(matchedId).push({ ...person, source: 'profile' });
      }
    });

    Object.entries(rosterMap).forEach(([unitId, entry]) => {
      if (!entry || !map.has(unitId)) return;
      const list = map.get(unitId);
      const entryEmail = normalizeText(entry.email);
      const alreadyInProfiles =
        entryEmail && list.some((p) => normalizeText(p.email) === entryEmail);
      if (!alreadyInProfiles && (entry.full_name || entry.email || entry.phone_number)) {
        list.push({
          id: `roster_${unitId}`,
          full_name: entry.full_name || '',
          full_name_en: entry.full_name || '',
          father_name: entry.father_name || '',
          phone_number: entry.phone_number || '',
          email: entry.email || '',
          position_title: entry.position_title || '',
          source: 'roster',
        });
      }
    });

    return map;
  }, [units, staffProfiles, rosterMap]);

  // Recursive metrics (sub-units, seats, and assigned staff)
  const metricsByUnitId = useMemo(() => {
    const memo = new Map();

    const compute = (unitId, visited = new Set()) => {
      if (memo.has(unitId)) return memo.get(unitId);
      if (visited.has(unitId)) {
        return { directChildren: 0, totalSubUnits: 0, directStaff: 0, totalStaff: 0, directSeats: 1, totalSeats: 1 };
      }

      const nextVisited = new Set(visited);
      nextVisited.add(unitId);

      const unitObj = units.find((u) => u.id === unitId);
      const directSeats = extractSeatCount(unitObj, unitMetaMap[unitId]);
      const children = childrenByParent.get(unitId) || [];
      const directStaff = (staffByUnitId.get(unitId) || []).length;

      let totalSubUnits = children.length;
      let totalStaff = directStaff;
      let childSeatsSum = 0;

      children.forEach((child) => {
        const childStats = compute(child.id, nextVisited);
        totalSubUnits += childStats.totalSubUnits;
        totalStaff += childStats.totalStaff;
        childSeatsSum += childStats.totalSeats;
      });

      // Avoid double counting if parent label carries an aggregate seat badge (e.g. 48, 73, 21, 52, 33)
      const totalSeats = children.length === 0 ? directSeats : Math.max(directSeats, childSeatsSum);

      const result = {
        directChildren: children.length,
        totalSubUnits,
        directStaff,
        totalStaff,
        directSeats,
        totalSeats,
      };
      memo.set(unitId, result);
      return result;
    };

    units.forEach((u) => compute(u.id));
    return memo;
  }, [units, childrenByParent, staffByUnitId, unitMetaMap]);

  // Group direct branches under Ministry Root into the 4 explicit 1405 Master Groups (A, B, C, D)
  const masterGroups = useMemo(() => {
    const buckets = {
      group_a_deputies: [],
      group_b_general_directorates: [],
      group_c_boards_and_directorates: [],
      group_d_grade3_and_nonbudget: [],
    };

    const rootChildren = ministryRoot ? childrenByParent.get(ministryRoot.id) || [] : [];
    const orphaned = (childrenByParent.get(null) || []).filter((u) => u.id !== ministryRoot?.id);
    const directBranches = sortUnits([...rootChildren, ...orphaned], sortMode, lang, unitMetaMap);

    directBranches.forEach((unit) => {
      const groupKey = classifyMinisterBranch(unit);
      buckets[groupKey].push(unit);
    });

    return buckets;
  }, [ministryRoot, childrenByParent, sortMode, lang, unitMetaMap]);

  // Search filter matching across unit names, grades, categories, and incumbents
  const normalizedSearch = normalizeText(searchQuery);
  const matchingUnitIds = useMemo(() => {
    if (!normalizedSearch) return null;
    const matched = new Set();

    const matchesSelf = (unit) => {
      const gradeBadge = extractGradeBadge(unit, lang, unitMetaMap[unit.id]);
      const rosterEntry = rosterMap[unit.id];
      const unitFields = [
        unit.name,
        unit.name_ps,
        unit.name_dr,
        unit.name_en,
        gradeBadge,
        rosterEntry?.full_name,
        rosterEntry?.father_name,
        rosterEntry?.phone_number,
        rosterEntry?.email,
      ].map(normalizeText);
      if (unitFields.some((f) => f && f.includes(normalizedSearch))) return true;

      const staff = staffByUnitId.get(unit.id) || [];
      return staff.some((s) =>
        [s.full_name, s.full_name_en, s.father_name, s.email, s.phone_number, s.position_title, s.job_title]
          .map(normalizeText)
          .some((f) => f && f.includes(normalizedSearch))
      );
    };

    const visit = (unit, ancestors = []) => {
      const children = childrenByParent.get(unit.id) || [];
      let subtreeMatches = matchesSelf(unit);
      children.forEach((child) => {
        if (visit(child, [...ancestors, unit.id])) subtreeMatches = true;
      });
      if (subtreeMatches) {
        matched.add(unit.id);
        ancestors.forEach((ancId) => matched.add(ancId));
      }
      return subtreeMatches;
    };

    if (ministryRoot) {
      visit(ministryRoot, []);
    } else {
      units.forEach((u) => {
        if (matchesSelf(u)) matched.add(u.id);
      });
    }
    return matched;
  }, [normalizedSearch, units, ministryRoot, childrenByParent, staffByUnitId, unitMetaMap, rosterMap, lang]);

  // Sorted flat list for the Position Roster Table
  const sortedRosterUnits = useMemo(() => {
    const filtered = units.filter((u) => !matchingUnitIds || matchingUnitIds.has(u.id));
    return sortUnits(filtered, sortMode, lang, unitMetaMap);
  }, [units, matchingUnitIds, sortMode, lang, unitMetaMap]);

  const formPath = form.parent_id ? getUnitPath(units, form.parent_id, lang) : [];

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, parent_id: ministryRoot?.id || '' });
    setTouchedFields({ ps: false, dr: false, en: false, name: false });
    setError('');
  };

  const openAddModal = (parentUnit, mode = 'subfolder', forcedUnitType = null) => {
    if (!canEditStructure) return;
    const parentId = parentUnit?.id || ministryRoot?.id || '';
    const defaultType =
      mode === 'post'
        ? 'management'
        : forcedUnitType || getDefaultChildUnitType(parentUnit?.unit_type || 'ministry');
    setForm({
      ...EMPTY_FORM,
      unit_type: defaultType,
      parent_id: parentId,
      grade: mode === 'post' ? '5' : '',
      category: mode === 'post' ? 'technical' : 'administrative',
      seatCount: 1,
    });
    setTouchedFields({ ps: false, dr: false, en: false, name: false });
    setShowTranslationOverrides(false);
    setTargetStaffUnit(parentUnit || ministryRoot);
    setEditorTab(mode);
    setEditorModalOpen(true);
    setError('');
    setNotice('');
  };

  const openStaffRegistrationHere = (unit) => {
    if (!canEditStructure) return;
    setStaffForm((prev) => ({
      ...prev,
      departmentId: unit?.id || ministryRoot?.id || '',
      grade: extractGradeId(unit, unitMetaMap[unit?.id]) || prev.grade || '5',
      category: inferCategory(unit, unitMetaMap[unit?.id]) || 'technical',
    }));
    setView('staff');
  };

  const openEditModal = (unit) => {
    if (!canEditStructure) return;
    setForm({
      id: unit.id,
      name: unit.name || '',
      name_ps: unit.name_ps || '',
      name_dr: unit.name_dr || '',
      name_en: unit.name_en || '',
      unit_type: unit.unit_type || 'directorate',
      parent_id: unit.parent_id || '',
      grade: extractGradeId(unit, unitMetaMap[unit.id]) || '',
      category: inferCategory(unit, unitMetaMap[unit.id]) || 'administrative',
      seatCount: extractSeatCount(unit, unitMetaMap[unit.id]),
    });
    setTouchedFields({
      ps: false,
      dr: false,
      en: false,
      name: Boolean(unit.name),
    });
    setShowTranslationOverrides(false);
    setTargetStaffUnit(unit);
    setEditorTab('subfolder');
    setEditorModalOpen(true);
    setError('');
    setNotice('');
  };

  const openMoveModal = (unit) => {
    if (!canEditStructure) return;
    setMoveTargetUnit(unit);
    setMoveParentId(unit.parent_id || ministryRoot?.id || '');
    setMoveUnitType(unit.unit_type || 'directorate');
    setError('');
    setNotice('');
  };

  const handleLanguageFieldChange = (fieldLang, value) => {
    const fieldKey = fieldLang === 'ps' ? 'name_ps' : fieldLang === 'dr' ? 'name_dr' : 'name_en';
    setTouchedFields((prev) => ({ ...prev, [fieldLang]: Boolean(value.trim()) }));

    setForm((state) => {
      const next = { ...state, [fieldKey]: value };
      if (!autoTranslateEnabled || !value.trim()) {
        if (!touchedFields.name && !state.id && value.trim()) {
          next.name = value.trim();
        }
        return next;
      }

      const translated = autoTranslateUnitName(value, fieldLang);
      if (fieldLang !== 'ps' && !touchedFields.ps) next.name_ps = translated.name_ps;
      if (fieldLang !== 'dr' && !touchedFields.dr) next.name_dr = translated.name_dr;
      if (fieldLang !== 'en' && !touchedFields.en) next.name_en = translated.name_en;
      if (!touchedFields.name && !state.id) next.name = translated.name || value.trim();
      return next;
    });
  };

  const handleStaffBastTitleChange = (fieldLang, value) => {
    const key = fieldLang === 'ps' ? 'bastTitlePs' : fieldLang === 'dr' ? 'bastTitleDr' : 'bastTitleEn';
    setStaffForm((prev) => {
      const nextTouched = { ...prev.bastTouched, [fieldLang]: Boolean(value.trim()) };
      const next = { ...prev, [key]: value, bastTouched: nextTouched };
      if (!value.trim()) return next;
      const translated = autoTranslateUnitName(value, fieldLang);
      if (fieldLang !== 'ps' && !nextTouched.ps) next.bastTitlePs = translated.name_ps;
      if (fieldLang !== 'dr' && !nextTouched.dr) next.bastTitleDr = translated.name_dr;
      if (fieldLang !== 'en' && !nextTouched.en) next.bastTitleEn = translated.name_en;
      return next;
    });
  };

  const runManualAutoTranslate = () => {
    const activeSrcLang = isEnglish ? 'en' : isDari ? 'dr' : 'ps';
    const primaryVal =
      (activeSrcLang === 'en' ? form.name_en : activeSrcLang === 'dr' ? form.name_dr : form.name_ps) ||
      form.name_ps ||
      form.name_dr ||
      form.name_en ||
      form.name;

    if (!primaryVal.trim()) return;
    const detectedLang = form.name_ps === primaryVal ? 'ps' : form.name_dr === primaryVal ? 'dr' : 'en';
    const translated = autoTranslateUnitName(primaryVal, detectedLang);

    setForm((state) => ({
      ...state,
      name_ps: translated.name_ps || state.name_ps,
      name_dr: translated.name_dr || state.name_dr,
      name_en: translated.name_en || state.name_en,
      name: state.id ? state.name : translated.name || state.name,
    }));
  };

  const ensureUniqueCanonicalName = (baseName, excludeId = null) => {
    const cleanBase = String(baseName || '').trim();
    const existingSet = new Set(
      units.filter((u) => u.id !== excludeId).map((u) => normalizeText(u.name))
    );
    if (!existingSet.has(normalizeText(cleanBase))) return cleanBase;
    const parentUnit = units.find((u) => u.id === form.parent_id);
    const parentTag = parentUnit?.name_en || parentUnit?.name || 'Sub';
    const withParent = `${cleanBase} — ${parentTag}`;
    if (!existingSet.has(normalizeText(withParent))) return withParent;
    return `${cleanBase} (${Math.floor(100 + Math.random() * 900)})`;
  };

  // Adjust Seat Count (+1 / -1) cleanly with Supabase label sync + local metadata persistence
  const handleAdjustSeatCount = async (unit, delta) => {
    if (!canEditStructure || !unit) return;
    const currentSeats = extractSeatCount(unit, unitMetaMap[unit.id]);
    const nextSeats = Math.max(1, currentSeats + delta);
    if (nextSeats === currentSeats) return;

    const currentGrade = extractGradeId(unit, unitMetaMap[unit.id]);
    const currentCategory = inferCategory(unit, unitMetaMap[unit.id]);

    persistMetaMap((prev) => ({
      ...prev,
      [unit.id]: {
        ...(prev[unit.id] || {}),
        seatCount: nextSeats,
        grade: currentGrade,
        category: currentCategory,
      },
    }));

    const updatedPs = updateLabelWithSeatCount(unit.name_ps || unit.name_dr || unit.name, nextSeats, 'ps');
    const updatedDr = updateLabelWithSeatCount(unit.name_dr || unit.name_ps || unit.name, nextSeats, 'dr');
    const updatedEn = updateLabelWithSeatCount(unit.name_en || unit.name, nextSeats, 'en');

    setUnits((prev) =>
      prev.map((u) => (u.id === unit.id ? { ...u, name_ps: updatedPs, name_dr: updatedDr, name_en: updatedEn } : u))
    );

    const { error: updErr } = await supabase
      .from('departments')
      .update({ name_ps: updatedPs, name_dr: updatedDr, name_en: updatedEn })
      .eq('id', unit.id);
    if (updErr) setError(updErr.message);
  };

  const saveUnit = async (event) => {
    event.preventDefault();
    if (!canEditStructure) return;

    const activeText =
      (isEnglish ? form.name_en : isDari ? form.name_dr : form.name_ps) ||
      form.name_ps ||
      form.name_dr ||
      form.name_en ||
      form.name;

    if (!activeText.trim()) {
      setError(tr('مهرباني وکړئ د واحد یا بست نوم ولیکئ.', 'لطفاً نام واحد یا بست را وارد کنید.', 'Please enter a unit or post name.'));
      return;
    }

    const effectiveType = editorTab === 'post' ? 'management' : form.unit_type;
    const effectiveAllowedParents = PARENT_TYPES_BY_UNIT_TYPE[effectiveType] || [];
    const parentUnit = units.find((unit) => unit.id === form.parent_id);

    if (!parentUnit || !effectiveAllowedParents.includes(parentUnit.unit_type)) {
      setError(
        tr(
          'د دې واحد لپاره د سلسلې مناسب مافوق وټاکئ.',
          'برای این واحد، مرجع مافوق معتبر انتخاب کنید.',
          'Select a valid parent folder for this unit level.'
        )
      );
      return;
    }
    if (form.id && form.parent_id && isUnitDescendant(units, form.parent_id, form.id)) {
      setError(
        tr(
          'واحد خپل اولاد یا ځان ته مافوق کېدای نه شي.',
          'یک واحد نمی‌تواند والد خودش یا یکی از فرزندانش باشد.',
          'A folder cannot be placed inside itself or its descendants.'
        )
      );
      return;
    }

    const activeUiLang = isEnglish ? 'en' : isDari ? 'dr' : 'ps';
    const srcLang =
      (activeUiLang === 'en' && form.name_en.trim()) ||
      (activeUiLang === 'dr' && form.name_dr.trim()) ||
      (activeUiLang === 'ps' && form.name_ps.trim())
        ? activeUiLang
        : form.name_ps.trim()
        ? 'ps'
        : form.name_dr.trim()
        ? 'dr'
        : 'en';
    const translated = autoTranslateUnitName(activeText, srcLang);

    let finalPs = ((srcLang === 'ps' || touchedFields.ps || !autoTranslateEnabled ? form.name_ps : '') || translated.name_ps || activeText).trim();
    let finalDr = ((srcLang === 'dr' || touchedFields.dr || !autoTranslateEnabled ? form.name_dr : '') || translated.name_dr || activeText).trim();
    let finalEn = ((srcLang === 'en' || touchedFields.en || !autoTranslateEnabled ? form.name_en : '') || translated.name_en || activeText).trim();

    if (form.grade) {
      finalPs = appendGradeToLabel(finalPs, form.grade, 'ps');
      finalDr = appendGradeToLabel(finalDr, form.grade, 'dr');
      finalEn = appendGradeToLabel(finalEn, form.grade, 'en');
    }

    const seatNum = Math.max(1, Number(form.seatCount) || 1);
    if (seatNum > 1) {
      finalPs = updateLabelWithSeatCount(finalPs, seatNum, 'ps');
      finalDr = updateLabelWithSeatCount(finalDr, seatNum, 'dr');
      finalEn = updateLabelWithSeatCount(finalEn, seatNum, 'en');
    }

    const rawCanonical = form.name.trim() || finalEn || activeText.trim();
    const canonicalName = form.id ? rawCanonical : ensureUniqueCanonicalName(rawCanonical);

    setSaving(true);
    setError('');
    setNotice('');

    const values = {
      name: canonicalName,
      name_ps: finalPs || null,
      name_dr: finalDr || null,
      name_en: finalEn || null,
      unit_type: effectiveType,
      parent_id: form.parent_id,
    };

    const query = form.id
      ? supabase.from('departments').update(values).eq('id', form.id).select().single()
      : supabase.from('departments').insert(values).select().single();

    const { data: savedRow, error: saveError } = await query;
    if (saveError) {
      setError(saveError.message);
    } else {
      if (savedRow?.id) {
        persistMetaMap((prev) => ({
          ...prev,
          [savedRow.id]: {
            grade: form.grade || extractGradeId(savedRow),
            category: form.category || 'administrative',
            seatCount: seatNum,
          },
        }));
      }
      setNotice(
        form.id
          ? tr('فولډر / بست په بریالیتوب سره تعدیل شو.', 'پوشه / بست با موفقیت ویرایش شد.', 'Folder / post updated.')
          : tr('نوی فرعي واحد / بست په بریالیتوب سره اضافه شو.', 'زیرواحد / بست جدید با موفقیت اضافه شد.', 'New sub-unit / post added.')
      );
      if (form.parent_id) {
        setExpanded((prev) => ({ ...prev, [form.parent_id]: true }));
      }
      resetForm();
      setEditorModalOpen(false);
      await loadUnits();
      if (onOrgChanged) onOrgChanged();
    }
    setSaving(false);
  };

  // Inline Position Roster Table cell save
  const handleInlineRosterChange = (unit, field, val) => {
    if (!canEditStructure || !unit?.id) return;
    persistRosterMap((prev) => ({
      ...prev,
      [unit.id]: {
        ...(prev[unit.id] || {}),
        [field]: val,
        updated_at: new Date().toISOString(),
      },
    }));
  };

  const handleSyncRosterRowToProfile = async (unit) => {
    if (!canEditStructure || !unit?.id) return;
    const entry = rosterMap[unit.id];
    if (!entry) return;
    const existingProfile = (staffByUnitId.get(unit.id) || []).find((p) => p.source === 'profile');
    if (!existingProfile?.id) return;
    await supabase
      .from('profiles')
      .update({
        full_name: entry.full_name || existingProfile.full_name,
        phone_number: entry.phone_number || existingProfile.phone_number,
        department_id: unit.id,
        department: getUnitLabel(unit, lang),
      })
      .eq('id', existingProfile.id);
  };

  // Bottom-Up / Top-Down Staff Registration Handler
  const handleRegisterStaffSubmit = async (e) => {
    e.preventDefault();
    if (!canEditStructure) return;

    const cleanName = staffForm.fullName.trim();
    if (!cleanName) {
      setError(tr('د کارکوونکي بشپړ نوم ضروري دی.', 'نام کامل کارمند الزامی است.', 'Employee Full Name is required.'));
      return;
    }

    const targetUnit = units.find((u) => u.id === staffForm.departmentId) || ministryRoot;
    if (!targetUnit) {
      setError(tr('اړونده څانګه وټاکئ.', 'شعبه / ریاست مربوطه را انتخاب کنید.', 'Select a target organizational branch.'));
      return;
    }

    if (staffForm.createLoginUser) {
      if (!staffForm.email.trim() || staffForm.tempPassword.length < 6) {
        setError(
          tr(
            'سیسټم ته د یوزر جوړولو لپاره ایمیل او لږ تر لږه ۶ توري پاسورډ ضروري دی.',
            'برای ایجاد حساب کاربری، ایمیل و رمز عبور حداقل ۶ رقمی الزامی است.',
            'Email and a password (min 6 chars) are required to create a login account.'
          )
        );
        return;
      }
    }

    setRegisteringStaff(true);
    setError('');
    setNotice('');

    try {
      const targetPath = getUnitPath(units, targetUnit.id, lang);
      const unitLabel = getUnitLabel(targetUnit, lang);
      const gradeObj = GRADE_OPTIONS.find((g) => g.id === staffForm.grade);
      const titleBase =
        (isEnglish ? staffForm.bastTitleEn : isDari ? staffForm.bastTitleDr : staffForm.bastTitlePs) ||
        staffForm.bastTitlePs ||
        staffForm.bastTitleDr ||
        staffForm.bastTitleEn ||
        unitLabel;
      const composedBastTitle = gradeObj
        ? `${titleBase} (${isEnglish ? gradeObj.en : isDari ? gradeObj.dr : gradeObj.ps})`
        : titleBase;

      const cleanEmail = staffForm.email.trim().toLowerCase();
      const cleanPhone = staffForm.phoneNumber.trim() || '';

      // 1. Update Position Roster Entry on the target branch
      persistRosterMap((prev) => ({
        ...prev,
        [targetUnit.id]: {
          full_name: cleanName,
          father_name: staffForm.fatherName.trim(),
          position_title: composedBastTitle,
          category: staffForm.category,
          grade: staffForm.grade,
          phone_number: cleanPhone,
          email: cleanEmail,
          lineage: targetPath.join(' ➔ '),
          updated_at: new Date().toISOString(),
        },
      }));

      // 2. Persist grade/category metadata on the branch
      persistMetaMap((prev) => ({
        ...prev,
        [targetUnit.id]: {
          ...(prev[targetUnit.id] || {}),
          grade: staffForm.grade,
          category: staffForm.category,
        },
      }));

      // 3. Optionally create a real Supabase Login User
      if (staffForm.createLoginUser) {
        const isolatedClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const { data: signUpData, error: signUpErr } = await isolatedClient.auth.signUp({
          email: cleanEmail,
          password: staffForm.tempPassword,
          options: {
            data: {
              full_name: cleanName,
              father_name: staffForm.fatherName.trim() || null,
              position_title: composedBastTitle,
              phone_number: cleanPhone || null,
              department_id: targetUnit.id,
              department: unitLabel,
              bast_grade: staffForm.grade,
              bast_category: staffForm.category,
              role: staffForm.role,
              avatar_url: DEFAULT_AVATAR_URL,
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (signUpData?.user?.id) {
          const basePayload = {
            id: signUpData.user.id,
            email: cleanEmail,
            first_name: cleanName,
            full_name: cleanName,
            full_name_en: cleanName,
            phone_number: cleanPhone || null,
            position_title: composedBastTitle,
            job_title: composedBastTitle,
            department_id: targetUnit.id,
            department: unitLabel,
            directorate: unitLabel,
            deputy_ministry: targetPath[1] || targetPath[0] || unitLabel,
            sector: targetPath[1] || targetPath[0] || unitLabel,
            role: staffForm.role,
            is_active: true,
          };
          const extPayload = {
            ...basePayload,
            father_name: staffForm.fatherName.trim() || null,
            bast_grade: staffForm.grade,
            bast_category: staffForm.category,
            avatar_url: DEFAULT_AVATAR_URL,
          };
          const { error: upsertErr } = await supabase.from('profiles').upsert(extPayload);
          if (upsertErr && /column|schema cache/i.test(upsertErr.message || '')) {
            await supabase.from('profiles').upsert(basePayload);
          } else if (upsertErr) {
            throw upsertErr;
          }
        }
      }

      setNotice(
        tr(
          `✓ "${cleanName}" په "${unitLabel}" کې ثبت شو${staffForm.createLoginUser ? ' او د سیستم حساب هم جوړ شو' : ''}.`,
          `✓ «${cleanName}» در «${unitLabel}» ثبت شد${staffForm.createLoginUser ? ' و حساب سیستم نیز ایجاد گردید' : ''}.`,
          `✓ "${cleanName}" registered in "${unitLabel}"${staffForm.createLoginUser ? ' with active login account' : ''}.`
        )
      );
      setStaffForm((prev) => ({
        ...prev,
        fullName: '',
        fatherName: '',
        bastTitlePs: '',
        bastTitleDr: '',
        bastTitleEn: '',
        bastTouched: { ps: false, dr: false, en: false },
        email: '',
        phoneNumber: '',
        tempPassword: '',
      }));
      setExpanded((prev) => ({ ...prev, [targetUnit.id]: true }));
      await loadUnits();
      if (onOrgChanged) onOrgChanged();
    } catch (err) {
      setError(err.message || 'Staff registration failed.');
    }
    setRegisteringStaff(false);
  };

  const confirmMoveUnit = async (event) => {
    event.preventDefault();
    if (!canEditStructure || !moveTargetUnit) return;
    if (!moveParentId) {
      setError(tr('مهرباني وکړئ هدف فولډر وټاکئ.', 'لطفاً پوشه هدف را انتخاب کنید.', 'Please select a destination parent folder.'));
      return;
    }
    if (isUnitDescendant(units, moveParentId, moveTargetUnit.id)) {
      setError(
        tr(
          'واحد خپل ځان یا خپل فرعي فولډر ته نشي انتقالېدای.',
          'یک واحد نمی‌تواند به خودش یا زیرپوشه‌های خودش منتقل شود.',
          'Cannot move a folder into itself or one of its descendants.'
        )
      );
      return;
    }

    const destParent = units.find((u) => u.id === moveParentId);
    const validParents = PARENT_TYPES_BY_UNIT_TYPE[moveUnitType] || [];
    if (!destParent || !validParents.includes(destParent.unit_type)) {
      setError(
        tr(
          'د ټاکل شوي هدف لپاره د واحد درجه مطابقت نلري. مهرباني وکړئ کچه سمه کړئ.',
          'سطح واحد با پوشه مقصد مطابقت ندارد. لطفاً نوعیت واحد را تنظیم کنید.',
          'Unit level is incompatible with the chosen parent folder. Adjust the unit level below.'
        )
      );
      return;
    }

    setMovingSaving(true);
    setError('');
    setNotice('');

    const { error: moveError } = await supabase
      .from('departments')
      .update({
        parent_id: moveParentId,
        unit_type: moveUnitType,
      })
      .eq('id', moveTargetUnit.id);

    if (moveError) {
      setError(moveError.message);
    } else {
      const destLabel = getUnitLabel(destParent, lang);
      const movedLabel = getUnitLabel(moveTargetUnit, lang);
      setNotice(
        tr(
          `"${movedLabel}" د ټولو ماتحت څانګو سره یوځای "${destLabel}" ته انتقال شو.`,
          `«${movedLabel}» همراه با تمام زیربخش‌ها به «${destLabel}» منتقل شد.`,
          `Moved "${movedLabel}" and all its contents to "${destLabel}".`
        )
      );
      setExpanded((prev) => ({ ...prev, [moveParentId]: true }));
      setMoveTargetUnit(null);
      await loadUnits();
      if (onOrgChanged) onOrgChanged();
    }
    setMovingSaving(false);
  };

  const confirmDeleteUnit = async () => {
    if (!canEditStructure || !deleteTargetUnit) return;
    if (deleteTargetUnit.unit_type === 'ministry') {
      setError(tr('د وزارت اصلي ونه نه شي حذف کېدای.', 'ریشه وزارت قابل حذف نیست.', 'The ministry root cannot be deleted.'));
      setDeleteTargetUnit(null);
      return;
    }
    const childCount = (childrenByParent.get(deleteTargetUnit.id) || []).length;
    if (childCount > 0) {
      setError(
        tr(
          'لومړی د دې فولډر فرعي واحدونه د (⇄ انتقال) له لارې بل ځای ته ولېږدوئ یا یې حذف کړئ.',
          'ابتدا زیرواحدهای این پوشه را از طریق (⇄ انتقال) جابجا یا حذف کنید.',
          'Move (⇄) or delete this folder’s sub-units first.'
        )
      );
      setDeleteTargetUnit(null);
      return;
    }

    setDeleting(true);
    setError('');
    setNotice('');
    const { error: deleteError } = await supabase.from('departments').delete().eq('id', deleteTargetUnit.id);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      setNotice(tr('واحد / فولډر حذف شو.', 'واحد / پوشه حذف شد.', 'Folder / unit deleted.'));
      setDeleteTargetUnit(null);
      await loadUnits();
      if (onOrgChanged) onOrgChanged();
    }
    setDeleting(false);
  };

  // Fast, Conflict-Safe Level-by-Level Sync & Reset to Complete 1405 Ministry Structure
  const sync1405OrganogramToSupabase = async ({ silent = false, reloadAfter = true } = {}) => {
    if (!canEditStructure || syncingOrganogram) return;
    setSyncingOrganogram(true);
    if (!silent) {
      setError('');
      setNotice('');
    }

    try {
      const { data: existingRows, error: fetchErr } = await supabase.from('departments').select('*');
      if (fetchErr) throw fetchErr;
      const pool = [...(existingRows || [])];
      const usedRowIds = new Set();

      // Pre-reserve rows whose canonical name matches a node in ORGANOGRAM_1405_TREE
      // so alias matching never steals another node's row and triggers a unique constraint error.
      const canonicalNamesSet = new Set();
      const collectNames = (n) => {
        canonicalNamesSet.add(normalizeText(n.name));
        if (Array.isArray(n.children)) n.children.forEach(collectNames);
      };
      collectNames(ORGANOGRAM_1405_TREE);

      const reservedByCanon = new Map();
      pool.forEach((r) => {
        const cn = normalizeText(r.name);
        if (canonicalNamesSet.has(cn) && !reservedByCanon.has(cn)) {
          reservedByCanon.set(cn, r);
        }
      });

      const findMatch = (node) => {
        const cKey = normalizeText(node.name);
        const exactCanonical = reservedByCanon.get(cKey);
        if (exactCanonical && !usedRowIds.has(exactCanonical.id)) {
          return exactCanonical;
        }

        const keys = [node.name, ...(node.aliases || []), node.name_ps, node.name_dr, node.name_en]
          .map(normalizeText)
          .filter(Boolean);
        return pool.find(
          (row) =>
            !usedRowIds.has(row.id) &&
            !canonicalNamesSet.has(normalizeText(row.name)) &&
            [row.name, row.name_ps, row.name_dr, row.name_en]
              .map(normalizeText)
              .some((val) => val && keys.includes(val))
        );
      };

      const nextMetaOverrides = {};
      let currentLevel = [{ node: ORGANOGRAM_1405_TREE, parentId: null }];
      let savedRootId = null;

      while (currentLevel.length > 0) {
        const updates = [];
        const inserts = [];
        const nextLevel = [];

        for (const item of currentLevel) {
          const { node, parentId } = item;
          const matched = findMatch(node);
          const payload = {
            name: matched?.name || node.name,
            name_ps: node.name_ps,
            name_dr: node.name_dr,
            name_en: node.name_en,
            unit_type: node.unit_type,
            parent_id: parentId,
          };

          if (matched) {
            usedRowIds.add(matched.id);
            updates.push({ id: matched.id, payload, node });
          } else {
            inserts.push({ payload, node });
          }
        }

        // Run updates for this level in parallel batches
        if (updates.length > 0) {
          const results = await Promise.all(
            updates.map(({ id, payload }) =>
              supabase.from('departments').update(payload).eq('id', id).select().single()
            )
          );
          for (let i = 0; i < results.length; i++) {
            const { data, error: upErr } = results[i];
            if (upErr) throw upErr;
            const node = updates[i].node;
            if (!savedRootId && node.unit_type === 'ministry') savedRootId = data.id;
            nextMetaOverrides[data.id] = {
              grade: node.grade || '',
              seatCount: typeof node.seatCount === 'number' ? node.seatCount : 1,
              category: node.category || 'administrative',
              directBypass: Boolean(node.directBypass),
            };
            if (Array.isArray(node.children)) {
              node.children.forEach((child) => nextLevel.push({ node: child, parentId: data.id }));
            }
          }
        }

        // Bulk upsert new nodes at this depth level (conflict-safe on name)
        if (inserts.length > 0) {
          const { data: insertedRows, error: insErr } = await supabase
            .from('departments')
            .upsert(inserts.map((x) => x.payload), { onConflict: 'name' })
            .select();
          if (insErr) throw insErr;

          const byCanon = new Map((insertedRows || []).map((r) => [normalizeText(r.name), r]));
          for (const { payload, node } of inserts) {
            const row = byCanon.get(normalizeText(payload.name));
            if (!row) continue;
            pool.push(row);
            usedRowIds.add(row.id);
            if (!savedRootId && node.unit_type === 'ministry') savedRootId = row.id;
            nextMetaOverrides[row.id] = {
              grade: node.grade || '',
              seatCount: typeof node.seatCount === 'number' ? node.seatCount : 1,
              category: node.category || 'administrative',
              directBypass: Boolean(node.directBypass),
            };
            if (Array.isArray(node.children)) {
              node.children.forEach((child) => nextLevel.push({ node: child, parentId: row.id }));
            }
          }
        }

        currentLevel = nextLevel;
      }

      // Cleanly re-parent any orphaned/duplicate-root children onto savedRootId
      if (savedRootId) {
        const dupOfficeRows = pool.filter(
          (r) =>
            r.id !== savedRootId &&
            !usedRowIds.has(r.id) &&
            ['ministry office', 'مقام محترم وزارت'].includes(normalizeText(r.name))
        );
        for (const dup of dupOfficeRows) {
          await supabase.from('departments').update({ parent_id: savedRootId }).eq('parent_id', dup.id);
        }
      }

      persistMetaMap(nextMetaOverrides);
      try {
        localStorage.setItem(SCHEMA_VERSION_KEY, ORG_SCHEMA_VERSION);
      } catch {}

      if (!silent) {
        setNotice(
          tr(
            '✅ د ۱۴۰۵ کال بشپړ تشکیل (۱۸ مستقیمې څانګې + الف، ب، ج، د + ۴۸/۷۳/۲۱/۵۲ + ۲۳ دفتر + ۳۳ ولایتونه) په بریالیتوب سره تازه شو.',
            '✅ تشکیل مکمل سال ۱۴۰۵ (۱۸ واحد مستقیم + گروپ‌های الف تا د + ۴۸/۷۳/۲۱/۵۲ + ۲۳ بست دفتر + ۳۳ ولایت) با موفقیت تازه‌سازی شد.',
            '✅ Full 1405 Ministry Structure restored (all 18 direct branches, Groups A–D, 48/73/21/52 posts, 23 Office posts & 33 Provinces).'
          )
        );
      }

      if (reloadAfter) {
        await loadUnits(true);
        setExpanded(savedRootId ? { [savedRootId]: true } : {});
        if (onOrgChanged) onOrgChanged();
      }
    } catch (err) {
      setError(err.message || 'Failed to reset 1405 organogram.');
    }
    setSyncingOrganogram(false);
  };

  const handleReset1405Organogram = () => sync1405OrganogramToSupabase({ silent: false, reloadAfter: true });

  const expandAll = () => {
    const next = {};
    units.forEach((u) => {
      next[u.id] = true;
    });
    setExpanded(next);
    setMasterExpanded({
      group_a_deputies: true,
      group_b_general_directorates: true,
      group_c_boards_and_directorates: true,
      group_d_grade3_and_nonbudget: true,
    });
  };

  const collapseAll = () => {
    const next = {};
    units.forEach((u) => {
      next[u.id] = u.unit_type === 'ministry';
    });
    setExpanded(next);
    setMasterExpanded({
      group_a_deputies: true,
      group_b_general_directorates: true,
      group_c_boards_and_directorates: true,
      group_d_grade3_and_nonbudget: true,
    });
  };

  const formatCountsLabel = (unit) => {
    const metrics = metricsByUnitId.get(unit.id) || {
      directChildren: 0,
      totalSubUnits: 0,
      directStaff: 0,
      totalStaff: 0,
      totalSeats: 1,
    };
    const subCount = metrics.directChildren;
    const totalSub = metrics.totalSubUnits;
    const staffCount = metrics.totalStaff;
    const seatCount = metrics.totalSeats;

    const unitWord =
      unit.unit_type === 'deputy_ministry'
        ? tr('څانګې', 'ریاست / بخش', 'directorates')
        : unit.unit_type === 'general_directorate'
        ? tr('ریاستونه', 'ریاست', 'directorates')
        : unit.unit_type === 'directorate'
        ? tr('فرعي څانګې', 'زیربخش', 'sub-units')
        : tr('برخې', 'بخش', 'items');

    const subText =
      totalSub > subCount
        ? `${subCount} (${totalSub} ${tr('ټول', 'کل', 'total')}) ${unitWord}`
        : `${subCount} ${unitWord}`;

    const seatsWord = tr('بست', 'بست', 'seats');
    const staffWord = tr('ثبت', 'کارمند ثبت', 'assigned');

    return `${subText} | ${seatCount} ${seatsWord} | ${staffCount} ${staffWord}`;
  };

  const toggleFolder = (unitId) => {
    setExpanded((state) => ({ ...state, [unitId]: !state[unitId] }));
  };

  const renderFolderNode = (unit, depth = 0, isLast = true, connectorColorClass = 'border-[#C8A24A]/55') => {
    if (matchingUnitIds && !matchingUnitIds.has(unit.id)) return null;

    const allChildren = childrenByParent.get(unit.id) || [];
    const visibleChildren = matchingUnitIds
      ? allChildren.filter((c) => matchingUnitIds.has(c.id))
      : allChildren;
    const directStaff = staffByUnitId.get(unit.id) || [];
    const isExpanded = Boolean(normalizedSearch ? true : expanded[unit.id]);
    const typeInfo = UNIT_TYPES.find((type) => type.id === unit.unit_type);
    const metaOverride = unitMetaMap[unit.id];
    const gradeBadge = extractGradeBadge(unit, lang, metaOverride);
    const categoryId = inferCategory(unit, metaOverride);
    const categoryObj = POSITION_CATEGORIES.find((c) => c.id === categoryId);
    const seatCount = extractSeatCount(unit, metaOverride);
    const defaults = getOrganogramNodeDefaults(unit);
    const isBypass = Boolean(metaOverride?.directBypass || defaults?.directBypass);

    const levelLabel = isEnglish
      ? typeInfo?.en || unit.unit_type
      : isDari
      ? typeInfo?.dr || unit.unit_type
      : typeInfo?.ps || unit.unit_type;
    const badgeStyle = UNIT_BADGE_STYLES[unit.unit_type] || 'bg-slate-100 text-slate-800 border border-slate-300';
    const catStyle = CATEGORY_BADGE_STYLES[categoryId] || CATEGORY_BADGE_STYLES.administrative;

    const CollapseChevron = isRtl ? ChevronLeft : ChevronRight;

    return (
      <li key={unit.id} className="relative ps-7 pt-2.5 sm:ps-8">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute start-3 top-0 w-0 border-s-2 ${connectorColorClass} ${
            isLast ? 'h-8' : 'bottom-0'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute start-3 top-8 w-4 border-b-2 sm:w-5 ${connectorColorClass}`}
        />

        <div
          className={`group rounded-xl border bg-white px-3 py-2.5 shadow-xs transition-all hover:border-[#C8A24A] hover:shadow-sm ${
            isExpanded ? 'border-[#C8A24A]/80 ring-1 ring-[#C8A24A]/20' : 'border-slate-200'
          } ${
            unit.unit_type === 'deputy_ministry'
              ? 'bg-gradient-to-r from-white to-slate-50/80'
              : unit.unit_type === 'general_directorate'
              ? 'bg-gradient-to-r from-white to-emerald-50/40'
              : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Clickable Folder Header Area */}
            <button
              type="button"
              onClick={() => toggleFolder(unit.id)}
              aria-expanded={isExpanded}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-start cursor-pointer"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100/80 text-slate-700 transition group-hover:bg-[#C8A24A]/20">
                {isExpanded ? <ChevronDown size={16} /> : <CollapseChevron size={16} />}
              </span>

              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                  unit.unit_type === 'deputy_ministry'
                    ? 'bg-[#0B3A70]/10 text-[#0B3A70]'
                    : unit.unit_type === 'general_directorate'
                    ? 'bg-emerald-100 text-emerald-700'
                    : unit.unit_type === 'amrit'
                    ? 'bg-amber-100 text-amber-700'
                    : unit.unit_type === 'management'
                    ? 'bg-violet-100 text-violet-700'
                    : unit.unit_type === 'committee'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-[#C8A24A]/15 text-[#9A6B16]'
                }`}
              >
                {isExpanded ? <FolderOpen size={19} /> : <Folder size={19} />}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                    {getUnitLabel(unit, lang)}
                  </span>
                  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}>
                    {levelLabel}
                  </span>
                  {gradeBadge && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#C8A24A]/60 bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#8C6214]">
                      <Award size={10} />
                      {gradeBadge}
                    </span>
                  )}
                  {categoryObj && (
                    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${catStyle}`}>
                      {isEnglish ? categoryObj.en : isDari ? categoryObj.dr : categoryObj.ps}
                    </span>
                  )}
                  {isBypass && (
                    <span className="inline-flex items-center gap-0.5 rounded-md border border-rose-300 bg-rose-50 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-800">
                      <KeyRound size={9} />
                      <span>{tr('مستقیم راپور', 'گزارش مستقیم', 'Direct Bypass')}</span>
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    <Layers size={11} className="text-[#B8892E]" />
                    {formatCountsLabel(unit)}
                  </span>
                  <span className="text-[10px] font-bold text-[#0B3A70]/70">
                    {isExpanded
                      ? tr('خلاص', 'باز', 'Open')
                      : tr('کلک وکړئ', 'کلیک کنید', 'Click to open')}
                  </span>
                </div>
              </div>
            </button>

            {/* Right / End Actions: Seat +/- | + Add | ⇄ Move | Edit | Delete (Root Super Admin ONLY) */}
            {canEditStructure && (
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                {/* Quick +۱ / -۱ Seat Count Control */}
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50 text-[10px] font-extrabold">
                  <button
                    type="button"
                    title={tr('د بست شمېر کمول (-۱)', 'کاهش تعداد بست (-۱)', 'Decrease seat count')}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAdjustSeatCount(unit, -1);
                    }}
                    className="px-1.5 py-1 text-slate-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Minus size={11} />
                  </button>
                  <span className="border-x border-slate-200 bg-white px-2 py-1 font-mono text-[#0B3A70]">
                    {seatCount} {tr('بست', 'بست', 'Seats')}
                  </span>
                  <button
                    type="button"
                    title={tr('د بست شمېر زیاتول (+۱)', 'افزایش تعداد بست (+۱)', 'Increase seat count')}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAdjustSeatCount(unit, 1);
                    }}
                    className="px-1.5 py-1 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Plus size={11} />
                  </button>
                </div>

                <button
                  type="button"
                  title={tr('فرعي څانګه یا بست اضافه کول', 'اضافه کردن زیربخش یا بست', 'Add sub-unit or post')}
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddModal(unit, 'subfolder');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-extrabold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Plus size={13} />
                  <span className="hidden sm:inline">{tr('اضافه کول', 'اضافه کردن', 'Add')}</span>
                </button>

                <button
                  type="button"
                  title={tr('بل ځای ته انتقال', 'انتقال واحد به پوشه دیگر', 'Move unit')}
                  onClick={(e) => {
                    e.stopPropagation();
                    openMoveModal(unit);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1.5 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-100"
                >
                  <ArrowLeftRight size={13} />
                  <span className="hidden md:inline">{tr('انتقال', 'انتقال', 'Move')}</span>
                </button>

                <button
                  type="button"
                  aria-label="Edit unit"
                  title={tr('تعدیل', 'ویرایش', 'Edit')}
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(unit);
                  }}
                  className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-800 transition hover:bg-sky-100"
                >
                  <Edit3 size={14} />
                </button>

                <button
                  type="button"
                  aria-label="Delete unit"
                  title={tr('حذف', 'حذف', 'Delete')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTargetUnit(unit);
                  }}
                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 transition hover:bg-red-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Assigned Staff / Positions inside this open folder */}
          {isExpanded && directStaff.length > 0 && (
            <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-2">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-extrabold text-slate-600">
                <Users size={12} className="text-[#0B3A70]" />
                <span>
                  {tr(
                    `په دې فولډر کې ثبت شوي کارکوونکي / بستونه (${directStaff.length})`,
                    `کارمندان / بست‌های ثبت‌شده در این پوشه (${directStaff.length})`,
                    `Assigned Staff / Incumbents (${directStaff.length})`
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {directStaff.map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-2xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{isEnglish ? person.full_name_en || person.full_name || person.email : person.full_name || person.email}</span>
                    {person.father_name && (
                      <span className="text-[10px] font-semibold text-slate-500">
                        ({tr('د پلار نوم:', 'ولد:', 'S/O')} {person.father_name})
                      </span>
                    )}
                    {(person.position_title || person.job_title) && (
                      <span className="text-[10px] font-normal text-[#0B3A70]">
                        — {person.position_title || person.job_title}
                      </span>
                    )}
                    {person.phone_number && (
                      <span dir="ltr" className="font-mono text-[10px] text-emerald-700">
                        {person.phone_number}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Open Folder Drill-Down Contents */}
        {isExpanded && (
          <ul className="mt-1">
            {visibleChildren.map((child, idx) =>
              renderFolderNode(
                child,
                depth + 1,
                canEditStructure ? false : idx === visibleChildren.length - 1,
                connectorColorClass
              )
            )}

            {/* Inside-Folder Manual Add Action Row (Root Super Admin Only) */}
            {canEditStructure && (
              <li className="relative ps-7 pt-2.5 sm:ps-8">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute start-3 top-0 h-6 w-0 border-s-2 ${connectorColorClass}`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute start-3 top-6 w-4 border-b-2 sm:w-5 ${connectorColorClass}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#C8A24A] bg-[#FFFDF7] px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAddModal(unit, 'subfolder')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3A70] px-3 py-1.5 text-[11px] font-extrabold text-[#F4D77A] shadow-2xs transition hover:bg-[#134E8E]"
                    >
                      <Plus size={13} />
                      <span>
                        {tr(
                          'دلته فرعي څانګه یا بست اضافه کړئ',
                          'اینجا زیربخش یا بست اضافه کنید',
                          'Add Sub-Unit / Post Here'
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openAddModal(unit, 'post')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3 py-1.5 text-[11px] font-extrabold text-violet-900 transition hover:bg-violet-100"
                    >
                      <Briefcase size={13} />
                      <span>
                        {tr(
                          '+ بست ۵ / ۶ / ۷ / ۸ اضافه کول',
                          '+ افزودن بست ۵ / ۶ / ۷ / ۸',
                          '+ Add Grade 5–8 Post'
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openStaffRegistrationHere(unit)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-900 transition hover:bg-emerald-100"
                    >
                      <UserPlus size={13} />
                      <span>
                        {tr(
                          '+ دلته مامور ثبت کړئ',
                          '+ ثبت کارمند در این بخش',
                          '+ Register Staff Here'
                        )}
                      </span>
                    </button>
                  </div>
                </div>
              </li>
            )}
          </ul>
        )}
      </li>
    );
  };

  const totalStaffAssigned = Array.from(staffByUnitId.values()).reduce((sum, list) => sum + list.length, 0);
  const totalMinistrySeats = useMemo(() => {
    if (ministryRoot) {
      return metricsByUnitId.get(ministryRoot.id)?.totalSeats || units.length;
    }
    return units.reduce((acc, u) => acc + extractSeatCount(u, unitMetaMap[u.id]), 0);
  }, [ministryRoot, metricsByUnitId, units, unitMetaMap]);

  const CollapseChevron = isRtl ? ChevronLeft : ChevronRight;

  // Compute valid move destinations for Move Modal
  const moveAllowedParents = PARENT_TYPES_BY_UNIT_TYPE[moveUnitType] || [];
  const moveParentOptions = unitOptions.filter(
    (candidate) =>
      moveTargetUnit &&
      candidate.id !== moveTargetUnit.id &&
      !isUnitDescendant(units, candidate.id, moveTargetUnit.id) &&
      moveAllowedParents.includes(candidate.unit_type)
  );
  const moveDestPreviewPath = moveParentId ? getUnitPath(units, moveParentId, lang) : [];

  // Preview automated permissions & routing chain for selected grade + department in Staff Tab
  const staffTargetUnit = units.find((u) => u.id === staffForm.departmentId) || ministryRoot;
  const staffPermissionsPreview = useMemo(
    () => getPermissionsByGrade(staffForm.grade, lang, false),
    [staffForm.grade, lang]
  );
  const staffRoutingPreview = useMemo(
    () => buildUpwardMinutingChain(units, { bast_grade: staffForm.grade }, staffTargetUnit, lang, unitMetaMap),
    [units, staffForm.grade, staffTargetUnit, lang, unitMetaMap]
  );

  return (
    <section dir={isRtl ? 'rtl' : 'ltr'} className="space-y-4 rounded-2xl border border-[#C8A24A]/50 bg-[#FAF8F2] p-4 shadow-sm sm:p-6">
      {/* Top Executive Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#C8A24A]/30 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B3A70] text-[#F4D77A] shadow-sm">
            <FolderTree size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-[#0B3A70] sm:text-lg">
                {tr(
                  'د ۱۴۰۵ کال تشکیلاتي جوړښت، بستونه او کارمندان (Folder Explorer)',
                  'تشکیلات سال ۱۴۰۵، بست‌ها و کارمندان وزارت شهرسازی و مسکن',
                  '1405 Ministry Organogram, Staffing Roster & Permissions'
                )}
              </h2>
              {canEditStructure ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 border border-emerald-300">
                  <ShieldCheck size={11} />
                  <span>{tr('د اصلي سوپر ادمین بشپړ واک', 'صلاحیت کامل سوپر ادمین اصلی', 'Root Super Admin Authority')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-900 border border-amber-300">
                  <Eye size={11} />
                  <span>{tr('یوازې د لیدلو حالت (Read-Only)', 'فقط مشاهده (Read-Only)', 'Read-Only View')}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {canEditStructure
                ? tr(
                    'د ملکي خدمتونو رتبو له مخې منظم (مافوق رتبه ➔ بست ۱ ➔ بورد ➔ بست ۲ ➔ بست ۳–۸). پر هر فولډر کلک وکړئ یا د بستونو جدول او کارمندانو ثبت وکاروئ.',
                    'مرتب‌شده بر اساس رتبه خدمات ملکی (مافوق رتبه ➔ بست ۱ ➔ بورد ➔ بست ۲ ➔ بست ۳–۸). برای باز کردن روی هر پوشه کلیک کنید.',
                    'Sorted by civil service grade priority (Above-Grade → Grade 1 → Board → Grade 2 → Grades 3–8).'
                  )
                : tr(
                    'تاسو کولی شئ بشپړ تشکیلاتي جوړښت او د بستونو لړلیک وګورئ؛ تشکیلاتي تعدیل یوازې د اصلي سوپر ادمین په واک کې دی.',
                    'شما می‌توانید ساختار کامل تشکیلاتی و جدول بست‌ها را مشاهده کنید؛ ویرایش ساختار فقط در صلاحیت سوپر ادمین اصلی است.',
                    'You have read-only visibility into the official 1405 ministry structure and staffing roster.'
                  )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEditStructure && (
            <button
              type="button"
              disabled={syncingOrganogram || loading}
              onClick={handleReset1405Organogram}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-gradient-to-r from-[#0B3A70] to-[#134E8E] px-3.5 py-2 text-xs font-extrabold text-[#F4D77A] shadow-xs transition hover:brightness-110 disabled:opacity-60"
            >
              <RotateCcw size={14} className={syncingOrganogram ? 'animate-spin' : ''} />
              <span>
                {syncingOrganogram
                  ? tr('تازه کیږي...', 'در حال بازنشانی...', 'Resetting...')
                  : tr('د ۱۴۰۵ بشپړ تشکیل تازه کول', 'بازنشانی به تشکیل مکمل ۱۴۰۵', 'Reset to Complete 1405 Structure')}
              </span>
            </button>
          )}

          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            <button
              type="button"
              onClick={() => setView('tree')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === 'tree' ? 'bg-[#0B3A70] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FolderTree size={14} />
              <span>{tr('فولډر ونه / Explorer', 'پوشه‌بندی / درخت', 'Folder Explorer')}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === 'list' ? 'bg-[#0B3A70] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <List size={14} />
              <span>{tr('جدول / د بستونو لست', 'جدول / لیست بست‌ها', 'Position Roster Table')}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('staff')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                view === 'staff' ? 'bg-[#0B3A70] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <UserCheck size={14} />
              <span>{tr('کارمندان، رتبې او صلاحیتونه', 'کارمندان، رتبه‌ها و صلاحیت‌ها', 'Staff, Grades & Permissions')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Read-Only Governance Notice for non-Root Users */}
      {!canEditStructure && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
          <Lock size={15} className="shrink-0 text-amber-700" />
          <span>
            {tr(
              'د امنیت او اداري نظم لپاره، تشکیلاتي بدلونونه (اضافه، انتقال، تعدیل، حذف او بستونو زیاتول/کمول) یوازې د اصلي سوپر ادمین ایمیلونو ته محدود دي.',
              'برای حفظ نظم اداری، تغییرات تشکیلاتی (افزودن، انتقال، ویرایش، حذف و تنظیم بست‌ها) تنها در صلاحیت سوپر ادمین اصلی است.',
              'Structural edits, additions, moves, seat adjustments, and deletions are restricted exclusively to Root Super Admins.'
            )}
          </span>
        </div>
      )}

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
          <div className="text-[11px] font-bold text-slate-500">{tr('ټول واحدونه', 'کل واحدها', 'Total Units')}</div>
          <div className="mt-0.5 text-lg font-black text-[#0B3A70]">{units.length}</div>
        </div>
        <div className="rounded-xl border border-[#0B3A70]/25 bg-white px-3 py-2.5">
          <div className="text-[11px] font-bold text-[#0B3A70]">{tr('معینیتونه (الف)', 'معینیت‌ها (الف)', 'Group A Deputies')}</div>
          <div className="mt-0.5 text-lg font-black text-[#0B3A70]">{masterGroups.group_a_deputies.length}</div>
        </div>
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 px-3 py-2.5">
          <div className="text-[11px] font-bold text-emerald-800">{tr('عمومي ریاستونه (ب)', 'ریاست عمومی (ب)', 'Group B Gen. Dir.')}</div>
          <div className="mt-0.5 text-lg font-black text-emerald-900">{masterGroups.group_b_general_directorates.length}</div>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50/60 px-3 py-2.5">
          <div className="text-[11px] font-bold text-amber-900">{tr('بورد او مستقل (ج)', 'بورد و مستقل (ج)', 'Group C Indep.')}</div>
          <div className="mt-0.5 text-lg font-black text-amber-950">{masterGroups.group_c_boards_and_directorates.length}</div>
        </div>
        <div className="rounded-xl border border-violet-300 bg-violet-50/60 px-3 py-2.5">
          <div className="text-[11px] font-bold text-violet-900">{tr('مجموعي بستونه', 'مجموع بست‌ها', 'Total Seats')}</div>
          <div className="mt-0.5 text-lg font-black text-violet-950">{totalMinistrySeats}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
          <div className="text-[11px] font-bold text-slate-500">{tr('ثبت شوي مامورین', 'کارمندان ثبت‌شده', 'Registered Staff')}</div>
          <div className="mt-0.5 text-lg font-black text-emerald-700">{totalStaffAssigned}</div>
        </div>
      </div>

      {/* Feedback Banner */}
      {(error || notice) && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold ${
            error ? 'border-red-300 bg-red-50 text-red-800' : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span>{error || notice}</span>
          <button
            type="button"
            onClick={() => {
              setError('');
              setNotice('');
            }}
            className="rounded-md p-1 hover:bg-black/5"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Search, Sort & Expand/Collapse Toolbar */}
      {view !== 'staff' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                'لټون د بست نوم، ریاست، رتبه یا کارکوونکي پر بنسټ...',
                'جستجو بر اساس نام بست، ریاست، رتبه یا کارمند...',
                'Search by Bast name, Directorate, Grade, or Staff...'
              )}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pe-8 ps-9 text-xs font-semibold text-slate-900 outline-none focus:border-[#C8A24A] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Multi-Mode Sort Selector */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700">
              <ArrowDownUp size={13} className="text-[#0B3A70]" />
              <span>{tr('ترتیب:', 'ترتیب:', 'Sort:')}</span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value)}
                className="bg-transparent font-extrabold text-[#0B3A70] outline-none cursor-pointer"
              >
                <option value="rank">{tr('د بست لومړیتوب', 'اولویت بست', 'Grade Priority')}</option>
                <option value="alpha">{tr('الفبا', 'الفبا', 'Alphabetical')}</option>
                <option value="position">{tr('څانګه / موقف', 'بخش / سطح واحد', 'Branch / Level')}</option>
              </select>
            </div>

            {view === 'tree' && (
              <>
                <button
                  type="button"
                  onClick={expandAll}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  {tr('ټول خلاصول', 'باز کردن همه', 'Expand All')}
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  {tr('بند حالت', 'بستن شاخه‌ها', 'Collapse All')}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => loadUnits()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>{tr('تازه کول', 'تازه‌سازی', 'Refresh')}</span>
            </button>

            {canEditStructure && (
              <button
                type="button"
                onClick={() => openAddModal(ministryRoot, 'subfolder', 'directorate')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3A70] px-3.5 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#124987]"
              >
                <FolderPlus size={14} />
                <span>{tr('+ نوی واحد', '+ افزودن واحد', '+ New Folder')}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 1 & 2 CANVAS ==================== */}
      {view !== 'staff' && (
        <div className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-slate-50/90 p-3 sm:p-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-8 text-xs font-bold text-slate-500">
              <RefreshCw size={16} className="animate-spin text-[#0B3A70]" />
              <span>{tr('تشکیلاتي فولډرونه لوډ کیږي...', 'در حال بارگذاری پوشه‌های تشکیلاتی...', 'Loading organizational folders...')}</span>
            </div>
          ) : units.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#C8A24A] bg-white p-8 text-center">
              <FolderTree size={32} className="text-[#C8A24A]" />
              <p className="text-xs font-bold text-slate-700">
                {tr(
                  'تشکیلاتي واحدونه لا نه دي همغږي شوي. د بشپړ ۱۴۰۵ تشکیل تڼۍ کېکاږئ.',
                  'واحدهای تشکیلاتی هنوز بارگذاری نشده‌اند. دکمه بازنشانی به تشکیل مکمل ۱۴۰۵ را بزنید.',
                  'No organizational folders found yet. Click Reset to Complete 1405 Structure.'
                )}
              </p>
              {canEditStructure && (
                <button
                  type="button"
                  onClick={handleReset1405Organogram}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3A70] px-4 py-2 text-xs font-extrabold text-[#F4D77A]"
                >
                  <Sparkles size={14} />
                  <span>{tr('بشپړ ۱۴۰۵ تشکیل همغږی کول', 'بازنشانی به تشکیل مکمل ۱۴۰۵', 'Reset to Complete 1405 Structure')}</span>
                </button>
              )}
            </div>
          ) : view === 'tree' ? (
            <div className="space-y-3">
              {/* TOP ROOT: Office of the Minister (مقام محترم وزارت — بست خارج رتبه) */}
              <div className="rounded-2xl border-2 border-[#C8A24A] bg-gradient-to-r from-[#0B3A70] via-[#0F4480] to-[#0B3A70] p-4 text-white shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C8A24A]/60 bg-white/10 text-[#F4D77A]">
                      <Building2 size={22} />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black tracking-wide text-white sm:text-base">
                          {ministryRoot
                            ? getUnitLabel(ministryRoot, lang)
                            : tr(
                                'د کور او ښار جوړولو وزارت (مقام محترم وزارت — خارج رتبه بست)',
                                'وزارت شهرسازی و مسکن (مقام محترم وزارت — بست خارج رتبه)',
                                'Ministry of Urban Development and Housing (Office of the Minister — Outside-Grade)'
                              )}
                        </h3>
                        <span className="rounded-md border border-[#C8A24A]/80 bg-[#C8A24A]/20 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#F4D77A]">
                          MUDH-TOP
                        </span>
                        <span className="rounded-md border border-white/25 bg-white/10 px-2 py-0.5 text-[10px] font-extrabold text-white">
                          {tr('خارج رتبه بست', 'بست خارج رتبه', 'Outside-Grade Root')}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-200">
                        <span>
                          {tr(
                            `۱۸ مستقیمې څانګې (۴ ګروپونه الف–د) | ${units.length} واحدونه | ${totalMinistrySeats} مجموعي بستونه | ${totalStaffAssigned} ثبت شوي مامورین`,
                            `۱۸ واحد مستقیم (۴ گروپ الف تا د) | ${units.length} واحد | ${totalMinistrySeats} مجموع بست | ${totalStaffAssigned} کارمند ثبت‌شده`,
                            `18 Direct Branches (Groups A–D) | ${units.length} units | ${totalMinistrySeats} total seats | ${totalStaffAssigned} assigned staff`
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {canEditStructure && (
                    <button
                      type="button"
                      onClick={() => openAddModal(ministryRoot, 'subfolder', 'directorate')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-[#C8A24A] px-3.5 py-2 text-xs font-extrabold text-[#0B3A70] shadow-xs transition hover:bg-[#e0ba5e]"
                    >
                      <Plus size={14} />
                      <span>{tr('+ دلته فرعي څانګه یا بست اضافه کړئ', '+ اینجا زیربخش یا بست اضافه کنید', '+ Add Direct Branch / Post')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 4 COLLAPSIBLE GRADE-GROUPED MASTER FOLDERS DIRECTLY UNDER MINISTER */}
              <ul className="space-y-3">
                {MASTER_FOLDERS.map((folder, folderIndex) => {
                  const directItems = masterGroups[folder.id] || [];
                  const visibleItems = matchingUnitIds
                    ? directItems.filter((u) => matchingUnitIds.has(u.id))
                    : directItems;

                  if (matchingUnitIds && visibleItems.length === 0) return null;

                  const isMasterOpen = Boolean(normalizedSearch ? true : masterExpanded[folder.id]);
                  const isLastMaster = folderIndex === MASTER_FOLDERS.length - 1;

                  const subtreeTotals = directItems.reduce(
                    (acc, branch) => {
                      const m = metricsByUnitId.get(branch.id) || { totalSubUnits: 0, totalStaff: 0, totalSeats: 1 };
                      acc.branches += 1;
                      acc.subUnits += m.totalSubUnits;
                      acc.staff += m.totalStaff;
                      acc.seats += m.totalSeats;
                      return acc;
                    },
                    { branches: 0, subUnits: 0, staff: 0, seats: 0 }
                  );

                  return (
                    <li key={folder.id} className="relative ps-7 pt-1 sm:ps-8">
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute start-3 top-0 w-0 border-s-2 border-[#C8A24A] ${
                          isLastMaster ? 'h-8' : 'bottom-0'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute start-3 top-8 w-4 border-b-2 border-[#C8A24A] sm:w-5"
                      />

                      <div className={`overflow-hidden rounded-2xl border-2 shadow-xs ${folder.cardClass}`}>
                        <div className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 ${folder.headerClass}`}>
                          <button
                            type="button"
                            onClick={() =>
                              setMasterExpanded((prev) => ({ ...prev, [folder.id]: !prev[folder.id] }))
                            }
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-start cursor-pointer"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/80 text-slate-700 shadow-2xs">
                              {isMasterOpen ? <ChevronDown size={17} /> : <CollapseChevron size={17} />}
                            </span>

                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs ${folder.iconColor}`}>
                              {isMasterOpen ? <FolderOpen size={20} /> : <Folder size={20} />}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-black text-slate-900 sm:text-sm">
                                  {tr(folder.ps, folder.dr, folder.en)}
                                </span>
                                <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${folder.badgeClass}`}>
                                  {subtreeTotals.branches} {tr('مستقیمې څانګې', 'واحد مستقیم', 'Direct Units')}
                                </span>
                                <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${folder.subBadgeClass}`}>
                                  {subtreeTotals.subUnits} {tr('ماتحت څانګې', 'زیربخش', 'sub-units')} |{' '}
                                  {subtreeTotals.seats} {tr('بستونه', 'بست', 'seats')} |{' '}
                                  {subtreeTotals.staff} {tr('ثبت', 'ثبت‌شده', 'staff')}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                                {tr(folder.desc_ps, folder.desc_dr, folder.desc_en)}
                              </p>
                            </div>
                          </button>

                          {canEditStructure && (
                            <button
                              type="button"
                              onClick={() => openAddModal(ministryRoot, 'subfolder', folder.defaultUnitType)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-extrabold text-slate-800 shadow-2xs transition hover:border-[#C8A24A] hover:bg-slate-50"
                            >
                              <Plus size={13} />
                              <span>{tr('دلته اضافه کړئ', 'افزودن در این بخش', 'Add Here')}</span>
                            </button>
                          )}
                        </div>

                        {isMasterOpen && (
                          <div className="bg-slate-50/50 px-3 pb-3 pt-1 sm:px-4">
                            {visibleItems.length === 0 ? (
                              <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs font-semibold text-slate-500">
                                {tr(
                                  'په دې ګروپ کې اوس مهال واحد نشته.',
                                  'در این گروپ فعلاً واحدی ثبت نشده است.',
                                  'No units found in this group.'
                                )}
                              </div>
                            ) : (
                              <ul>
                                {visibleItems.map((branch, idx) =>
                                  renderFolderNode(
                                    branch,
                                    1,
                                    idx === visibleItems.length - 1,
                                    folder.connectorClass
                                  )
                                )}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            /* ==================== TAB 2: POSITION ROSTER TABLE ==================== */
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full min-w-[1100px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                    <th className="p-2.5 text-center w-12">#</th>
                    <th className="p-2.5 text-start">{tr('واحد / بست عنوان', 'عنوان واحد / بست', 'Unit / Bast Title')}</th>
                    <th className="p-2.5 text-start">{tr('رتبه او کټګوري', 'رتبه و کتگوری', 'Grade & Category')}</th>
                    <th className="p-2.5 text-center">{tr('بست شمېر', 'تعداد بست', 'Seats')}</th>
                    <th className="p-2.5 text-start">{tr('بشپړ تشکیلاتي مسیر', 'مسیر کامل تشکیلاتی', 'Lineage Path')}</th>
                    <th className="p-2.5 text-start">{tr('د کارکوونکي نوم', 'نام متصدی / کارمند', 'Incumbent Name')}</th>
                    <th className="p-2.5 text-start">{tr('د پلار نوم', 'نام پدر', 'Father’s Name')}</th>
                    <th className="p-2.5 text-start">{tr('موبایل (+93...)', 'شماره تماس', 'Mobile')}</th>
                    <th className="p-2.5 text-start">{tr('ایمیل', 'ایمیل', 'Email')}</th>
                    {canEditStructure && <th className="p-2.5 text-center">{tr('عملیات', 'عملیات', 'Actions')}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedRosterUnits.map((unit, idx) => {
                    const metaOverride = unitMetaMap[unit.id];
                    const gradeBadge = extractGradeBadge(unit, lang, metaOverride);
                    const catId = inferCategory(unit, metaOverride);
                    const catObj = POSITION_CATEGORIES.find((c) => c.id === catId);
                    const seatCount = extractSeatCount(unit, metaOverride);
                    const entry = rosterMap[unit.id] || {};
                    const profileIncumbent = (staffByUnitId.get(unit.id) || []).find((p) => p.source === 'profile');

                    const incumbentName = entry.full_name ?? profileIncumbent?.full_name ?? '';
                    const incumbentFather = entry.father_name ?? '';
                    const incumbentPhone = entry.phone_number ?? profileIncumbent?.phone_number ?? '';
                    const incumbentEmail = entry.email ?? profileIncumbent?.email ?? '';

                    return (
                      <tr key={unit.id} className="hover:bg-slate-50/80">
                        <td className="p-2 text-center font-mono font-bold text-slate-500">{idx + 1}</td>
                        <td className="p-2 font-extrabold text-slate-900">
                          <div>{getUnitLabel(unit, lang)}</div>
                          <div className="text-[10px] font-mono text-slate-400">{unit.unit_type}</div>
                        </td>
                        <td className="p-2">
                          <div className="flex flex-wrap gap-1">
                            {gradeBadge && (
                              <span className="inline-block rounded-md border border-[#C8A24A]/60 bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#8C6214]">
                                {gradeBadge}
                              </span>
                            )}
                            {catObj && (
                              <span className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold ${CATEGORY_BADGE_STYLES[catId]}`}>
                                {isEnglish ? catObj.en : isDari ? catObj.dr : catObj.ps}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-2 text-center">
                          {canEditStructure ? (
                            <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50 text-[10px] font-extrabold">
                              <button
                                type="button"
                                onClick={() => handleAdjustSeatCount(unit, -1)}
                                className="px-1.5 py-1 hover:bg-red-50 hover:text-red-700"
                              >
                                <Minus size={11} />
                              </button>
                              <span className="border-x border-slate-200 bg-white px-2 py-1 font-mono text-[#0B3A70]">
                                {seatCount}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAdjustSeatCount(unit, 1)}
                                className="px-1.5 py-1 hover:bg-emerald-50 hover:text-emerald-700"
                              >
                                <Plus size={11} />
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono font-extrabold text-[#0B3A70]">{seatCount}</span>
                          )}
                        </td>
                        <td className="p-2 text-[11px] text-slate-600 max-w-[230px]">
                          {getUnitPath(units, unit.id, lang).join(' ➔ ')}
                        </td>
                        <td className="p-2">
                          {canEditStructure ? (
                            <input
                              type="text"
                              value={incumbentName}
                              onChange={(e) => handleInlineRosterChange(unit, 'full_name', e.target.value)}
                              onBlur={() => handleSyncRosterRowToProfile(unit)}
                              placeholder={tr('بشپړ نوم...', 'نام کامل...', 'Full Name...')}
                              className="w-36 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-900 outline-none focus:border-[#0B3A70] focus:bg-white"
                            />
                          ) : (
                            <span className="font-bold text-slate-800">{incumbentName || '—'}</span>
                          )}
                        </td>
                        <td className="p-2">
                          {canEditStructure ? (
                            <input
                              type="text"
                              value={incumbentFather}
                              onChange={(e) => handleInlineRosterChange(unit, 'father_name', e.target.value)}
                              placeholder={tr('د پلار نوم...', 'ولد...', 'Father name...')}
                              className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800 outline-none focus:border-[#0B3A70] focus:bg-white"
                            />
                          ) : (
                            <span>{incumbentFather || '—'}</span>
                          )}
                        </td>
                        <td className="p-2">
                          {canEditStructure ? (
                            <input
                              type="tel"
                              dir="ltr"
                              value={incumbentPhone}
                              onChange={(e) => handleInlineRosterChange(unit, 'phone_number', e.target.value)}
                              onBlur={() => handleSyncRosterRowToProfile(unit)}
                              placeholder="+937..."
                              className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-bold text-slate-900 outline-none focus:border-[#0B3A70] focus:bg-white"
                            />
                          ) : (
                            <span dir="ltr" className="font-mono">{incumbentPhone || '—'}</span>
                          )}
                        </td>
                        <td className="p-2">
                          {canEditStructure ? (
                            <input
                              type="email"
                              dir="ltr"
                              value={incumbentEmail}
                              onChange={(e) => handleInlineRosterChange(unit, 'email', e.target.value)}
                              placeholder="name@mudh.gov.af"
                              className="w-36 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-sky-900 outline-none focus:border-[#0B3A70] focus:bg-white"
                            />
                          ) : (
                            <span dir="ltr" className="font-mono text-sky-900">{incumbentEmail || '—'}</span>
                          )}
                        </td>
                        {canEditStructure && (
                          <td className="p-2">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openAddModal(unit, 'subfolder')}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-800 hover:bg-emerald-100"
                                title={tr('اضافه', 'افزودن', 'Add')}
                              >
                                <Plus size={13} />
                              </button>
                              {unit.unit_type !== 'ministry' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openMoveModal(unit)}
                                    className="rounded-lg border border-amber-300 bg-amber-50 p-1.5 text-amber-900 hover:bg-amber-100"
                                    title={tr('انتقال', 'انتقال', 'Move')}
                                  >
                                    <ArrowLeftRight size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(unit)}
                                    className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-800 hover:bg-sky-100"
                                    title={tr('تعدیل', 'ویرایش', 'Edit')}
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTargetUnit(unit)}
                                    className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                                    title={tr('حذف', 'حذف', 'Delete')}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: STAFF, GRADES & AUTOMATED PERMISSIONS ==================== */}
      {view === 'staff' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          {/* Left: Bi-Directional Staff Registration Form */}
          <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
                <UserPlus size={18} className="text-[#B8892E]" />
                <span>
                  {tr(
                    'د کارکوونکي دوه‌طرفه ثبتول (له پاس نه لاندې / له لاندې نه پاس)',
                    'ثبت دوطرفه کارمند و متصدی بست (بالا به پایین / پایین به بالا)',
                    'Bi-Directional Staff Registration (Top-Down & Bottom-Up)'
                  )}
                </span>
              </div>
            </div>

            {!canEditStructure ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
                {tr(
                  'یوازې اصلي سوپر ادمین کولی شي نوي کارکوونکي ثبت یا په تشکیلاتي څانګو پورې ونښلوي.',
                  'تنها سوپر ادمین اصلی می‌تواند کارمند جدید ثبت یا به بخش‌ها متصل کند.',
                  'Only Root Super Admins can register or reassign employees in the ministry hierarchy.'
                )}
              </div>
            ) : (
              <form onSubmit={handleRegisterStaffSubmit} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="font-bold text-slate-700">
                    {tr('بشپړ نوم *', 'نام کامل *', 'Full Name *')}
                    <input
                      type="text"
                      required
                      value={staffForm.fullName}
                      onChange={(e) => setStaffForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder={tr('مثلاً: انجنیر احمد شاه', 'مثلاً: انجنیر احمد شاه', 'e.g. Eng. Ahmad Shah')}
                      className="input-box mt-1 w-full"
                    />
                  </label>
                  <label className="font-bold text-slate-700">
                    {tr('د پلار نوم (اختیاري)', 'نام پدر (اختیاری)', 'Father’s Name (Optional)')}
                    <input
                      type="text"
                      value={staffForm.fatherName}
                      onChange={(e) => setStaffForm((p) => ({ ...p, fatherName: e.target.value }))}
                      placeholder={tr('مثلاً: محمد ظاهر', 'مثلاً: محمد ظاهر', 'e.g. Mohammad Zaher')}
                      className="input-box mt-1 w-full"
                    />
                  </label>
                </div>

                {/* Clutter-Free Single-Language Bast Title Input */}
                <div className="rounded-xl border border-slate-200 bg-[#FAF8F2] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-extrabold text-[#0B3A70]">
                      {isEnglish
                        ? 'Bast Title (English)'
                        : isDari
                        ? 'عنوان بست (دری)'
                        : 'د بست عنوان (پښتو)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowStaffTranslationOverrides((v) => !v)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-[#0B3A70]"
                    >
                      <Languages size={12} />
                      <span>{tr('د ژباړې تنظیمات (اختیاري)', 'تنظیمات ترجمه (اختیاری)', 'Translation Settings (Optional)')}</span>
                      <ChevronDown size={12} className={`transition-transform ${showStaffTranslationOverrides ? 'rotate-180' : ''}`} />
                    </button>
                  </div>

                  {isEnglish ? (
                    <input
                      dir="ltr"
                      value={staffForm.bastTitleEn}
                      onChange={(e) => handleStaffBastTitleChange('en', e.target.value)}
                      placeholder="e.g. Senior Structural Engineer..."
                      className="input-box w-full bg-white"
                    />
                  ) : isDari ? (
                    <input
                      value={staffForm.bastTitleDr}
                      onChange={(e) => handleStaffBastTitleChange('dr', e.target.value)}
                      placeholder="مثلاً: انجنیر دیزاین ساختمان..."
                      className="input-box w-full bg-white"
                    />
                  ) : (
                    <input
                      value={staffForm.bastTitlePs}
                      onChange={(e) => handleStaffBastTitleChange('ps', e.target.value)}
                      placeholder="مثلاً: د ودانۍ ډیزاین انجنیر..."
                      className="input-box w-full bg-white"
                    />
                  )}

                  {showStaffTranslationOverrides && (
                    <div className="grid grid-cols-1 gap-2 pt-1.5 border-t border-slate-200/80 sm:grid-cols-2">
                      {!isDari && (
                        <input
                          value={staffForm.bastTitleDr}
                          onChange={(e) => handleStaffBastTitleChange('dr', e.target.value)}
                          placeholder="عنوان دری (اختیاری)..."
                          className="input-box w-full bg-white text-[11px]"
                        />
                      )}
                      {(!isEnglish && !isDari) ? null : isDari && (
                        <input
                          value={staffForm.bastTitlePs}
                          onChange={(e) => handleStaffBastTitleChange('ps', e.target.value)}
                          placeholder="د بست پښتو عنوان (اختیاري)..."
                          className="input-box w-full bg-white text-[11px]"
                        />
                      )}
                      {isEnglish && (
                        <input
                          value={staffForm.bastTitlePs}
                          onChange={(e) => handleStaffBastTitleChange('ps', e.target.value)}
                          placeholder="Pashto Bast Title (Optional)..."
                          className="input-box w-full bg-white text-[11px]"
                        />
                      )}
                      {!isEnglish && (
                        <input
                          dir="ltr"
                          value={staffForm.bastTitleEn}
                          onChange={(e) => handleStaffBastTitleChange('en', e.target.value)}
                          placeholder="English Bast Title (Optional)..."
                          className="input-box w-full bg-white text-[11px]"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="font-bold text-slate-700">
                    {tr('د بست رتبه (بست ۱ – ۸)', 'درجه بست (بست ۱ – ۸)', 'Civil Service Grade (1–8)')}
                    <select
                      value={staffForm.grade}
                      onChange={(e) => setStaffForm((p) => ({ ...p, grade: e.target.value }))}
                      className="input-box mt-1 w-full font-bold"
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {isEnglish ? g.en : isDari ? g.dr : g.ps}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="font-bold text-slate-700">
                    {tr('د وظیفې کټګوري', 'کتگوری وظیفوی', 'Position Category')}
                    <select
                      value={staffForm.category}
                      onChange={(e) => setStaffForm((p) => ({ ...p, category: e.target.value }))}
                      className="input-box mt-1 w-full font-bold"
                    >
                      {POSITION_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isEnglish ? c.en : isDari ? c.dr : c.ps}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="font-bold text-slate-700">
                    {tr('ایمیل آدرس', 'آدرس ایمیل', 'Email Address')}
                    <input
                      type="email"
                      dir="ltr"
                      value={staffForm.email}
                      onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="employee@mudh.gov.af"
                      className="input-box mt-1 w-full font-mono text-left"
                    />
                  </label>
                  <div className="font-bold text-slate-700">
                    <span className="mb-1 flex items-center gap-1">
                      <Phone size={12} className="text-[#0B3A70]" />
                      <span>{tr('د موبایل شمېره (E.164 +93 🇦🇫)', 'شماره موبایل (E.164 +93 🇦🇫)', 'Mobile Number (E.164)')}</span>
                    </span>
                    <InternationalPhoneInput
                      value={staffForm.phoneNumber}
                      onChange={(val) => setStaffForm((p) => ({ ...p, phoneNumber: val }))}
                    />
                  </div>
                </div>

                {/* Attach / Move to Any Organizational Branch */}
                <label className="block font-bold text-slate-700">
                  {tr('اړونده ریاست / آمریت / فولډر ته نښلول', 'اتصال به ریاست / آمریت / پوشه مربوطه', 'Attach to Organizational Branch')}
                  <select
                    value={staffForm.departmentId}
                    onChange={(e) => setStaffForm((p) => ({ ...p, departmentId: e.target.value }))}
                    className="input-box mt-1 w-full font-bold"
                  >
                    {unitOptions.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.path.join(' ➔ ')}
                      </option>
                    ))}
                  </select>
                </label>

                {staffTargetUnit && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-900">
                    <span>{tr('د پورته تګ سلسله (مقام وزارت پورې):', 'سلسله مراتب تا مقام وزارت:', 'Upward Lineage to Minister:')} </span>
                    {getUnitPath(units, staffTargetUnit.id, lang).join(' ➔ ')}
                  </div>
                )}

                {/* Create Login User: Yes / No Toggle */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-800">
                      {tr('سیسټم ته یوزر (حساب) جوړول؟', 'ایجاد کاربر سیستم (دسترسی ورود)؟', 'Create Login User Account?')}
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setStaffForm((p) => ({ ...p, createLoginUser: true }))}
                        className={`rounded-md px-3 py-1 text-[11px] font-extrabold transition ${
                          staffForm.createLoginUser ? 'bg-emerald-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        {tr('هو (فعال حساب)', 'بله (حساب فعال)', 'Yes')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setStaffForm((p) => ({ ...p, createLoginUser: false }))}
                        className={`rounded-md px-3 py-1 text-[11px] font-extrabold transition ${
                          !staffForm.createLoginUser ? 'bg-[#0B3A70] text-white' : 'text-slate-600'
                        }`}
                      >
                        {tr('نه (یوازې تشکیلاتي ثبت)', 'خیر (فقط ثبت در تشکیل)', 'No (Roster Only)')}
                      </button>
                    </div>
                  </div>

                  {staffForm.createLoginUser && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                      <label className="font-bold text-slate-700">
                        {tr('موقتي پاسورډ *', 'رمز عبور موقت *', 'Temp Password *')}
                        <input
                          type="text"
                          required
                          minLength={6}
                          dir="ltr"
                          value={staffForm.tempPassword}
                          onChange={(e) => setStaffForm((p) => ({ ...p, tempPassword: e.target.value }))}
                          placeholder="Min 6 chars"
                          className="input-box mt-1 w-full font-mono"
                        />
                      </label>
                      <label className="font-bold text-slate-700">
                        {tr('سیسټم رول', 'نقش سیستمی', 'System Role')}
                        <select
                          value={staffForm.role}
                          onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                          className="input-box mt-1 w-full font-bold"
                        >
                          <option value="user">{tr('عادي کارمند (user)', 'کارمند عادی (user)', 'User')}</option>
                          <option value="officer">{tr('مسلکي کارمند (officer)', 'کارشناس (officer)', 'Officer')}</option>
                          <option value="tracking_team">{tr('د تعقیب ټیم (tracking_team)', 'تیم تعقیب', 'Tracking Team')}</option>
                          <option value="director">{tr('رئیس / آمر (director)', 'رئیس / آمر', 'Director')}</option>
                          <option value="admin">{tr('اډمین (admin)', 'ادمین (admin)', 'Admin')}</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={registeringStaff}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3A70] px-5 py-3 text-xs font-extrabold text-[#F4D77A] shadow-sm transition hover:bg-[#134E8E] disabled:opacity-60"
                >
                  <CheckCircle2 size={16} />
                  <span>
                    {registeringStaff
                      ? '...'
                      : tr('کارکوونکی په تشکیل کې ثبت کړئ', 'ثبت کارمند در تشکیل و جدول بست‌ها', 'Register Staff into 1405 Organogram')}
                  </span>
                </button>
              </form>
            )}
          </div>

          {/* Right: Automated Role Permissions & Two-Way Document Routing Chain Preview */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-sm font-extrabold text-[#0B3A70]">
                <ShieldCheck size={18} className="text-emerald-600" />
                <span>
                  {tr(
                    'اتوماتیک صلاحیتونه او مسوولیتونه (د بست رتبې پر بنسټ)',
                    'صلاحیت‌ها و مسوولیت‌های خودکار بر اساس رتبه بست',
                    'Automated Grade-Based Permissions & Duties'
                  )}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#0B3A70] px-3 py-1 text-xs font-extrabold text-[#F4D77A]">
                  {staffPermissionsPreview.levelLabel}
                </span>
                {staffPermissionsPreview.canApprove && (
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                    {tr('د مینوټ تایید واک', 'صلاحیت تأیید مینوټ', 'Approve Minutes')}
                  </span>
                )}
                {staffPermissionsPreview.canDispatch && (
                  <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-900">
                    {tr('د صادره حکم واک', 'صلاحیت صدور رسمی', 'Official Dispatch')}
                  </span>
                )}
              </div>

              <ul className="space-y-1.5 text-xs text-slate-700">
                {staffPermissionsPreview.permissions.map((perm, idx) => (
                  <li key={idx} className="flex items-start gap-2 rounded-lg bg-[#FAF8F2] px-3 py-2 font-semibold">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                    <span>{perm}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Two-Way Routing Chain Preview */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-sm font-extrabold text-[#0B3A70]">
                <GitBranch size={18} className="text-[#B8892E]" />
                <span>
                  {tr(
                    'د اسنادو دوه‌طرفه جریان (پورته مینوټ ➔ بېرته صادره)',
                    'مسیر دوطرفه اسناد (مینوټ صعودی ➔ بازگشت برای صادره)',
                    'Two-Way Document Routing Engine'
                  )}
                </span>
              </div>

              <p className="mb-3 text-[11px] font-semibold text-slate-600">
                {tr(
                  'مسوده شوی سند ګام په ګام پورته مینوټ تایید ته ځي (بست ۶ ➔ ۵ ➔ ۴ ➔ ۳ ➔ ۲ ➔ معین / وزیر) او له لاسلیک وروسته په همدې سلسله بېرته صادره ته راګرځي:',
                  'سند مسوده‌شده گام‌به‌گام برای تأیید مینوټ بالا می‌رود (بست ۶ ➔ ۵ ➔ ۴ ➔ ۳ ➔ ۲ ➔ معین / وزیر) و پس از منظوری از همان مسیر جهت صدور برمی‌گردد:',
                  'Drafted documents climb step-by-step for minuting approval, then return down the exact originating chain for official dispatch:'
                )}
              </p>

              <div className="space-y-1.5">
                {staffRoutingPreview.chain.map((step, idx) => (
                  <div
                    key={step.id || idx}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0B3A70] font-mono text-[10px] font-black text-white">
                        {idx + 1}
                      </span>
                      <span className="font-extrabold text-slate-900">{step.label}</span>
                    </div>
                    {step.gradeBadge && (
                      <span className="rounded bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-bold text-[#8C6214] border border-[#C8A24A]/50">
                        {step.gradeBadge}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL 1: ADD SUB-UNIT / GRADE 5-8 POST ==================== */}
      {editorModalOpen && canEditStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#C8A24A]/30 pb-3">
              <div className="flex items-center gap-2">
                <FolderPlus size={18} className="text-[#0B3A70]" />
                <h3 className="text-sm font-extrabold text-[#0B3A70]">
                  {form.id
                    ? tr('فولډر / واحد تعدیل کړئ', 'ویرایش پوشه / واحد', 'Edit Folder / Unit')
                    : tr('دلته فرعي څانګه یا بست اضافه کړئ', 'اینجا زیربخش یا بست اضافه کنید', 'Add Sub-Unit or Post Here')}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditorModalOpen(false)}
                className="rounded-lg bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
              >
                <X size={16} />
              </button>
            </div>

            {!form.id && (
              <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditorTab('subfolder');
                    setForm((s) => ({
                      ...s,
                      unit_type: getDefaultChildUnitType(targetStaffUnit?.unit_type || 'ministry'),
                      grade: '',
                    }));
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-extrabold transition ${
                    editorTab === 'subfolder' ? 'bg-[#0B3A70] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FolderPlus size={14} />
                  <span>{tr('فرعي څانګه / ریاست', 'زیربخش / آمریت', 'Sub-Unit / Dept')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditorTab('post');
                    setForm((s) => ({
                      ...s,
                      unit_type: 'management',
                      grade: s.grade || '5',
                    }));
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-extrabold transition ${
                    editorTab === 'post' ? 'bg-violet-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Briefcase size={14} />
                  <span>{tr('بست ۵ / ۶ / ۷ / ۸', 'بست ۵ / ۶ / ۷ / ۸', 'Grade 5–8 Post')}</span>
                </button>
              </div>
            )}

            <form onSubmit={saveUnit} className="space-y-3">
              {/* Clutter-Free Single-Language Name Input matching active UI language */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                  {isEnglish
                    ? 'Unit / Post Name (English) *'
                    : isDari
                    ? 'نام واحد / بست (دری) *'
                    : 'د واحد / بست نوم (پښتو) *'}
                  {isEnglish ? (
                    <input
                      dir="ltr"
                      required
                      value={form.name_en}
                      onChange={(e) => handleLanguageFieldChange('en', e.target.value)}
                      placeholder="Enter unit or post name in English..."
                      className="input-box mt-1 w-full bg-white font-bold"
                    />
                  ) : isDari ? (
                    <input
                      required
                      value={form.name_dr}
                      onChange={(e) => handleLanguageFieldChange('dr', e.target.value)}
                      placeholder="نام واحد یا بست را به دری بنویسید..."
                      className="input-box mt-1 w-full bg-white font-bold"
                    />
                  ) : (
                    <input
                      required
                      value={form.name_ps}
                      onChange={(e) => handleLanguageFieldChange('ps', e.target.value)}
                      placeholder="د واحد یا بست نوم په پښتو ولیکئ..."
                      className="input-box mt-1 w-full bg-white font-bold"
                    />
                  )}
                </label>

                {/* Subtle Collapsed Toggle: Translation Settings (Optional) strictly for Root Super Admin */}
                {canEditStructure && (
                  <div className="sm:col-span-2 rounded-xl border border-[#C8A24A]/35 bg-white">
                    <button
                      type="button"
                      onClick={() => setShowTranslationOverrides((v) => !v)}
                      className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-bold text-slate-600 hover:text-[#0B3A70]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Languages size={13} className="text-[#B8892E]" />
                        <span>{tr('د ژباړې تنظیمات (اختیاري)', 'تنظیمات ترجمه (اختیاری)', 'Translation Settings (Optional)')}</span>
                      </span>
                      <ChevronDown size={14} className={`transition-transform ${showTranslationOverrides ? 'rotate-180' : ''}`} />
                    </button>

                    {showTranslationOverrides && (
                      <div className="space-y-2.5 border-t border-slate-100 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-extrabold text-[#0B3A70]">
                            <input
                              type="checkbox"
                              checked={autoTranslateEnabled}
                              onChange={(e) => setAutoTranslateEnabled(e.target.checked)}
                              className="h-4 w-4 accent-[#0B3A70]"
                            />
                            <span>
                              {tr(
                                'په شالید کې اتومات ژباړه فعاله ده',
                                'ترجمه خودکار در پس‌زمینه فعال باشد',
                                'Silent background auto-translation enabled'
                              )}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={runManualAutoTranslate}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#C8A24A] bg-[#FAF6EE] px-2.5 py-1 text-[11px] font-extrabold text-[#8C6214] hover:bg-[#f4ebd4]"
                          >
                            <Sparkles size={12} />
                            <span>{tr('اوس ژباړه وکړئ', 'ترجمه فوری', 'Auto-Translate Now')}</span>
                          </button>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {(isEnglish || isDari) && (
                            <label className="text-[11px] font-bold text-slate-700">
                              {tr('پښتو نوم', 'نام پشتو', 'Pashto Name')}
                              <input
                                value={form.name_ps}
                                onChange={(e) => handleLanguageFieldChange('ps', e.target.value)}
                                className="input-box mt-1 w-full"
                              />
                            </label>
                          )}
                          {(!isDari) && (
                            <label className="text-[11px] font-bold text-slate-700">
                              {tr('دري نوم', 'نام دری', 'Dari Name')}
                              <input
                                value={form.name_dr}
                                onChange={(e) => handleLanguageFieldChange('dr', e.target.value)}
                                className="input-box mt-1 w-full"
                              />
                            </label>
                          )}
                          {!isEnglish && (
                            <label className="text-[11px] font-bold text-slate-700">
                              {tr('انګلیسي نوم', 'نام انگلیسی', 'English Name')}
                              <input
                                dir="ltr"
                                value={form.name_en}
                                onChange={(e) => handleLanguageFieldChange('en', e.target.value)}
                                className="input-box mt-1 w-full"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <label className="text-xs font-bold text-slate-700">
                  {tr('د بست رتبه (Grade)', 'درجه بست (رتبه)', 'Post Grade (Bast)')}
                  <select
                    value={form.grade}
                    onChange={(e) => setForm((state) => ({ ...state, grade: e.target.value }))}
                    className="input-box mt-1 w-full"
                  >
                    <option value="">{tr('بې له بست نښې', 'بدون برچسب بست', 'No grade badge')}</option>
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {isEnglish ? g.en : isDari ? g.dr : g.ps}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-bold text-slate-700">
                  {tr('د واحد درجه / ډول', 'سطح / نوعیت واحد', 'Unit Level / Type')}
                  <select
                    value={editorTab === 'post' ? 'management' : form.unit_type}
                    onChange={(event) =>
                      setForm((state) => {
                        const unitType = event.target.value;
                        const parent = units.find((unit) => unit.id === state.parent_id);
                        return {
                          ...state,
                          unit_type: unitType,
                          parent_id:
                            parent && (PARENT_TYPES_BY_UNIT_TYPE[unitType] || []).includes(parent.unit_type)
                              ? state.parent_id
                              : ministryRoot?.id || '',
                        };
                      })
                    }
                    className="input-box mt-1 w-full"
                  >
                    {UNIT_TYPES.filter((type) => type.id !== 'ministry').map((type) => (
                      <option key={type.id} value={type.id}>
                        {isEnglish ? type.en : isDari ? type.dr : type.ps}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    {tr('کټګوري', 'کتگوری', 'Category')}
                    <select
                      value={form.category}
                      onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
                      className="input-box mt-1 w-full"
                    >
                      {POSITION_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isEnglish ? c.en : isDari ? c.dr : c.ps}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    {tr('د بستونو شمېر', 'تعداد بست', 'Seat Count')}
                    <input
                      type="number"
                      min={1}
                      value={form.seatCount}
                      onChange={(e) => setForm((s) => ({ ...s, seatCount: Math.max(1, Number(e.target.value) || 1) }))}
                      className="input-box mt-1 w-full font-mono"
                    />
                  </label>
                </div>

                <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                  {tr('مافوق فولډر', 'پوشه مافوق', 'Parent Folder')}
                  <select
                    value={form.parent_id}
                    onChange={(e) => setForm((state) => ({ ...state, parent_id: e.target.value }))}
                    className="input-box mt-1 w-full"
                  >
                    <option value="">{tr('مافوق وټاکئ', 'مرجع مافوق را انتخاب کنید', 'Select parent folder')}</option>
                    {UNIT_TYPES.filter((type) =>
                      (PARENT_TYPES_BY_UNIT_TYPE[editorTab === 'post' ? 'management' : form.unit_type] || []).includes(
                        type.id
                      )
                    ).map((type) => (
                      <optgroup key={type.id} label={isEnglish ? type.en : isDari ? type.dr : type.ps}>
                        {unitOptions
                          .filter((unit) => unit.unit_type === type.id && unit.id !== form.id)
                          .map((unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.path.join(' ➔ ')}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900">
                <span className="me-1">{tr('ژوندی مسیر:', 'مسیر زنده:', 'Live Path:')}</span>
                {[
                  ...(form.parent_id ? formPath : ministryRoot ? [getUnitLabel(ministryRoot, lang)] : []),
                  (isEnglish ? form.name_en : isDari ? form.name_dr : form.name_ps) ||
                    form.name_ps ||
                    form.name_dr ||
                    form.name_en ||
                    tr('نوی واحد / بست', 'واحد / بست جدید', 'New Sub-Unit / Post'),
                ].join(' ➔ ')}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                >
                  {tr('لغوه', 'لغو', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3A70] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                >
                  <Plus size={14} />
                  <span>{saving ? '...' : tr('ثبت / خوندي کول', 'ثبت / ذخیره', 'Save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: ⇄ MOVE UNIT MODAL ==================== */}
      {moveTargetUnit && canEditStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={confirmMoveUnit}
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-xl space-y-4 rounded-2xl border-2 border-amber-500 bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-300/60 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
                <ArrowLeftRight size={18} className="text-amber-700" />
                <span>{tr('د فولډر / واحد انتقال (⇄ Move)', 'انتقال پوشه / واحد (⇄ Move)', 'Move Folder / Unit (⇄)')}</span>
              </div>
              <button
                type="button"
                onClick={() => setMoveTargetUnit(null)}
                className="rounded-lg bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="font-extrabold text-slate-900">{getUnitLabel(moveTargetUnit, lang)}</div>
              <div className="mt-1 text-[11px] text-slate-500">
                {tr('اوسنی مسیر:', 'مسیر فعلی:', 'Current Path:')}{' '}
                <span className="font-bold text-slate-700">{getUnitPath(units, moveTargetUnit.id, lang).join(' ➔ ')}</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">
                {tr('د واحد درجه', 'سطح واحد', 'Unit Level')}
                <select
                  value={moveUnitType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setMoveUnitType(nextType);
                    const allowed = PARENT_TYPES_BY_UNIT_TYPE[nextType] || [];
                    const currentDest = units.find((u) => u.id === moveParentId);
                    if (!currentDest || !allowed.includes(currentDest.unit_type)) {
                      setMoveParentId(ministryRoot?.id || '');
                    }
                  }}
                  className="input-box mt-1 w-full"
                >
                  {UNIT_TYPES.filter((type) => type.id !== 'ministry').map((type) => (
                    <option key={type.id} value={type.id}>
                      {isEnglish ? type.en : isDari ? type.dr : type.ps}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-bold text-slate-700">
                {tr('نوی مافوق فولډر *', 'پوشه مافوق جدید *', 'New Parent Folder *')}
                <select
                  required
                  value={moveParentId}
                  onChange={(e) => setMoveParentId(e.target.value)}
                  className="input-box mt-1 w-full"
                >
                  <option value="">{tr('هدف وټاکئ...', 'پوشه هدف را انتخاب کنید...', 'Select destination...')}</option>
                  {UNIT_TYPES.filter((type) => moveAllowedParents.includes(type.id)).map((type) => {
                    const groupItems = moveParentOptions.filter((u) => u.unit_type === type.id);
                    if (groupItems.length === 0) return null;
                    return (
                      <optgroup key={type.id} label={isEnglish ? type.en : isDari ? type.dr : type.ps}>
                        {groupItems.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.path.join(' ➔ ')}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </label>
            </div>

            {moveParentId && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
                <span>{tr('نوی مسیر:', 'مسیر جدید:', 'New Path:')} </span>
                {[...moveDestPreviewPath, getUnitLabel(moveTargetUnit, lang)].join(' ➔ ')}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveTargetUnit(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                {tr('لغوه', 'لغو', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={movingSaving || !moveParentId}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                <ArrowLeftRight size={14} />
                <span>{movingSaving ? '...' : tr('انتقال تایید کړئ', 'تأیید انتقال', 'Confirm Move')}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL 3: IN-APP DELETE CONFIRMATION ==================== */}
      {deleteTargetUnit && canEditStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-md space-y-4 rounded-2xl border-2 border-red-400 bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-red-200 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-red-700">
                <Trash2 size={17} />
                <span>{tr('د فولډر / واحد حذفول', 'حذف پوشه / واحد', 'Delete Folder / Unit')}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTargetUnit(null)}
                className="rounded-lg bg-slate-200 p-1 text-slate-700"
              >
                <X size={15} />
              </button>
            </div>

            <p className="text-xs font-bold text-slate-800">
              {tr(
                `ایا ډاډه یاست چې "${getUnitLabel(deleteTargetUnit, lang)}" حذف شي؟`,
                `آیا مطمئن هستید که «${getUnitLabel(deleteTargetUnit, lang)}» حذف شود؟`,
                `Are you sure you want to delete "${getUnitLabel(deleteTargetUnit, lang)}"?`
              )}
            </p>

            {(childrenByParent.get(deleteTargetUnit.id) || []).length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                {tr(
                  'دا فولډر فرعي واحدونه لري. لومړی یې د (⇄ انتقال) تڼۍ له لارې بل ځای ته ولېږدوئ.',
                  'این پوشه دارای زیربخش است. ابتدا آن‌ها را با دکمه (⇄ انتقال) جابجا کنید.',
                  'This folder contains sub-units. Use Move (⇄) to relocate them first.'
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetUnit(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                {tr('لغوه', 'لغو', 'Cancel')}
              </button>
              {(childrenByParent.get(deleteTargetUnit.id) || []).length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    const u = deleteTargetUnit;
                    setDeleteTargetUnit(null);
                    openMoveModal(u);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-extrabold text-white"
                >
                  <ArrowLeftRight size={14} />
                  <span>{tr('انتقال ته لاړ شئ', 'انتقال این پوشه', 'Move Folder')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={confirmDeleteUnit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  <Trash2 size={14} />
                  <span>{deleting ? '...' : tr('هو، حذف شي', 'بله، حذف شود', 'Yes, Delete')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
