import React, { useEffect, useMemo, useState } from 'react';
import { X, Send, Printer, Upload, FileText, CheckCircle2, Eye, ExternalLink, Plus, ArrowUpRight, ArrowDownLeft, Award, ShieldCheck, KeyRound } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { analyzeDocumentTime } from '../utils/timeEngine.js';
import {
  buildDownwardDispatchChain,
  buildLegacyMinistryRecipients,
  buildUpwardMinutingChain,
  findProfileUnit,
  flattenUnitTree,
  getPermissionsByGrade,
  getUnitLabel,
  getVerticalTargets,
  inferProfileGrade,
} from '../utils/ministryHierarchy.js';

const ROUTING_ACTIONS = {
  approval: { type: 'VERTICAL_APPROVAL', ps: 'تاییدول', dr: 'تأیید', en: 'Approval', vertical: true },
  signature: { type: 'VERTICAL_SIGNATURE', ps: 'لاسلیک', dr: 'امضا', en: 'Signature', vertical: true },
  dispatch: { type: 'HORIZONTAL_DISPATCH', ps: 'مرسل الیه / استول', dr: 'مرسل‌الیه / ارسال', en: 'Dispatch', vertical: false },
  cc: { type: 'HORIZONTAL_CC', ps: 'کاپي / CC', dr: 'کاپی / CC', en: 'Copy / CC', vertical: false },
  coordination: { type: 'HORIZONTAL_COORDINATION', ps: 'هماهنګي / نظرخواهي', dr: 'هماهنگی / نظرخواهی', en: 'Coordination / Consultation', vertical: false },
};

const WORKFLOW_STAGES = [
  { id: 'draft', ps: 'مسوده', dr: 'پیش‌نویس', en: 'Draft' },
  { id: 'received', ps: 'ترلاسه شوی', dr: 'دریافت شد', en: 'Received' },
  { id: 'referred', ps: 'راجع شوی', dr: 'راجع شده', en: 'Referred' },
  { id: 'revision_paused', ps: 'اصلاحات (ساعت درول)', dr: 'اصلاحات (توقف ساعت)', en: 'Revisions (Paused)' },
  { id: 'archived', ps: 'حفظیه', dr: 'حفظیه', en: 'Archived' },
  { id: 'answered', ps: 'ځواب شوی', dr: 'جواب شده', en: 'Answered' },
  { id: 'forwarded', ps: 'فارورډ شوی', dr: 'فارورد شده', en: 'Forwarded' },
  { id: 'finalized', ps: 'نهایی شوی', dr: 'نهایی شده', en: 'Finalized' },
];

const ROUTING_EVENT_LABELS = {
  CLOCK_PAUSE: { ps: 'اصلاحاتو ته استول (ساعت درول)', dr: 'ارسال به اصلاحات (توقف ساعت)', en: 'Sent for Revisions (Clock Paused)' },
  CLOCK_RESUME: { ps: 'ساعت بیا فعال شو', dr: 'ساعت دوباره فعال شد', en: 'Clock Resumed' },
  TRACKING_APPROVED: { ps: 'د تعقیب ټیم تایید', dr: 'تأیید تیم تعقیب', en: 'Tracking Team Approved' },
  MINISTER_FLAGGED: { ps: 'وزیر صاحب ته د ځنډ نښه', dr: 'نشان تأخیر برای مقام وزارت', en: 'Flagged for Minister' },
  MINISTER_RESOLVED: { ps: 'د وزیر صاحب تصمیم ثبت شو', dr: 'تصمیم مقام وزارت ثبت شد', en: 'Minister Decision Recorded' },
  MINUTE_APPROVE_UP: { ps: 'په مینوټ کې تایید او پورته لېږل', dr: 'تأیید در مینوټ و ارجاع صعودی', en: 'Minuting Approved & Routed Up' },
  SPECIAL_MINISTER_DECREE: { ps: 'د مقام وزارت خاص حکم', dr: 'حکم خاص مقام محترم وزارت', en: 'Special Ministerial Decree' },
  DOWNWARD_DISPATCH_RETURN: { ps: 'بېرته صادرېدو ته لېږل (صادره)', dr: 'بازگشت به مبدا جهت صدور رسمی (صادره)', en: 'Returned Downward for Official Dispatch' },
  VERTICAL_APPROVAL: ROUTING_ACTIONS.approval,
  VERTICAL_SIGNATURE: ROUTING_ACTIONS.signature,
  HORIZONTAL_DISPATCH: ROUTING_ACTIONS.dispatch,
  HORIZONTAL_CC: ROUTING_ACTIONS.cc,
  HORIZONTAL_COORDINATION: ROUTING_ACTIONS.coordination,
};

