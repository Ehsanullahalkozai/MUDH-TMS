import React, { useState } from 'react';
import { X, Calculator, Upload, Calendar, Building2, Globe2 } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { calculateAutoEstimatedDays } from '../utils/timeEngine.js';
import MultiDateInput from './MultiDateInput.jsx';

const CUSTOM_DOC_TYPES = [
  { ps: 'حکم', dr: 'حکم', en: 'Decree' },
  { ps: 'مصوبه', dr: 'مصوبه', en: 'Resolution' },
  { ps: 'شفاهی حکم', dr: 'حکم شفاهی', en: 'Verbal Directive' },
  { ps: 'مکتوب', dr: 'مکتوب', en: 'Official Letter' },
  { ps: 'وړانديز', dr: 'پیشنهاد', en: 'Proposal' },
  { ps: 'راپور', dr: 'گزارش', en: 'Report' },
  { ps: 'غوښتنلیک', dr: 'درخواستی / عریضه', en: 'Application / Petition' },
  { ps: 'نور', dr: 'سایر موارد', en: 'Other' },
];

export default function DocModal({ isOpen, onClose, onSaved, user, lang = 'ps' }) {
  const isRtl = lang === 'ps' || lang === 'dr';

  const [calType, setCalType] = useState('shamsi');
  const [docScope, setDocScope] = useState('internal');
  const [docType, setDocType] = useState('حکم');
  const [letterNumber, setLetterNumber] = useState('');
  const [docDate, setDocDate] = useState('');
  const [senderEntity, setSenderEntity] = useState('');
  const [subject, setSubject] = useState('');
  const [initialGuidance, setInitialGuidance] = useState('');
  const [arrivalDate, setArrivalDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [ministryRequest, setMinistryRequest] = useState('');
  const [ministerDirective, setMinisterDirective] = useState('');
  const [decreeNumber, setDecreeNumber] = useState('');
  const [decreeDate, setDecreeDate] = useState('');
  const [sentDate, setSentDate] = useState('');
  const [repNominatedDate, setRepNominatedDate] = useState('');

  const [sectorId, setSectorId] = useState(MUDH_ORGANOGRAM[0]?.id || '');
  const [targetDirectorate, setTargetDirectorate] = useState(MUDH_ORGANOGRAM[0]?.units[0]?.ps || '');

  const [deadlineSource, setDeadlineSource] = useState('minister');
  const [complexity, setComplexity] = useState('medium');
  const [areaSqm, setAreaSqm] = useState('');
  const [estimatedDays, setEstimatedDays] = useState(10);
  const [dueDate, setDueDate] = useState('');
  const [scanFile, setScanFile] = useState(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const selectedSector = MUDH_ORGANOGRAM.find((s) => s.id === sectorId) || MUDH_ORGANOGRAM[0];

  const handleSectorChange = (newId) => {
    setSectorId(newId);
    const found = MUDH_ORGANOGRAM.find((s) => s.id === newId);
    if (found && found.units.length > 0) {
      setTargetDirectorate(found.units[0][lang] || found.units[0].ps);
    }
  };

  const handleAutoEstimate = () => {
    const days = calculateAutoEstimatedDays({ complexity, areaSqm, docType });
    setEstimatedDays(days);
    const base = sentDate || decreeDate || arrivalDate || new Date().toISOString().split('T')[0];
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    setDueDate(d.toISOString().split('T')[0]);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!letterNumber.trim() || !subject.trim()) return;
    setSaving(true);
    setErrorMsg('');

    let decreeScanUrl = null;
    const initialScans = [];

    if (scanFile) {
      const ext = scanFile.name.split('.').pop();
      const path = `decrees/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('documents_scans')
        .upload(path, scanFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('documents_scans').getPublicUrl(path);
        decreeScanUrl = pub?.publicUrl || null;
        if (decreeScanUrl) {
          initialScans.push({
            step: 1,
            label: lang === 'ps' ? 'لومړی سکن (حکم/سند)' : 'اسکن اول (حکم/سند)',
            url: decreeScanUrl,
            uploaded_at: new Date().toISOString(),
          });
        }
      }
    }

    const scopeTag =
      docScope === 'internal'
        ? lang === 'ps'
          ? '[داخلي سند]'
          : '[سند داخلی وزارت]'
        : lang === 'ps'
        ? '[خارجي سند]'
        : '[سند خارجی]';

    const combinedRequest = [scopeTag, senderEntity.trim(), ministryRequest.trim()]
      .filter(Boolean)
      .join(' | ');

    const payload = {
      doc_type: docType,
      letter_number: letterNumber.trim(),
      doc_date: docDate || null,
      arrival_date: arrivalDate || null,
      ministry_request: combinedRequest || null,
      subject: subject.trim(),
      minister_directive: ministerDirective.trim() || null,
      decree_number:
        docScope === 'external'
          ? letterNumber.trim()
          : decreeNumber.trim() || null,
      decree_date: decreeDate || null,
      sent_date: sentDate || null,
      rep_nominated_date: repNominatedDate || null,
      sender_receiver: targetDirectorate,
      current_stage: lang === 'ps' ? 'تر کار لاندې' : lang === 'dr' ? 'در حال اجرا' : 'In Execution',
      deadline_source: deadlineSource,
      project_complexity: complexity,
      project_area_sqm: Number(areaSqm) || 0,
      estimated_days: Number(estimatedDays) || 10,
      due_date: dueDate || null,
      notes: initialGuidance.trim() || null,
      decree_scan_url: decreeScanUrl,
      stage_scans: initialScans,
      status: 'in_progress',
      execution_status: 'in_progress',
      created_by: user?.id || null,
    };

    const { error } = await supabase.from('documents').insert([payload]);
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A24A]/40 pb-3">
          <h2 className="text-base font-extrabold text-[#0F172A] sm:text-lg">
            {lang === 'ps'
              ? 'د نوي حکم یا رسمي سند ثبتول'
              : lang === 'dr'
              ? 'ثبت حکم یا سند رسمی جدید'
              : 'Register New Directive / Document'}
          </h2>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#C8A24A] bg-white text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 bg-[#FAF6EE] px-2.5 py-1.5 text-[#B8892E]">
                <Calendar size={13} />
                <span>{lang === 'en' ? 'Calendar' : 'تقویم'}</span>
              </span>
              <button
                type="button"
                onClick={() => setCalType('shamsi')}
                className={`px-2.5 py-1.5 ${calType === 'shamsi' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
              >
                شمسي
              </button>
              <button
                type="button"
                onClick={() => setCalType('qamari')}
                className={`border-x border-[#C8A24A]/40 px-2.5 py-1.5 ${calType === 'qamari' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
              >
                قمري
              </button>
              <button
                type="button"
                onClick={() => setCalType('gregorian')}
                className={`px-2.5 py-1.5 ${calType === 'gregorian' ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}
              >
                میلادي
              </button>
            </div>

            <button type="button" onClick={onClose} className="rounded-xl bg-slate-200 p-1.5 text-slate-700">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDocScope('internal')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-xs font-extrabold transition ${
              docScope === 'internal'
                ? 'border-[#C8A24A] bg-[#0F172A] text-[#E5C158] shadow-md'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Building2 size={16} />
            <span>
              {lang === 'ps'
                ? '۱. د وزارت داخلي سند (حکم، پیشنهاد، استعلام...)'
                : lang === 'dr'
                ? '۱. سند داخلی وزارت (حکم، پیشنهاد، استعلام...)'
                : '1. Internal Ministry Document'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDocScope('external')}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-xs font-extrabold transition ${
              docScope === 'external'
                ? 'border-[#C8A24A] bg-[#0F172A] text-[#E5C158] shadow-md'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Globe2 size={16} />
            <span>
              {lang === 'ps'
                ? '۲. خارجي سند (له بهر راغلی مکتوب / حکم)'
                : lang === 'dr'
                ? '۲. سند خارجی (مکتوب / حکم وارده از بیرون)'
                : '2. External Document'}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{errorMsg}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#C8A24A]/50 bg-white p-3.5 shadow-xs">
            <p className="mb-2.5 font-extrabold text-[#0F172A]">
              {docScope === 'internal'
                ? lang === 'ps'
                  ? 'د وزارت د داخلي سند مشخصات'
                  : 'مشخصات سند داخلی وزارت'
                : lang === 'ps'
                ? 'د خارجي سند اساسي مشخصات'
                : 'مشخصات سند خارجی (وارده از بیرون)'}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۱. د سند ډول *' : lang === 'dr' ? '۱. نوع سند *' : '1. Document Type *'}
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-bold"
                >
                  {CUSTOM_DOC_TYPES.map((dt, idx) => (
                    <option key={idx} value={dt[lang] || dt.ps}>
                      {dt[lang] || dt.ps}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۲. د سند شمېره *' : lang === 'dr' ? '۲. شماره سند *' : '2. Document No. *'}
                </label>
                <input
                  type="text"
                  required
                  value={letterNumber}
                  onChange={(e) => setLetterNumber(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۳. د سند نېټه' : lang === 'dr' ? '۳. تاریخ سند' : '3. Document Date'}
                </label>
                <MultiDateInput value={docDate} onChange={setDocDate} calType={calType} lang={lang} />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {docScope === 'internal'
                    ? lang === 'ps'
                      ? '۴. اړونده ریاست / څانګه'
                      : '۴. ریاست / بخش ارسال‌کننده'
                    : lang === 'ps'
                    ? '۴. استوونکې خارجي اداره'
                    : '۴. اداره / مرجع خارجی'}
                </label>
                <input
                  type="text"
                  value={senderEntity}
                  onChange={(e) => setSenderEntity(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۵. موضوع *' : lang === 'dr' ? '۵. موضوع *' : '5. Subject *'}
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۶. هدایت / لنډیز' : lang === 'dr' ? '۶. هدایت / خلاصه' : '6. Guidance'}
                </label>
                <input
                  type="text"
                  value={initialGuidance}
                  onChange={(e) => setInitialGuidance(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? '۷. د مواصلت نېټه' : lang === 'dr' ? '۷. تاریخ مواصلت' : '7. Arrival Date'}
                </label>
                <MultiDateInput value={arrivalDate} onChange={setArrivalDate} calType={calType} lang={lang} />
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[#C8A24A]/60 bg-white p-3.5 shadow-xs">
            <p className="mb-2.5 font-extrabold text-[#B8892E]">
              {docScope === 'internal'
                ? lang === 'ps'
                  ? 'د وزارت مقام حکم / هدایت او اړونده ریاست ته لېږد (داخلي سند)'
                  : 'حکم / هدایت مقام وزارت و ارجاع به ریاست مربوطه'
                : lang === 'ps'
                ? 'پر خارجي سند د وزیر صاحب هدایت، مرجع او نېټه'
                : 'هدایت وزیر صاحب بالای سند خارجی، مرجع و تاریخ'}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {docScope === 'internal' && (
                <div className="sm:col-span-3">
                  <label className="mb-1 block font-bold text-slate-700">
                    {lang === 'ps' ? 'درخواست از مقام وزارت' : 'درخواست از مقام وزارت'}
                  </label>
                  <input
                    type="text"
                    value={ministryRequest}
                    onChange={(e) => setMinistryRequest(e.target.value)}
                    className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                  />
                </div>
              )}

              <div className="sm:col-span-3">
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'حکم یا هدایت مقام وزارت' : lang === 'dr' ? 'حکم یا هدایت مقام وزارت' : 'Minister Directive Text'}
                </label>
                <input
                  type="text"
                  value={ministerDirective}
                  onChange={(e) => setMinisterDirective(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              {docScope === 'internal' && (
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {lang === 'ps' ? 'نمبر حکم' : lang === 'dr' ? 'نمبر حکم' : 'Decree No.'}
                  </label>
                  <input
                    type="text"
                    value={decreeNumber}
                    onChange={(e) => setDecreeNumber(e.target.value)}
                    className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {docScope === 'internal'
                    ? lang === 'ps'
                      ? 'تاریخ حکم'
                      : 'تاریخ حکم'
                    : lang === 'ps'
                    ? 'د وزیر صاحب د هدایت نېټه'
                    : 'تاریخ هدایت وزیر صاحب'}
                </label>
                <MultiDateInput value={decreeDate} onChange={setDecreeDate} calType={calType} lang={lang} />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'تاریخ ارسال به مرجع' : lang === 'dr' ? 'تاریخ ارسال به مرجع' : 'Sent Date'}
                </label>
                <MultiDateInput value={sentDate} onChange={setSentDate} calType={calType} lang={lang} />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'معینیت / اړونده برخه' : lang === 'dr' ? 'معینیت / بخش مربوطه' : 'Deputy / Sector'}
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
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'مرجع که به آن حکم ارسال شده' : lang === 'dr' ? 'مرجع که به آن حکم ارسال شده' : 'Assigned Directorate'}
                </label>
                <select
                  value={targetDirectorate}
                  onChange={(e) => setTargetDirectorate(e.target.value)}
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
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'د نماینده د معرفي نېټه (SLA: 2d)' : lang === 'dr' ? 'تاریخ معرفی نماینده (SLA: 2d)' : 'Rep Nominated Date (2d SLA)'}
                </label>
                <MultiDateInput value={repNominatedDate} onChange={setRepNominatedDate} calType={calType} lang={lang} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#C8A24A]/50 bg-white p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-[#0F172A]">
                {lang === 'ps'
                  ? 'د وخت مدیریت او ضرب‌الاجل ټاکل (۴ معیارونه)'
                  : lang === 'dr'
                  ? 'مدیریت زمان و تعیین ضرب‌الاجل (۴ معیار)'
                  : 'Time Management & Deadline Estimation'}
              </p>
              <button
                type="button"
                onClick={handleAutoEstimate}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-[#E5C158]"
              >
                <Calculator size={13} />
                <span>
                  {lang === 'ps'
                    ? 'اوتومات محاسبه (مساحت او مغلقیت)'
                    : lang === 'dr'
                    ? 'محاسبه اتومات (مساحت و مغلقیت)'
                    : 'Auto-Estimate Days'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'د ضرب‌الاجل مرجع' : lang === 'dr' ? 'مرجع تعیین ضرب‌الاجل' : 'Deadline Source'}
                </label>
                <select
                  value={deadlineSource}
                  onChange={(e) => setDeadlineSource(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
                >
                  <option value="minister">{lang === 'ps' ? '۱. د وزیر صاحب حکم' : '۱. حکم مقام وزارت'}</option>
                  <option value="tracking_team">{lang === 'ps' ? '۲. د تعقیب ټیم' : '۲. تیم تعقیب و پیگیری'}</option>
                  <option value="directorate">{lang === 'ps' ? '۳. اړونده ریاست (تخصص)' : '۳. ریاست مربوطه (تخصص)'}</option>
                  <option value="auto_system">{lang === 'ps' ? '۴. اوتومات تخنیکي وړاندوینه' : '۴. پیش‌بینی اتومات سیستم'}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'د پروژې مغلقیت' : lang === 'dr' ? 'مغلقیت پروژه' : 'Complexity'}
                </label>
                <select
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="low">{lang === 'ps' ? 'ساده (Low)' : 'ساده (Low)'}</option>
                  <option value="medium">{lang === 'ps' ? 'متوسط (Medium)' : 'متوسط (Medium)'}</option>
                  <option value="high">{lang === 'ps' ? 'مغلق / لوی (High)' : 'مغلق / بزرگ (High)'}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'مساحت (m² اختیاري)' : lang === 'dr' ? 'مساحت (متر مربع)' : 'Area (sqm)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'تخمیني موده (ورځې)' : lang === 'dr' ? 'مدت تخمینی (روز)' : 'Estimated Days'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {lang === 'ps' ? 'د اجرا وروستۍ نېټه (Due Date)' : lang === 'dr' ? 'تاریخ نهایی تکمیل' : 'Target Due Date'}
              </label>
              <MultiDateInput value={dueDate} onChange={setDueDate} calType={calType} lang={lang} />
            </div>

            <div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {lang === 'ps' ? 'سکن حکم مقام وزارت (PDF / انځور)' : lang === 'dr' ? 'اسکن حکم مقام وزارت (PDF / عکس)' : 'Decree Scan (PDF / Image)'}
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#C8A24A] bg-white px-3 py-2 font-bold text-[#0F172A]">
                <Upload size={15} className="text-[#B8892E]" />
                <span className="truncate">{scanFile ? scanFile.name : lang === 'ps' ? 'د فایل انتخاب...' : 'انتخاب فایل...'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setScanFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
            >
              {lang === 'ps' ? 'لغوه کول' : lang === 'dr' ? 'لغو' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-navy rounded-xl px-6 py-2 text-xs font-extrabold text-white"
            >
              {saving ? '...' : lang === 'ps' ? 'ثبتول' : lang === 'dr' ? 'ثبت کردن' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
                  <option value="low">{lang === 'ps' ? 'ساده (Low)' : 'ساده (Low)'}</option>
                  <option value="medium">{lang === 'ps' ? 'متوسط (Medium)' : 'متوسط (Medium)'}</option>
                  <option value="high">{lang === 'ps' ? 'مغلق / لوی (High)' : 'مغلق / بزرگ (High)'}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'مساحت (m² اختیاري)' : lang === 'dr' ? 'مساحت (متر مربع)' : 'Area (sqm)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={areaSqm}
                  onChange={(e) => setAreaSqm(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {lang === 'ps' ? 'تخمیني موده (ورځې)' : lang === 'dr' ? 'مدت تخمینی (روز)' : 'Estimated Days'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {lang === 'ps' ? 'د اجرا وروستۍ نېټه (Due Date)' : lang === 'dr' ? 'تاریخ نهایی تکمیل' : 'Target Due Date'}
              </label>
              <MultiDateInput value={dueDate} onChange={setDueDate} calType={calType} lang={lang} />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {lang === 'ps' ? 'سکن حکم مقام وزارت (PDF / انځور)' : lang === 'dr' ? 'اسکن حکم مقام وزارت (PDF / عکس)' : 'Decree Scan (PDF / Image)'}
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#C8A24A] bg-white px-3 py-2 font-bold text-[#0F172A]">
                <Upload size={15} className="text-[#B8892E]" />
                <span className="truncate">{scanFile ? scanFile.name : lang === 'ps' ? 'د فایل انتخاب...' : 'انتخاب فایل...'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setScanFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
            >
              {lang === 'ps' ? 'لغوه کول' : lang === 'dr' ? 'لغو' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-navy rounded-xl px-6 py-2 text-xs font-extrabold text-white"
            >
              {saving ? '...' : lang === 'ps' ? 'ثبتول' : lang === 'dr' ? 'ثبت کردن' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
