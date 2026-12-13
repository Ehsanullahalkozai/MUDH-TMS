import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Filter,
  GitBranch,
  Trash2,
  FileText,
  Settings,
} from 'lucide-react';

const ALL_COLUMNS = [
  { id: 'number', labelPs: 'نمبر', labelDr: 'نمبر', defaultOn: true },
  { id: 'date', labelPs: 'تاریخ', labelDr: 'تاریخ', defaultOn: true },
  { id: 'subject', labelPs: 'موضوع', labelDr: 'موضوع', defaultOn: true },
  { id: 'days_passed', labelPs: 'تېرې شوې ورځې', labelDr: 'روزگذشته', defaultOn: true },
  { id: 'doc_type', labelPs: 'د سند ډول', labelDr: 'نوع سند', defaultOn: true },
  { id: 'deadline', labelPs: 'مهلت', labelDr: 'مهلت', defaultOn: true },
  { id: 'priority', labelPs: 'درجه / نوعیت', labelDr: 'نوع وارده / درجه', defaultOn: true },
  { id: 'status', labelPs: 'حالت', labelDr: 'حالت', defaultOn: true },
  { id: 'sender', labelPs: 'مرسل', labelDr: 'مرسل', defaultOn: true },
  { id: 'receiver', labelPs: 'مرسل الیه', labelDr: 'مرسل الیه', defaultOn: true },
  { id: 'directive', labelPs: 'هدایت مقام وزارت', labelDr: 'حکم / هدایت', defaultOn: false },
  { id: 'scans', labelPs: 'سکن مراحل', labelDr: 'سکن ها', defaultOn: false },
];