function formatRoutingTypeLabel(rawType, lang) {
  const mapped = ROUTING_EVENT_LABELS[(rawType || '').trim()];
  if (mapped) return mapped[lang] || mapped.ps;
  return rawType || (lang === 'en' ? 'Action' : 'اجراآت');
}

export default function DocTrackingModal({ doc, onClose, onUpdated, user, profile, lang = 'ps' }) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeStage, setActiveStage] = useState(doc?.completion_date ? 'finalized' : 'received');
  const [customStageInput, setCustomStageInput] = useState('');
  const [previewScan, setPreviewScan] = useState(null);
  const [showAddRow, setShowAddRow] = useState(true);

  const [fromEntity, setFromEntity] = useState(doc?.sender_receiver || '');
  const [departmentUnits, setDepartmentUnits] = useState([]);
  const [unitLoadError, setUnitLoadError] = useState('');
  const [routingIntent, setRoutingIntent] = useState('dispatch');
  const [targetUnitId, setTargetUnitId] = useState('');
  const [routingError, setRoutingError] = useState('');
  const [instructionNote, setInstructionNote] = useState('');
  const [delayReason, setDelayReason] = useState(doc?.delay_reason || '');
  const [isAchieved, setIsAchieved] = useState(Boolean(doc?.completion_date));
  const [completionDate, setCompletionDate] = useState(doc?.completion_date || new Date().toISOString().split('T')[0]);
  const [stageScanFile, setStageScanFile] = useState(null);
  const currentUnit = useMemo(() => findProfileUnit(departmentUnits, profile), [departmentUnits, profile]);
  const verticalRecipients = useMemo(
    () => getVerticalTargets(departmentUnits, profile).map((unit) => ({
      id: unit.id,
      label: getUnitLabel(unit, lang),
      path: flattenUnitTree(departmentUnits, lang).find((item) => item.id === unit.id)?.path || [],
    })),
    [departmentUnits, profile, lang]
  );
  const horizontalRecipients = useMemo(() => {
    const databaseRecipients = flattenUnitTree(departmentUnits, lang).map((unit) => ({
      id: unit.id,
      label: unit.label,
      path: unit.path,
    }));
    const knownLabels = new Set(databaseRecipients.map((item) => item.label.trim().toLocaleLowerCase()));
    return [
      ...databaseRecipients,
      ...buildLegacyMinistryRecipients(MUDH_ORGANOGRAM, lang).filter(
        (item) => !knownLabels.has(item.label.trim().toLocaleLowerCase())
      ),
    ];
  }, [departmentUnits, lang]);
  const activeRecipients = ROUTING_ACTIONS[routingIntent].vertical ? verticalRecipients : horizontalRecipients;
  const selectedRecipient = activeRecipients.find((recipient) => recipient.id === targetUnitId) || null;

  const userGrade = useMemo(() => inferProfileGrade(profile, currentUnit), [profile, currentUnit]);
  const upwardChain = useMemo(
    () => buildUpwardMinutingChain(departmentUnits, profile, currentUnit, lang),
    [departmentUnits, profile, currentUnit, lang]
  );
  const downwardChain = useMemo(
    () => buildDownwardDispatchChain(departmentUnits, history, currentUnit, lang),
    [departmentUnits, history, currentUnit, lang]
  );
  const userGradePermissions = useMemo(
    () => getPermissionsByGrade(userGrade, lang, upwardChain.directBypass),
    [userGrade, lang, upwardChain.directBypass]
  );

  const fetchHistory = async () => {
    if (!doc?.id) return;
    setLoading(true);
    const { data } = await supabase.from('document_routing').select('*').eq('document_id', doc.id).order('created_at', { ascending: true });
    setHistory(data || []);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const fetchUnits = async () => {
      const { data, error } = await supabase.from('departments').select('*').order('name', { ascending: true });
      if (!active) return;
      if (error) setUnitLoadError(error.message);
      else {
        setDepartmentUnits(data || []);
        setUnitLoadError('');
      }
    };
    fetchUnits();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (doc) {
      setFromEntity(doc.sender_receiver || '');
      setDelayReason(doc.delay_reason || '');
      setIsAchieved(Boolean(doc.completion_date));
      const isDocPaused = (doc.execution_status || doc.status || '').toLowerCase() === 'revision_paused';
      setActiveStage(doc.completion_date ? 'finalized' : isDocPaused ? 'revision_paused' : 'received');
      setCustomStageInput('');
      fetchHistory();
    }
  }, [doc]);

  if (!doc) return null;

  const existingScans = Array.isArray(doc.stage_scans) ? doc.stage_scans : [];
  const timeInfo = analyzeDocumentTime(doc, history, lang);
  const trackingCode = doc.qr_code_hash || `MUDH-${String(doc.letter_number || '001')}`;
  const isUrgent = doc.project_complexity === 'high';

  const handleStageClick = async (st) => {
    setActiveStage(st.id);
    const isFinal = st.id === 'finalized' || st.id === 'answered';
    const isPauseStage = st.id === 'revision_paused';
    const nextStatus = st.id === 'archived'
      ? 'suspended'
      : isPauseStage
      ? 'revision_paused'
      : isFinal
      ? 'completed_ontime'
      : 'in_progress';

    const signer = lang === 'en' ? profile?.full_name_en || 'Ehsanullah Alokozai' : profile?.full_name || 'احسان الله الکوزی';
    if (isPauseStage && !timeInfo.isPaused) {
      await supabase.from('document_routing').insert([{
        document_id: doc.id,
        step_order: history.length + 1,
        from_entity: doc.sender_receiver || '—',
        to_entity: doc.sender_receiver || '—',
        routing_type: 'CLOCK_PAUSE',
        instruction_note: lang === 'ps' ? 'اصلاحاتو ته استول شوی — ساعت ودرول شو' : 'ارسال به اصلاحات — ساعت متوقف شد',
        digital_signature: signer,
        created_by: user?.id || null,
      }]);
    } else if (!isPauseStage && timeInfo.isPaused) {
      await supabase.from('document_routing').insert([{
        document_id: doc.id,
        step_order: history.length + 1,
        from_entity: doc.sender_receiver || '—',
        to_entity: doc.sender_receiver || '—',
        routing_type: 'CLOCK_RESUME',
        instruction_note: lang === 'ps' ? 'ساعت بیا فعال شو' : 'ساعت دوباره فعال شد',
        digital_signature: signer,
        created_by: user?.id || null,
      }]);
    }

    await supabase.from('documents').update({
      current_stage: st[lang] || st.ps,
      status: nextStatus,
      execution_status: nextStatus,
      ...(isFinal && !doc.completion_date ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
    }).eq('id', doc.id);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };

  const handleSaveCustomStage = async () => {
    const clean = customStageInput.trim();
    if (!clean) return;
    await supabase.from('documents').update({
      current_stage: clean,
    }).eq('id', doc.id);
    setCustomStageInput('');
    if (onUpdated) onUpdated();
  };
  const handleForward = async (e) => {
    e.preventDefault();
    if (!selectedRecipient) {
      setRoutingError(lang === 'en' ? 'Select a valid recipient for this routing type.' : 'د دې مسیر لپاره معتبره مرجع وټاکئ.');
      return;
    }
    if (ROUTING_ACTIONS[routingIntent].vertical && !verticalRecipients.some((recipient) => recipient.id === selectedRecipient.id)) {
      setRoutingError(lang === 'en' ? 'Approval and signature must go to an ancestor in your own branch.' : 'تایید او لاسلیک باید یوازې ستاسو د خپلې څانګې مافوق ته واستول شي.');
      return;
    }
    setSubmitting(true);
    setRoutingError('');
    const nextStep = existingScans.length + 1;
    let uploadedScanUrl = null;
    const targetPath = selectedRecipient.path.join(' ➔ ');
    const routingAction = ROUTING_ACTIONS[routingIntent];
    const sourceEntity = currentUnit ? getUnitLabel(currentUnit, lang) : fromEntity.trim() || '—';

    if (stageScanFile) {
      const ext = stageScanFile.name.split('.').pop();
      const path = `stages/${doc.id}_step_${nextStep}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('documents_scans').upload(path, stageScanFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('documents_scans').getPublicUrl(path);
        uploadedScanUrl = pub?.publicUrl || null;
      }
    }

    const updatedScans = [...existingScans];
    if (uploadedScanUrl) {
      updatedScans.push({ step: nextStep, label: `${targetPath} (${routingAction[lang]})`, url: uploadedScanUrl, uploaded_at: new Date().toISOString() });
    }

    const signer = lang === 'en' ? profile?.full_name_en || 'Ehsanullah Alokozai' : profile?.full_name || 'احسان الله الکوزی';
    const { error: routeError } = await supabase.from('document_routing').insert([{
      document_id: doc.id,
      step_order: history.length + 1,
      from_entity: sourceEntity,
      to_entity: targetPath,
      routing_type: routingAction.type,
      instruction_note: instructionNote.trim() || null,
      delay_reason: delayReason.trim() || null,
      scan_url: uploadedScanUrl,
      digital_signature: signer,
      created_by: user?.id || null,
    }]);
    if (routeError) {
      setRoutingError(routeError.message);
      setSubmitting(false);
      return;
    }

    const nextStatus = isAchieved ? (timeInfo.isDelayed ? 'completed_delayed' : 'completed_ontime') : 'in_progress';
    const { error: documentError } = await supabase.from('documents').update({
      sender_receiver: targetPath,
      current_stage: isAchieved
        ? (lang === 'ps' ? 'نهایی شوی / تحقق' : lang === 'dr' ? 'نهایی شده' : 'Finalized')
        : `${targetPath} — ${routingAction[lang]}`,
      completion_date: isAchieved ? completionDate : null,
      delay_reason: delayReason.trim() || null,
      stage_scans: updatedScans,
      status: nextStatus,
      execution_status: nextStatus,
    }).eq('id', doc.id);
    if (documentError) {
      setRoutingError(documentError.message);
      setSubmitting(false);
      await fetchHistory();
      return;
    }

    setActiveStage(isAchieved ? 'finalized' : 'referred');
    setFromEntity(targetPath);
    setTargetUnitId('');
    setInstructionNote('');
    setStageScanFile(null);
    setSubmitting(false);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };

  const handleTwoWayQuickRoute = async (mode) => {
    if (!doc?.id) return;
    setSubmitting(true);
    setRoutingError('');

    const signer = lang === 'en' ? profile?.full_name_en || profile?.full_name || 'Officer' : profile?.full_name || 'احسان الله الکوزی';
    const sourceLabel = currentUnit ? getUnitLabel(currentUnit, lang) : fromEntity.trim() || 'MUDH';

    let toEntity = '';
    let routingType = 'MINUTE_APPROVE_UP';
    let notePrefix = '';
    let nextDocStatus = 'in_progress';
    let nextStage = '';

    if (mode === 'upward') {
      const nextStep = upwardChain.immediateNext || upwardChain.ministerStep;
      toEntity = nextStep ? nextStep.label : (lang === 'en' ? 'Office of the Minister' : 'مقام محترم وزارت');
      routingType = 'MINUTE_APPROVE_UP';
      notePrefix = lang === 'ps' ? 'په مینوټ کې تایید او پورته مرجع ته واستول شو' : lang === 'dr' ? 'در مینوټ تأیید و به مرجع مافوق ارسال شد' : 'Minuting approved & routed upward';
      nextStage = `${toEntity} — ${notePrefix}`;
    } else if (mode === 'special_decree') {
      const minStep = upwardChain.ministerStep;
      toEntity = minStep ? minStep.label : (lang === 'en' ? 'Office of the Minister (Special Decree)' : 'مقام محترم وزارت (خاص حکم)');
      routingType = 'SPECIAL_MINISTER_DECREE';
      notePrefix = lang === 'ps' ? 'د مقام محترم وزارت خاص حکم لپاره مستقیماً وړاندې شو' : lang === 'dr' ? 'جهت حکم خاص به مقام محترم وزارت ارسال شد' : 'Escalated for Special Ministerial Decree';
      nextStage = `${toEntity} — ${notePrefix}`;
    } else if (mode === 'downward_return') {
      const returnTarget = downwardChain[0]?.label || doc.sender_receiver || sourceLabel;
      toEntity = returnTarget;
      routingType = 'DOWNWARD_DISPATCH_RETURN';
      notePrefix = lang === 'ps' ? 'له لاسلیک وروسته بېرته صادرېدو (صادره) ته راواستول شو' : lang === 'dr' ? 'پس از امضا جهت صدور رسمی (صادره) برگشت داده شد' : 'Approved & returned downward for Official Dispatch (Sadira)';
      nextDocStatus = timeInfo.isDelayed ? 'completed_delayed' : 'completed_ontime';
      nextStage = lang === 'ps' ? `صادره — ${toEntity}` : lang === 'dr' ? `صادره — ${toEntity}` : `Dispatched — ${toEntity}`;
    }

    const { error: rErr } = await supabase.from('document_routing').insert([{
      document_id: doc.id,
      step_order: history.length + 1,
      from_entity: sourceLabel,
      to_entity: toEntity,
      routing_type: routingType,
      instruction_note: instructionNote.trim() || notePrefix,
      digital_signature: signer,
      created_by: user?.id || null,
    }]);

    if (rErr) {
      setRoutingError(rErr.message);
      setSubmitting(false);
      return;
    }

    await supabase.from('documents').update({
      sender_receiver: toEntity,
      current_stage: nextStage,
      status: nextDocStatus,
      execution_status: nextDocStatus,
      ...(mode === 'downward_return' ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
    }).eq('id', doc.id);

    setInstructionNote('');
    setSubmitting(false);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-2 sm:p-4">
      <div dir={isRtl ? 'rtl' : 'ltr'} className="my-auto max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-300 bg-[#F1F5F9] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0B3A70] px-3 py-1 font-mono text-xs font-extrabold text-white">{doc.letter_number}</span>
            <span className="text-xs font-bold text-slate-600">{doc.doc_type || 'مکتوب رسمي'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D5CAE] px-3 py-1.5 text-xs font-bold text-white">
              <Printer size={14} /><span>چاپ</span>
            </button>
            <button type="button" onClick={onClose} className="rounded-lg bg-slate-200 p-1.5 text-slate-700"><X size={18} /></button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-slate-200 bg-[#F8FAFC] px-3 py-2.5">
          {WORKFLOW_STAGES.map((st) => (
            <button key={st.id} type="button" onClick={() => handleStageClick(st)} className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${activeStage === st.id ? 'bg-[#0B3A70] text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>
              {st[lang] || st.ps}
            </button>
          ))}
          <div className="flex items-center gap-1 ms-2">
            <input
              type="text"
              value={customStageInput}
              onChange={(e) => setCustomStageInput(e.target.value)}
              placeholder={lang === 'ps' ? 'د مرحلې آزاد نوم...' : lang === 'dr' ? 'نام آزاد مرحله...' : 'Custom stage...'}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-[#0B3A70]"
            />
            <button
              type="button"
              onClick={handleSaveCustomStage}
              className="rounded-lg bg-[#C8A24A] px-2.5 py-1 text-xs font-extrabold text-[#0F172A] hover:brightness-105"
            >
              {lang === 'ps' ? 'ثبت' : lang === 'dr' ? 'ثبت' : 'Set'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-white px-4 py-2.5 text-[11px] sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 px-3 py-1.5">
            <span className="block font-bold text-slate-500">{lang === 'ps' ? 'تېر شوی فعال وخت' : lang === 'dr' ? 'زمان فعال گذشته' : 'Active Elapsed'}</span>
            <span className="font-extrabold text-[#0B3A70]">{timeInfo.elapsedFullYMD}</span>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-1.5">
            <span className="block font-bold text-slate-500">{lang === 'ps' ? 'ټاکل شوی مهلت' : lang === 'dr' ? 'مهلت تعیین‌شده' : 'Planned SLA'}</span>
            <span className="font-extrabold text-slate-800">{timeInfo.plannedFullYMD}</span>
          </div>
          <div className="rounded-lg bg-indigo-50 px-3 py-1.5">
            <span className="block font-bold text-indigo-600">{lang === 'ps' ? 'درول شوی وخت (Clock Pause)' : lang === 'dr' ? 'زمان متوقف‌شده' : 'Paused Time'}</span>
            <span className="font-extrabold text-indigo-900">{timeInfo.pausedFullYMD}</span>
          </div>
          <div className={`rounded-lg px-3 py-1.5 ${timeInfo.delayDays > 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
            <span className={`block font-bold ${timeInfo.delayDays > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {timeInfo.delayDays > 0 ? (lang === 'ps' ? 'ځنډ' : lang === 'dr' ? 'تأخیر' : 'Delay') : (lang === 'ps' ? 'پاتې وخت' : lang === 'dr' ? 'زمان باقی‌مانده' : 'Remaining')}
            </span>
            <span className={`font-extrabold ${timeInfo.delayDays > 0 ? 'text-red-800' : 'text-emerald-900'}`}>
              {timeInfo.delayDays > 0 ? timeInfo.delayFullYMD : timeInfo.remainingFullYMD}
            </span>
          </div>
        </div>

        <div className="space-y-4 p-3 sm:p-5">
          <div className="rounded-xl border border-slate-300 bg-white p-5 shadow-xs sm:p-7">
            <div className="grid grid-cols-[64px_1fr_64px] items-center gap-2 border-b border-slate-200 pb-4 sm:grid-cols-[84px_1fr_84px]">
              <img src="/EMARAT%20LOGO.webp" alt="Islamic Emirate emblem" className="h-16 w-16 object-contain sm:h-20 sm:w-20" />
              <div className="text-center">
                <div className="text-base font-extrabold text-slate-900 sm:text-xl">{lang === 'ps' ? 'د افغانستان اسلامي امارت' : 'امارت اسلامی افغانستان'}</div>
                <div className="mt-1 text-sm font-extrabold text-slate-800 sm:text-base">{lang === 'ps' ? 'د کور او ښار جوړولو وزارت' : 'وزارت شهرسازی و مسکن'}</div>
                <div className="mt-0.5 text-xs font-bold text-slate-600">{doc.sender_receiver || (lang === 'ps' ? 'د دفتر ریاست' : 'ریاست دفتر')}</div>
              </div>
              <img src="/MUDH%20LOGO.jpg" alt="MUDH" className="h-16 w-16 object-contain sm:h-20 sm:w-20" />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
              <div>نمبر: <span dir="ltr" className="font-mono text-[#0B3A70]">{doc.letter_number}</span></div>
              <div>نېټه: <span dir="ltr" className="font-mono">{doc.doc_date || doc.arrival_date || '—'}</span></div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-y border-slate-200 py-2 text-xs font-bold text-slate-700">
              <span>عادی: <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">{!isUrgent ? '✓' : ''}</span></span>
              <span>عاجل: <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">{isUrgent ? '✓' : ''}</span></span>
              <span>ابلاغیه: <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">{(doc.doc_type || '').includes('حکم') ? '✓' : ''}</span></span>
              <span>اطمینانیه: <span className="inline-block h-4 w-4 border border-slate-500" /></span>
              <span>محرم: <span className="inline-block h-4 w-4 border border-slate-500" /></span>
            </div>

            <div className="mt-4">
              <p className="quranic text-center text-lg font-bold text-slate-800">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="font-extrabold text-slate-900">مرسل الیه: <span className="text-[#0B3A70]">{doc.sender_receiver || '—'}</span></div>
                  <div className="font-extrabold text-slate-900">موضوع: <span>{doc.subject}</span></div>
                </div>
                <div className="flex flex-col items-center rounded-lg border border-slate-200 p-1.5">
                  <QRCodeSVG value={`https://pages.dev{trackingCode}`} size={64} />
                  <span dir="ltr" className="mt-1 font-mono text-[9px] text-slate-500">{trackingCode}</span>
                </div>
              </div>
              <div className="mt-4 min-h-[70px] rounded-lg bg-slate-50/70 p-3 text-xs leading-6 text-slate-800 sm:text-sm">
                {doc.minister_directive || doc.notes || doc.subject}
              </div>
              <div className="mt-6 border-t border-slate-300 pt-2 text-center text-[11px] font-semibold text-slate-600">
                افغانستان، کابل، مکروریان سوم — د کور او ښار جوړولو وزارت
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800">ضمیمه مکتوب او سکن شوي فایلونه</h3>
              <span className="text-[11px] font-bold text-slate-500">{existingScans.length} فایل</span>
            </div>
            {existingScans.length === 0 ? (
              <p className="text-xs text-slate-400">تر اوسه کوم سکن ضمیمه شوی نه دی.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {existingScans.map((sc, i) => (
                  <button key={i} type="button" onClick={() => setPreviewScan(sc)} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-start hover:border-[#0B3A70]">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">{sc.label || `سکن مرحله ${sc.step || i + 1}`}</div>
                        <div className="text-[10px] text-slate-500">Preview</div>
                      </div>
                    </div>
                    <span className="rounded bg-red-100 px-2 py-0.5 font-mono text-[10px] font-extrabold text-red-700">PDF / IMG</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {previewScan && (
            <div className="rounded-xl border-2 border-[#0B3A70] bg-white p-4 shadow-lg">
              <div className="mb-3 flex items-center justify-between border-b pb-2">
                <span className="text-xs font-extrabold text-[#0B3A70]">{previewScan.label}</span>
                <div className="flex items-center gap-2">
                  <a href={previewScan.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-3 py-1 text-xs font-bold text-white">
                    <ExternalLink size={13} /><span>Open</span>
                  </a>
                  <button type="button" onClick={() => setPreviewScan(null)} className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-bold">✕</button>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100 p-4 text-center">
                <FileText size={36} className="mb-2 text-slate-400" />
                <a href={previewScan.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-extrabold text-white">
                  <Eye size={14} /><span>Open</span>
                </a>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="border-b-2 border-[#0B3A70] pb-1 font-extrabold text-[#0B3A70]">راجع کول (ارجاعات)</span>
              <button type="button" onClick={() => setShowAddRow((v) => !v)} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B3A70]">
                <Plus size={14} /><span>نوې کرښه</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-extrabold text-slate-700">
                    <th className="px-2.5 py-2 text-start">تاریخ</th>
                    <th className="px-2.5 py-2 text-start">Created By</th>
                    <th className="px-2.5 py-2 text-start">مرجع / ریاست</th>
                    <th className="px-2.5 py-2 text-start">عنوان مرحله</th>
                    <th className="px-2.5 py-2 text-start">ملاحظات</th>
                    <th className="px-2.5 py-2 text-start">سکن</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-400">...</td></tr>
                  ) : history.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-400">تر اوسه ارجاع ثبت شوی نه دی.</td></tr>
                  ) : (
                    history.map((step) => (
                      <tr key={step.id} className="hover:bg-slate-50">
                        <td dir="ltr" className="whitespace-nowrap px-2.5 py-2 text-start font-mono text-[11px]">{new Date(step.created_at).toLocaleDateString()}</td>
                        <td className="px-2.5 py-2 font-semibold">{step.digital_signature}</td>
                        <td className="px-2.5 py-2 font-bold text-[#0B3A70]">{step.to_entity}</td>
                        <td className="px-2.5 py-2 font-semibold">{formatRoutingTypeLabel(step.routing_type, lang)}</td>
                        <td className="px-2.5 py-2 text-slate-600">{step.instruction_note || '—'}</td>
                        <td className="px-2.5 py-2">{step.scan_url ? <a href={step.scan_url} target="_blank" rel="noreferrer" className="font-bold text-emerald-700 underline">سکن {step.step_order}</a> : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Two-Way Official Document Routing Panel (Upward Minuting Approval -> Downward Dispatch) */}
            <div className="mb-4 rounded-xl border-2 border-[#C8A24A]/50 bg-[#FAF8F2] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A24A]/30 pb-2">
                <div className="flex items-center gap-2 font-extrabold text-[#0B3A70]">
                  <ShieldCheck size={16} className="text-[#B8892E]" />
                  <span>
                    {lang === 'ps'
                      ? 'د مینوټ تایید او بېرته صادرېدو دوه‌طرفه اتومات جریان'
                      : lang === 'dr'
                      ? 'جریان دوطرفه خودکار (تأیید مینوټ صعودی ➔ بازگشت برای صادره)'
                      : 'Two-Way Automated Routing (Upward Minuting ➔ Downward Dispatch)'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#0B3A70] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F4D77A]">
                  <Award size={11} />
                  <span>{userGradePermissions.levelLabel}</span>
                </span>
              </div>

              {upwardChain.directBypass && (
                <div className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-[11px] font-extrabold text-rose-800">
                  <KeyRound size={13} />
                  <span>{userGradePermissions.bypassNote}</span>
                </div>
              )}

              {/* Step-by-Step Visual Chain */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-slate-500">
                  {lang === 'ps' ? 'د پورته تګ سلسله:' : lang === 'dr' ? 'مسیر صعودی:' : 'Upward Chain:'}
                </span>
                {upwardChain.chain.map((step, i) => (
                  <React.Fragment key={step.id || i}>
                    {i > 0 && <span className="text-slate-400">➔</span>}
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-bold text-slate-800">
                      {step.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>

              {/* Quick Two-Way Action Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleTwoWayQuickRoute('upward')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3A70] px-3 py-2 text-[11px] font-extrabold text-[#F4D77A] shadow-xs hover:bg-[#134E8E] disabled:opacity-50"
                >
                  <ArrowUpRight size={14} />
                  <span>
                    {lang === 'ps'
                      ? 'په مینوټ کې تایید او پورته لېږل'
                      : lang === 'dr'
                      ? 'تأیید در مینوټ و ارجاع به بالا'
                      : 'Approve Minute & Route Up'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleTwoWayQuickRoute('special_decree')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-[11px] font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
                >
                  <Award size={14} />
                  <span>
                    {lang === 'ps'
                      ? 'خاص حکم (مستقیم مقام وزارت)'
                      : lang === 'dr'
                      ? 'حکم خاص (مستقیم مقام وزارت)'
                      : 'Special Ministerial Decree'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleTwoWayQuickRoute('downward_return')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-[11px] font-extrabold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
                >
                  <ArrowDownLeft size={14} />
                  <span>
                    {lang === 'ps'
                      ? 'بېرته صادرېدو ته لېږل (صادره)'
                      : lang === 'dr'
                      ? 'بازگشت جهت صدور رسمی (صادره)'
                      : 'Return Down for Official Dispatch'}
                  </span>
                </button>
              </div>
            </div>

            {showAddRow && (
              <form onSubmit={handleForward} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                {routingError && <div role="alert" className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-800">{routingError}</div>}
                {unitLoadError && <div role="alert" className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">{unitLoadError}</div>}
                <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button type="button" onClick={() => { setRoutingIntent('approval'); setTargetUnitId(''); setRoutingError(''); }} className={`rounded-lg border px-3 py-2 text-xs font-extrabold ${ROUTING_ACTIONS[routingIntent].vertical ? 'border-[#0B3A70] bg-[#0B3A70] text-white' : 'border-slate-300 bg-white text-slate-700'}`}>
                    عمودي تایید او افقي همغږي — د تایید او لاسلیک مسیر
                  </button>
                  <button type="button" onClick={() => { setRoutingIntent('dispatch'); setTargetUnitId(''); setRoutingError(''); }} className={`rounded-lg border px-3 py-2 text-xs font-extrabold ${!ROUTING_ACTIONS[routingIntent].vertical ? 'border-[#0B3A70] bg-[#0B3A70] text-white' : 'border-slate-300 bg-white text-slate-700'}`}>
                    د همغږۍ او ارتباط لاره
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">{ROUTING_ACTIONS[routingIntent].vertical ? 'عمودي تایید او افقي همغږي / Vertical Approval' : 'د همغږۍ او ارتباط لاره / Horizontal Coordination'}</label>
                    <select value={routingIntent} onChange={(e) => { setRoutingIntent(e.target.value); setTargetUnitId(''); setRoutingError(''); }} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                      {Object.entries(ROUTING_ACTIONS).filter(([, action]) => action.vertical === ROUTING_ACTIONS[routingIntent].vertical).map(([id, action]) => <option key={id} value={id}>{action[lang]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">{ROUTING_ACTIONS[routingIntent].vertical ? 'د خپلې څانګې مافوق / Vertical ancestor' : 'مرسل الیه / ریاستونه او څانګې'}</label>
                    <select required value={targetUnitId} onChange={(e) => setTargetUnitId(e.target.value)} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold">
                      <option value="">{lang === 'en' ? 'Select a unit' : 'مرجع وټاکئ'}</option>
                      {activeRecipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.path.join(' ➔ ')}</option>)}
                    </select>
                  </div>
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-900 sm:col-span-1">{selectedRecipient ? `مسیر: ${selectedRecipient.path.join(' ➔ ')}` : currentUnit ? `ستاسو څانګه: ${getUnitLabel(currentUnit, lang)}` : 'د کارکوونکي څانګه ونه پېژندل شوه'}</div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">ملاحظات / راپور</label>
                    <input type="text" value={instructionNote} onChange={(e) => setInstructionNote(e.target.value)} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5" />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">سکن مرحله {existingScans.length + 1}</label>
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-400 bg-white px-2.5 py-1.5 font-bold">
                      <Upload size={13} className="text-[#0B3A70]" />
                      <span className="truncate">{stageScanFile ? stageScanFile.name : 'انتخاب فایل...'}</span>
                      <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setStageScanFile(e.target.files?.[0] || null)} />
                    </label>
                  </div>
                  <div className="flex items-end gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-900">
                      <input type="checkbox" checked={isAchieved} onChange={(e) => setIsAchieved(e.target.checked)} />
                      <span>تکمیل شو</span>
                    </label>
                    <button type="submit" disabled={submitting || !selectedRecipient} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0B3A70] px-3 py-1.5 font-extrabold text-white disabled:opacity-50">
                      <Send size={13} /><span>{submitting ? '...' : 'ثبتول'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-xs">
            <h3 className="mb-2.5 font-extrabold text-slate-700">د فعالیتونو تاریخچه</h3>
            <div className="space-y-2 border-s-2 border-slate-200 ps-3">
              {history.map((h) => (
                <div key={h.id} className="text-slate-700">
                  <div className="font-bold text-slate-900">{h.digital_signature}</div>
                  <div>{h.from_entity} ➔ <span className="font-bold text-[#0B3A70]">{h.to_entity}</span> ({formatRoutingTypeLabel(h.routing_type, lang)})</div>
                  <div dir="ltr" className="text-start font-mono text-[10px] text-slate-400">{new Date(h.created_at).toLocaleString()}</div>
                </div>
              ))}
              <div className="text-slate-600">
                <div className="font-bold text-emerald-700">سند په سیستم کې ثبت شو</div>
                <div dir="ltr" className="text-start font-mono text-[10px] text-slate-400">
                  {doc.created_at ? new Date(doc.created_at).toLocaleString() : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
