import React, { useEffect, useMemo, useState } from 'react';
import { Search, CheckCircle2, Clock, AlertCircle, AlertTriangle, History, Scale, RefreshCw, GitBranch, Trash2, FileText } from 'lucide-react';
import { supabase } from './supabaseClient.js';
import DashHeader from './components/DashHeader.jsx';
import DashStats from './components/DashStats.jsx';
import DocModal from './components/DocModal.jsx';
import DocTrackingModal from './components/DocTrackingModal.jsx';
import SuperAdminPanel from './components/SuperAdminPanel.jsx';
import MudhOverview from './components/MudhOverview.jsx';
import { analyzeDocumentTime } from './utils/timeEngine.js';

const SUPER_ADMIN_EMAILS = ['alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com'];

const UI_LABELS = {
  ps: {
    title: 'د احکامو او مکتوبونو د تعقیب معیاري سیسټم',
    ministry: 'د کور او ښار جوړولو وزارت',
    emirate: 'د افغانستان اسلامي امارت',
    logout: 'وتل',
    newDoc: 'نوی حکم / مکتوب',
    refresh: 'تازه کول',
    searchPlaceholder: 'د مکتوب شمېره، موضوع، حکم یا مرجع ولټوئ...',
    all: 'ټول اسناد',
    inProgress: 'تر کار لاندې',
    dueSoon: 'ضرب‌الاجل ته نږدې (کمتر از ۴۸ ساعته)',
    overdue: 'ځنډېدلي',
    completedOnTime: 'پر وخت بشپړ شوي',
    completedDelayed: 'له ځنډ سره بشپړ شوي',
    suspended: 'ځنډول شوي / حقوقي بررسی',
    status: 'حالت',
    save: 'ثبتول',
    cancel: 'لغوه کول',
    noDocs: 'په دې برخه کې هیڅ سند ونه موندل شو.',
    loading: 'معلومات راځي...',
  },
  dr: {
    title: 'سیستم معیاری پیگیری احکام و مکاتیب',
    ministry: 'وزارت شهرسازی و مسکن',
    emirate: 'امارت اسلامی افغانستان',
    logout: 'خروج',
    newDoc: 'حکم / مکتوب جدید',
    refresh: 'بروزرسانی',
    searchPlaceholder: 'جستجوی شماره مکتوب، موضوع، حکم یا مرجع...',
    all: 'همه اسناد',
    inProgress: 'تحت کار',
    dueSoon: 'نزدیک به ضرب‌الاجل (کمتر از ۴۸ ساعت)',
    overdue: 'تأخیر شده',
    completedOnTime: 'تکمیل به‌موقع',
    completedDelayed: 'تکمیل با تأخیر',
    suspended: 'معلق / بررسی حقوقی',
    status: 'حالت',
    save: 'ثبت کردن',
    cancel: 'لغو',
    noDocs: 'در این بخش هیچ سندی یافت نشد.',
    loading: 'در حال بارگذاری...',
  },
  en: {
    title: 'Standard Directives & Letters Tracking System',
    ministry: 'Ministry of Urban Development and Housing',
    emirate: 'Islamic Emirate of Afghanistan',
    logout: 'Logout',
    newDoc: 'New Directive / Letter',
    refresh: 'Refresh',
    searchPlaceholder: 'Search by letter number, subject, decree, or entity...',
    all: 'All Records',
    inProgress: 'In Progress',
    dueSoon: 'Due Soon (48h)',
    overdue: 'Overdue',
    completedOnTime: 'Completed On-Time',
    completedDelayed: 'Completed Delayed',
    suspended: 'Suspended / Legal Review',
    status: 'Status',
    save: 'Save',
    cancel: 'Cancel',
    noDocs: 'No records found in this section.',
    loading: 'Loading records...',
  },
};

