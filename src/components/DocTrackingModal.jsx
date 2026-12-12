import React, { useEffect, useState } from 'react';
import {
  X,
  Send,
  Printer,
  Upload,
  FileText,
  CheckCircle2,
  Eye,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { analyzeDocumentTime } from '../utils/timeEngine.js';
import mudhLogo from '../../MUDH LOGO.jpg';
import ieaLogo from '../../EMARAT LOGO.webp';

const WORKFLOW_STAGES = [
  { id: 'draft', ps: 'مسوده', dr: 'پیش‌نویس', en: 'Draft' },
  { id: 'received', ps: 'ترلاسه شوی', dr: 'دریافت شد', en: 'Received' },
  { id: 'referred', ps: 'راجع شوی', dr: 'راجع شده', en: 'Referred' },
  { id: 'archived', ps: 'حفظیه', dr: 'حفظیه', en: 'Archived' },
  { id: 'answered', ps: 'ځواب شوی', dr: 'جواب شده', en: 'Answered' },
  { id: 'forwarded', ps: 'فارورډ شوی', dr: 'فارورد شده', en: 'Forwarded' },
  { id: 'finalized', ps: 'نهایی شوی', dr: 'نهایی شده', en: 'Finalized' },
];

export default function DocTrackingModal({ doc, onClose, onUpdated, user, profile, lang = 'ps' }) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [activeStage, setActiveStage] = useState(doc?.completion_date ? 'finalized' : 'received');
  const [previewScan, setPreviewScan] = useState(null);
  const [showAddRow, setShowAddRow] = useState(true);

  const [fromEntity, setFromEntity] = useState(doc?.sender_receiver || '');
  const [sectorId, setSectorId] = useState(MUDH_ORGANOGRAM[0]?.id || '');
  const [toEntity, setToEntity] = useState(MUDH_ORGANOGRAM[0]?.units[0]?.ps || '');
  const [routingType, setRoutingType] = useState(
    lang === 'ps' ? 'د اجراآتو لپاره' : lang === 'dr' ? 'جهت اجراآت' : 'For Execution'
  );
  const [instructionNote, setInstructionNote] = useState('');
  const [delayReason, setDelayReason] = useState(doc?.delay_reason || '');
  const [isAchieved, setIsAchieved] = useState(Boolean(doc?.completion_date));
  const [completionDate, setCompletionDate] = useState(
    doc?.completion_date || new Date().toISOString().split('T')[0]
  );
  const [stageScanFile, setStageScanFile] = useState(null);

  const selectedSector = MUDH_ORGANOGRAM.find((s) => s.id === sectorId) || MUDH_ORGANOGRAM[0];

  const handleSectorChange = (newId) => {
    setSectorId(newId);
    const sec = MUDH_ORGANOGRAM.find((s) => s.id === newId);
    if (sec && sec.units.length > 0) {
      setToEntity(sec.units[0][lang] || sec.units[0].ps);
    }
  };

  const fetchHistory = async () => {
    if (!doc?.id) return;
    setLoading(true);
    const { data } = await supabase
      .from('document_routing')
      .select('*')
      .eq('document_id', doc.id)
      .order('created_at', { ascending: true });
    setHistory(data || []);
    setLoading(false);
  };

  useEffect(() => {
    if (doc) {
      setFromEntity(doc.sender_receiver || '');
      setDelayReason(doc.delay_reason || '');
      setIsAchieved(Boolean(doc.completion_date));
      setActiveStage(doc.completion_date ? 'finalized' : 'received');
      fetchHistory();
    }
  }, [doc]);

  if (!doc) return null;

  const existingScans = Array.isArray(doc.stage_scans) ? doc.stage_scans : [];
  const timeInfo = analyzeDocumentTime(doc, history);
  const trackingCode = doc.qr_code_hash || `MUDH-${String(doc.letter_number || '001')}`;
  const isUrgent = doc.project_complexity === 'high';
  const handleStageClick = async (stageObj) => {
    setActiveStage(stageObj.id);
    const stageLabel = stageObj[lang] || stageObj.ps;
    const isFinal = stageObj.id === 'finalized' || stageObj.id === 'answered';
    const nextStatus =
      stageObj.id === 'archived'
        ? 'suspended'
        : isFinal
        ? 'completed_ontime'
        : 'in_progress';

    await supabase
      .from('documents')
      .update({
        current_stage: stageLabel,
        status: nextStatus,
        execution_status: nextStatus,
        ...(isFinal && !doc.completion_date
          ? { completion_date: new Date().toISOString().split('T')[0] }
          : {}),
      })
      .eq('id', doc.id);

    if (onUpdated) onUpdated();
  };

  const handleForward = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const nextStepNumber = existingScans.length + 1;
    let uploadedScanUrl = null;

    if (stageScanFile) {
      const ext = stageScanFile.name.split('.').pop();
      const path = `stages/${doc.id}_step_${nextStepNumber}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('documents_scans')
        .upload(path, stageScanFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('documents_scans').getPublicUrl(path);
        uploadedScanUrl = pub?.publicUrl || null;
      }
    }

    const updatedScans = [...existingScans];
    if (uploadedScanUrl) {
      updatedScans.push({
        step: nextStepNumber,
        label: `${toEntity} (${routingType})`,
        url: uploadedScanUrl,
        uploaded_at: new Date().toISOString(),
      });
    }

    const signer =
      lang === 'en'
        ? profile?.full_name_en || 'Ehsanullah Alokozai'
        : profile?.full_name || 'احسان الله الکوزی';

    await supabase.from('document_routing').insert([
      {
        document_id: doc.id,
        step_order: history.length + 1,
        from_entity: fromEntity.trim() || '—',
        to_entity: toEntity,
        routing_type: routingType,
        instruction_note: instructionNote.trim() || null,
        delay_reason: delayReason.trim() || null,
        scan_url: uploadedScanUrl,
        digital_signature: signer,
        created_by: user?.id || null,
      },
    ]);

    const finalCompletionDate = isAchieved ? completionDate : null;
    const nextStatus = isAchieved
      ? timeInfo.isDelayed
        ? 'completed_delayed'
        : 'completed_ontime'
      : 'in_progress';

    await supabase
      .from('documents')
      .update({
        sender_receiver: toEntity,
        current_stage: isAchieved
          ? lang === 'ps'
            ? 'نهایی شوی / تحقق'
            : 'نهایی شده'
          : `${toEntity} — ${routingType}`,
        completion_date: finalCompletionDate,
        delay_reason: delayReason.trim() || null,
        stage_scans: updatedScans,
        status: nextStatus,
        execution_status: nextStatus,
      })
      .eq('id', doc.id);

    setActiveStage(isAchieved ? 'finalized' : 'referred');
    setFromEntity(toEntity);
    setInstructionNote('');
    setStageScanFile(null);
    setSubmitting(false);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-2 sm:p-4">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="my-auto max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-300 bg-[#F1F5F9] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0B3A70] px-3 py-1 font-mono text-xs font-extrabold text-white">
              {doc.letter_number}
            </span>
            <span className="text-xs font-bold text-slate-600">{doc.doc_type || 'مکتوب رسمي'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D5CAE] px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
            >
              <Printer size={14} />
              <span>{lang === 'ps' ? 'چاپ' : lang === 'dr' ? 'چاپ' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-200 p-1.5 text-slate-700 hover:bg-slate-300"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-slate-200 bg-[#F8FAFC] px-3 py-2.5">
          {WORKFLOW_STAGES.map((st) => {
            const isCurrent = activeStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleStageClick(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  isCurrent
                    ? 'bg-[#0B3A70] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st[lang] || st.ps}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 p-3 sm:p-5">
          <div className="rounded-xl border border-slate-300 bg-white p-5 shadow-xs sm:p-7">
            <div className="grid grid-cols-[64px_1fr_64px] items-center gap-2 border-b border-slate-200 pb-4 sm:grid-cols-[84px_1fr_84px]">
              <img src={ieaLogo} alt="IEA" className="h-16 w-16 object-contain sm:h-20 sm:w-20" />

              <div className="text-center">
                <div className="text-base font-extrabold text-slate-900 sm:text-xl">
                  {lang === 'ps' ? 'د افغانستان اسلامي امارت' : 'امارت اسلامی افغانستان'}
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-800 sm:text-base">
                  {lang === 'ps' ? 'د کور او ښار جوړولو وزارت' : 'وزارت شهرسازی و مسکن'}
                </div>
                <div className="mt-0.5 text-xs font-bold text-slate-600">
                  {doc.sender_receiver || (lang === 'ps' ? 'د دفتر ریاست' : 'ریاست دفتر')}
                </div>
              </div>

              <img src={mudhLogo} alt="MUDH" className="h-16 w-16 object-contain sm:h-20 sm:w-20" />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
              <div>
                <span>{lang === 'ps' ? 'نمبر: ' : 'نمبر: '}</span>
                <span dir="ltr" className="font-mono text-[#0B3A70]">{doc.letter_number}</span>
              </div>
              <div>
                <span>{lang === 'ps' ? 'نېټه: ' : 'تاریخ: '}</span>
                <span dir="ltr" className="font-mono">{doc.doc_date || doc.arrival_date || '—'}</span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 border-y border-slate-200 py-2 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span>عادی:</span>
                <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">
                  {!isUrgent ? '✓' : ''}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span>عاجل:</span>
                <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">
                  {isUrgent ? '✓' : ''}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span>ابلاغیه:</span>
                <span className="inline-flex h-4 w-4 items-center justify-center border border-slate-500 text-[10px]">
                  {(doc.doc_type || '').includes('حکم') ? '✓' : ''}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span>اطمینانیه:</span>
                <span className="inline-block h-4 w-4 border border-slate-500" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span>محرم:</span>
                <span className="inline-block h-4 w-4 border border-slate-500" />
              </span>
            </div>

            <div className="mt-4">
              <p className="quranic text-center text-lg font-bold text-slate-800">
                بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
              </p>

              <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2 text-xs sm:text-sm">
                  <div className="font-extrabold text-slate-900">
                    {lang === 'ps' ? 'مرسل الیه / محترم: ' : 'به مرجع محترم: '}
                    <span className="text-[#0B3A70]">{doc.sender_receiver || '—'}</span>
                  </div>
                  <div className="font-extrabold text-slate-900">
                    {lang === 'ps' ? 'موضوع: ' : 'موضوع: '}
                    <span>{doc.subject}</span>
                  </div>
                </div>

                <div className="flex flex-col items-center rounded-lg border border-slate-200 p-1.5">
                  <QRCodeSVG value={`https://pages.dev{trackingCode}`} size={64} />
                  <span dir="ltr" className="mt-1 font-mono text-[9px] text-slate-500">{trackingCode}</span>
                </div>
              </div>

              <div className="mt-4 min-h-[70px] rounded-lg bg-slate-50/70 p-3 text-xs leading-6 text-slate-800 sm:text-sm">
                {doc.minister_directive || doc.notes || doc.subject}
              </div>

              {doc.decree_number && (
                <div className="mt-2 text-xs font-bold text-emerald-800">
                  {lang === 'ps'
                    ? `د وزارت مقام د حکم شمېره: ${doc.decree_number} (${doc.decree_date || ''})`
                    : `نمبر حکم مقام وزارت: ${doc.decree_number} (${doc.decree_date || ''})`}
                </div>
              )}

              <div className="mt-6 border-t border-slate-300 pt-2 text-center text-[11px] font-semibold text-slate-600">
                {lang === 'ps'
                  ? 'افغانستان، کابل، مکروریان سوم — د کور او ښار جوړولو وزارت'
                  : 'افغانستان، کابل، مکروریان سوم — وزارت شهرسازی و مسکن'}
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800">
                {lang === 'ps' ? 'ضمیمه مکتوب او سکن شوي فایلونه' : 'ضمیمه مکتوب و فایل‌های اسکن‌شده'}
              </h3>
              <span className="text-[11px] font-bold text-slate-500">
                {existingScans.length} {lang === 'ps' ? 'فایل' : 'فایل'}
              </span>
            </div>

            {existingScans.length === 0 ? (
              <p className="text-xs text-slate-400">
                {lang === 'ps' ? 'تر اوسه کوم سکن ضمیمه شوی نه دی.' : 'هنوز فایل اسکن ضمیمه نشده است.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {existingScans.map((sc, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPreviewScan(sc)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-start transition hover:border-[#0B3A70] hover:bg-sky-50/40"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          {sc.label || `سکن مرحله ${sc.step || i + 1}`}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {lang === 'ps' ? 'د کتلو لپاره کلک وکړئ (Preview)' : 'برای پیش‌نمایش کلیک کنید'}
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-red-100 px-2 py-0.5 font-mono text-[10px] font-extrabold text-red-700">
                      PDF / IMG
                    </span>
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
                  <a
                    href={previewScan.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-3 py-1 text-xs font-bold text-white"
                  >
                    <ExternalLink size={13} />
                    <span>{lang === 'ps' ? 'بشپړ خلاصول (Open)' : 'باز کردن کامل (Open)'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewScan(null)}
                    className="rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center rounded-lg bg-slate-100 p-4 text-center">
                <FileText size={36} className="mb-2 text-slate-400" />
                <p className="mb-2 text-xs font-semibold text-slate-600">{previewScan.label}</p>
                <a
                  href={previewScan.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-extrabold text-white"
                >
                  <Eye size={14} />
                  <span>Open</span>
                </a>
              </div>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-xs">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="rounded-t-lg border-b-2 border-[#0B3A70] pb-1 font-extrabold text-[#0B3A70]">
                {lang === 'ps' ? 'راجع کول (ارجاعات)' : 'راجع کردن'}
              </span>
              <button
                type="button"
                onClick={() => setShowAddRow((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B3A70] hover:underline"
              >
                <Plus size={14} />
                <span>{lang === 'ps' ? 'نوې کرښه زیاتول' : 'افزودن یک سطر'}</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-extrabold text-slate-700">
                    <th className="px-2.5 py-2 text-start">تاریخ ارجاع</th>
                    <th className="px-2.5 py-2 text-start">Created By</th>
                    <th className="px-2.5 py-2 text-start">مرجع / ریاست</th>
                    <th className="px-2.5 py-2 text-start">حالت / نوع اجراآت</th>
                    <th className="px-2.5 py-2 text-start">ملاحظات</th>
                    <th className="px-2.5 py-2 text-start">سکن</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-400">...</td></tr>
                  ) : history.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-400">
                        {lang === 'ps' ? 'تر اوسه ارجاع ثبت شوی نه دی.' : 'هنوز ارجاعی ثبت نشده است.'}
                      </td>
                    </tr>
                  ) : (
                    history.map((step) => (
                      <tr key={step.id} className="hover:bg-slate-50">
                        <td dir="ltr" className="whitespace-nowrap px-2.5 py-2 text-start font-mono text-[11px]">
                          {new Date(step.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-2.5 py-2 font-semibold">{step.digital_signature}</td>
                        <td className="px-2.5 py-2 font-bold text-[#0B3A70]">{step.to_entity}</td>
                        <td className="px-2.5 py-2">{step.routing_type}</td>
                        <td className="px-2.5 py-2 text-slate-600">{step.instruction_note || '—'}</td>
                        <td className="px-2.5 py-2">
                          {step.scan_url ? (
                            <a href={step.scan_url} target="_blank" rel="noreferrer" className="font-bold text-emerald-700 underline">
                              سکن {step.step_order}
                            </a>
                          ) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {showAddRow && (
              <form onSubmit={handleForward} className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">معینیت / اړونده برخه</label>
                    <select value={sectorId} onChange={(e) => handleSectorChange(e.target.value)} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                      {MUDH_ORGANOGRAM.map((sec) => (
                        <option key={sec.id} value={sec.id}>{sec[lang] || sec.ps}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-600">اړونده ریاست / آمریت</label>
                    <select value={toEntity} onChange={(e) => setToEntity(e.target.value)} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold">
                      {(selectedSector?.units || []).map((u, idx) => (
                        <option key={idx} value={u[lang] || u.ps}>{u[lang] || u.ps}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-600">د اجراآتو ډول</label>
                    <select value={routingType} onChange={(e) => setRoutingType(e.target.value)} className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold">
                      <option>{lang === 'ps' ? 'د اجراآتو لپاره' : 'جهت اجراآت'}</option>
                      <option>{lang === 'ps' ? 'مهندسي او نقشه' : 'مهندسی و نقشه'}</option>
                      <option>{lang === 'ps' ? 'ساختمانی ډیزاین' : 'دیزاین ساختمانی'}</option>
                      <option>{lang === 'ps' ? 'تخنیکي ویزه' : 'ویزه تخنیکی'}</option>
                      <option>{lang === 'ps' ? 'نهایی راپور او تحقق' : 'گزارش نهایی و تحقق'}</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-600">ملاحظات / راپور</label>
                    <input
                      type="text"
                      value={instructionNote}
                      onChange={(e) => setInstructionNote(e.target.value)}
                      className="input-box w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-600">
                      {lang === 'ps' ? `د ${existingScans.length + 1} پړاو سکن` : `اسکن مرحله ${existingScans.length + 1}`}
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-slate-400 bg-white px-2.5 py-1.5 font-bold">
                      <Upload size={13} className="text-[#0B3A70]" />
                      <span className="truncate">{stageScanFile ? stageScanFile.name : 'انتخاب فایل...'}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => setStageScanFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div className="flex items-end gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-900">
                      <input
                        type="checkbox"
                        checked={isAchieved}
                        onChange={(e) => setIsAchieved(e.target.checked)}
                      />
                      <span>{lang === 'ps' ? 'تکمیل شو' : 'تکمیل شد'}</span>
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0B3A70] px-3 py-1.5 font-extrabold text-white"
                    >
                      <Send size={13} />
                      <span>{submitting ? '...' : lang === 'ps' ? 'ثبتول' : 'ثبت ارجاع'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs text-xs">
            <h3 className="mb-2.5 font-extrabold text-slate-700">
              {lang === 'ps' ? 'د فعالیتونو تاریخچه' : 'تاریخچه فعالیت‌ها'}
            </h3>
            <div className="space-y-2 border-s-2 border-slate-200 ps-3">
              {history.map((h) => (
                <div key={h.id} className="text-slate-700">
                  <div className="font-bold text-slate-900">{h.digital_signature}</div>
                  <div>
                    {h.from_entity} ➔ <span className="font-bold text-[#0B3A70]">{h.to_entity}</span> ({h.routing_type})
                  </div>
                  <div dir="ltr" className="text-start font-mono text-[10px] text-slate-400">
                    {new Date(h.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
              <div className="text-slate-600">
                <div className="font-bold text-emerald-700">
                  {lang === 'ps' ? 'سند په سیستم کې ثبت شو' : 'سند در سیستم ایجاد شد'}
                </div>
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
