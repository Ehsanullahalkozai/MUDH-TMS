import React, { useEffect, useState } from 'react';
import { X, Send, Printer, ArrowRight, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabaseClient.js';

const STAGES = [
  { key: 'registered', ps: 'ثبت شوی', dr: 'ثبت شده', en: 'Registered' },
  { key: 'assigned', ps: 'راجع شوی', dr: 'ارجاع شده', en: 'Assigned' },
  { key: 'technical_review', ps: 'تخنیکي ارزونه', dr: 'بررسی تخنیکی', en: 'Technical Review' },
  { key: 'in_execution', ps: 'تر اجرا لاندې', dr: 'در حال اجرا', en: 'In Execution' },
  { key: 'completed_archived', ps: 'بشپړ او آرشیف', dr: 'تکمیل و آرشیف', en: 'Completed & Archived' },
];

export default function DocTrackingModal({ doc, onClose, onUpdated, user, profile, lang = 'ps' }) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fromEntity, setFromEntity] = useState(doc?.sender_receiver || '');
  const [toEntity, setToEntity] = useState('');
  const [routingType, setRoutingType] = useState(
    lang === 'ps' ? 'د اجراآتو لپاره' : lang === 'dr' ? 'جهت اجراآت' : 'For Execution'
  );
  const [instructionNote, setInstructionNote] = useState('');
  const [estimatedDays, setEstimatedDays] = useState(5);
  const [delayReason, setDelayReason] = useState('');
  const [stage, setStage] = useState(doc?.stage || 'assigned');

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
      fetchHistory();
    }
  }, [doc]);

  if (!doc) return null;

  const currentStageIndex = Math.max(0, STAGES.findIndex((s) => s.key === stage));
  const progressPercent = Math.round(((currentStageIndex + 1) / STAGES.length) * 100);
  const trackingCode = doc.qr_code_hash || `MUDH-${String(doc.letter_number || '001')}`;
  const handleForward = async (e) => {
    e.preventDefault();
    if (!toEntity.trim()) return;
    setSubmitting(true);

    const nextStep = history.length + 1;
    const signer = profile?.full_name || user?.email || 'Admin';

    await supabase.from('document_routing').insert([
      {
        document_id: doc.id,
        step_order: nextStep,
        from_entity: fromEntity.trim() || '—',
        to_entity: toEntity.trim(),
        routing_type: routingType,
        instruction_note: instructionNote.trim() || null,
        estimated_days: Number(estimatedDays) || 5,
        delay_reason: delayReason.trim() || null,
        digital_signature: signer,
        created_by: user?.id || null,
      },
    ]);

    const nextDocStatus = stage === 'completed_archived' ? 'completed_ontime' : 'in_progress';
    await supabase
      .from('documents')
      .update({
        sender_receiver: toEntity.trim(),
        status: nextDocStatus,
        execution_status: nextDocStatus,
      })
      .eq('id', doc.id);

    setFromEntity(toEntity.trim());
    setToEntity('');
    setInstructionNote('');
    setDelayReason('');
    setSubmitting(false);
    await fetchHistory();
    if (onUpdated) onUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#C8A24A]/40 pb-3">
          <div>
            <span className="rounded-full bg-[#0F172A] px-3 py-1 font-mono text-xs font-bold text-[#FAF6EE]">
              {trackingCode}
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-[#0F172A] sm:text-xl">
              {doc.letter_number} — {doc.subject}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#FAF6EE]"
            >
              <Printer size={15} />
              <span>{lang === 'ps' ? 'چاپ' : lang === 'dr' ? 'چاپ' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-200 p-2 text-slate-700 hover:bg-slate-300"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-1 gap-4 rounded-2xl border border-[#C8A24A]/40 bg-white p-4 sm:grid-cols-[120px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 p-2 text-center">
            <QRCodeSVG value={`https://pages.dev{trackingCode}`} size={86} />
            <span dir="ltr" className="mt-1 font-mono text-[10px] font-bold text-slate-700">
              {trackingCode}
            </span>
          </div>

          <div className="flex flex-col justify-center">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#0F172A]">
              <span>
                {lang === 'ps'
                  ? 'د تعقیب او پرمختګ پړاوونه (Stage-Gate)'
                  : lang === 'dr'
                  ? 'مراحل پیشرفت و پیگیری (Stage-Gate)'
                  : 'Stage-Gate Tracking Progress'}
              </span>
              <span className="text-[#B8892E]">{progressPercent}%</span>
            </div>

            <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8892E] to-emerald-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-5 gap-1 text-center">
              {STAGES.map((st, idx) => {
                const active = idx <= currentStageIndex;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStage(st.key)}
                    className={`rounded-lg px-1.5 py-1.5 text-[10px] font-bold transition sm:text-xs ${
                      active ? 'bg-[#0F172A] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {st[lang] || st.ps}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleForward}
          className="mb-5 rounded-2xl border border-[#C8A24A]/40 bg-white p-4 shadow-sm"
        >
          <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
            {lang === 'ps'
              ? 'نوي ریاست / مرجع ته راجع کول (Routing)'
              : lang === 'dr'
              ? 'ارجاع به ریاست / مرجع جدید (Routing)'
              : 'Forward / Route to Directorate'}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'ps' ? 'له مرجع څخه' : lang === 'dr' ? 'از مرجع' : 'From Entity'}
              </label>
              <input
                type="text"
                value={fromEntity}
                onChange={(e) => setFromEntity(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'ps' ? 'اړونده ریاست ته *' : lang === 'dr' ? 'به ریاست مربوطه *' : 'To Directorate *'}
              </label>
              <input
                type="text"
                required
                placeholder={
                  lang === 'ps' ? 'د ریاست نوم ولیکئ...' : lang === 'dr' ? 'نام ریاست را بنویسید...' : 'Target directorate...'
                }
                value={toEntity}
                onChange={(e) => setToEntity(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'ps' ? 'د لېږد ډول' : lang === 'dr' ? 'نوع ارجاع' : 'Routing Type'}
              </label>
              <select
                value={routingType}
                onChange={(e) => setRoutingType(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option>{lang === 'ps' ? 'د اجراآتو لپاره' : lang === 'dr' ? 'جهت اجراآت' : 'For Execution'}</option>
                <option>{lang === 'ps' ? 'تخنیکي نظر' : lang === 'dr' ? 'ابراز نظر تخنیکی' : 'Technical Review'}</option>
                <option>{lang === 'ps' ? 'حقوقي بررسی' : lang === 'dr' ? 'بررسی حقوقی' : 'Legal Review'}</option>
                <option>{lang === 'ps' ? 'منظوري او لاسلیک' : lang === 'dr' ? 'منظوری و امضا' : 'For Approval'}</option>
                <option>{lang === 'ps' ? 'حفظ او آرشیف' : lang === 'dr' ? 'حفظ و آرشیف' : 'Archive'}</option>
              </select>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'ps' ? 'د حکم / هدایت متن' : lang === 'dr' ? 'متن حکم / هدایت' : 'Directive / Note'}
              </label>
              <input
                type="text"
                value={instructionNote}
                onChange={(e) => setInstructionNote(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {lang === 'ps' ? 'د اجرا مهلت (ورځې)' : lang === 'dr' ? 'مهلت اجرا (روز)' : 'SLA Days'}
              </label>
              <input
                type="number"
                min={1}
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn-navy inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-white"
            >
              <Send size={14} />
              <span>
                {submitting
                  ? '...'
                  : lang === 'ps'
                  ? 'ثبت او راجع کول'
                  : lang === 'dr'
                  ? 'ثبت و ارجاع'
                  : 'Forward Document'}
              </span>
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-[#C8A24A]/40 bg-white p-4">
          <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
            {lang === 'ps'
              ? 'د تعقیب بشپړ تاریخچه (Audit Trail)'
              : lang === 'dr'
              ? 'تاریخچه کامل پیگیری (Audit Trail)'
              : 'Full Tracking Timeline'}
          </h3>

          {loading ? (
            <p className="text-xs text-slate-500">...</p>
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'ps'
                ? 'تر اوسه بل ریاست ته راجع شوی نه دی؛ له پورته فورم څخه یې راجع کړئ.'
                : lang === 'dr'
                ? 'هنوز به ریاست دیگری ارجاع نشده است؛ از فرم بالا ارجاع دهید.'
                : 'No routing steps yet. Use the form above to forward.'}
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((step) => (
                <div
                  key={step.id}
                  className="rounded-xl border border-slate-200 bg-[#FAF8F2] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0F172A]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C8A24A] text-[11px] text-white">
                        {step.step_order}
                      </span>
                      <span>{step.from_entity}</span>
                      <ArrowRight size={13} className="text-[#C8A24A]" />
                      <span className="text-emerald-800">{step.to_entity}</span>
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-slate-600">
                      {step.routing_type} ({step.estimated_days}d)
                    </span>
                  </div>
                  {step.instruction_note && (
                    <p className="mt-1.5 text-slate-700">{step.instruction_note}</p>
                  )}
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
