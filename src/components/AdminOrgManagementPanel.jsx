import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Folder,
  FolderOpen,
  FolderPlus,
  FolderTree,
  GitBranch,
  Languages,
  Layers,
  List,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { ORGANOGRAM_1405_TREE } from '../data/mudhOrganogram.js';
import {
  GRADE_OPTIONS,
  PARENT_TYPES_BY_UNIT_TYPE,
  UNIT_TYPES,
  autoTranslateUnitName,
  classifyMinisterBranch,
  extractGradeBadge,
  flattenUnitTree,
  getDefaultChildUnitType,
  getUnitLabel,
  getUnitPath,
  isUnitDescendant,
} from '../utils/ministryHierarchy.js';

const EMPTY_FORM = {
  id: null,
  name: '',
  name_ps: '',
  name_dr: '',
  name_en: '',
  unit_type: 'directorate',
  parent_id: '',
  grade: '',
};

const MASTER_FOLDERS = [
  {
    id: 'deputy_ministries',
    ps: 'معینیتونه',
    dr: 'معینیت‌ها',
    en: 'Deputy Ministries',
    desc_ps: 'تخصصي او اداري معینیتونه — د خلاصولو لپاره پر هر معینیت کلک وکړئ',
    desc_dr: 'معینیت‌های تخصصی و اداری — برای باز کردن روی هر معینیت کلیک کنید',
    desc_en: 'Specialized & administrative deputy ministries — click any folder to drill down',
    defaultUnitType: 'deputy_ministry',
    cardClass: 'border-[#0B3A70]/35 bg-white',
    headerClass: 'bg-gradient-to-r from-[#0B3A70]/[0.08] via-[#0B3A70]/[0.04] to-[#C8A24A]/[0.12] border-b border-[#0B3A70]/15',
    badgeClass: 'bg-[#0B3A70] text-white',
    subBadgeClass: 'bg-[#C8A24A]/20 text-[#0B3A70] border border-[#C8A24A]/45',
    iconColor: 'text-[#0B3A70]',
    connectorClass: 'border-[#0B3A70]/35',
  },
  {
    id: 'direct_general_directorates',
    ps: 'مستقیم عمومي ریاستونه (بست اول)',
    dr: 'ریاست‌های عمومی مستقیم (بست اول)',
    en: 'Direct General Directorates (Grade 1)',
    desc_ps: 'مستقیم تر مقام محترم وزارت لاندې — له معینیتونو بهر',
    desc_dr: 'مستقیماً تحت مقام محترم وزارت — خارج از معینیت‌ها',
    desc_en: 'Directly under Office of the Minister — outside Deputy Ministries',
    defaultUnitType: 'general_directorate',
    cardClass: 'border-emerald-500/40 bg-white',
    headerClass: 'bg-gradient-to-r from-emerald-600/10 via-emerald-500/5 to-teal-500/10 border-b border-emerald-500/20',
    badgeClass: 'bg-emerald-700 text-white',
    subBadgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    iconColor: 'text-emerald-700',
    connectorClass: 'border-emerald-500/45',
  },
  {
    id: 'independent_units',
    ps: 'مستقل ریاستونه، آمریتونه او بوردونه',
    dr: 'ریاست‌های مستقل، آمریت‌ها و بوردها',
    en: 'Direct Independent Directorates, Departments & Boards',
    desc_ps: 'ریاست دفتر، تفتیش، پالیسي، بوردونه، تخنیکي آرشیف او ۳۳ ولایتي ریاستونه',
    desc_dr: 'ریاست دفتر، تفتیش، پالیسی، بوردها، آرشیف تخنیکی و ۳۳ ریاست ولایتی',
    desc_en: 'Chief of Staff, Audit, Policy, Boards, Technical Archive & 33 Provincial Directorates',
    defaultUnitType: 'directorate',
    cardClass: 'border-amber-500/45 bg-white',
    headerClass: 'bg-gradient-to-r from-amber-500/12 via-amber-400/5 to-orange-400/10 border-b border-amber-500/20',
    badgeClass: 'bg-amber-700 text-white',
    subBadgeClass: 'bg-amber-100 text-amber-950 border border-amber-300',
    iconColor: 'text-amber-700',
    connectorClass: 'border-amber-500/45',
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

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLocaleLowerCase()
    .replace(/\s+/g, ' ');
}

function appendGradeToLabel(text, gradeId, langKey) {
  const clean = String(text || '').trim();
  if (!clean || !gradeId) return clean;
  if (/بست|grade/i.test(clean)) return clean;
  const g = GRADE_OPTIONS.find((item) => item.id === gradeId);
  if (!g) return clean;
  if (langKey === 'en') return `${clean} (${g.en})`;
  if (langKey === 'dr') return `${clean} (${g.dr})`;
  return `${clean} (${g.ps})`;
}

export default function AdminOrgManagementPanel({ lang = 'ps', profile }) {
  const isEnglish = lang === 'en';
  const isDari = lang === 'dr' || lang === 'fa';
  const isRtl = !isEnglish;
  const isSuperAdmin = profile?.role === 'super_admin';
  const tr = (ps, dr, en) => (isEnglish ? en : isDari ? dr : ps);

  const [units, setUnits] = useState([]);
  const [staffProfiles, setStaffProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingOrganogram, setSyncingOrganogram] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem('mudh_org_panel_view');
      if (saved === 'tree' || saved === 'list') return saved;
    } catch {}
    return 'tree';
  }); // 'tree' | 'list'
  useEffect(() => {
    try {
      localStorage.setItem('mudh_org_panel_view', view);
    } catch {}
  }, [view]);
  const [searchQuery, setSearchQuery] = useState('');

  // Collapsed-by-default: only Ministry Root is expanded initially; all Deputy Ministries, General Directorates & Directorates start closed
  const [expanded, setExpanded] = useState({});
  const [masterExpanded, setMasterExpanded] = useState({
    deputy_ministries: true,
    direct_general_directorates: true,
    independent_units: true,
  });

  // Add / Edit / Post / Staff Modal state
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editorTab, setEditorTab] = useState('subfolder'); // 'subfolder' | 'post' | 'staff'
  const [form, setForm] = useState(EMPTY_FORM);
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [touchedFields, setTouchedFields] = useState({ ps: false, dr: false, en: false, name: false });
  const [targetStaffUnit, setTargetStaffUnit] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [staffBastTitle, setStaffBastTitle] = useState('');
  const [staffGrade, setStaffGrade] = useState('5');

  // Move Unit Modal state
  const [moveTargetUnit, setMoveTargetUnit] = useState(null);
  const [moveParentId, setMoveParentId] = useState('');
  const [moveUnitType, setMoveUnitType] = useState('directorate');
  const [movingSaving, setMovingSaving] = useState(false);

  // Delete Confirmation Modal state
  const [deleteTargetUnit, setDeleteTargetUnit] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const ministryRoot = useMemo(
    () => units.find((unit) => unit.unit_type === 'ministry') || units.find((unit) => !unit.parent_id) || null,
    [units]
  );

  const reconcileStrict1405Placement = async (rows) => {
    if (!isSuperAdmin || !Array.isArray(rows) || rows.length === 0) return false;
    const root = rows.find((u) => u.unit_type === 'ministry') || rows.find((u) => !u.parent_id);
    const housingDeputy = rows.find(
      (u) =>
        normalizeText(u.name) === 'housing and construction deputy' ||
        /مسکن و امور ساختمانی|مسکن او ودانیزو/i.test(`${u.name_dr || ''} ${u.name_ps || ''}`)
    );
    if (!root || !housingDeputy) return false;

    const independentRegex =
      /امور حقوقی|حقوقي|legal affairs|انستیتوت شهرسازی|انستیتوت|institute of urban|پالیسی و پلان|پالیسۍ او پلان|policy and planning|تفتیش داخلی|داخلي تفتیش|internal audit|اسکان دایمی|دایمي اسکان|permanent housing|ریاست دفتر|د دفتر|office of the minister|هماهنگی و ارتباط با ولایات|همغږۍ او اړیکو|provincial relations|provincial directorates of urban|آرشیف تخنیکی|تخنیکي آرشیف|technical archive|بورد ویزه|ویزې بورد|map visa|مشاوریت تخنیکی|مشورتي بورد|technical advisory/i;

    const updates = [];

    // 1. Move any independent directorates accidentally placed under Housing Deputy directly under Minister Root
    rows.forEach((u) => {
      if (u.id === root.id || u.id === housingDeputy.id) return;
      const text = `${u.name || ''} ${u.name_ps || ''} ${u.name_dr || ''} ${u.name_en || ''}`;
      if (independentRegex.test(text) && isUnitDescendant(rows, u.id, housingDeputy.id)) {
        const patch = { parent_id: root.id };
        if (/هماهنگی و ارتباط با ولایات|همغږۍ او اړیکو/i.test(text) && !/۳۳/.test(text)) {
          patch.name_ps = 'د ولایاتو د همغږۍ او اړیکو ریاست (۳۳ ولایتونه)';
          patch.name_dr = 'ریاست هماهنگی و ارتباط با ولایات (۳۳ ولایت)';
          patch.name_en = 'Provincial Coordination & Relations Directorate (33 Provinces)';
        }
        updates.push(supabase.from('departments').update(patch).eq('id', u.id));
      }
    });

    // 2. Ensure Housing Deputy's 2 direct branches and 4 sub-directorates are properly parented
    const designGd = rows.find(
      (u) =>
        normalizeText(u.name) === 'general building design' ||
        /طرح، دیزاین ساختمان|دیزاین ساختمان‌ها|ودانیو او ودانیزو تاسیساتو د طرحې/i.test(`${u.name_dr || ''} ${u.name_ps || ''}`)
    );
    if (designGd && designGd.parent_id !== housingDeputy.id) {
      updates.push(
        supabase
          .from('departments')
          .update({
            parent_id: housingDeputy.id,
            unit_type: 'general_directorate',
          })
          .eq('id', designGd.id)
      );
    }

    const investmentDir = rows.find(
      (u) =>
        normalizeText(u.name) === 'investment affairs directorate' ||
        /تنظیم امور سرمایه‌گذاری|امور سرمایه‌گذاری|پانګونې چارو/i.test(`${u.name_dr || ''} ${u.name_ps || ''}`)
    );
    if (investmentDir && investmentDir.parent_id !== housingDeputy.id) {
      updates.push(
        supabase
          .from('departments')
          .update({
            parent_id: housingDeputy.id,
            unit_type: 'directorate',
          })
          .eq('id', investmentDir.id)
      );
    }

    if (designGd) {
      const subDesignRegex =
        /طرح مهندسی و لندسکیپ|مهندسۍ او لنداسکیپ|مهندسۍ او لندسکیپ|دیزاین ساختمان و تاسیسات|تاسیسات ساختمانی|ودانیزو تاسیساتو|دیزاین زیربناهای تخنیکی|تخنیکي زیربناوو|سنجش و برآورد|برآورد و ارزیابی|برآورد او ارزونې/i;
      rows.forEach((u) => {
        if (u.id === designGd.id) return;
        const text = `${u.name || ''} ${u.name_ps || ''} ${u.name_dr || ''}`;
        if (subDesignRegex.test(text) && u.parent_id !== designGd.id) {
          updates.push(
            supabase
              .from('departments')
              .update({ parent_id: designGd.id, unit_type: 'directorate' })
              .eq('id', u.id)
          );
        }
      });
    }

    if (updates.length === 0) return false;
    await Promise.all(updates);
    return true;
  };

  const loadUnits = async (skipReconcile = false) => {
    setLoading(true);
    const [deptRes, profileRes] = await Promise.all([
      supabase.from('departments').select('*').order('name', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, full_name_en, email, role, position_title, job_title, department_id, department, directorate, deputy_ministry, sector, is_active')
        .order('full_name', { ascending: true }),
    ]);

    if (deptRes.error) {
      setError(deptRes.error.message);
    } else {
      let rows = deptRes.data || [];
      if (!skipReconcile) {
        const reconciled = await reconcileStrict1405Placement(rows);
        if (reconciled) {
          const { data: refreshedRows } = await supabase
            .from('departments')
            .select('*')
            .order('name', { ascending: true });
          if (refreshedRows) rows = refreshedRows;
        }
      }

      setUnits(rows);
      setError('');
      const root = rows.find((unit) => unit.unit_type === 'ministry') || rows.find((unit) => !unit.parent_id);
      setForm((current) =>
        current.id || current.parent_id || !root ? current : { ...current, parent_id: root.id }
      );
      setExpanded((current) => {
        const next = { ...current };
        rows.forEach((unit) => {
          // Strict collapsed-by-default for all sub-folders under Ministry Root
          if (next[unit.id] === undefined) {
            next[unit.id] = unit.unit_type === 'ministry';
          }
        });
        return next;
      });
    }

    if (!profileRes.error && profileRes.data) {
      setStaffProfiles(profileRes.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUnits();
  }, []);

  const unitOptions = useMemo(() => flattenUnitTree(units, lang), [units, lang]);
  const allowedParentTypes = PARENT_TYPES_BY_UNIT_TYPE[form.unit_type] || [];

  const childrenByParent = useMemo(() => {
    const map = new Map();
    units.forEach((unit) => {
      const key = unit.parent_id || null;
      map.set(key, [...(map.get(key) || []), unit]);
    });
    map.forEach((children) =>
      children.sort((a, b) => getUnitLabel(a, lang).localeCompare(getUnitLabel(b, lang)))
    );
    return map;
  }, [units, lang]);

  // Map staff profiles to units cleanly (department_id first, then normalized name fallback)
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
      if (person.department_id && map.has(person.department_id)) {
        map.get(person.department_id).push(person);
        return;
      }
      const candidates = [person.department, person.directorate, person.deputy_ministry]
        .map(normalizeText)
        .filter(Boolean);
      for (const candidate of candidates) {
        const matchedUnitId = labelLookup.get(candidate);
        if (matchedUnitId && map.has(matchedUnitId)) {
          map.get(matchedUnitId).push(person);
          break;
        }
      }
    });
    return map;
  }, [units, staffProfiles]);

  // Recursive metrics for each unit (total descendant folders & total recursive staff)
  const metricsByUnitId = useMemo(() => {
    const memo = new Map();

    const compute = (unitId, visited = new Set()) => {
      if (memo.has(unitId)) return memo.get(unitId);
      if (visited.has(unitId)) return { directChildren: 0, totalSubUnits: 0, directStaff: 0, totalStaff: 0 };

      const nextVisited = new Set(visited);
      nextVisited.add(unitId);

      const children = childrenByParent.get(unitId) || [];
      const directStaff = (staffByUnitId.get(unitId) || []).length;
      let totalSubUnits = children.length;
      let totalStaff = directStaff;

      children.forEach((child) => {
        const childStats = compute(child.id, nextVisited);
        totalSubUnits += childStats.totalSubUnits;
        totalStaff += childStats.totalStaff;
      });

      const result = {
        directChildren: children.length,
        totalSubUnits,
        directStaff,
        totalStaff,
      };
      memo.set(unitId, result);
      return result;
    };

    units.forEach((u) => compute(u.id));
    return memo;
  }, [units, childrenByParent, staffByUnitId]);

  // Group direct branches under Ministry Root into the 3 explicit 1405 Master Folders
  const masterGroups = useMemo(() => {
    const buckets = {
      deputy_ministries: [],
      direct_general_directorates: [],
      independent_units: [],
    };

    const rootChildren = ministryRoot ? childrenByParent.get(ministryRoot.id) || [] : [];
    const orphaned = (childrenByParent.get(null) || []).filter((u) => u.id !== ministryRoot?.id);
    const directBranches = [...rootChildren, ...orphaned];

    directBranches.forEach((unit) => {
      const groupKey = classifyMinisterBranch(unit);
      buckets[groupKey].push(unit);
    });

    return buckets;
  }, [ministryRoot, childrenByParent]);

  // Search filter matching (auto-expands matching branches only when user searches)
  const normalizedSearch = normalizeText(searchQuery);
  const matchingUnitIds = useMemo(() => {
    if (!normalizedSearch) return null;
    const matched = new Set();

    const matchesSelf = (unit) => {
      const unitFields = [unit.name, unit.name_ps, unit.name_dr, unit.name_en].map(normalizeText);
      if (unitFields.some((f) => f.includes(normalizedSearch))) return true;
      const staff = staffByUnitId.get(unit.id) || [];
      return staff.some((s) =>
        [s.full_name, s.full_name_en, s.email, s.position_title, s.job_title]
          .map(normalizeText)
          .some((f) => f.includes(normalizedSearch))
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
  }, [normalizedSearch, units, ministryRoot, childrenByParent, staffByUnitId]);

  const formPath = form.parent_id ? getUnitPath(units, form.parent_id, lang) : [];

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, parent_id: ministryRoot?.id || '' });
    setTouchedFields({ ps: false, dr: false, en: false, name: false });
    setError('');
  };

  const openAddModal = (parentUnit, mode = 'subfolder', forcedUnitType = null) => {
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
    });
    setTouchedFields({ ps: false, dr: false, en: false, name: false });
    setTargetStaffUnit(parentUnit || ministryRoot);
    setSelectedStaffId('');
    setStaffBastTitle('');
    setStaffGrade('5');
    setEditorTab(mode);
    setEditorModalOpen(true);
    setError('');
    setNotice('');
  };

  const openEditModal = (unit) => {
    setForm({
      id: unit.id,
      name: unit.name || '',
      name_ps: unit.name_ps || '',
      name_dr: unit.name_dr || '',
      name_en: unit.name_en || '',
      unit_type: unit.unit_type || 'directorate',
      parent_id: unit.parent_id || '',
      grade: '',
    });
    setTouchedFields({
      ps: Boolean(unit.name_ps),
      dr: Boolean(unit.name_dr),
      en: Boolean(unit.name_en),
      name: Boolean(unit.name),
    });
    setTargetStaffUnit(unit);
    setEditorTab('subfolder');
    setEditorModalOpen(true);
    setError('');
    setNotice('');
  };

  const openMoveModal = (unit) => {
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

  const saveUnit = async (event) => {
    event.preventDefault();
    if (!isSuperAdmin) return;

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

    const srcLang = form.name_ps.trim() ? 'ps' : form.name_dr.trim() ? 'dr' : 'en';
    const translated = autoTranslateUnitName(activeText, srcLang);

    let finalPs = (form.name_ps || translated.name_ps || activeText).trim();
    let finalDr = (form.name_dr || translated.name_dr || activeText).trim();
    let finalEn = (form.name_en || translated.name_en || activeText).trim();

    if (form.grade) {
      finalPs = appendGradeToLabel(finalPs, form.grade, 'ps');
      finalDr = appendGradeToLabel(finalDr, form.grade, 'dr');
      finalEn = appendGradeToLabel(finalEn, form.grade, 'en');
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
      ? supabase.from('departments').update(values).eq('id', form.id)
      : supabase.from('departments').insert(values);

    const { error: saveError } = await query;
    if (saveError) {
      setError(saveError.message);
    } else {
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
    }
    setSaving(false);
  };

  const assignStaffToFolder = async (event) => {
    event.preventDefault();
    if (!isSuperAdmin || !targetStaffUnit || !selectedStaffId) return;
    setSaving(true);
    setError('');
    setNotice('');

    const unitLabel = getUnitLabel(targetStaffUnit, lang);
    const gradeLabel = GRADE_OPTIONS.find((g) => g.id === staffGrade);
    const composedTitle = staffBastTitle.trim()
      ? `${staffBastTitle.trim()}${gradeLabel ? ` (${isEnglish ? gradeLabel.en : isDari ? gradeLabel.dr : gradeLabel.ps})` : ''}`
      : gradeLabel
      ? isEnglish
        ? gradeLabel.en
        : isDari
        ? gradeLabel.dr
        : gradeLabel.ps
      : '';

    const updatePayload = {
      department_id: targetStaffUnit.id,
      department: unitLabel,
      directorate: unitLabel,
      ...(composedTitle ? { position_title: composedTitle, job_title: composedTitle } : {}),
    };

    const { error: assignErr } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', selectedStaffId);

    if (assignErr) {
      setError(assignErr.message);
    } else {
      setNotice(
        tr(
          `کارکوونکی / بست په "${unitLabel}" فولډر کې ځای پر ځای شو.`,
          `کارمند / بست در پوشه «${unitLabel}» جابجا شد.`,
          `Staff member assigned to "${unitLabel}".`
        )
      );
      setExpanded((prev) => ({ ...prev, [targetStaffUnit.id]: true }));
      setEditorModalOpen(false);
      await loadUnits();
    }
    setSaving(false);
  };

  const confirmMoveUnit = async (event) => {
    event.preventDefault();
    if (!isSuperAdmin || !moveTargetUnit) return;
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
    }
    setMovingSaving(false);
  };

  const confirmDeleteUnit = async () => {
    if (!isSuperAdmin || !deleteTargetUnit) return;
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
    }
    setDeleting(false);
  };

  const handleSync1405Organogram = async () => {
    if (!isSuperAdmin || syncingOrganogram) return;
    setSyncingOrganogram(true);
    setError('');
    setNotice('');

    try {
      const { data: existingRows, error: fetchErr } = await supabase.from('departments').select('*');
      if (fetchErr) throw fetchErr;
      const pool = [...(existingRows || [])];

      const findMatch = (node) => {
        const keys = [node.name, ...(node.aliases || []), node.name_ps, node.name_dr, node.name_en]
          .map(normalizeText)
          .filter(Boolean);
        return pool.find((row) =>
          [row.name, row.name_ps, row.name_dr, row.name_en]
            .map(normalizeText)
            .some((val) => val && keys.includes(val))
        );
      };

      const upsertNode = async (node, parentId) => {
        const matched = findMatch(node);
        const payload = {
          name: matched?.name || node.name,
          name_ps: node.name_ps,
          name_dr: node.name_dr,
          name_en: node.name_en,
          unit_type: node.unit_type,
          parent_id: parentId,
        };

        let savedRow = null;
        if (matched) {
          const { data, error: upErr } = await supabase
            .from('departments')
            .update(payload)
            .eq('id', matched.id)
            .select()
            .single();
          if (upErr) throw upErr;
          savedRow = data;
        } else {
          const { data, error: insErr } = await supabase
            .from('departments')
            .insert(payload)
            .select()
            .single();
          if (insErr) throw insErr;
          savedRow = data;
          pool.push(savedRow);
        }

        if (Array.isArray(node.children) && node.children.length > 0 && savedRow?.id) {
          for (const child of node.children) {
            await upsertNode(child, savedRow.id);
          }
        }
        return savedRow;
      };

      const savedRoot = await upsertNode(ORGANOGRAM_1405_TREE, null);

      setNotice(
        tr(
          '✅ رسمي ۱۴۰۵ تشکیلاتي جوړښت په بریالیتوب سره همغږی شو. د خلاصولو لپاره پر هر معینیت یا ریاست کلک وکړئ.',
          '✅ ساختار تشکیلاتی رسمی ۱۴۰۵ با موفقیت همگام‌سازی شد. برای باز کردن روی هر معینیت یا ریاست کلیک کنید.',
          '✅ Official 1405 Organogram synchronized. Click any Deputy Ministry or Directorate folder to drill down.'
        )
      );
      await loadUnits(true);
      // Keep collapsed-by-default after sync so top-level view remains clean
      setExpanded(savedRoot?.id ? { [savedRoot.id]: true } : {});
    } catch (err) {
      setError(err.message || 'Failed to sync official organogram.');
    }
    setSyncingOrganogram(false);
  };

  const expandAll = () => {
    const next = {};
    units.forEach((u) => {
      next[u.id] = true;
    });
    setExpanded(next);
    setMasterExpanded({
      deputy_ministries: true,
      direct_general_directorates: true,
      independent_units: true,
    });
  };

  const collapseAll = () => {
    const next = {};
    units.forEach((u) => {
      next[u.id] = u.unit_type === 'ministry';
    });
    setExpanded(next);
    setMasterExpanded({
      deputy_ministries: true,
      direct_general_directorates: true,
      independent_units: true,
    });
  };

  const formatCountsLabel = (unit) => {
    const metrics = metricsByUnitId.get(unit.id) || {
      directChildren: 0,
      totalSubUnits: 0,
      directStaff: 0,
      totalStaff: 0,
    };
    const subCount = metrics.directChildren;
    const totalSub = metrics.totalSubUnits;
    const staffCount = metrics.totalStaff;

    const unitWord =
      unit.unit_type === 'deputy_ministry'
        ? tr('څانګې / ریاستونه', 'ریاست / بخش', 'directorates')
        : unit.unit_type === 'general_directorate'
        ? tr('ریاستونه', 'ریاست', 'directorates')
        : unit.unit_type === 'directorate'
        ? tr('فرعي څانګې', 'زیربخش', 'sub-units')
        : tr('بستونه / واحدونه', 'زیربخش / بست', 'items');

    const staffWord = tr('بستونه / کارکوونکي', 'بست / کارمند', 'staff');
    const subText =
      totalSub > subCount
        ? `${subCount} (${totalSub} ${tr('ټول', 'کل', 'total')}) ${unitWord}`
        : `${subCount} ${unitWord}`;

    return `${subText} | ${staffCount} ${staffWord}`;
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
    const gradeBadge = extractGradeBadge(unit, lang);
    const levelLabel = isEnglish
      ? typeInfo?.en || unit.unit_type
      : isDari
      ? typeInfo?.dr || unit.unit_type
      : typeInfo?.ps || unit.unit_type;
    const badgeStyle = UNIT_BADGE_STYLES[unit.unit_type] || 'bg-slate-100 text-slate-800 border border-slate-300';

    const CollapseChevron = isRtl ? ChevronLeft : ChevronRight;

    return (
      <li key={unit.id} className="relative ps-7 pt-2.5 sm:ps-8">
        {/* Crisp vertical & horizontal tree connector lines (├── / └──) */}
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
            {/* Clickable Folder Header Area — Click anywhere here to drill down / collapse */}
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
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                    <Layers size={11} className="text-[#B8892E]" />
                    {formatCountsLabel(unit)}
                  </span>
                  <span className="text-[10px] font-bold text-[#0B3A70]/70">
                    {isExpanded
                      ? tr('خلاص (بندولو لپاره کلک وکړئ)', 'باز (برای بستن کلیک کنید)', 'Open (click to collapse)')
                      : tr('د دننه کتلو لپاره کلک وکړئ', 'برای مشاهده داخل کلیک کنید', 'Click folder to open')}
                  </span>
                </div>
              </div>
            </button>

            {/* Right / End side Actions: + Add, ⇄ Move, Edit, Delete */}
            {isSuperAdmin && (
              <div className="flex shrink-0 flex-wrap items-center gap-1">
                <button
                  type="button"
                  title={tr('فرعي څانګه یا بست اضافه کول', 'افزودن زیربخش یا بست', 'Add sub-unit or post')}
                  onClick={(e) => {
                    e.stopPropagation();
                    openAddModal(unit, 'subfolder');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-extrabold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <Plus size={13} />
                  <span className="hidden sm:inline">{tr('اضافه', 'افزودن', 'Add')}</span>
                </button>

                <button
                  type="button"
                  title={tr('بل ځای ته انتقال', 'انتقال واحد به پوشه دیگر', 'Move unit')}
                  onClick={(e) => {
                    e.stopPropagation();
                    openMoveModal(unit);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-900 transition hover:bg-amber-100"
                >
                  <ArrowLeftRight size={13} />
                  <span>{tr('انتقال', 'انتقال', 'Move')}</span>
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
                    `Assigned Staff / Positions (${directStaff.length})`
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {directStaff.map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{isEnglish ? person.full_name_en || person.full_name || person.email : person.full_name || person.email}</span>
                    {(person.position_title || person.job_title) && (
                      <span className="text-[10px] font-normal text-slate-500">
                        ({person.position_title || person.job_title})
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Open Folder Drill-Down Contents: Direct Sub-Units + Prominent "+ Add Sub-Unit / Post Here" Bar */}
        {isExpanded && (
          <ul className="mt-1">
            {visibleChildren.map((child, idx) =>
              renderFolderNode(child, depth + 1, false, connectorColorClass)
            )}

            {/* Prominent Inside-Folder Manual Add Action Row */}
            {isSuperAdmin && (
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
                          '+ Add Grade 5/6/7/8 Post'
                        )}
                      </span>
                    </button>
                  </div>

                  {visibleChildren.length === 0 && directStaff.length === 0 && (
                    <span className="text-[11px] font-semibold text-slate-400">
                      {tr(
                        'دا فولډر اوس تش دی — پورته تڼۍ وکاروئ',
                        'این پوشه فعلاً خالی است — از دکمه‌ها استفاده کنید',
                        'Folder is empty — add sub-units or Grade 5–8 posts'
                      )}
                    </span>
                  )}
                </div>
              </li>
            )}
          </ul>
        )}
      </li>
    );
  };

  if (!isSuperAdmin) return null;

  const totalStaffAssigned = Array.from(staffByUnitId.values()).reduce((sum, list) => sum + list.length, 0);
  const deputyCount = masterGroups.deputy_ministries.length;
  const directGeneralCount = masterGroups.direct_general_directorates.length;
  const independentCount = masterGroups.independent_units.length;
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

  return (
    <section dir={isRtl ? 'rtl' : 'ltr'} className="space-y-4 rounded-2xl border border-[#C8A24A]/50 bg-[#FAF8F2] p-4 shadow-sm sm:p-6">
      {/* Top Executive Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#C8A24A]/30 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B3A70] text-[#F4D77A] shadow-sm">
            <FolderTree size={22} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0B3A70] sm:text-lg">
              {tr(
                'د وزارت تشکیلاتي فولډر اکسپلورر (کلک او خلاص کړئ)',
                'فولدر اکسپلورر تشکیلاتی وزارت (کلیک و باز کردن)',
                'Ministry Organizational Folder Explorer (Drill-Down View)'
              )}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {tr(
                'په لومړي نظر کې مستقیم تر مقام وزارت لاندې څانګې بندې ښکاري؛ پر هر معینیت یا ریاست کلک وکړئ ترڅو دننه یې ماتحت ریاستونه او بستونه ووینی او په لاس نوي واحدونه اضافه کړئ.',
                'در نمای اول بخش‌های مستقیم تحت مقام وزارت بسته نمایش داده می‌شوند؛ روی هر معینیت یا ریاست کلیک کنید تا زیربخش‌ها و بست‌های آن باز شوند و به‌صورت دستی واحد جدید اضافه کنید.',
                'Sub-folders start collapsed under Office of the Minister. Click any Deputy Ministry, General Directorate, or Directorate to drill down and manually add sub-units or posts.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingOrganogram || loading}
            onClick={handleSync1405Organogram}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-gradient-to-r from-[#0B3A70] to-[#134E8E] px-3.5 py-2 text-xs font-extrabold text-[#F4D77A] shadow-xs transition hover:brightness-110 disabled:opacity-60"
          >
            <Sparkles size={14} className={syncingOrganogram ? 'animate-spin' : ''} />
            <span>
              {syncingOrganogram
                ? tr('همغږي کیږي...', 'در حال همگام‌سازی...', 'Syncing...')
                : tr('د ۱۴۰۵ تشکیل همغږي', 'همگام‌سازی تشکیل ۱۴۰۵', 'Sync 1405 Organogram')}
            </span>
          </button>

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
              <span>{tr('جدول / لړلیک', 'فهرست جدولی', 'Table View')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
          <div className="text-[11px] font-bold text-slate-500">{tr('ټول واحدونه', 'کل واحدها', 'Total Units')}</div>
          <div className="mt-0.5 text-lg font-black text-[#0B3A70]">{units.length}</div>
        </div>
        <div className="rounded-xl border border-[#0B3A70]/25 bg-white px-3 py-2.5">
          <div className="text-[11px] font-bold text-[#0B3A70]">{tr('معینیتونه', 'معینیت‌ها', 'Deputy Ministries')}</div>
          <div className="mt-0.5 text-lg font-black text-[#0B3A70]">{deputyCount}</div>
        </div>
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 px-3 py-2.5">
          <div className="text-[11px] font-bold text-emerald-800">{tr('مستقیم عمومي ریاستونه', 'ریاست‌های عمومی مستقیم', 'Direct Gen. Dir.')}</div>
          <div className="mt-0.5 text-lg font-black text-emerald-900">{directGeneralCount}</div>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50/60 px-3 py-2.5">
          <div className="text-[11px] font-bold text-amber-900">{tr('مستقل واحدونه', 'واحدهای مستقل', 'Independent Units')}</div>
          <div className="mt-0.5 text-lg font-black text-amber-950">{independentCount}</div>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 sm:col-span-1">
          <div className="text-[11px] font-bold text-slate-500">{tr('ثبت شوي بستونه', 'بست‌های ثبت‌شده', 'Assigned Staff')}</div>
          <div className="mt-0.5 text-lg font-black text-slate-900">{totalStaffAssigned}</div>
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

      {/* Search & Expand/Collapse Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'د فولډر، ریاست، بست یا کارکوونکي نوم ولټوئ...',
              'جستجوی نام پوشه، ریاست، بست یا کارمند...',
              'Search folder, directorate, grade/post, or staff...'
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
            {tr('بند حالت (لومړی کچه)', 'بستن شاخه‌ها (نمای اول)', 'Collapse Sub-Folders')}
          </button>
          <button
            type="button"
            onClick={() => loadUnits(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>{tr('تازه کول', 'تازه‌سازی', 'Refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => openAddModal(ministryRoot, 'subfolder', 'directorate')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3A70] px-3.5 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#124987]"
          >
            <FolderPlus size={14} />
            <span>{tr('+ نوی واحد', '+ افزودن واحد', '+ New Folder')}</span>
          </button>
        </div>
      </div>

      {/* Main Folder Explorer / List Canvas */}
      <div className="max-h-[68vh] overflow-auto rounded-2xl border border-slate-200 bg-slate-50/90 p-3 sm:p-4">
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
                'تشکیلاتي واحدونه لا نه دي همغږي شوي. د ۱۴۰۵ تشکیل همغږي کولو تڼۍ کېکاږئ.',
                'واحدهای تشکیلاتی هنوز همگام‌سازی نشده‌اند. دکمه همگام‌سازی تشکیل ۱۴۰۵ را بزنید.',
                'No organizational folders found yet. Click Sync 1405 Organogram to populate the hierarchy.'
              )}
            </p>
            <button
              type="button"
              onClick={handleSync1405Organogram}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3A70] px-4 py-2 text-xs font-extrabold text-[#F4D77A]"
            >
              <Sparkles size={14} />
              <span>{tr('د ۱۴۰۵ تشکیل همغږي', 'همگام‌سازی تشکیل ۱۴۰۵', 'Sync 1405 Organogram')}</span>
            </button>
          </div>
        ) : view === 'tree' ? (
          <div className="space-y-3">
            {/* TOP ROOT: Office of the Minister (مقام محترم وزارت) */}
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
                              'د کور او ښار جوړولو وزارت (مقام محترم وزارت)',
                              'وزارت شهرسازی و مسکن (مقام محترم وزارت)',
                              'Ministry of Urban Development and Housing (Office of the Minister)'
                            )}
                      </h3>
                      <span className="rounded-md border border-[#C8A24A]/80 bg-[#C8A24A]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#F4D77A]">
                        {tr('مقام محترم وزارت', 'مقام محترم وزارت', 'Ministry Root')}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-200">
                      <span>
                        {tr(
                          `۳ اصلي فولډرې | ${units.length} ټول واحدونه | ${totalStaffAssigned} بستونه`,
                          `۳ پوشه اصلی | ${units.length} کل واحدها | ${totalStaffAssigned} بست`,
                          `3 Master Folders | ${units.length} total units | ${totalStaffAssigned} staff`
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAddModal(ministryRoot, 'subfolder', 'directorate')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-[#C8A24A] px-3.5 py-2 text-xs font-extrabold text-[#0B3A70] shadow-xs transition hover:bg-[#e0ba5e]"
                >
                  <Plus size={14} />
                  <span>{tr('+ دلته فرعي څانګه یا بست اضافه کړئ', '+ اینجا زیربخش یا بست اضافه کنید', '+ Add Direct Branch / Post')}</span>
                </button>
              </div>
            </div>

            {/* 3 COLOR-CODED COLLAPSIBLE MASTER FOLDERS DIRECTLY UNDER MINISTER */}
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
                    const m = metricsByUnitId.get(branch.id) || { totalSubUnits: 0, totalStaff: 0 };
                    acc.branches += 1;
                    acc.subUnits += m.totalSubUnits;
                    acc.staff += m.totalStaff;
                    return acc;
                  },
                  { branches: 0, subUnits: 0, staff: 0 }
                );

                return (
                  <li key={folder.id} className="relative ps-7 pt-1 sm:ps-8">
                    {/* Trunk connector from Ministry Root to each Master Folder */}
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
                      {/* Master Folder Header */}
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
                                {subtreeTotals.branches}{' '}
                                {folder.id === 'deputy_ministries'
                                  ? tr('معینیتونه', 'معینیت', 'Deputies')
                                  : folder.id === 'direct_general_directorates'
                                  ? tr('عمومي ریاستونه', 'ریاست عمومی', 'Gen. Dir.')
                                  : tr('واحدونه', 'واحد', 'Units')}
                              </span>
                              <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${folder.subBadgeClass}`}>
                                {subtreeTotals.subUnits} {tr('ماتحت څانګې', 'زیربخش', 'sub-units')} |{' '}
                                {subtreeTotals.staff} {tr('بستونه', 'بست', 'staff')}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                              {tr(folder.desc_ps, folder.desc_dr, folder.desc_en)}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => openAddModal(ministryRoot, 'subfolder', folder.defaultUnitType)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-extrabold text-slate-800 shadow-2xs transition hover:border-[#C8A24A] hover:bg-slate-50"
                        >
                          <Plus size={13} />
                          <span>{tr('دلته اضافه کړئ', 'افزودن در این بخش', 'Add Here')}</span>
                        </button>
                      </div>

                      {/* Master Folder Contents (Direct Branches Start Collapsed by Default) */}
                      {isMasterOpen && (
                        <div className="bg-slate-50/50 px-3 pb-3 pt-1 sm:px-4">
                          {visibleItems.length === 0 ? (
                            <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs font-semibold text-slate-500">
                              {tr(
                                'په دې اصلي فولډر کې لا هیڅ واحد نشته. د "+ دلته اضافه کړئ" یا "د ۱۴۰۵ تشکیل همغږي" تڼۍ وکاروئ.',
                                'در این پوشه اصلی هنوز واحدی ثبت نشده است. از دکمه "+ افزودن در این بخش" یا "همگام‌سازی تشکیل ۱۴۰۵" استفاده کنید.',
                                'No folders inside this category yet. Click "+ Add Here" or "Sync 1405 Organogram".'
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
          /* Table / List View */
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] text-start text-xs">
              <thead>
                <tr className="border-b bg-slate-50 text-slate-600">
                  <th className="p-3">{tr('واحد / فولډر', 'واحد / پوشه', 'Unit / Folder')}</th>
                  <th className="p-3">{tr('کچه / بست', 'سطح / بست', 'Level / Grade')}</th>
                  <th className="p-3">{tr('بشپړ مسیر', 'مسیر کامل', 'Full Hierarchy Path')}</th>
                  <th className="p-3">{tr('ماتحت / بستونه', 'زیربخش / بست', 'Sub-units / Staff')}</th>
                  <th className="p-3">{tr('عملیات', 'عملیات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {units
                  .filter((u) => !matchingUnitIds || matchingUnitIds.has(u.id))
                  .map((unit) => {
                    const typeInfo = UNIT_TYPES.find((t) => t.id === unit.unit_type);
                    const gradeBadge = extractGradeBadge(unit, lang);
                    const levelLabel = isEnglish
                      ? typeInfo?.en || unit.unit_type
                      : isDari
                      ? typeInfo?.dr || unit.unit_type
                      : typeInfo?.ps || unit.unit_type;
                    const badgeStyle = UNIT_BADGE_STYLES[unit.unit_type] || 'bg-slate-100 text-slate-700';

                    return (
                      <tr key={unit.id} className="hover:bg-slate-50/70">
                        <td className="p-3 font-extrabold text-slate-900">{getUnitLabel(unit, lang)}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${badgeStyle}`}>
                              {levelLabel}
                            </span>
                            {gradeBadge && (
                              <span className="inline-block rounded-md border border-[#C8A24A]/60 bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#8C6214]">
                                {gradeBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-slate-600">{getUnitPath(units, unit.id, lang).join(' ➔ ')}</td>
                        <td className="p-3 font-bold text-slate-700">{formatCountsLabel(unit)}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => openAddModal(unit, 'subfolder')}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-800 hover:bg-emerald-100"
                              title={tr('اضافه', 'افزودن', 'Add')}
                            >
                              <Plus size={14} />
                            </button>
                            {unit.unit_type !== 'ministry' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openMoveModal(unit)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                                >
                                  <ArrowLeftRight size={13} />
                                  <span>{tr('انتقال', 'انتقال', 'Move')}</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label="Edit unit"
                                  onClick={() => openEditModal(unit)}
                                  className="rounded-lg border border-sky-200 bg-sky-50 p-1.5 text-sky-800 hover:bg-sky-100"
                                >
                                  <Edit3 size={14} />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete unit"
                                  onClick={() => setDeleteTargetUnit(unit)}
                                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ==================== MODAL 1: ADD SUB-UNIT / GRADE 5-8 POST / ASSIGN STAFF ==================== */}
      {editorModalOpen && (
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
              <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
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
                <button
                  type="button"
                  onClick={() => setEditorTab('staff')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-extrabold transition ${
                    editorTab === 'staff' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <UserPlus size={14} />
                  <span>{tr('کارکوونکی نښلول', 'تخصیص کارمند', 'Assign Employee')}</span>
                </button>
              </div>
            )}

            {editorTab !== 'staff' ? (
              <form onSubmit={saveUnit} className="space-y-3">
                {/* Trilingual Auto-Translation Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8A24A]/40 bg-white px-3 py-2">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] font-extrabold text-[#0B3A70]">
                    <input
                      type="checkbox"
                      checked={autoTranslateEnabled}
                      onChange={(e) => setAutoTranslateEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#0B3A70]"
                    />
                    <Languages size={15} className="text-[#B8892E]" />
                    <span>
                      {tr(
                        'د درې ژبو اتومات ژباړه (پښتو ↔ دري ↔ English)',
                        'ترجمه خودکار سه‌زبانه (پشتو ↔ دری ↔ English)',
                        'Live Trilingual Auto-Translation (PS ↔ DR ↔ EN)'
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

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-700">
                    {tr('پښتو نوم *', 'نام پشتو *', 'Pashto Name')}
                    <input
                      value={form.name_ps}
                      onChange={(e) => handleLanguageFieldChange('ps', e.target.value)}
                      placeholder={
                        editorTab === 'post'
                          ? tr('مثلاً: د سروې انجنیر', 'مثلاً: انجنیر سروی', 'e.g. Survey Engineer')
                          : tr('مثلاً: د پلانونو د تطبیق آمریت', 'مثلاً: آمریت تطبیق پلان‌ها', 'e.g. Plans Implementation Dept.')
                      }
                      className="input-box mt-1 w-full"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    {tr('دري نوم *', 'نام دری *', 'Dari Name')}
                    <input
                      value={form.name_dr}
                      onChange={(e) => handleLanguageFieldChange('dr', e.target.value)}
                      placeholder={
                        editorTab === 'post'
                          ? 'مثلاً: کارشناس طرح و دیزاین'
                          : 'مثلاً: آمریت تطبیق پلان‌ها'
                      }
                      className="input-box mt-1 w-full"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-700">
                    {tr('انګلیسي نوم', 'نام انگلیسی', 'English Name *')}
                    <input
                      dir="ltr"
                      value={form.name_en}
                      onChange={(e) => handleLanguageFieldChange('en', e.target.value)}
                      placeholder={
                        editorTab === 'post'
                          ? 'e.g. Structural Design Specialist'
                          : 'e.g. Technical Archive Department'
                      }
                      className="input-box mt-1 w-full"
                    />
                  </label>

                  {editorTab === 'post' ? (
                    <label className="text-xs font-bold text-slate-700">
                      {tr('د بست رتبه (Grade)', 'درجه بست (رتبه)', 'Post Grade (Bast)')}
                      <select
                        value={form.grade}
                        onChange={(e) => setForm((state) => ({ ...state, grade: e.target.value }))}
                        className="input-box mt-1 w-full"
                      >
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g.id} value={g.id}>
                            {isEnglish ? g.en : isDari ? g.dr : g.ps}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label className="text-xs font-bold text-slate-700">
                      {tr('د واحد درجه / ډول', 'سطح / نوعیت واحد', 'Unit Level / Type')}
                      <select
                        value={form.unit_type}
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
                  )}

                  {editorTab !== 'post' && (
                    <label className="text-xs font-bold text-slate-700">
                      {tr('د بست رتبه (اختیاري)', 'درجه بست (اختیاری)', 'Grade Tag (Optional)')}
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
                  )}

                  <label className="text-xs font-bold text-slate-700">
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

                  <label className="text-xs font-bold text-slate-700 sm:col-span-2">
                    {tr('سیسټم یونیک نوم (اتومات)', 'نام سیستمی یکتا (خودکار)', 'Canonical Key (Auto-filled)')}
                    <input
                      dir="ltr"
                      value={form.name}
                      onChange={(e) => {
                        setTouchedFields((p) => ({ ...p, name: Boolean(e.target.value.trim()) }));
                        setForm((state) => ({ ...state, name: e.target.value }));
                      }}
                      placeholder="Auto-generated from title if left empty"
                      className="input-box mt-1 w-full font-mono text-xs"
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900">
                  <span className="me-1">{tr('ژوندی مسیر:', 'مسیر زنده:', 'Live Path:')}</span>
                  {[
                    ...(form.parent_id ? formPath : ministryRoot ? [getUnitLabel(ministryRoot, lang)] : []),
                    appendGradeToLabel(
                      (isEnglish ? form.name_en : isDari ? form.name_dr : form.name_ps) ||
                        form.name_ps ||
                        form.name_dr ||
                        form.name_en ||
                        form.name ||
                        tr('نوی واحد / بست', 'واحد / بست جدید', 'New Sub-Unit / Post'),
                      form.grade,
                      isEnglish ? 'en' : isDari ? 'dr' : 'ps'
                    ),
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
            ) : (
              <form onSubmit={assignStaffToFolder} className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div className="text-[11px] font-bold text-slate-500">
                    {tr('هدف فولډر:', 'پوشه هدف:', 'Destination Folder:')}
                  </div>
                  <div className="mt-0.5 font-extrabold text-[#0B3A70]">
                    {targetStaffUnit ? getUnitPath(units, targetStaffUnit.id, lang).join(' ➔ ') : ''}
                  </div>
                </div>

                <label className="block text-xs font-bold text-slate-700">
                  {tr('کارکوونکی وټاکئ *', 'کارمند را انتخاب کنید *', 'Select Staff Member *')}
                  <select
                    required
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="input-box mt-1 w-full"
                  >
                    <option value="">{tr('کارکوونکی وټاکئ...', 'انتخاب کارمند...', 'Choose employee...')}</option>
                    {staffProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {(isEnglish ? p.full_name_en || p.full_name : p.full_name) || p.email} — {p.email}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-slate-700">
                    {tr('د بست / دندې عنوان', 'عنوان بست / وظیفه', 'Position / Bast Title')}
                    <input
                      value={staffBastTitle}
                      onChange={(e) => setStaffBastTitle(e.target.value)}
                      placeholder={tr('مثلاً: مسلکي انجنیر / آمر', 'مثلاً: انجنیر مسلکی / آمر', 'e.g. Senior Urban Planner')}
                      className="input-box mt-1 w-full"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-700">
                    {tr('د بست رتبه', 'درجه بست', 'Post Grade')}
                    <select
                      value={staffGrade}
                      onChange={(e) => setStaffGrade(e.target.value)}
                      className="input-box mt-1 w-full"
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {isEnglish ? g.en : isDari ? g.dr : g.ps}
                        </option>
                      ))}
                    </select>
                  </label>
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
                    disabled={saving || !selectedStaffId}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    <UserPlus size={14} />
                    <span>{saving ? '...' : tr('فولډر ته ثبتول', 'ثبت در پوشه', 'Assign to Folder')}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL 2: ⇄ MOVE UNIT MODAL ==================== */}
      {moveTargetUnit && (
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
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                <GitBranch size={12} />
                <span>
                  {tr(
                    `ټول ماتحت واحدونه (${metricsByUnitId.get(moveTargetUnit.id)?.totalSubUnits || 0}) او بستونه (${metricsByUnitId.get(moveTargetUnit.id)?.totalStaff || 0}) به په خوندي ډول له دې سره انتقال شي.`,
                    `تمام زیرواحدها (${metricsByUnitId.get(moveTargetUnit.id)?.totalSubUnits || 0}) و بست‌ها (${metricsByUnitId.get(moveTargetUnit.id)?.totalStaff || 0}) به‌صورت خودکار و مصون منتقل می‌شوند.`,
                    `All ${metricsByUnitId.get(moveTargetUnit.id)?.totalSubUnits || 0} sub-units and ${metricsByUnitId.get(moveTargetUnit.id)?.totalStaff || 0} staff move safely together.`
                  )}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">
                {tr('د واحد درجه (د اړتیا په صورت کې)', 'سطح واحد (در صورت تغییر جایگاه)', 'Unit Level (if changing tier)')}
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
      {deleteTargetUnit && (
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