export default function MudhDocumentsTable({
  docs = [],
  loading = false,
  lang = 'ps',
  pageTitle = '',
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  classifyStatus,
  renderStatusBadge,
  onTrackDoc,
  onStatusChange,
  onDeleteDoc,
  isAdminOrSuper = false,
}) {
  const [visibleCols, setVisibleCols] = useState(() =>
    ALL_COLUMNS.reduce((acc, c) => ({ ...acc, [c.id]: c.defaultOn }), {})
  );
  const [showColMenu, setShowColMenu] = useState(false);

  const toggleCol = (id) => {
    setVisibleCols((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const calcDaysPassed = (dateStr) => {
    if (!dateStr) return '—';
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? `${diff}` : '0';
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
          <Settings size={16} className="text-slate-500" />
          <span>{pageTitle}</span>
        </div>

        <div className="relative w-full max-w-xs">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={lang === 'ps' ? 'لټون...' : 'جستجو...'}
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 ps-9 pe-3 text-xs outline-none focus:border-[#0B3A70]"
          />
          <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      <div className="relative flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="cursor-pointer bg-transparent text-xs font-extrabold text-slate-700 outline-none"
          >
            <option value="all">{lang === 'ps' ? 'ټول (همه)' : 'همه'}</option>
            <option value="in_progress">{lang === 'ps' ? 'تر کار لاندې' : 'تحت کار'}</option>
            <option value="due_soon">{lang === 'ps' ? 'مهلت ته نږدې' : 'نزدیک به مهلت'}</option>
            <option value="overdue">{lang === 'ps' ? 'ځنډېدلي' : 'تأخیر شده'}</option>
            <option value="revision_paused">{lang === 'ps' ? 'اصلاحات / ساعت درول' : 'اصلاحات / توقف ساعت'}</option>
            <option value="completed_ontime">{lang === 'ps' ? 'بشپړ شوي' : 'تکمیل شده'}</option>
            <option value="suspended">{lang === 'ps' ? 'معلق' : 'معلق'}</option>
          </select>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowColMenu((v) => !v)}
            title={lang === 'ps' ? 'د ستنو تنظیم' : 'تنظیم ستون‌ها'}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 shadow-2xs hover:bg-slate-50"
          >
            <SlidersHorizontal size={15} />
          </button>

          {showColMenu && (
            <div className="absolute end-0 z-30 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="mb-2 border-b border-slate-100 pb-1.5 text-[11px] font-extrabold text-slate-500">
                {lang === 'ps' ? 'د جدول ستنې انتخاب کړئ' : 'انتخاب ستون‌های جدول'}
              </div>
              <div className="max-h-64 space-y-1.5 overflow-y-auto">
                {ALL_COLUMNS.map((col) => (
                  <label key={col.id} className="flex cursor-pointer items-center justify-between rounded px-1.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    <span>{lang === 'ps' ? col.labelPs : col.labelDr}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(visibleCols[col.id])}
                      onChange={() => toggleCol(col.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#0B3A70]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-xs font-semibold text-slate-500">
            {lang === 'ps' ? 'معلومات راځي...' : 'در حال بارگذاری...'}
          </div>
        ) : docs.length === 0 ? (
          <div className="p-10 text-center text-xs font-semibold text-slate-500">
            {lang === 'ps' ? 'په دې برخه کې هیڅ سند نشته.' : 'هیچ سندی یافت نشد.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-white font-extrabold text-slate-700">
                  {ALL_COLUMNS.filter((c) => visibleCols[c.id]).map((col) => (
                    <th key={col.id} className="px-3 py-3 text-start">
                      {lang === 'ps' ? col.labelPs : col.labelDr}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-start">{lang === 'ps' ? 'عملیات' : 'عملیات'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((doc) => {
                  const cat = classifyStatus(doc);
                  const scans = Array.isArray(doc.stage_scans) ? doc.stage_scans : [];
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80">
                      {visibleCols.number && (
                        <td className="whitespace-nowrap px-3 py-3 font-mono font-bold text-[#0B3A70]">
                          <button type="button" onClick={() => onTrackDoc(doc)} className="hover:underline">
                            {doc.letter_number}
                          </button>
                        </td>
                      )}
                      {visibleCols.date && (
                        <td dir="ltr" className="whitespace-nowrap px-3 py-3 text-start font-mono text-[11px] text-slate-600">
                          {doc.doc_date || doc.arrival_date || '—'}
                        </td>
                      )}
                      {visibleCols.subject && (
                        <td className="max-w-[220px] px-3 py-3 font-bold text-slate-800">
                          <button type="button" onClick={() => onTrackDoc(doc)} className="text-start hover:underline">
                            {doc.subject}
                          </button>
                        </td>
                      )}
                      {visibleCols.days_passed && (
                        <td className="whitespace-nowrap px-3 py-3 font-mono font-bold text-slate-600">
                          {calcDaysPassed(doc.arrival_date || doc.created_at)}
                        </td>
                      )}
                      {visibleCols.doc_type && (
                        <td className="whitespace-nowrap px-3 py-3 font-semibold text-slate-700">
                          {doc.doc_type || 'مکتوب'}
                        </td>
                      )}
                      {visibleCols.deadline && (
                        <td dir="ltr" className="whitespace-nowrap px-3 py-3 text-start font-mono text-[11px] text-slate-700">
                          {doc.due_date || '—'}
                        </td>
                      )}
                      {visibleCols.priority && (
                        <td className="whitespace-nowrap px-3 py-3">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {doc.project_complexity === 'high' ? 'عاجل' : 'عادي'}
                          </span>
                        </td>
                      )}
                      {visibleCols.status && (
                        <td className="whitespace-nowrap px-3 py-3">{renderStatusBadge(cat)}</td>
                      )}
                      {visibleCols.sender && (
                        <td className="px-3 py-3 text-slate-700">{doc.ministry_request || '—'}</td>
                      )}
                      {visibleCols.receiver && (
                        <td className="px-3 py-3 font-semibold text-slate-800">{doc.sender_receiver || '—'}</td>
                      )}
                      {visibleCols.directive && (
                        <td className="max-w-[180px] px-3 py-3 text-slate-600">{doc.minister_directive || '—'}</td>
                      )}
                      {visibleCols.scans && (
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {scans.length === 0 ? '—' : scans.map((sc, i) => (
                              <a key={i} href={sc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-bold text-sky-700">
                                <FileText size={11} /><span>{i + 1}</span>
                              </a>
                            ))}
                          </div>
                        </td>
                      )}
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => onTrackDoc(doc)} className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1.5 text-[11px] font-bold text-white">
                            <GitBranch size={13} /><span>تعقیب</span>
                          </button>
                          <select value={doc.execution_status || doc.status || 'in_progress'} onChange={(e) => onStatusChange(doc.id, e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold">
                            <option value="in_progress">تحت کار</option>
                            <option value="revision_paused">اصلاحات / ساعت درول</option>
                            <option value="completed_ontime">تکمیل به‌موقع</option>
                            <option value="completed_delayed">تکمیل با تأخیر</option>
                            <option value="verified_approved">تایید شوی (Tracking)</option>
                            <option value="flagged_for_minister">وزیر صاحب ته راجع</option>
                            <option value="suspended">معلق</option>
                          </select>
                          {isAdminOrSuper && (
                            <button type="button" onClick={() => onDeleteDoc(doc)} className="rounded-lg bg-red-50 p-1.5 text-red-600 hover:bg-red-100">
                              <Trash2 size={14} />
                            </button>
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
    </div>
  );
}
