import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  History,
  Scale,
  PauseCircle,
} from 'lucide-react';
import { supabase } from './supabaseClient.js';
import DashHeader from './components/DashHeader.jsx';
import DashStats from './components/DashStats.jsx';
import DocModal from './components/DocModal.jsx';
import DocTrackingModal from './components/DocTrackingModal.jsx';
import SuperAdminPanel from './components/SuperAdminPanel.jsx';
import MudhOverview from './components/MudhOverview.jsx';
import MudhDocumentsTable from './components/MudhDocumentsTable.jsx';
import TrackingTimeCenter from './components/TrackingTimeCenter.jsx';
import { analyzeDocumentTime } from './utils/timeEngine.js';

const SUPER_ADMIN_EMAILS = ['alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com'];

const UI_LABELS = {
  ps: {
    title: 'د احکامو او مکتوبونو د تعقیب معیاري سیسټم',
    ministry: 'د کور او ښار جوړولو وزارت',
    emirate: 'د افغانستان اسلامي امارت',
    logout: 'وتل',
    newDoc: 'نوی حکم / مکتوب',
    all: 'ټول اسناد',
    inProgress: 'تر کار لاندې',
    dueSoon: 'ضرب‌الاجل ته نږدې',
    overdue: 'ځنډېدلي',
    completedOnTime: 'پر وخت بشپړ شوي',
    completedDelayed: 'له ځنډ سره بشپړ شوي',
    suspended: 'ځنډول شوي / حقوقي',
    paused: 'اصلاحات / ساعت درول',
  },
  dr: {
    title: 'سیستم معیاری پیگیری احکام و مکاتیب',
    ministry: 'وزارت شهرسازی و مسکن',
    emirate: 'امارت اسلامی افغانستان',
    logout: 'خروج',
    newDoc: 'حکم / مکتوب جدید',
    all: 'همه اسناد',
    inProgress: 'تحت کار',
    dueSoon: 'نزدیک به ضرب‌الاجل',
    overdue: 'تأخیر شده',
    completedOnTime: 'تکمیل به‌موقع',
    completedDelayed: 'تکمیل با تأخیر',
    suspended: 'معلق / حقوقی',
    paused: 'اصلاحات / توقف ساعت',
  },
  en: {
    title: 'Standard Directives & Letters Tracking System',
    ministry: 'Ministry of Urban Development and Housing',
    emirate: 'Islamic Emirate of Afghanistan',
    logout: 'Logout',
    newDoc: 'New Directive / Letter',
    all: 'All Records',
    inProgress: 'In Progress',
    dueSoon: 'Due Soon',
    overdue: 'Overdue',
    completedOnTime: 'Completed On-Time',
    completedDelayed: 'Completed Delayed',
    suspended: 'Suspended / Legal',
    paused: 'Revisions (Clock Paused)',
  },
};

