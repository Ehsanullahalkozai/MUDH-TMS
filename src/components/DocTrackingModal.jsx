import React, { useEffect, useState } from 'react';
import { X, Send, Printer, ArrowRight, ShieldCheck, Upload, FileText } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { analyzeDocumentTime } from '../utils/timeEngine.js';

export default function DocTrackingModal({ doc, onClose, onUpdated, user, profile, lang = 'ps' }) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
      fetchHistory();
    }
  }, [doc]);

  if (!doc) return null;

  const existingScans = Array.isArray(doc.stage_scans) ? doc.stage_scans : [];
  const timeInfo = analyzeDocumentTime(doc, history);
  const trackingCode = doc.qr_code_hash || `MUDH-${String(doc.letter_number || '001')}`;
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
            ? 'تحقق موندلی'
            : lang === 'dr'
            ? 'تحقق یافته'
            : 'Completed'
          : `${toEntity} — ${routingType}`,
        completion_date: finalCompletionDate,
        delay_reason: delayReason.trim() || null,
        stage_scans: updatedScans,
        status: nextStatus,
        execution_status: nextStatus,
      })
      .eq('id', doc.id);

    setFromEntity(toEntity);
    setInstructionNote('');
    setStageScanFile(null);
    setSubmitting(false);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#C8A24A]/40 pb-3">
          <div>
            <span className="rounded-full bg-[#0F172A] px-3 py-1 font-mono text-xs font-bold text-[#E5C158]">
              {trackingCode}
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-[#0F172A]">
              {doc.letter_number} — {doc.subject}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
            >
              <Printer size={15} />
              <span>{lang === 'ps' ? 'چاپ' : lang === 'dr' ? 'چاپ' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-200 p-2 text-slate-700"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-1 gap-4 rounded-2xl border border-[#C8A24A]/40 bg-white p-4 sm:grid-cols-[110px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 p-2 text-center">
            <QRCodeSVG value={`https://pages.dev{trackingCode}`} size={82} />
            <span dir="ltr" className="mt-1 font-mono text-[10px] font-bold text-slate-700">
              {trackingCode}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-[#0F172A]">
                {timeInfo.isCompleted
                  ? `${lang === 'ps' ? 'تحقق موندلی په' : 'تحقق یافته در'}: ${doc.completion_date} (${timeInfo.elapsedDays} ${lang === 'ps' ? 'ورځې' : 'روز'})`
                  : `${lang === 'ps' ? 'تر نن پورې تېر شوی وخت' : 'زمان سپری شده تا امروز'}: ${timeInfo.elapsedDays} ${lang === 'ps' ? 'ورځې' : 'روز'} / ${lang === 'ps' ? 'پلان' : 'پلان'}: ${timeInfo.plannedDays} ${lang === 'ps' ? 'ورځې' : 'روز'}`}
              </span>
              {timeInfo.repDelayDays > 0 && (
                <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-extrabold text-red-800">
                  {lang === 'ps'
                    ? `د نماینده د معرفي ځنډ: ${timeInfo.repDelayDays} ورځې`
                    : `تأخیر معرفی نماینده: ${timeInfo.repDelayDays} روز`}
                </span>
              )}
            </div>

            <div className="rounded-xl bg-[#FAF8F2] p-2.5 font-semibold text-slate-700">
              {lang === 'ps' ? 'تر ټولو زیات وخت نیول شوی ځای: ' : 'بیشترین توقف زمان: '}
              <span className="font-extrabold text-red-700">{timeInfo.bottleneckLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-bold text-slate-600">
                {lang === 'ps' ? 'د مراحلو سکنونه:' : lang === 'dr' ? 'اسکن مراحل:' : 'Stage Scans:'}
              </span>
              {existingScans.length === 0 ? (
                <span className="text-slate-400">—</span>
              ) : (
                existingScans.map((sc, i) => (
                  <a
                    key={i}
                    href={sc.url}
                    target="_blank"
                    rel="noreferrer"
                    title={sc.label}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 font-mono text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                  >
                    {sc.step || i + 1}
                  </a>
                ))
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleForward} className="mb-5 rounded-2xl border border-[#C8A24A]/40 bg-white p-4 text-xs shadow-sm">
          <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
            {lang === 'ps'
              ? 'د نوي پړاو راپور ثبتول، ریاست ته لېږد او سکن پورته کول'
              : lang === 'dr'
              ? 'ثبت گزارش مرحله جدید، ارجاع به ریاست و آپلود اسکن'
              : 'Record Stage Report, Route & Upload Scan'}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? 'معینیت / اړونده برخه' : 'معینیت / بخش'}
              </label>
              <select
                value={sectorId}
                onChange={(e) => handleSectorChange(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
              >
                {MUDH_ORGANOGRAM.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec[lang] || sec.ps}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? 'اړونده ریاست / آمریت' : 'ریاست / آمریت مربوطه'}
              </label>
              <select
                value={toEntity}
                onChange={(e) => setToEntity(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-bold"
              >
                {(selectedSector?.units || []).map((u, idx) => (
                  <option key={idx} value={u[lang] || u.ps}>
                    {u[lang] || u.ps}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? 'د اجراآتو / لېږد ډول' : 'نوع اجراآت / ارجاع'}
              </label>
              <select
                value={routingType}
                onChange={(e) => setRoutingType(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
              >
                <option>{lang === 'ps' ? 'د اجراآتو لپاره' : 'جهت اجراآت'}</option>
                <option>{lang === 'ps' ? 'مهندسي او نقشه' : 'مهندسی و نقشه'}</option>
                <option>{lang === 'ps' ? 'ساختمانی ډیزاین' : 'دیزاین ساختمانی'}</option>
                <option>{lang === 'ps' ? 'برآورد او ارزونه' : 'برآورد و ارزیابی'}</option>
                <option>{lang === 'ps' ? 'تخنیکي ویزه' : 'ویزه تخنیکی'}</option>
                <option>{lang === 'ps' ? 'تدارکات او قرارداد' : 'تدارکات و قرارداد'}</option>
                <option>{lang === 'ps' ? 'حقوقي او املاکي بررسي' : 'بررسی حقوقی و املاکی'}</option>
                <option>{lang === 'ps' ? 'نهایی راپور او تحقق' : 'گزارش نهایی و تحقق'}</option>
              </select>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? 'د ریاست د اجراآتو راپور / یادداشت' : 'گزارش اجراآت ریاست / یادداشت'}
              </label>
              <input
                type="text"
                value={instructionNote}
                onChange={(e) => setInstructionNote(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? 'د ځنډ علت (که ځنډېدلی وي)' : 'علت تأخیر (در صورت تأخیر)'}
              </label>
              <input
                type="text"
                value={delayReason}
                onChange={(e) => setDelayReason(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-600">
                {lang === 'ps' ? `د ${existingScans.length + 1} پړاو سکن پورته کول` : `آپلود اسکن مرحله ${existingScans.length + 1}`}
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#C8A24A] bg-[#FAF8F2] px-3 py-2 font-bold">
                <Upload size={14} className="text-[#B8892E]" />
                <span className="truncate">
                  {stageScanFile ? stageScanFile.name : lang === 'ps' ? 'سکن انتخاب کړئ...' : 'انتخاب فایل اسکن...'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setStageScanFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="flex items-end">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 font-extrabold text-emerald-900">
                <input
                  type="checkbox"
                  checked={isAchieved}
                  onChange={(e) => setIsAchieved(e.target.checked)}
                  className="h-4 w-4 accent-emerald-700"
                />
                <span>{lang === 'ps' ? 'حکم تحقق موندلی (تکمیل شو)' : 'حکم تحقق یافته (تکمیل شد)'}</span>
              </label>
            </div>

            {isAchieved && (
              <div>
                <label className="mb-1 block font-bold text-slate-600">
                  {lang === 'ps' ? 'د تحقق نېټه' : 'تاریخ تحقق'}
                </label>
                <input
                  type="date"
                  dir="ltr"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  className="input-box w-full rounded-xl border border-emerald-400 px-3 py-2 font-bold"
                />
              </div>
            )}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn-navy inline-flex items-center gap-1.5 rounded-xl px-5 py-2 font-extrabold text-white"
            >
              <Send size={14} />
              <span>
                {submitting
                  ? '...'
                  : lang === 'ps'
                  ? 'د راپور او سکن ثبتول'
                  : 'ثبت گزارش و اسکن مرحله'}
              </span>
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-[#C8A24A]/40 bg-white p-4 text-xs">
          <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
            {lang === 'ps' ? 'د ټولو ریاستونو د اجراآتو بشپړ تاریخچه' : 'تاریخچه کامل گزارش‌های ریاست‌ها'}
          </h3>
          {loading ? (
            <p className="text-slate-500">...</p>
          ) : history.length === 0 ? (
            <p className="text-slate-500">{lang === 'ps' ? 'تر اوسه کوم پړاو نه دی ثبت شوی.' : 'هنوز مرحله‌ای ثبت نشده است.'}</p>
          ) : (
            <div className="space-y-2.5">
              {history.map((step) => (
                <div key={step.id} className="rounded-xl border border-slate-200 bg-[#FAF8F2] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0F172A]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] text-white">
                        {step.step_order}
                      </span>
                      <span>{step.from_entity}</span>
                      <ArrowRight size={13} className="text-[#C8A24A]" />
                      <span className="text-emerald-800">{step.to_entity}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      {step.scan_url && (
                        <a
                          href={step.scan_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white"
                        >
                          <FileText size={12} />
                          <span>سکن {step.step_order}</span>
                        </a>
                      )}
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-slate-600">
                        {step.routing_type}
                      </span>
                    </div>
                  </div>
                  {step.instruction_note && <p className="mt-1.5 text-slate-700">{step.instruction_note}</p>}
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={12} className="text-emerald-700" />
                      {step.digital_signature}
                    </span>
                    <span dir="ltr">{new Date(step.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
