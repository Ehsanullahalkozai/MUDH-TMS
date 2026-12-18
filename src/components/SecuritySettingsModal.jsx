import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Edit3, Plus, Trash2, GitBranch, List, X } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { PARENT_TYPES_BY_UNIT_TYPE, UNIT_TYPES, flattenUnitTree, getUnitLabel, getUnitPath, isUnitDescendant } from '../utils/ministryHierarchy.js';

const EMPTY_FORM = {
  id: null,
  name: '',
  name_ps: '',
  name_dr: '',
  name_en: '',
  unit_type: 'directorate',
  parent_id: '',
};

export default function SecuritySettingsModal({ lang = 'ps', profile }) {
  const isEnglish = lang === 'en';
  const isDari = lang === 'dr';
  const isRtl = !isEnglish;
  const isSuperAdmin = profile?.role === 'super_admin';
  const tr = (ps, dr, en) => (isEnglish ? en : isDari ? dr : ps);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState('tree');
  const [form, setForm] = useState(EMPTY_FORM);
  const [expanded, setExpanded] = useState({});

  const ministryRoot = units.find((unit) => unit.unit_type === 'ministry') || null;
  const loadUnits = async () => {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('departments')
      .select('*')
      .order('name', { ascending: true });
    if (queryError) {
      setError(queryError.message);
    } else {
      setUnits(data || []);
      setError('');
      const root = (data || []).find((unit) => unit.unit_type === 'ministry');
      setForm((current) => current.id || current.parent_id || !root ? current : { ...current, parent_id: root.id });
      setExpanded((current) => {
        const next = { ...current };
        (data || []).forEach((unit) => {
          if (next[unit.id] === undefined) next[unit.id] = true;
        });
        return next;
      });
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
    map.forEach((children) => children.sort((a, b) => getUnitLabel(a, lang).localeCompare(getUnitLabel(b, lang))));
    return map;
  }, [units, lang]);
  const rootUnits = childrenByParent.get(null) || [];
  const formPath = form.parent_id ? getUnitPath(units, form.parent_id, lang) : [];

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, parent_id: ministryRoot?.id || '' });
    setError('');
  };

  const startEdit = (unit) => {
    setForm({
      id: unit.id,
      name: unit.name || '',
      name_ps: unit.name_ps || '',
      name_dr: unit.name_dr || '',
      name_en: unit.name_en || '',
      unit_type: unit.unit_type || 'directorate',
      parent_id: unit.parent_id || '',
    });
    setNotice('');
  };

  const saveUnit = async (event) => {
    event.preventDefault();
    if (!isSuperAdmin) return;
    if (!form.name.trim()) {
      setError(tr('د واحد اصلي نوم اړین دی.', 'نام اصلی واحد الزامی است.', 'A unit name is required.'));
      return;
    }
    const parentUnit = units.find((unit) => unit.id === form.parent_id);
    if (!parentUnit || !allowedParentTypes.includes(parentUnit.unit_type)) {
      setError(tr('د دې واحد لپاره د سلسلې مناسب مافوق وټاکئ.', 'برای این واحد، مرجع مافوق معتبر انتخاب کنید.', 'Select a valid parent for this unit type.'));
      return;
    }
    if (form.id && form.parent_id && isUnitDescendant(units, form.parent_id, form.id)) {
      setError(tr('واحد خپل اولاد یا ځان ته مافوق کېدای نه شي.', 'یک واحد نمی‌تواند والد خودش یا یکی از فرزندانش باشد.', 'A unit cannot be parented to itself or one of its descendants.'));
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    const values = {
      name: form.name.trim(),
      name_ps: form.name_ps.trim() || null,
      name_dr: form.name_dr.trim() || null,
      name_en: form.name_en.trim() || null,
      unit_type: form.unit_type,
      parent_id: form.parent_id,
    };
    const query = form.id
      ? supabase.from('departments').update(values).eq('id', form.id)
      : supabase.from('departments').insert(values);
    const { error: saveError } = await query;
    if (saveError) {
      setError(saveError.message);
    } else {
      setNotice(tr('تشکیلاتي واحد ثبت شو.', 'واحد تشکیلاتی ثبت شد.', 'Organizational unit saved.'));
      resetForm();
      await loadUnits();
    }
    setSaving(false);
  };

  const deleteUnit = async (unit) => {
    if (!isSuperAdmin) return;
    if (unit.unit_type === 'ministry') {
      setError(tr('د وزارت اصلي ونه نه شي حذف کېدای.', 'ریشه وزارت قابل حذف نیست.', 'The ministry root cannot be deleted.'));
      return;
    }
    const childCount = (childrenByParent.get(unit.id) || []).length;
    if (childCount) {
      setError(tr('لومړی د دې واحد فرعي واحدونه بل مافوق ته ولېږدوئ یا یې حذف کړئ.', 'ابتدا واحدهای فرعی را منتقل یا حذف کنید.', 'Move or delete this unit’s child units first.'));
      return;
    }
    if (!window.confirm(tr(`ایا "${getUnitLabel(unit, lang)}" حذف شي؟`, `واحد «${getUnitLabel(unit, lang)}» حذف شود؟`, `Delete "${getUnitLabel(unit, lang)}"?`))) return;
    setError('');
    setNotice('');
    const { error: deleteError } = await supabase.from('departments').delete().eq('id', unit.id);
    if (deleteError) setError(deleteError.message);
    else {
      setNotice(tr('واحد حذف شو.', 'واحد حذف شد.', 'Unit deleted.'));
      await loadUnits();
    }
  };

  const renderNode = (unit, depth = 0) => {
    const children = childrenByParent.get(unit.id) || [];
    const isExpanded = Boolean(expanded[unit.id]);
    return (
      <li key={unit.id} className="min-w-0">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm" style={{ marginInlineStart: `${depth * 18}px` }}>
          <button type="button" aria-label={isExpanded ? 'Collapse branch' : 'Expand branch'} onClick={() => setExpanded((state) => ({ ...state, [unit.id]: !state[unit.id] }))} className="rounded-md p-1 text-slate-600 hover:bg-slate-100">
            {children.length ? isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} /> : <span className="block h-4 w-4" />}
          </button>
          <GitBranch size={15} className="shrink-0 text-[#0B3A70]" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold text-slate-900">{getUnitLabel(unit, lang)}</div>
            <div className="text-[10px] text-slate-500">{UNIT_TYPES.find((type) => type.id === unit.unit_type)?.[lang] || unit.unit_type}</div>
          </div>
          {isSuperAdmin && unit.unit_type !== 'ministry' && (
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" aria-label="Edit unit" onClick={() => startEdit(unit)} className="rounded-lg p-2 text-sky-800 hover:bg-sky-50"><Edit3 size={15} /></button>
              <button type="button" aria-label="Delete unit" onClick={() => deleteUnit(unit)} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button>
            </div>
          )}
        </div>
        {isExpanded && children.length > 0 && <ul className="mt-2 space-y-2">{children.map((child) => renderNode(child, depth + 1))}</ul>}
      </li>
    );
  };

  if (!isSuperAdmin) return null;

  return (
    <section dir={isRtl ? 'rtl' : 'ltr'} className="space-y-4 rounded-2xl border border-slate-200 bg-[#FAF8F2] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#0B3A70]">{tr('ریاستونه او څانګې', 'ریاست‌ها و بخش‌ها', 'Directorates & Units')}</h2>
          <p className="mt-1 text-xs text-slate-600">{tr('تشکیلاتي ونه / Tree Structure — د عمودي سلسلې او مافوق اړیکې اداره', 'تشکیلاتی درخت / Tree Structure — مدیریت سلسله عمودی و مرجع مافوق', 'Manage the ministry’s parent-child chain of command.')}</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
          <button type="button" onClick={() => setView('tree')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${view === 'tree' ? 'bg-[#0B3A70] text-white' : 'text-slate-700'}`}><GitBranch size={14} />{tr('تشکیلاتي ونه / Tree View', 'تشکیلاتی درخت / Tree View', 'Tree View')}</button>
          <button type="button" onClick={() => setView('list')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${view === 'list' ? 'bg-[#0B3A70] text-white' : 'text-slate-700'}`}><List size={14} />{tr('لړلیک', 'فهرست', 'List')}</button>
        </div>
      </div>

      {(error || notice) && <div role="status" className={`rounded-xl border px-3 py-2 text-xs font-bold ${error ? 'border-red-300 bg-red-50 text-red-800' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>{error || notice}</div>}

      <form onSubmit={saveUnit} className="space-y-3 rounded-xl border border-[#C8A24A]/50 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-800">{form.id ? tr('واحد تعدیل کړئ', 'ویرایش واحد', 'Edit Unit') : tr('+ نوي ریاست ثبت کړئ', '+ ثبت ریاست جدید', '+ Add Unit')}</h3>
          {form.id && <button type="button" aria-label="Cancel edit" onClick={resetForm} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><X size={16} /></button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-bold text-slate-700">{tr('اصلي نوم *', 'نام اصلی *', 'Canonical name *')}<input required value={form.name} onChange={(event) => setForm((state) => ({ ...state, name: event.target.value }))} className="input-box mt-1 w-full" /></label>
          <label className="text-xs font-bold text-slate-700">{tr('پښتو نوم', 'نام پشتو', 'Pashto name')}<input value={form.name_ps} onChange={(event) => setForm((state) => ({ ...state, name_ps: event.target.value }))} className="input-box mt-1 w-full" /></label>
          <label className="text-xs font-bold text-slate-700">{tr('دري نوم', 'نام دری', 'Dari name')}<input value={form.name_dr} onChange={(event) => setForm((state) => ({ ...state, name_dr: event.target.value }))} className="input-box mt-1 w-full" /></label>
          <label className="text-xs font-bold text-slate-700">{tr('انګلیسي نوم', 'نام انگلیسی', 'English name')}<input dir="ltr" value={form.name_en} onChange={(event) => setForm((state) => ({ ...state, name_en: event.target.value }))} className="input-box mt-1 w-full" /></label>
          <label className="text-xs font-bold text-slate-700">{tr('د تشکیلاتي واحد ډول', 'نوعیت واحد تشکیلاتی', 'Unit type')}<select value={form.unit_type} onChange={(event) => setForm((state) => { const unitType = event.target.value; const parent = units.find((unit) => unit.id === state.parent_id); return { ...state, unit_type: unitType, parent_id: parent && (PARENT_TYPES_BY_UNIT_TYPE[unitType] || []).includes(parent.unit_type) ? state.parent_id : '' }; })} className="input-box mt-1 w-full">{UNIT_TYPES.filter((type) => type.id !== 'ministry').map((type) => <option key={type.id} value={type.id}>{type[lang]}</option>)}</select></label>
          <label className="text-xs font-bold text-slate-700">{tr('مافوق شاخ / مرجع ارتباطی', 'شاخه مافوق / مرجع ارتباطی', 'Parent branch / reporting unit')}<select value={form.parent_id} onChange={(event) => setForm((state) => ({ ...state, parent_id: event.target.value }))} className="input-box mt-1 w-full"><option value="">{tr('مافوق وټاکئ', 'مرجع مافوق را انتخاب کنید', 'Select parent')}</option>{UNIT_TYPES.filter((type) => allowedParentTypes.includes(type.id)).map((type) => <optgroup key={type.id} label={type[lang]}>{unitOptions.filter((unit) => unit.unit_type === type.id && unit.id !== form.id).map((unit) => <option key={unit.id} value={unit.id}>{unit.path.join(' ➔ ')}</option>)}</optgroup>)}</select></label>
        </div>
        <div className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900"><span className="me-1">{tr('مسیر زنده:', 'ژوندۍ لاره:', 'Live path:')}</span>{[...(form.parent_id ? formPath : ministryRoot ? [getUnitLabel(ministryRoot, lang)] : []), form.name_ps || form.name || tr('نوی واحد', 'واحد جدید', 'New unit')].join(' ➔ ')}</div>
        <button type="submit" disabled={saving || loading} className="inline-flex items-center gap-2 rounded-xl bg-[#0B3A70] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60"><Plus size={15} />{saving ? '…' : tr('ثبت / خوندي کول', 'ثبت / ذخیره', 'Save unit')}</button>
      </form>

      <div className="max-h-[55vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
        {loading ? <p className="p-4 text-center text-xs text-slate-500">…</p> : units.length === 0 ? <p className="p-4 text-center text-xs text-slate-500">{tr('تشکیلاتي واحدونه نه دي ثبت شوي.', 'واحد تشکیلاتی ثبت نشده است.', 'No organizational units found.')}</p> : view === 'tree' ? <ul className="space-y-2">{rootUnits.map((unit) => renderNode(unit))}</ul> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-start text-xs"><thead><tr className="border-b bg-white text-slate-600"><th className="p-2">{tr('واحد', 'واحد', 'Unit')}</th><th className="p-2">{tr('بشپړه لاره', 'مسیر کامل', 'Full path')}</th><th className="p-2">{tr('عملیات', 'عملیات', 'Actions')}</th></tr></thead><tbody className="divide-y divide-slate-200">{units.map((unit) => <tr key={unit.id}><td className="p-2 font-bold">{getUnitLabel(unit, lang)}</td><td className="p-2 text-slate-600">{getUnitPath(units, unit.id, lang).join(' ➔ ')}</td><td className="p-2">{unit.unit_type !== 'ministry' && <div className="flex gap-1"><button type="button" aria-label="Edit unit" onClick={() => startEdit(unit)} className="rounded-lg p-2 text-sky-800 hover:bg-sky-50"><Edit3 size={15} /></button><button type="button" aria-label="Delete unit" onClick={() => deleteUnit(unit)} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button></div>}</td></tr>)}</tbody></table></div>
        )}
      </div>
    </section>
  );
}
