import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  History,
  Scale,
  PauseCircle,
  KeyRound,
  Lock,
  X,
} from 'lucide-react';
import { supabase } from './supabaseClient.js';
import DashHeader from './components/DashHeader.jsx';
import DashStats from './components/DashStats.jsx';
import DocModal from './components/DocModal.jsx';
import DocTrackingModal from './components/DocTrackingModal.jsx';
import SuperAdminPanel from './components/SuperAdminPanel.jsx';
import AdminsPanel from './components/AdminsPanel.jsx';
import MudhOverview from './components/MudhOverview.jsx';
import MudhDocumentsTable from './components/MudhDocumentsTable.jsx';
import TrackingTimeCenter from './components/TrackingTimeCenter.jsx';
import ProceduresSection from './components/ProceduresSection.jsx';
import AppLockScreen from './components/AppLockScreen.jsx';
import ZeroTrustDeviceGate from './components/ZeroTrustDeviceGate.jsx';
import { AntiCaptureZone, GlobalBlurShield } from './components/SessionShield.jsx';
import { analyzeDocumentTime } from './utils/timeEngine.js';
import { resolveEffectiveLockConfig } from './utils/appLockCrypto.js';
import { computeDeviceDNA } from './utils/zeroTrustSecurity.js';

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
  procedures: { ps: 'طرزالعمل', dr: 'طرزالعمل', en: 'Procedures' },
};

const SUPER_ADMIN_EMAILS = new Set([
  'alkozai.ahsan@gmail.com',
  'alkozai.ehsan@gmail.com',
  'ehsanullahalkozai@gmail.com',
]);

