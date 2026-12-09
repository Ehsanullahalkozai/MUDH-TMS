import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  LogOut,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Calendar,
  RefreshCw,
  X,
} from 'lucide-react';
import { supabase } from './supabaseClient.js';
import mudhLogo from '../MUDH LOG.jpg';
import ieaLogo from '../EMART LOGO.jpg';

const LANG_OPTIONS = [
  { code: 'ps', label: 'پښتو' },
  { code: 'dr', label: 'دری' },
  { code: 'en', label: 'English' },
];

const UI_LABELS = {
  ps: {
    title: 'د احکامو او مکتوبونو د تعقیب معیاري سیسټم',
    ministry: 'د کور او ښار جوړولو وزارت',
    emirate: 'د افغانستان اسلامي امارت',
    logout: 'وتل',
    newDoc: 'نوی حکم / مکتوب',
    refresh: 'تازه کول',
    searchPlaceholder: 'د مکتوب شمېره، موضوع یا مرجع ولټوئ...',
    all: 'ټول',
    pending: 'تر کار لاندې',
    completed: 'بشپړ شوي',
    overdue: 'ځنډېدلي',
    letterNo: 'د مکتوب شمېره',
    subject: 'موضوع',
    senderReceiver: 'مرسل / مرسل‌الیه',
    department: 'اړونده ریاست',
    dueDate: 'د اجرا وروستۍ نېټه',
    status: 'حالت',
    actions: 'اجراآت',
    save: 'ثبتول',
    cancel: 'لغوه کول',
    noDocs: 'هیڅ حکم یا مکتوب ونه موندل شو.',
    loading: 'معلومات راځي...',
    markDone: 'بشپړ شو',
    markPending: 'تر کار لاندې',
    modalTitle: 'د نوي حکم یا مکتوب ثبتول',
    notes: 'ملاحظات / لنډیز',
  },
  dr: {
    title: 'سیستم معیاری پیگیری احکام و مکاتیب',
    ministry: 'وزارت شهرسازی و مسکن',
    emirate: 'امارت اسلامی افغانستان',
    logout: 'خروج',
    newDoc: 'حکم / مکتوب جدید',
    refresh: 'بروزرسانی',
    searchPlaceholder: 'جستجوی شماره مکتوب، موضوع یا مرجع...',
    all: 'همه',
    pending: 'تحت کار',
    completed: 'تکمیل شده',
    overdue: 'تأخیر شده',
    letterNo: 'شماره مکتوب',
    subject: 'موضوع',
    senderReceiver: 'مرسل / مرسل‌الیه',
    department: 'ریاست مربوطه',
    dueDate: 'تاریخ نهایی اجرا',
    status: 'حالت',
    actions: 'اجراآت',
    save: 'ثبت کردن',
    cancel: 'لغو',
    noDocs: 'هیچ حکم یا مکتوبی یافت نشد.',
    loading: 'در حال بارگذاری...',
    markDone: 'تکمیل شد',
    markPending: 'تحت کار',
    modalTitle: 'ثبت حکم یا مکتوب جدید',
    notes: 'ملاحظات / خلاصه',
  },
  en: {
    title: 'Standard Directives & Letters Tracking System',
    ministry: 'Ministry of Urban Development and Housing',
    emirate: 'Islamic Emirate of Afghanistan',
    logout: 'Logout',
    newDoc: 'New Directive / Letter',
    refresh: 'Refresh',
    searchPlaceholder: 'Search by letter number, subject, or entity...',
    all: 'All',
    pending: 'In Progress',
    completed: 'Completed',
    overdue: 'Overdue',
    letterNo: 'Letter No.',
    subject: 'Subject',
    senderReceiver: 'Sender / Receiver',
    department: 'Department',
    dueDate: 'Due Date',
    status: 'Status',
    actions: 'Actions',
    save: 'Save',
    cancel: 'Cancel',
    noDocs: 'No directives or letters found.',
    loading: 'Loading records...',
    markDone: 'Complete',
    markPending: 'In Progress',
    modalTitle: 'Register New Directive / Letter',
    notes: 'Notes / Summary',
  },
};
export default function Dashboard({ user, profile, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';

  const [documents, setDocuments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [letterNumber, setLetterNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [senderReceiver, setSenderReceiver] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');

  const fetchDocuments = async () => {
    setLoadingDocs(true);
    setErrorMsg('');
    const { data, error } = await supabase
      .from('documents')
      .select('*, departments(name)')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setDocuments(data || []);
    }
    setLoadingDocs(false);
  };

  const fetchDepartments = async () => {
    const { data } = await supabase.from('departments').select('id, name').order('name');
    if (data) setDepartments(data);
  };

  useEffect(() => {
    fetchDocuments();
    fetchDepartments();
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  const isDocCompleted = (doc) => {
    const st = (doc.execution_status || doc.status || '').toLowerCase();
    return st === 'completed' || st === 'done' || st === 'بشپړ' || st === 'تکمیل';
  };

  const isDocOverdue = (doc) => {
    if (isDocCompleted(doc) || !doc.due_date) return false;
    return doc.due_date < todayStr;
  };

  const stats = useMemo(() => {
    const total = documents.length;
    const completed = documents.filter(isDocCompleted).length;
    const overdue = documents.filter(isDocOverdue).length;
    const pending = total - completed;
    return { total, pending, completed, overdue };
  }, [documents]);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        !searchTerm.trim() ||
        (doc.letter_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.subject || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.sender_receiver || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;
      if (statusFilter === 'completed') return isDocCompleted(doc);
      if (statusFilter === 'overdue') return isDocOverdue(doc);
      if (statusFilter === 'pending') return !isDocCompleted(doc);
      return true;
    });
  }, [documents, searchTerm, statusFilter]);

  const handleCreateDocument = async (e) => {
    e.preventDefault();
    if (!letterNumber.trim() || !subject.trim()) return;
    setSaving(true);
    setErrorMsg('');

    const payload = {
      letter_number: letterNumber.trim(),
      subject: subject.trim(),
      sender_receiver: senderReceiver.trim() || null,
      department_id: departmentId || null,
      due_date: dueDate || null,
      notes: notes.trim() || null,
      status: 'pending',
      execution_status: 'pending',
      created_by: user?.id || null,
    };

    const { error } = await supabase.from('documents').insert([payload]);
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setLetterNumber('');
    setSubject('');
    setSenderReceiver('');
    setDepartmentId('');
    setDueDate('');
    setNotes('');
    setShowModal(false);
    fetchDocuments();
  };

  const handleToggleStatus = async (doc) => {
    const nextStatus = isDocCompleted(doc) ? 'pending' : 'completed';
    const { error } = await supabase
      .from('documents')
      .update({ status: nextStatus, execution_status: nextStatus })
      .eq('id', doc.id);

    if (!error) {
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id ? { ...item, status: nextStatus, execution_status: nextStatus } : item
        )
      );
    }
  };
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#FAF8F2] text-[#0F172A]"
      style={{
        fontFamily: isRtl
          ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', Tahoma, serif"
          : "'Plus Jakarta Sans', Tahoma, sans-serif",
      }}
    >
      <header className="border-b border-[#C8A24A]/40 bg-[#FAF6EE] px-4 py-4 shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={ieaLogo}
              alt="IEA"
              className="h-12 w-12 rounded-xl border border-[#C8A24A]/30 bg-[#FAF6EE] object-contain p-1 mix-blend-multiply"
            />
            <div>
              <p className="text-xs font-bold text-[#C8A24A]">{labels.emirate}</p>
              <h1 className="text-base font-bold text-[#0F172A] sm:text-lg">{labels.ministry}</h1>
              <p className="text-xs text-[#475569]">{labels.title}</p>
            </div>
            <img
              src={mudhLogo}
              alt="MUDH"
              className="hidden h-12 w-12 rounded-xl border border-[#C8A24A]/30 bg-[#FAF6EE] object-contain p-1 mix-blend-multiply sm:block"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[#C8A24A]/50 bg-white p-1">
              {LANG_OPTIONS.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang && setLang(item.code)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    lang === item.code ? 'bg-[#0F172A] text-white' : 'text-[#334155] hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-800"
            >
              <LogOut size={15} />
              <span>{labels.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-[#334155]">
            {profile?.full_name || user?.email}
            {profile?.departments?.name ? ` — ${profile.departments.name}` : ''}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchDocuments}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A]/50 bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#FAF6EE]"
            >
              <RefreshCw size={15} />
              <span>{labels.refresh}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="btn-navy inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm"
            >
              <Plus size={16} />
              <span>{labels.newDoc}</span>
            </button>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-2xl border p-4 text-start shadow-sm transition ${
              statusFilter === 'all' ? 'border-[#0F172A] bg-white ring-2 ring-[#0F172A]/20' : 'border-[#C8A24A]/40 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
              <span>{labels.all}</span>
              <FileText size={16} className="text-[#C8A24A]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-[#0F172A]">{stats.total}</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('pending')}
            className={`rounded-2xl border p-4 text-start shadow-sm transition ${
              statusFilter === 'pending' ? 'border-amber-600 bg-white ring-2 ring-amber-500/20' : 'border-[#C8A24A]/40 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
              <span>{labels.pending}</span>
              <Clock size={16} className="text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-700">{stats.pending}</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`rounded-2xl border p-4 text-start shadow-sm transition ${
              statusFilter === 'completed' ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/20' : 'border-[#C8A24A]/40 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
              <span>{labels.completed}</span>
              <CheckCircle2 size={16} className="text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">{stats.completed}</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('overdue')}
            className={`rounded-2xl border p-4 text-start shadow-sm transition ${
              statusFilter === 'overdue' ? 'border-red-600 bg-white ring-2 ring-red-500/20' : 'border-[#C8A24A]/40 bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
              <span>{labels.overdue}</span>
              <AlertTriangle size={16} className="text-red-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-red-700">{stats.overdue}</div>
          </button>
        </div>

        <div className="relative mb-5">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={labels.searchPlaceholder}
            className="input-box w-full rounded-xl border border-[#C8A24A]/40 bg-white py-3 ps-10 pe-4 text-sm shadow-sm"
          />
          <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}
        <div className="overflow-hidden rounded-2xl border border-[#C8A24A]/40 bg-white shadow-sm">
          {loadingDocs ? (
            <div className="p-10 text-center text-sm font-medium text-[#64748B]">{labels.loading}</div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-10 text-center text-sm font-medium text-[#64748B]">{labels.noDocs}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-[#C8A24A]/30 bg-[#FAF6EE] text-xs font-bold text-[#0F172A]">
                    <th className="px-4 py-3.5 text-start">{labels.letterNo}</th>
                    <th className="px-4 py-3.5 text-start">{labels.subject}</th>
                    <th className="px-4 py-3.5 text-start">{labels.senderReceiver}</th>
                    <th className="px-4 py-3.5 text-start">{labels.department}</th>
                    <th className="px-4 py-3.5 text-start">{labels.dueDate}</th>
                    <th className="px-4 py-3.5 text-start">{labels.status}</th>
                    <th className="px-4 py-3.5 text-start">{labels.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDocs.map((doc) => {
                    const completed = isDocCompleted(doc);
                    const overdue = isDocOverdue(doc);
                    return (
                      <tr key={doc.id} className="hover:bg-[#FAF8F2]">
                        <td className="whitespace-nowrap px-4 py-3 font-bold text-[#0F172A]">
                          {doc.letter_number}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#1E293B]">{doc.subject}</td>
                        <td className="px-4 py-3 text-xs text-[#475569]">{doc.sender_receiver || '—'}</td>
                        <td className="px-4 py-3 text-xs text-[#475569]">
                          <span className="inline-flex items-center gap-1">
                            <Building2 size={13} className="text-[#C8A24A]" />
                            {doc.departments?.name || '—'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#475569]">
                          <span dir="ltr" className="inline-flex items-center gap-1">
                            <Calendar size={13} className="text-[#C8A24A]" />
                            {doc.due_date || '—'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {completed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                              <CheckCircle2 size={13} />
                              {labels.completed}
                            </span>
                          ) : overdue ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">
                              <AlertTriangle size={13} />
                              {labels.overdue}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                              <Clock size={13} />
                              {labels.pending}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(doc)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                              completed
                                ? 'bg-slate-200 text-[#0F172A] hover:bg-slate-300'
                                : 'bg-emerald-700 text-white hover:bg-emerald-800'
                            }`}
                          >
                            {completed ? labels.markPending : labels.markDone}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#C8A24A] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-[#0F172A]">{labels.modalTitle}</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateDocument} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.letterNo} *</label>
                <input
                  type="text"
                  required
                  value={letterNumber}
                  onChange={(e) => setLetterNumber(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.subject} *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.senderReceiver}</label>
                  <input
                    type="text"
                    value={senderReceiver}
                    onChange={(e) => setSenderReceiver(e.target.value)}
                    className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.department}</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">—</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.dueDate}</label>
                <input
                  type="date"
                  dir="ltr"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#334155]">{labels.notes}</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {labels.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-navy rounded-xl px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? labels.loading : labels.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
