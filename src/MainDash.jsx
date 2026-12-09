import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  History,
  Scale,
  Calendar,
  RefreshCw,
  GitBranch,
  ShieldAlert,
  LayoutDashboard,
  Trash2,
} from 'lucide-react';
import { supabase } from './supabaseClient.js';
import DashHeader from './components/DashHeader.jsx';
import DashStats from './components/DashStats.jsx';
import DocModal from './components/DocModal.jsx';
import DocTrackingModal from './components/DocTrackingModal.jsx';
import SuperAdminPanel from './components/SuperAdminPanel.jsx';

const SUPER_ADMIN_EMAILS = ['alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com'];

const UI_LABELS = {
  ps: {
    title: 'د احکامو او مکتوبونو د تعقیب معیاري سیسټم',
    ministry: 'د کور او ښار جوړولو وزارت',
    emirate: 'د افغانستان اسلامي امارت',
    logout: 'وتل',
    newDoc: 'نوی حکم / مکتوب',
    refresh: 'تازه کول',
    searchPlaceholder: 'د مکتوب شمېره، موضوع یا مرجع ولټوئ...',
    all: 'ټول احکام',
    inProgress: 'تر کار لاندې',
    dueSoon: 'ضرب‌الاجل ته نږدې (<48h)',
    overdue: 'ځنډېدلي',
    completedOnTime: 'پر وخت بشپړ شوي',
    completedDelayed: 'له ځنډ سره بشپړ شوي',
    suspended: 'ځنډول شوي / حقوقي بررسی',
    letterNo: 'د مکتوب شمېره',
    subject: 'موضوع',
    senderReceiver: 'مرسل / مرسل‌الیه',
    department: 'اړونده ریاست',
    dueDate: 'د اجرا وروستۍ نېټه',
    status: 'حالت',
    actions: 'تعقیب او کنټرول',
    trackBtn: 'تعقیب / راجع',
    save: 'ثبتول',
    cancel: 'لغوه کول',
    noDocs: 'هیڅ حکم یا مکتوب ونه موندل شو.',
    loading: 'معلومات راځي...',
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
    all: 'همه احکام',
    inProgress: 'تحت کار',
    dueSoon: 'نزدیک به ضرب‌الاجل (<48h)',
    overdue: 'تأخیر شده',
    completedOnTime: 'تکمیل به‌موقع',
    completedDelayed: 'تکمیل با تأخیر',
    suspended: 'معلق / بررسی حقوقی',
    letterNo: 'شماره مکتوب',
    subject: 'موضوع',
    senderReceiver: 'مرسل / مرسل‌الیه',
    department: 'ریاست مربوطه',
    dueDate: 'تاریخ نهایی اجرا',
    status: 'حالت',
    actions: 'پیگیری و کنترول',
    trackBtn: 'پیگیری / ارجاع',
    save: 'ثبت کردن',
    cancel: 'لغو',
    noDocs: 'هیچ حکم یا مکتوبی یافت نشد.',
    loading: 'در حال بارگذاری...',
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
    all: 'All Directives',
    inProgress: 'In Progress',
    dueSoon: 'Due Soon (<48h)',
    overdue: 'Overdue',
    completedOnTime: 'Completed On-Time',
    completedDelayed: 'Completed Delayed',
    suspended: 'Suspended / Legal Review',
    letterNo: 'Letter No.',
    subject: 'Subject',
    senderReceiver: 'Sender / Receiver',
    department: 'Department',
    dueDate: 'Due Date',
    status: 'Status',
    actions: 'Track & Control',
    trackBtn: 'Track / Route',
    save: 'Save',
    cancel: 'Cancel',
    noDocs: 'No directives or letters found.',
    loading: 'Loading records...',
    modalTitle: 'Register New Directive / Letter',
    notes: 'Notes / Summary',
  },
};
export default function Dashboard({ user, profile, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';

  const userEmail = (user?.email || '').toLowerCase();
  const isSuperAdmin =
    SUPER_ADMIN_EMAILS.includes(userEmail) || profile?.role === 'super_admin';

  const [viewMode, setViewMode] = useState('dashboard');
  const [documents, setDocuments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [securityBanner, setSecurityBanner] = useState('');

  useEffect(() => {
    if (profile && profile.is_active === false && !isSuperAdmin) {
      onLogout();
    }
  }, [profile, isSuperAdmin, onLogout]);

  useEffect(() => {
    let timer = setTimeout(() => onLogout(), 15 * 60 * 1000);
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => onLogout(), 15 * 60 * 1000);
    };
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    window.addEventListener('touchstart', resetTimer);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
    };
  }, [onLogout]);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz && tz !== 'Asia/Kabul') {
      setSecurityBanner(
        lang === 'ps'
          ? `امنیتي خبرتیا: ستاسو شبکه له بهرني وخت زون (${tz} / VPN) څخه وصل ده؛ ټول فعالیتونه ثبتېږي.`
          : lang === 'dr'
          ? `هشدار امنیتی: اتصال شما از موقعیت خارجی (${tz} / VPN) شناسایی شد؛ تمام فعالیت‌ها ثبت می‌شود.`
          : `Security Notice: Foreign timezone/VPN (${tz}) detected; session activity is monitored.`
      );
    }
  }, [lang]);

  const fetchDocuments = async () => {
    setLoadingDocs(true);
    setErrorMsg('');
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setErrorMsg(error.message);
    else setDocuments(data || []);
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

  const classifyStatus = (doc) => {
    const raw = (doc.execution_status || doc.status || '').toLowerCase();
    if (raw === 'suspended' || raw === 'legal_review') return 'suspended';
    if (raw === 'completed_delayed') return 'completed_delayed';
    if (raw === 'completed_ontime' || raw === 'completed' || raw === 'done') return 'completed_ontime';

    if (doc.due_date) {
      const now = new Date();
      const due = new Date(doc.due_date + 'T23:59:59');
      const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
      if (diffHours < 0) return 'overdue';
      if (diffHours <= 48) return 'due_soon';
    }
    return 'in_progress';
  };
  const stats = useMemo(() => {
    const counts = {
      total: documents.length,
      inProgress: 0,
      dueSoon: 0,
      overdue: 0,
      completedOnTime: 0,
      completedDelayed: 0,
      suspended: 0,
    };
    documents.forEach((doc) => {
      const cat = classifyStatus(doc);
      if (cat === 'in_progress') counts.inProgress += 1;
      else if (cat === 'due_soon') counts.dueSoon += 1;
      else if (cat === 'overdue') counts.overdue += 1;
      else if (cat === 'completed_ontime') counts.completedOnTime += 1;
      else if (cat === 'completed_delayed') counts.completedDelayed += 1;
      else if (cat === 'suspended') counts.suspended += 1;
    });
    return counts;
  }, [documents]);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        !searchTerm.trim() ||
        (doc.letter_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.subject || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.sender_receiver || '').toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchesSearch) return false;
      if (statusFilter === 'all') return true;
      return classifyStatus(doc) === statusFilter;
    });
  }, [documents, searchTerm, statusFilter]);

  const handleStatusChange = async (docId, newStatus) => {
    const { error } = await supabase
      .from('documents')
      .update({ status: newStatus, execution_status: newStatus })
      .eq('id', docId);

    if (!error) {
      await supabase.from('security_audit_logs').insert([
        {
          actor_email: user?.email || 'unknown',
          action: 'STATUS_UPDATE',
          target_table: 'documents',
          target_id: String(docId),
          details: `Changed status to ${newStatus}`,
          user_agent: navigator.userAgent,
        },
      ]);
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === docId ? { ...item, status: newStatus, execution_status: newStatus } : item
        )
      );
    }
  };

  const handleDeleteOrRequest = async (doc) => {
    if (isSuperAdmin) {
      const ok = window.confirm(
        lang === 'ps'
          ? `ایا ډاډه یاست چې مکتوب (${doc.letter_number}) د تل لپاره حذف شي؟`
          : lang === 'dr'
          ? `آیا مطمئن هستید که مکتوب (${doc.letter_number}) برای همیشه حذف شود؟`
          : `Permanently delete document ${doc.letter_number}?`
      );
      if (!ok) return;
      await supabase.from('documents').delete().eq('id', doc.id);
      await supabase.from('security_audit_logs').insert([
        {
          actor_email: user?.email,
          action: 'SUPER_ADMIN_DELETE',
          target_table: 'documents',
          target_id: doc.letter_number,
          details: `Deleted document: ${doc.subject}`,
          user_agent: navigator.userAgent,
        },
      ]);
      fetchDocuments();
    } else {
      const reason = window.prompt(
        lang === 'ps'
          ? 'تاسو د حذف مستقیم صلاحیت نلرئ. د سوپر ادمین (احسان الله الکوزی) د تایید لپاره دلیل ولیکئ:'
          : lang === 'dr'
          ? 'شما صلاحیت حذف مستقیم ندارید. دلیل خود را برای تایید سوپر ادمین (احسان الله الکوزی) بنویسید:'
          : 'You do not have direct delete permission. Enter reason for Super Admin approval:'
      );
      if (!reason) return;
      await supabase.from('super_admin_approvals').insert([
        {
          requested_by_email: user?.email,
          requested_by_name: profile?.full_name || user?.email,
          action_type: 'delete',
          target_doc_id: doc.id,
          target_letter_number: doc.letter_number,
          reason,
          status: 'pending',
        },
      ]);
      alert(
        lang === 'ps'
          ? 'ستاسو غوښتنه د سوپر ادمین (احسان الله الکوزی) تایید ته ولېږل شوه.'
          : lang === 'dr'
          ? 'درخواست شما برای تایید سوپر ادمین (احسان الله الکوزی) ارسال شد.'
          : 'Your request has been sent to Super Admin for approval.'
      );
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
    const item = map[cat] || map.in_progress;
    const Icon = item.Icon;
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${item.cls}`}>
        <Icon size={13} />
        {item.text}
      </span>
    );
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
      <DashHeader
        labels={labels}
        lang={lang}
        setLang={setLang}
        userName={`${isSuperAdmin ? '👑 ' : ''}${profile?.full_name || 'احسان الله الکوزی'} (${user?.email})`}
        onLogout={onLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {securityBanner && (
          <div className="mb-4 rounded-xl border border-amber-400 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
            {securityBanner}
          </div>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                viewMode === 'dashboard'
                  ? 'bg-[#0F172A] text-white shadow-sm'
                  : 'border border-[#C8A24A]/50 bg-white text-[#0F172A]'
              }`}
            >
              <LayoutDashboard size={15} />
              <span>
                {lang === 'ps'
                  ? 'عمومي ډشبورډ (DLMS)'
                  : lang === 'dr'
                  ? 'داشبورد عمومی (DLMS)'
                  : 'General Dashboard (DLMS)'}
              </span>
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setViewMode('super_admin')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  viewMode === 'super_admin'
                    ? 'bg-gradient-to-r from-[#B8892E] to-[#D4AF37] text-[#0F172A] shadow-sm'
                    : 'border-2 border-[#C8A24A] bg-white text-[#0F172A]'
                }`}
              >
                <ShieldAlert size={15} />
                <span>
                  {lang === 'ps'
                    ? 'د سوپر ادمین کنټرول پینل'
                    : lang === 'dr'
                    ? 'پنل کنترول سوپر ادمین'
                    : 'Super Admin Control Panel'}
                </span>
              </button>
            )}
          </div>

          {viewMode === 'dashboard' && (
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
          )}
        </div>
        {viewMode === 'super_admin' && isSuperAdmin ? (
          <SuperAdminPanel lang={lang} onDocsChanged={fetchDocuments} />
        ) : (
          <>
            <DashStats
              stats={stats}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              labels={labels}
            />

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
                        <th className="px-4 py-3.5 text-start">{labels.dueDate}</th>
                        <th className="px-4 py-3.5 text-start">{labels.status}</th>
                        <th className="px-4 py-3.5 text-start">{labels.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDocs.map((doc) => {
                        const cat = classifyStatus(doc);
                        return (
                          <tr key={doc.id} className="hover:bg-[#FAF8F2]">
                            <td className="whitespace-nowrap px-4 py-3 font-bold text-[#0F172A]">
                              <button
                                type="button"
                                onClick={() => setTrackingDoc(doc)}
                                className="text-start font-extrabold text-[#B8892E] underline hover:text-[#0F172A]"
                              >
                                {doc.letter_number}
                              </button>
                            </td>
                            <td className="px-4 py-3 font-medium text-[#1E293B]">
                              <button
                                type="button"
                                onClick={() => setTrackingDoc(doc)}
                                className="text-start hover:underline"
                              >
                                {doc.subject}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#475569]">{doc.sender_receiver || '—'}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-[#475569]">
                              <span dir="ltr" className="inline-flex items-center gap-1">
                                <Calendar size={13} className="text-[#C8A24A]" />
                                {doc.due_date || '—'}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">{renderStatusBadge(cat)}</td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setTrackingDoc(doc)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                                >
                                  <GitBranch size={13} />
                                  <span>{labels.trackBtn}</span>
                                </button>
                                <select
                                  value={cat}
                                  onChange={(e) => handleStatusChange(doc.id, e.target.value)}
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold text-[#0F172A]"
                                >
                                  <option value="in_progress">{labels.inProgress}</option>
                                  <option value="due_soon">{labels.dueSoon}</option>
                                  <option value="overdue">{labels.overdue}</option>
                                  <option value="completed_ontime">{labels.completedOnTime}</option>
                                  <option value="completed_delayed">{labels.completedDelayed}</option>
                                  <option value="suspended">{labels.suspended}</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrRequest(doc)}
                                  title={isSuperAdmin ? 'Delete' : 'Request Super Admin Approval to Delete'}
                                  className="rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 size={14} />
                                </button>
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

      <DocModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSaved={fetchDocuments}
        departments={departments}
        user={user}
        labels={labels}
      />

      <DocTrackingModal
        doc={trackingDoc}
        onClose={() => setTrackingDoc(null)}
        onUpdated={fetchDocuments}
        user={user}
        profile={profile}
        lang={lang}
      />
    </div>
  );
}