const TAB_TITLES = {
  incoming: { ps: 'وارده مکتوبونه', dr: 'مکاتیب وارده', en: 'Incoming Letters' },
  outgoing: { ps: 'صادره مکتوبونه', dr: 'مکاتیب صادره', en: 'Outgoing Letters' },
  proposals: { ps: 'وړاندیزونه او غوښتنلیکونه', dr: 'پیشنهادها و عرایض', en: 'Proposals' },
  inquiries: { ps: 'استعلامونه', dr: 'استعلام‌ها', en: 'Inquiries' },
  decrees: { ps: 'احکام او فرامین', dr: 'احکام و فرامین', en: 'Directives & Decrees' },
  reports: { ps: 'ټول اسناد او راپورونه', dr: 'همه اسناد و گزارشات', en: 'All Reports' },
};
export default function Dashboard({ user, profile, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';
  const userEmail = (user?.email || '').toLowerCase();
  const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(userEmail) || profile?.role === 'super_admin';
  const displayUserName =
    lang === 'en'
      ? profile?.full_name_en || 'Ehsanullah Alokozai'
      : profile?.full_name || 'احسان الله الکوزی';

  const [activeTab, setActiveTab] = useState('overview');
  const [isSuperAdminView, setIsSuperAdminView] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [routingMap, setRoutingMap] = useState({});
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState(null);

  useEffect(() => {
    if (profile && profile.is_active === false && !isSuperAdmin) onLogout();
  }, [profile, isSuperAdmin, onLogout]);

  const fetchDocuments = async () => {
    setLoadingDocs(true);
    const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    setDocuments(data || []);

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
    const exec = (doc.execution_status || '').toLowerCase();
    const base = (doc.status || '').toLowerCase();
    const raw = exec || base;
    if (raw === 'revision_paused' || base === 'revision_paused') return 'revision_paused';
    if (raw === 'flagged_for_minister') return 'overdue';
    if (raw === 'suspended' || raw === 'legal_review') return 'suspended';
    if (raw === 'verified_approved') {
      return base === 'completed_delayed' ? 'completed_delayed' : 'completed_ontime';
    }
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
      const okSearch =
        !q.trim() ||
        [doc.letter_number, doc.subject, doc.decree_number, doc.minister_directive, doc.sender_receiver].some((v) =>
          (v || '').toLowerCase().includes(q)
        );
      if (!okSearch) return false;
      return statusFilter === 'all' || classifyStatus(doc) === statusFilter;
    });
  }, [documents, routingMap, searchTerm, statusFilter, activeTab]);

  const handleStatusChange = async (docId, newStatus) => {
    const isComplete = newStatus === 'completed_ontime' || newStatus === 'completed_delayed';
    const { error } = await supabase
      .from('documents')
      .update({
        status: newStatus,
        execution_status: newStatus,
        ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
      })
      .eq('id', docId);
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
      await supabase.from('super_admin_approvals').insert([
        {
          requested_by_email: user?.email,
          requested_by_name: displayUserName,
          action_type: 'delete',
          target_doc_id: doc.id,
          target_letter_number: doc.letter_number,
          reason,
          status: 'pending',
        },
      ]);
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
      revision_paused: { text: labels.paused, cls: 'bg-indigo-100 text-indigo-800', Icon: PauseCircle },
    };
    const { text, cls, Icon } = map[cat] || map.in_progress;
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>
        <Icon size={13} />
        {text}
      </span>
    );
  };

  const currentTabTitle = TAB_TITLES[activeTab]?.[lang] || TAB_TITLES[activeTab]?.ps || '';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F1F5F9] text-[#0F172A]">
      <DashHeader
        labels={labels}
        lang={lang}
        setLang={setLang}
        userName={displayUserName}
        isSuperAdmin={isSuperAdmin}
        onLogout={onLogout}
        activeTab={activeTab}
        setActiveTab={(t) => {
          setIsSuperAdminView(false);
          setActiveTab(t);
          setStatusFilter('all');
        }}
        urgentCount={stats.overdue + stats.dueSoon}
        onNewDoc={() => setShowModal(true)}
        onOpenSuperAdmin={() => setIsSuperAdminView((v) => !v)}
        isSuperAdminView={isSuperAdminView}
      />

      <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6">
        {isSuperAdminView && isSuperAdmin ? (
          <SuperAdminPanel lang={lang} onDocsChanged={fetchDocuments} />
        ) : activeTab === 'overview' ? (
          <MudhOverview
            documents={documents}
            userName={displayUserName}
            lang={lang}
            onFilterSelect={(f) => {
              setStatusFilter(f);
              setActiveTab('reports');
            }}
          />
        ) : activeTab === 'tracking_center' ? (
          <TrackingTimeCenter
            documents={documents}
            routingMap={routingMap}
            loading={loadingDocs}
            lang={lang}
            user={user}
            profile={profile}
            isSuperAdmin={isSuperAdmin}
            onRefresh={fetchDocuments}
            onTrackDoc={setTrackingDoc}
          />
        ) : (
          <>
            <DashStats stats={stats} statusFilter={statusFilter} setStatusFilter={setStatusFilter} labels={labels} />
            <MudhDocumentsTable
              docs={filteredDocs}
              loading={loadingDocs}
              lang={lang}
              pageTitle={currentTabTitle}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              classifyStatus={classifyStatus}
              renderStatusBadge={renderStatusBadge}
              onTrackDoc={setTrackingDoc}
              onStatusChange={handleStatusChange}
              onDeleteDoc={handleDeleteOrRequest}
            />
          </>
        )}
      </main>

      <DocModal isOpen={showModal} onClose={() => setShowModal(false)} onSaved={fetchDocuments} user={user} lang={lang} />
      {trackingDoc && (
        <DocTrackingModal doc={trackingDoc} onClose={() => setTrackingDoc(null)} onUpdated={fetchDocuments} user={user} profile={profile} lang={lang} />
      )}
    </div>
  );
}