export default function Dashboard({ user, profile, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';
  const userEmail = (user?.email || '').toLowerCase();
  const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(userEmail) || profile?.role === 'super_admin';
  const displayUserName = lang === 'en' ? profile?.full_name_en || 'Ehsanullah Alokozai' : profile?.full_name || 'احسان الله الکوزی';

  const [activeTab, setActiveTab] = useState('overview');
  const [isSuperAdminView, setIsSuperAdminView] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [routingMap, setRoutingMap] = useState({});
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  useEffect(() => {
    if (profile && profile.is_active === false && !isSuperAdmin) onLogout();
  }, [profile, isSuperAdmin, onLogout]);

  const fetchDocuments = async () => {
    setLoadingDocs(true);
    setErrorMsg('');
    const { data, error } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (error) setErrorMsg(error.message);
    else setDocuments(data || []);

    const { data: routes } = await supabase.from('document_routing').select('*').order('created_at', { ascending: true });
    if (routes) {
      const grouped = {};
      routes.forEach((r) => {
        if (!grouped[r.document_id]) grouped[r.document_id] = [];
        grouped[r.document_id].push(r);
      });
      setRoutingMap(grouped);
    }
    setLoadingDocs(false);
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const classifyStatus = (doc) => {
    const raw = (doc.execution_status || doc.status || '').toLowerCase();
    if (raw === 'suspended' || raw === 'legal_review') return 'suspended';
    if (raw === 'completed_delayed') return 'completed_delayed';
    if (raw === 'completed_ontime' || raw === 'completed' || raw === 'done') return 'completed_ontime';
    const tInfo = analyzeDocumentTime(doc, routingMap[doc.id] || []);
    if (tInfo.isDelayed) return 'overdue';
    if (doc.due_date) {
      const diffHours = (new Date(doc.due_date + 'T23:59:59').getTime() - Date.now()) / (1000 * 60 * 60);
      if (diffHours < 0) return 'overdue';
      if (diffHours <= 48) return 'due_soon';
    }
    return 'in_progress';
  };

  const stats = useMemo(() => {
    const c = { total: documents.length, inProgress: 0, dueSoon: 0, overdue: 0, completedOnTime: 0, completedDelayed: 0, suspended: 0 };
    documents.forEach((d) => {
      const k = classifyStatus(d);
      if (k === 'in_progress') c.inProgress++;
      else if (k === 'due_soon') c.dueSoon++;
      else if (k === 'overdue') c.overdue++;
      else if (k === 'completed_ontime') c.completedOnTime++;
      else if (k === 'completed_delayed') c.completedDelayed++;
      else if (k === 'suspended') c.suspended++;
    });
    return c;
  }, [documents, routingMap]);

  const matchesActiveTab = (doc) => {
    const dt = (doc.doc_type || '').toLowerCase();
    if (activeTab === 'incoming') return dt.includes('مکتوب');
    if (activeTab === 'outgoing') return dt.includes('قرارداد') || dt.includes('راپور') || dt.includes('ګزارش');
    if (activeTab === 'proposals') return dt.includes('پیشنهاد') || dt.includes('وړانديز') || dt.includes('غوښتنلیک') || dt.includes('درخواستی');
    if (activeTab === 'inquiries') return dt.includes('استعلام');
    if (activeTab === 'decrees') return dt.includes('حکم') || dt.includes('مصوبه') || !dt;
    return true;
  };

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (!matchesActiveTab(doc)) return false;
      const q = searchTerm.toLowerCase();
      const okSearch = !q.trim() || [doc.letter_number, doc.subject, doc.decree_number, doc.minister_directive, doc.sender_receiver].some((v) => (v || '').toLowerCase().includes(q));
      if (!okSearch) return false;
      return statusFilter === 'all' || classifyStatus(doc) === statusFilter;
    });
  }, [documents, routingMap, searchTerm, statusFilter, activeTab]);

  const handleStatusChange = async (docId, newStatus) => {
    const isComplete = newStatus === 'completed_ontime' || newStatus === 'completed_delayed';
    const { error } = await supabase.from('documents').update({ status: newStatus, execution_status: newStatus, ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}) }).eq('id', docId);
    if (!error) fetchDocuments();
  };

  const handleDeleteOrRequest = async (doc) => {
    if (isSuperAdmin) {
      if (!window.confirm(`حذف سند (${doc.letter_number})؟`)) return;
      await supabase.from('documents').delete().eq('id', doc.id);
      fetchDocuments();
    } else {
      const reason = window.prompt('دلیل حذف را برای تایید سوپر ادمین بنویسید:');
      if (!reason) return;
      await supabase.from('super_admin_approvals').insert([{ requested_by_email: user?.email, requested_by_name: displayUserName, action_type: 'delete', target_doc_id: doc.id, target_letter_number: doc.letter_number, reason, status: 'pending' }]);
      alert('درخواست شما به سوپر ادمین ارسال شد.');
    }
  };

  const renderStatusBadge = (cat) => {
    const map = {
      in_progress: { text: labels.inProgress, cls: 'bg-sky-100 text-sky-800', Icon: Clock },
      due_soon: { text: labels.dueSoon, cls: 'bg-amber-100 text-amber-800', Icon: AlertCircle },
      overdue: { text: labels.overdue, cls: 'bg-red-100 text-red-800', Icon: AlertTriangle },
      completed_ontime: { text: labels.completedOnTime, cls: 'bg-emerald-100 text-emerald-800', Icon: CheckCircle2 },
      completed_delayed: { text: labels.completedDelayed, cls: 'bg-teal-100 text-teal-800', Icon: History },
      suspended: { text: labels.suspended, cls: 'bg-purple-100 text-purple-800', Icon: Scale },
    };
    const { text, cls, Icon } = map[cat] || map.in_progress;
    return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}><Icon size={13} />{text}</span>;
  };
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F1F5F9] text-[#0F172A]">
      <DashHeader labels={labels} lang={lang} setLang={setLang} userName={displayUserName} isSuperAdmin={isSuperAdmin} onLogout={onLogout} activeTab={activeTab} setActiveTab={(t) => { setIsSuperAdminView(false); setActiveTab(t); setStatusFilter('all'); }} urgentCount={stats.overdue + stats.dueSoon} onNewDoc={() => setShowModal(true)} onOpenSuperAdmin={() => setIsSuperAdminView((v) => !v)} isSuperAdminView={isSuperAdminView} />

      <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6">
        {isSuperAdminView && isSuperAdmin ? (
          <SuperAdminPanel lang={lang} onDocsChanged={fetchDocuments} />
        ) : activeTab === 'overview' ? (
          <MudhOverview documents={documents} userName={displayUserName} lang={lang} onFilterSelect={(f) => { setStatusFilter(f); setActiveTab('reports'); }} />
        ) : (
          <>
            <DashStats stats={stats} statusFilter={statusFilter} setStatusFilter={setStatusFilter} labels={labels} />
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[240px] flex-1">
                <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={labels.searchPlaceholder} className="input-box w-full rounded-xl border border-slate-300 bg-white py-2.5 ps-10 pe-4 text-sm shadow-xs" />
                <Search size={18} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              </div>
              <button type="button" onClick={fetchDocuments} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0F172A] shadow-xs hover:bg-slate-50">
                <RefreshCw size={15} /><span>{labels.refresh}</span>
              </button>
            </div>

            {errorMsg && <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{errorMsg}</div>}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {loadingDocs ? (
                <div className="p-10 text-center text-sm font-medium text-[#64748B]">{labels.loading}</div>
              ) : filteredDocs.length === 0 ? (
                <div className="p-10 text-center text-sm font-medium text-[#64748B]">{labels.noDocs}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1300px] border-collapse text-start text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F8FAFC] font-extrabold text-[#0B3A70]">
                        <th className="px-3 py-3 text-start"># / شماره</th>
                        <th className="px-3 py-3 text-start">مرجع ارسال‌کننده</th>
                        <th className="px-3 py-3 text-start">نوع سند</th>
                        <th className="px-3 py-3 text-start">تاریخ سند و مواصلت</th>
                        <th className="px-3 py-3 text-start">موضوع</th>
                        <th className="px-3 py-3 text-start">حکم / هدایت مقام وزارت</th>
                        <th className="px-3 py-3 text-start">نمبر و تاریخ حکم</th>
                        <th className="px-3 py-3 text-start">مرجع و تاریخ ارسال</th>
                        <th className="px-3 py-3 text-start">حالت و مرحله</th>
                        <th className="px-3 py-3 text-start">سکن</th>
                        <th className="px-3 py-3 text-start">مهلت</th>
                        <th className="px-3 py-3 text-start">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredDocs.map((doc, idx) => {
                        const cat = classifyStatus(doc);
                        const tInfo = analyzeDocumentTime(doc, routingMap[doc.id] || []);
                        const scans = Array.isArray(doc.stage_scans) ? doc.stage_scans : [];
                        return (
                          <tr key={doc.id} className="align-top hover:bg-slate-50">
                            <td className="whitespace-nowrap px-3 py-3 font-extrabold">
                              <div>{idx + 1}</div>
                              <button type="button" onClick={() => setTrackingDoc(doc)} className="font-mono text-[#0B3A70] underline">{doc.letter_number}</button>
                            </td>
                            <td className="px-3 py-3 font-semibold text-slate-700">{doc.ministry_request || '—'}</td>
                            <td className="whitespace-nowrap px-3 py-3"><span className="rounded-lg bg-slate-100 px-2 py-1 font-bold">{doc.doc_type || 'مکتوب'}</span></td>
                            <td dir="ltr" className="whitespace-nowrap px-3 py-3 text-start font-mono text-[11px]">
                              <div>سند: {doc.doc_date || '—'}</div>
                              <div className="font-bold">مواصلت: {doc.arrival_date || '—'}</div>
                            </td>
                            <td className="max-w-[200px] px-3 py-3 font-bold"><button type="button" onClick={() => setTrackingDoc(doc)} className="text-start hover:underline">{doc.subject}</button></td>
                            <td className="max-w-[200px] px-3 py-3 text-slate-700">{doc.minister_directive || '—'}</td>
                            <td className="whitespace-nowrap px-3 py-3 font-semibold">
                              <div>نمبر: {doc.decree_number || '—'}</div>
                              <div dir="ltr" className="text-start font-mono text-[11px]">{doc.decree_date || '—'}</div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-bold text-emerald-900">{doc.sender_receiver || '—'}</div>
                              <div dir="ltr" className="text-start font-mono text-[11px]">ارسال: {doc.sent_date || '—'}</div>
                            </td>
                            <td className="px-3 py-3">
                              <div>{renderStatusBadge(cat)}</div>
                              <div className="mt-1 font-bold">{doc.current_stage || '—'}</div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap gap-1">
                                {scans.length === 0 ? '—' : scans.map((sc, i) => (
                                  <a key={i} href={sc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-bold text-sky-700"><FileText size={11} />{i + 1}</a>
                                ))}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3">
                              <div dir="ltr" className="text-start font-mono text-[11px]">{doc.due_date || '—'}</div>
                              {tInfo.isDelayed && <div className="mt-1 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">{tInfo.delayDays} روز تأخیر</div>}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3">
                              <div className="flex items-center gap-1.5">
                                <button type="button" onClick={() => setTrackingDoc(doc)} className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1.5 text-[11px] font-bold text-white"><GitBranch size={13} />تعقیب</button>
                                <select value={doc.execution_status || doc.status || 'in_progress'} onChange={(e) => handleStatusChange(doc.id, e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold">
                                  <option value="in_progress">تحت کار</option>
                                  <option value="completed_ontime">تکمیل به‌موقع</option>
                                  <option value="completed_delayed">تکمیل با تأخیر</option>
                                  <option value="suspended">معلق</option>
                                </select>
                                <button type="button" onClick={() => handleDeleteOrRequest(doc)} className="rounded-lg bg-red-50 p-1.5 text-red-600"><Trash2 size={14} /></button>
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
          </>
        )}
      </main>

      <DocModal isOpen={showModal} onClose={() => setShowModal(false)} onSaved={fetchDocuments} user={user} lang={lang} />
      {trackingDoc && <DocTrackingModal doc={trackingDoc} onClose={() => setTrackingDoc(null)} onUpdated={fetchDocuments} user={user} lang={lang} />}
    </div>
  );
}
