import React, { useState } from 'react';
import { X, Calculator, Upload, Calendar, Building2, Globe2 } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { calculateAutoEstimatedDays } from '../utils/timeEngine.js';
import MultiDateInput from './MultiDateInput.jsx';

const CUSTOM_DOC_TYPES = ['حکم', 'مصوبه', 'شفاهی حکم', 'مکتوب', 'وړانديز', 'راپور', 'غوښتنلیک', 'نور'];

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
    if (found?.units?.length) setTargetDirectorate(found.units[0][lang] || found.units[0].ps);
  };

  const handleAutoEstimate = () => {
    const days = calculateAutoEstimatedDays({ complexity, areaSqm, docType });
    setEstimatedDays(days);
    const d = new Date(sentDate || decreeDate || arrivalDate || new Date().toISOString().split('T')[0]);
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
      const { error: upErr } = await supabase.storage.from('documents_scans').upload(path, scanFile);
      if (!upErr) {
        const { data: pub } = supabase.storage.from('documents_scans').getPublicUrl(path);
        decreeScanUrl = pub?.publicUrl || null;
        if (decreeScanUrl) initialScans.push({ step: 1, label: 'لومړی سکن', url: decreeScanUrl, uploaded_at: new Date().toISOString() });
      }
    }

    const scopeTag = docScope === 'internal' ? '[داخلي سند]' : '[خارجي سند]';
    const combinedRequest = [scopeTag, senderEntity.trim(), ministryRequest.trim()].filter(Boolean).join(' | ');

    const { error } = await supabase.from('documents').insert([{
      doc_type: docType,
      letter_number: letterNumber.trim(),
      doc_date: docDate || null,
      arrival_date: arrivalDate || null,
      ministry_request: combinedRequest || null,
      subject: subject.trim(),
      minister_directive: ministerDirective.trim() || null,
      decree_number: docScope === 'external' ? letterNumber.trim() : decreeNumber.trim() || null,
      decree_date: decreeDate || null,
      sent_date: sentDate || null,
      rep_nominated_date: repNominatedDate || null,
      sender_receiver: targetDirectorate,
      current_stage: lang === 'ps' ? 'تر کار لاندې' : 'در حال اجرا',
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
    }]);

    setSaving(false);
    if (error) return setErrorMsg(error.message);
    onSaved();
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
      <div dir={isRtl ? 'rtl' : 'ltr'} className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A24A]/40 pb-3">
          <h2 className="text-base font-extrabold text-[#0F172A] sm:text-lg">
            {lang === 'ps' ? 'د نوي حکم یا رسمي سند ثبتول' : 'ثبت حکم یا سند رسمی جدید'}
          </h2>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center overflow-hidden rounded-xl border border-[#C8A24A] bg-white text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 bg-[#FAF6EE] px-2.5 py-1.5 text-[#B8892E]">
                <Calendar size={13} /><span>تقویم</span>
              </span>
              {['shamsi', 'qamari', 'gregorian'].map((t) => (
                <button key={t} type="button" onClick={() => setCalType(t)} className={`px-2.5 py-1.5 ${calType === t ? 'bg-[#0F172A] text-[#E5C158]' : 'text-slate-700'}`}>
                  {t === 'shamsi' ? 'شمسي' : t === 'qamari' ? 'قمري' : 'میلادي'}
                </button>
              ))}
            </div>
            <button type="button" onClick={onClose} className="rounded-xl bg-slate-200 p-1.5 text-slate-700"><X size={18} /></button>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={() => setDocScope('internal')} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-xs font-extrabold ${docScope === 'internal' ? 'border-[#C8A24A] bg-[#0F172A] text-[#E5C158]' : 'border-slate-300 bg-white text-slate-700'}`}>
            <Building2 size={16} /><span>{lang === 'ps' ? '۱. د وزارت داخلي سند' : '۱. سند داخلی وزارت'}</span>
          </button>
          <button type="button" onClick={() => setDocScope('external')} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-xs font-extrabold ${docScope === 'external' ? 'border-[#C8A24A] bg-[#0F172A] text-[#E5C158]' : 'border-slate-300 bg-white text-slate-700'}`}>
            <Globe2 size={16} /><span>{lang === 'ps' ? '۲. خارجي سند (له بهر راغلی)' : '۲. سند خارجی (وارده از بیرون)'}</span>
          </button>
        </div>

        {errorMsg && <div className="mb-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{errorMsg}</div>}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="rounded-xl border border-[#C8A24A]/50 bg-white p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۱. د سند ډول *' : '۱. نوع سند *'}</label>
                <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-bold">
                  {CUSTOM_DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۲. د سند شمېره *' : '۲. شماره سند *'}</label>
                <input type="text" required value={letterNumber} onChange={(e) => setLetterNumber(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
              </div>
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۳. د سند نېټه' : '۳. تاریخ سند'}</label>
                <MultiDateInput value={docDate} onChange={setDocDate} calType={calType} lang={lang} />
              </div>
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۴. استوونکې اداره' : '۴. مرجع ارسال‌کننده'}</label>
                <input type="text" value={senderEntity} onChange={(e) => setSenderEntity(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۵. موضوع *' : '۵. موضوع *'}</label>
                <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
              </div>
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۶. هدایت' : '۶. هدایت'}</label>
                <input type="text" value={initialGuidance} onChange={(e) => setInitialGuidance(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold">{lang === 'ps' ? '۷. د مواصلت نېټه' : '۷. تاریخ مواصلت'}</label>
                <MultiDateInput value={arrivalDate} onChange={setArrivalDate} calType={calType} lang={lang} />
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[#C8A24A]/60 bg-white p-3.5">
            <p className="mb-2.5 font-extrabold text-[#B8892E]">
              {lang === 'ps' ? 'د وزارت مقام حکم / هدایت او اړونده ریاست ته لېږد' : 'حکم / هدایت مقام وزارت و ارجاع به ریاست مربوطه'}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {docScope === 'internal' && (
                <div className="sm:col-span-3">
                  <label className="mb-1 block font-bold">درخواست از مقام وزارت</label>
                  <input type="text" value={ministryRequest} onChange={(e) => setMinistryRequest(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold" />
                </div>
              )}
              <div className="sm:col-span-3">
                <label className="mb-1 block font-bold">حکم یا هدایت مقام وزارت</label>
                <input type="text" value={ministerDirective} onChange={(e) => setMinisterDirective(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              {docScope === 'internal' && (
                <div>
                  <label className="mb-1 block font-bold">نمبر حکم</label>
                  <input type="text" value={decreeNumber} onChange={(e) => setDecreeNumber(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
                </div>
              )}
              <div>
                <label className="mb-1 block font-bold">{docScope === 'internal' ? 'تاریخ حکم' : 'د وزیر صاحب د هدایت نېټه'}</label>
                <MultiDateInput value={decreeDate} onChange={setDecreeDate} calType={calType} lang={lang} />
              </div>
              <div>
                <label className="mb-1 block font-bold">تاریخ ارسال به مرجع</label>
                <MultiDateInput value={sentDate} onChange={setSentDate} calType={calType} lang={lang} />
              </div>
              <div>
                <label className="mb-1 block font-bold">معینیت / اړونده برخه</label>
                <select value={sectorId} onChange={(e) => handleSectorChange(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold">
                  {MUDH_ORGANOGRAM.map((sec) => <option key={sec.id} value={sec.id}>{sec[lang] || sec.ps}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">مرجع که به آن حکم ارسال شده</label>
                <select value={targetDirectorate} onChange={(e) => setTargetDirectorate(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-bold">
                  {(selectedSector?.units || []).map((u, idx) => <option key={idx} value={u[lang] || u.ps}>{u[lang] || u.ps}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">د نماینده د معرفي نېټه (SLA: 2d)</label>
                <MultiDateInput value={repNominatedDate} onChange={setRepNominatedDate} calType={calType} lang={lang} />
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[#C8A24A]/50 bg-white p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-[#0F172A]">د وخت مدیریت او ضرب‌الاجل ټاکل</p>
              <button type="button" onClick={handleAutoEstimate} className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-[#E5C158]">
                <Calculator size={13} /><span>اوتومات محاسبه</span>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold">د ضرب‌الاجل مرجع</label>
                <select value={deadlineSource} onChange={(e) => setDeadlineSource(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold">
                  <option value="minister">۱. د وزیر صاحب حکم</option>
                  <option value="tracking_team">۲. د تعقیب ټیم</option>
                  <option value="directorate">۳. اړونده ریاست</option>
                  <option value="auto_system">۴. اوتومات وړاندوینه</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">د پروژې مغلقیت</label>
                <select value={complexity} onChange={(e) => setComplexity(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2">
                  <option value="low">ساده (Low)</option>
                  <option value="medium">متوسط (Medium)</option>
                  <option value="high">مغلق / لوی (High)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">مساحت (m² اختیاري)</label>
                <input type="number" min={0} value={areaSqm} onChange={(e) => setAreaSqm(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold">تخمیني موده (ورځې)</label>
                <input type="number" min={1} value={estimatedDays} onChange={(e) => setEstimatedDays(e.target.value)} className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-bold" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold">د اجرا وروستۍ نېټه (Due Date)</label>
              <MultiDateInput value={dueDate} onChange={setDueDate} calType={calType} lang={lang} />
            </div>
            <div>
              <label className="mb-1 block font-bold">سکن حکم مقام وزارت (PDF / انځور)</label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#C8A24A] bg-white px-3 py-2 font-bold text-[#0F172A]">
                <Upload size={15} className="text-[#B8892E]" />
                <span className="truncate">{scanFile ? scanFile.name : 'د فایل انتخاب...'}</span>
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setScanFile(e.target.files?.[0] || null)} />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700">لغوه کول</button>
            <button type="submit" disabled={saving} className="btn-navy rounded-xl px-6 py-2 text-xs font-extrabold text-white">{saving ? '...' : 'ثبتول'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