export default function Dashboard({ user, profile, onProfileUpdated, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';

  const dbRole = (profile?.role || '').toLowerCase();
  const accountEmail = (profile?.email || user?.email || '').trim().toLowerCase();
  const isSuperAdmin = dbRole === 'super_admin' || SUPER_ADMIN_EMAILS.has(accountEmail);
  const isAdmin = dbRole === 'admin';
  const isAdminOrSuper = isSuperAdmin || isAdmin;

  const [impersonatedUser, setImpersonatedUser] = useState(null);
  const activeProfile = impersonatedUser || profile;

  const displayUserName = impersonatedUser
    ? `${impersonatedUser.full_name || ''} ${impersonatedUser.last_name || ''}`.trim()
    : lang === 'en'
    ? profile?.full_name_en || profile?.full_name || user?.email || 'User'
    : profile?.full_name || user?.email || 'کارکوونکی';

  const [activeTab, setActiveTab] = useState('overview');
  const [isSuperAdminView, setIsSuperAdminView] = useState(false);
  const [isAdminsPanelView, setIsAdminsPanelView] = useState(false);
  const [adminsActionsEnabled, setAdminsActionsEnabled] = useState(true);

  const [documents, setDocuments] = useState([]);
  const [routingMap, setRoutingMap] = useState({});
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState(null);

  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [lockConfigVersion, setLockConfigVersion] = useState(0);
  const initialLockCheckedRef = useRef(false);

  const [blurShieldEnabled, setBlurShieldEnabled] = useState(() => {
    const preferenceKey = `mudh_blur_shield_enabled_${user?.id || user?.email || 'device'}`;
    const stored = localStorage.getItem(preferenceKey);
    if (stored !== null) return stored === 'true';
    const legacy = localStorage.getItem('mudh_blur_shield_enabled');
    if (legacy !== null) {
      localStorage.setItem(preferenceKey, legacy);
      localStorage.removeItem('mudh_blur_shield_enabled');
      return legacy !== 'false';
    }
    return true;
  });
  const [hardwarePromptActive, setHardwarePromptActive] = useState(false);
  const [deviceGateState, setDeviceGateState] = useState({ checked: false, allowed: true, status: 'approved', info: null });
  const [unresolvedBreachCount, setUnresolvedBreachCount] = useState(0);

  const [vaultConfirmModal, setVaultConfirmModal] = useState(null);
  const [vaultReason, setVaultReason] = useState('');
  const [vaultSubmitting, setVaultSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ type: '', text: '' });

  const lockConfig = useMemo(
    () => resolveEffectiveLockConfig(profile, user?.id),
    [profile, user?.id, lockConfigVersion]
  );

  const toggleBlurShield = () => {
    const preferenceKey = `mudh_blur_shield_enabled_${user?.id || user?.email || 'device'}`;
    setBlurShieldEnabled((current) => {
      const next = !current;
      localStorage.setItem(preferenceKey, String(next));
      return next;
    });
  };

  useEffect(() => {
    if (!lockConfig.app_lock_enabled) {
      setIsScreenLocked(false);
      if (profile) initialLockCheckedRef.current = true;
      return;
    }
    if (!initialLockCheckedRef.current && profile) {
      initialLockCheckedRef.current = true;
      setIsScreenLocked(true);
    }
  }, [profile, lockConfig.app_lock_enabled]);

  useEffect(() => {
    if (profile && profile.is_active === false && !isSuperAdmin) onLogout();
  }, [profile, isSuperAdmin, onLogout]);

  const checkDeviceDnaGate = async (webAuthnKeyId = null) => {
    if (!profile || !isAdminOrSuper) {
      setDeviceGateState({ checked: true, allowed: true, status: 'non_privileged', info: null });
      return;
    }
    try {
      const dna = await computeDeviceDNA();
      const { data, error } = await supabase.rpc('register_or_check_device_dna', {
        p_device_dna_hash: dna.deviceDnaHash,
        p_device_label: dna.deviceLabel,
        p_platform_info: dna.platformInfo,
        p_browser_info: dna.browserInfo,
        p_webauthn_key_id: webAuthnKeyId || profile?.app_lock_webauthn_id || null,
      });

      if (error) {
        setDeviceGateState({ checked: true, allowed: true, status: 'unmigrated', info: dna });
        return;
      }

      if (data && data.allowed === false) {
        setDeviceGateState({ checked: true, allowed: false, status: data.status || 'pending', info: dna });
      } else {
        setDeviceGateState({ checked: true, allowed: true, status: data?.status || 'approved', info: dna });
      }
    } catch {
      setDeviceGateState((prev) => ({ ...prev, checked: true, allowed: true }));
    }
  };

  useEffect(() => {
    if (profile) checkDeviceDnaGate();
  }, [profile?.id, profile?.role]);
  const fetchUnresolvedBreachCount = async () => {
    if (!isSuperAdmin) return;
    const { count, error } = await supabase
      .from('security_breach_alerts')
      .select('id', { count: 'exact', head: true })
      .eq('is_resolved', false);
    if (!error && typeof count === 'number') {
      setUnresolvedBreachCount(count);
    }
  };

  const fetchSecuritySettings = async () => {
    const { data } = await supabase
      .from('system_security_settings')
      .select('admins_actions_enabled')
      .eq('id', 1)
      .maybeSingle();
    if (data && typeof data.admins_actions_enabled === 'boolean') {
      setAdminsActionsEnabled(data.admins_actions_enabled);
    }
  };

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
    fetchSecuritySettings();
  }, []);

  useEffect(() => {
    if (isSuperAdmin) fetchUnresolvedBreachCount();
  }, [isSuperAdmin]);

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
    const doc = documents.find((d) => d.id === docId);
    const isComplete = newStatus === 'completed_ontime' || newStatus === 'completed_delayed' || newStatus === 'verified_approved';

    if (isSuperAdmin && !impersonatedUser) {
      const { error } = await supabase
        .from('documents')
        .update({
          status: newStatus === 'verified_approved' ? 'completed_ontime' : newStatus,
          execution_status: newStatus,
          ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
        })
        .eq('id', docId);
      if (!error) fetchDocuments();
      return;
    }

    if (!isAdmin && (!impersonatedUser || impersonatedUser.role !== 'admin')) {
      setToastMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? 'د حالت بدلون یوازې د اډمینانو ګاو صندوق یا سوپر ادمین له لارې ترسره کیږي.'
            : 'تغییر وضعیت حساس تنها از طریق تایید ادمین‌ها مجاز است.',
      });
      return;
    }

    if (!adminsActionsEnabled) {
      setToastMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? '🔒 د سوپر ادمین لخوا کلیدي قفل بند دی! اډمینان نشي کولی حساس بدلون راولي.'
            : '🔒 قفل کلیدی توسط سوپر ادمین بسته است!',
      });
      return;
    }

    setVaultReason('');
    setVaultConfirmModal({
      actionType: newStatus === 'verified_approved' ? 'verify_approve_document' : 'update_document_status',
      doc,
      payload: {
        status: newStatus === 'verified_approved' ? 'completed_ontime' : newStatus,
        execution_status: newStatus,
        ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
      },
      title: lang === 'ps' ? `د سند حالت بدلول (${newStatus})` : `تغییر حالت سند (${newStatus})`,
    });
  };

  const handleDeleteOrRequest = async (doc) => {
    const effectiveRole = (activeProfile?.role || '').toLowerCase();
    const effectiveIsSuper = isSuperAdmin && !impersonatedUser;
    const effectiveIsAdmin = effectiveRole === 'admin';

    if (!effectiveIsSuper && !effectiveIsAdmin) {
      setToastMsg({
        type: 'error',
        text: lang === 'ps' ? 'عادي کارکوونکي د سند د حذف صلاحیت نلري.' : 'کاربران عادی صلاحیت حذف سند را ندارند.',
      });
      return;
    }

    if (effectiveIsAdmin && !adminsActionsEnabled) {
      setToastMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? '🔒 د سوپر ادمین لخوا کلیدي امنیتي قفل بند دی! اډمینان نشي کولی سند حذف کړي.'
            : '🔒 قفل کلیدی توسط سوپر ادمین بسته است!',
      });
      return;
    }

    setVaultReason('');
    setVaultConfirmModal({
      actionType: 'delete_document',
      doc,
      payload: {},
      title: effectiveIsSuper
        ? lang === 'ps'
          ? `د سند مستقیم حذف (${doc.letter_number})`
          : `حذف مستقیم سند (${doc.letter_number})`
        : lang === 'ps'
        ? `د ګاو صندوق ته د سند حذف غوښتنه (${doc.letter_number})`
        : `درخواست حذف سند به گاوصندوق (${doc.letter_number})`,
    });
  };

  const handleConfirmVaultOrSuperAction = async () => {
    if (!vaultConfirmModal) return;
    const { actionType, doc, payload } = vaultConfirmModal;

    if (isSuperAdmin && !impersonatedUser) {
      setVaultSubmitting(true);
      if (actionType === 'delete_document') {
        const { error } = await supabase.from('documents').delete().eq('id', doc.id);
        if (error) setToastMsg({ type: 'error', text: error.message });
        else {
          setToastMsg({
            type: 'success',
            text: lang === 'ps' ? `✓ سند (${doc.letter_number}) مستقیم حذف شو.` : `✓ سند (${doc.letter_number}) حذف شد.`,
          });
          await fetchDocuments();
        }
      }
      setVaultSubmitting(false);
      setVaultConfirmModal(null);
      return;
    }

    if (!vaultReason.trim()) {
      setToastMsg({
        type: 'error',
        text: lang === 'ps' ? 'مهرباني وکړئ رسمي دلیل ولیکئ.' : 'لطفاً دلیل رسمی را بنویسید.',
      });
      return;
    }

    setVaultSubmitting(true);
    const { data: activeAdmins } = await supabase.from('profiles').select('id, is_active').eq('role', 'admin');
    const activeIds = (activeAdmins || []).filter((a) => a.is_active !== false).map((a) => a.id);

    const { error } = await supabase.from('multi_admin_approvals').insert([
      {
        action_type: actionType,
        target_table: 'documents',
        target_id: doc.id,
        target_label: `${doc.letter_number || '—'} — ${doc.subject || ''}`,
        payload,
        reason: vaultReason.trim(),
        initiated_by: activeProfile?.id || user?.id || null,
        initiated_by_email: activeProfile?.email || user?.email || '',
        initiated_by_name: displayUserName,
        required_admin_ids: activeIds,
        approved_by_ids: [],
        approvals_log: [],
        status: 'pending',
      },
    ]);

    if (error) {
      setToastMsg({ type: 'error', text: error.message });
    } else {
      setToastMsg({
        type: 'success',
        text:
          lang === 'ps'
            ? '🔐 غوښتنه د اډمینانو ګاو صندوق (Multi-Admin Vault) ته واستول شوه. د ټولو فعالو اډمینانو تر تایید پورې نه عملي کیږي.'
            : '🔐 درخواست به گاوصندوق ادمین‌ها ارسال شد و پس از تأیید همه ادمین‌ها اجرا می‌شود.',
      });
    }
    setVaultSubmitting(false);
    setVaultConfirmModal(null);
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
  const effectiveIsAdminOrSuper =
    (isSuperAdmin && !impersonatedUser) || (activeProfile?.role || '').toLowerCase() === 'admin';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F1F5F9] text-[#0F172A]">
      <GlobalBlurShield enabled={blurShieldEnabled} suspendBlur={hardwarePromptActive} lang={lang} />

      {deviceGateState.checked && !deviceGateState.allowed && (
        <ZeroTrustDeviceGate
          lang={lang}
          user={user}
          profile={profile}
          status={deviceGateState.status}
          deviceInfo={deviceGateState.info}
          onRecheck={checkDeviceDnaGate}
          onLogout={onLogout}
        />
      )}

      {isScreenLocked && lockConfig.app_lock_enabled && deviceGateState.allowed && (
        <AppLockScreen
          lang={lang}
          userId={user?.id || profile?.id || ''}
          userName={displayUserName}
          userEmail={user?.email || profile?.email || ''}
          lockConfig={lockConfig}
          onUnlocked={() => setIsScreenLocked(false)}
          onLogout={onLogout}
          onHardwarePromptActive={setHardwarePromptActive}
        />
      )}

      <DashHeader
        labels={labels}
        lang={lang}
        setLang={setLang}
        userName={displayUserName}
        userEmail={activeProfile?.email || user?.email || ''}
        user={user}
        profile={profile}
        isSuperAdmin={isSuperAdmin}
        isAdminOrSuper={effectiveIsAdminOrSuper}
        adminsActionsEnabled={adminsActionsEnabled}
        appLockEnabled={Boolean(lockConfig.app_lock_enabled)}
        lockConfig={lockConfig}
        blurShieldEnabled={blurShieldEnabled}
        onToggleBlurShield={toggleBlurShield}
        unresolvedBreachCount={unresolvedBreachCount}
        onLockConfigUpdated={(nextConfig) => {
          setLockConfigVersion((version) => version + 1);
          if (onProfileUpdated) onProfileUpdated(nextConfig);
        }}
        onHardwarePromptActive={setHardwarePromptActive}
        onLockNow={() => setIsScreenLocked(true)}
        onLogout={onLogout}
        activeTab={activeTab}
        setActiveTab={(t) => {
          setIsSuperAdminView(false);
          setIsAdminsPanelView(false);
          setActiveTab(t);
          setStatusFilter('all');
        }}
        urgentCount={stats.overdue + stats.dueSoon}
        onNewDoc={() => setShowModal(true)}
        onOpenSuperAdmin={() => {
          if (!isSuperAdmin) return;
          setIsAdminsPanelView(false);
          setIsSuperAdminView((v) => !v);
        }}
        isSuperAdminView={isSuperAdminView}
        onOpenAdminsPanel={() => {
          if (!effectiveIsAdminOrSuper) return;
          setIsSuperAdminView(false);
          setIsAdminsPanelView((v) => !v);
        }}
        isAdminsPanelView={isAdminsPanelView}
      />

      <main className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6">
        {impersonatedUser && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm">
            <span>
              {lang === 'ps'
                ? `تاسو اوس د (${displayUserName} — ${impersonatedUser.department || ''}) حساب ته ننوتي یاست`
                : `شما اکنون وارد حساب (${displayUserName} — ${impersonatedUser.department || ''}) شده‌اید`}
            </span>
            <button
              type="button"
              onClick={() => setImpersonatedUser(null)}
              className="rounded-lg bg-slate-900 px-3 py-1 text-white hover:bg-slate-800"
            >
              {lang === 'ps' ? 'بېرته خپل اصلي حساب ته راګرځېدل' : 'بازگشت به حساب اصلی'}
            </button>
          </div>
        )}

        {toastMsg.text && (
          <div
            className={`mb-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-extrabold ${
              toastMsg.type === 'error'
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{toastMsg.text}</span>
            <button type="button" onClick={() => setToastMsg({ type: '', text: '' })} className="p-1">
              <X size={14} />
            </button>
          </div>
        )}
        {isSuperAdminView && isSuperAdmin ? (
          <AntiCaptureZone enabled={true}>
            <SuperAdminPanel
              lang={lang}
              profile={profile}
              adminsActionsEnabled={adminsActionsEnabled}
              onSecuritySettingsChanged={(val) => setAdminsActionsEnabled(val)}
              onDocsChanged={fetchDocuments}
              onBreachCountChanged={setUnresolvedBreachCount}
              onImpersonateUser={(u) => {
                setImpersonatedUser(u);
                setIsSuperAdminView(false);
                setActiveTab('overview');
              }}
            />
          </AntiCaptureZone>
        ) : isAdminsPanelView && effectiveIsAdminOrSuper ? (
          <AntiCaptureZone enabled={true}>
            <AdminsPanel
              lang={lang}
              user={user}
              profile={activeProfile}
              documents={documents}
              adminsActionsEnabled={adminsActionsEnabled}
              onDocsChanged={fetchDocuments}
            />
          </AntiCaptureZone>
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
            profile={activeProfile}
            adminsActionsEnabled={adminsActionsEnabled}
            onRefresh={fetchDocuments}
            onTrackDoc={setTrackingDoc}
          />
        ) : activeTab === 'procedures' ? (
          <ProceduresSection lang={lang} />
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
              isAdminOrSuper={effectiveIsAdminOrSuper}
            />
          </>
        )}
      </main>

      <DocModal isOpen={showModal} onClose={() => setShowModal(false)} onSaved={fetchDocuments} user={user} lang={lang} />
      {trackingDoc && (
        <DocTrackingModal doc={trackingDoc} onClose={() => setTrackingDoc(null)} onUpdated={fetchDocuments} user={user} profile={activeProfile} lang={lang} />
      )}

      {vaultConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full max-w-lg rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#C8A24A]/30 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                {isSuperAdmin && !impersonatedUser ? <Lock size={16} className="text-red-600" /> : <KeyRound size={16} className="text-[#B8892E]" />}
                <span>{vaultConfirmModal.title}</span>
              </div>
              <button type="button" onClick={() => setVaultConfirmModal(null)} className="rounded-lg bg-slate-200 p-1 text-slate-700">
                <X size={16} />
              </button>
            </div>
            {(!isSuperAdmin || impersonatedUser) && (
              <div className="mb-4">
                <label className="mb-1 block text-xs font-bold text-slate-700">{lang === 'ps' ? 'رسمي دلیل *' : 'دلیل رسمی *'}</label>
                <textarea rows={3} value={vaultReason} onChange={(e) => setVaultReason(e.target.value)} className="input-box w-full text-xs" />
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={() => setVaultConfirmModal(null)} className="rounded-xl bg-slate-200 px-4 py-2 text-xs font-bold text-slate-700">
                {lang === 'ps' ? 'لغوه کول' : 'انصراف'}
              </button>
              <button type="button" disabled={vaultSubmitting} onClick={handleConfirmVaultOrSuperAction} className="rounded-xl bg-[#0B3A70] px-4 py-2 text-xs font-extrabold text-white">
                {vaultSubmitting ? '...' : lang === 'ps' ? 'تایید او اجرا' : 'تأیید و اجرا'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
