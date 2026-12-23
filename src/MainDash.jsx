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
  Eye,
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
import NavigationDrawer from './components/NavigationDrawer.jsx';
import AppLockScreen from './components/AppLockScreen.jsx';
import ProfileLockSettingsModal from './components/ProfileLockSettingsModal.jsx';
import ZeroTrustDeviceGate from './components/ZeroTrustDeviceGate.jsx';
import AdminOrgManagementPanel from './components/AdminOrgManagementPanel.jsx';
import { AntiCaptureZone, GlobalBlurShield } from './components/SessionShield.jsx';
import { analyzeDocumentTime } from './utils/timeEngine.js';
import { resolveEffectiveLockConfig } from './utils/appLockCrypto.js';
import { computeDeviceDNA } from './utils/zeroTrustSecurity.js';
import { DEFAULT_AVATAR_URL } from './utils/ministryHierarchy.js';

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
  procedures: { ps: 'د نظام کاري لارښود', dr: 'رهنمای سیستم', en: 'System Guidelines' },
  organogram: { ps: 'تشکیلاتي جوړښت (۱۴۰۵)', dr: 'ساختار تشکیلاتی (۱۴۰۵)', en: '1405 Ministry Organogram' },
  tracking_center: { ps: 'د تعقیب ټیم چارې', dr: 'اقدامات تیم تعقیب', en: 'Follow-up Team Workspace' },
  deadlines: { ps: 'د وخت مدیریت او ضرب‌الاجلونه', dr: 'مدیریت زمان و ضرب‌الاجل‌ها', en: 'Time & Deadlines Tracker' },
};

export default function Dashboard({ user, profile, onProfileUpdated, onLogout, lang = 'ps', setLang }) {
  const labels = UI_LABELS[lang] || UI_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';

  const [impersonatedProfile, setImpersonatedProfile] = useState(null);

  // Active profile taking impersonation into account for preview
  const activeProfile = impersonatedProfile || profile;

  // Strict DB-role derivation (never rely on hardcoded emails for UI access)
  const isRealSuperAdmin = (profile?.role || '').toLowerCase() === 'super_admin';
  const dbRole = (activeProfile?.role || '').toLowerCase();
  const isSuperAdmin = isRealSuperAdmin && !impersonatedProfile;
  const isAdmin = dbRole === 'admin';
  const isAdminOrSuper = isRealSuperAdmin || isAdmin;

  const displayUserName =
    lang === 'en'
      ? activeProfile?.full_name_en || activeProfile?.full_name || user?.email || 'User'
      : activeProfile?.full_name || user?.email || 'کارکوونکی';

  const readInitialNav = () => {
    try {
      const hash = window.location.hash || '';
      if (hash.startsWith('#/super-admin')) {
        return { activeTab: 'overview', isSuperAdminView: true, isAdminsPanelView: false };
      }
      if (hash.startsWith('#/admins')) {
        return { activeTab: 'overview', isSuperAdminView: false, isAdminsPanelView: true };
      }
      if (hash.startsWith('#/tab/')) {
        const tabFromHash = decodeURIComponent(hash.slice('#/tab/'.length)) || 'overview';
        return { activeTab: tabFromHash, isSuperAdminView: false, isAdminsPanelView: false };
      }
      const saved = JSON.parse(localStorage.getItem('mudh_dash_nav') || 'null');
      if (saved && typeof saved === 'object') {
        return {
          activeTab: saved.activeTab || 'overview',
          isSuperAdminView: Boolean(saved.isSuperAdminView),
          isAdminsPanelView: Boolean(saved.isAdminsPanelView),
        };
      }
    } catch {}
    return { activeTab: 'overview', isSuperAdminView: false, isAdminsPanelView: false };
  };

  const initialNavRef = useRef(null);
  if (!initialNavRef.current) initialNavRef.current = readInitialNav();

  const [activeTab, setActiveTab] = useState(initialNavRef.current.activeTab);
  const [isSuperAdminView, setIsSuperAdminView] = useState(initialNavRef.current.isSuperAdminView);
  const [isAdminsPanelView, setIsAdminsPanelView] = useState(initialNavRef.current.isAdminsPanelView);
  const [adminsActionsEnabled, setAdminsActionsEnabled] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mudh_dash_nav',
        JSON.stringify({ activeTab, isSuperAdminView, isAdminsPanelView })
      );
      let nextHash = `#/tab/${encodeURIComponent(activeTab)}`;
      if (isSuperAdminView) {
        const savedSection = localStorage.getItem('mudh_super_admin_section') || 'units';
        nextHash = `#/super-admin/${encodeURIComponent(savedSection)}`;
      } else if (isAdminsPanelView) {
        nextHash = '#/admins';
      }
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {}
  }, [activeTab, isSuperAdminView, isAdminsPanelView]);

  const [documents, setDocuments] = useState([]);
  const [routingMap, setRoutingMap] = useState({});
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // App Lock & Zero-Trust Security states
  const [showLockSettings, setShowLockSettings] = useState(false);
  const [lockModalInitialTab, setLockModalInitialTab] = useState('profile');
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [lockConfigVersion, setLockConfigVersion] = useState(0);
  const initialLockCheckedRef = useRef(false);

  const [blurShieldEnabled, setBlurShieldEnabled] = useState(true);
  const [hardwarePromptActive, setHardwarePromptActive] = useState(false);
  const [deviceGateState, setDeviceGateState] = useState({ checked: false, allowed: true, status: 'approved', info: null });
  const [unresolvedBreachCount, setUnresolvedBreachCount] = useState(0);

  // In-app modals for delete / multi-sig approval request / notice
  const [vaultConfirmModal, setVaultConfirmModal] = useState(null); // { actionType, doc, payload, title }
  const [vaultReason, setVaultReason] = useState('');
  const [vaultSubmitting, setVaultSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ type: '', text: '' });

  const lockConfig = useMemo(
    () => resolveEffectiveLockConfig(profile, user?.id),
    [profile, user?.id, lockConfigVersion]
  );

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

      // Fail gracefully if migration 005 hasn't been executed on Supabase yet
      if (error) {
        setDeviceGateState({ checked: true, allowed: true, status: 'unmigrated', info: dna });
        return;
      }

      if (data && data.allowed === false) {
        setDeviceGateState({
          checked: true,
          allowed: false,
          status: data.status || 'pending',
          info: dna,
        });
      } else {
        setDeviceGateState({ checked: true, allowed: true, status: data?.status || 'approved', info: dna });
      }
    } catch {
      setDeviceGateState((prev) => ({ ...prev, checked: true, allowed: true }));
    }
  };

  useEffect(() => {
    if (profile) {
      checkDeviceDnaGate();
    }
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

    // 100% Real-time synchronization: Any update in Time Tracking or DLMS immediately refreshes all state
    let channel = null;
    try {
      channel = supabase
        .channel('mudh_realtime_documents_sync')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'documents' },
          () => {
            fetchDocuments();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'document_routing' },
          () => {
            fetchDocuments();
          }
        )
        .subscribe();
    } catch (e) {
      console.warn('Realtime sync fallback:', e);
    }

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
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

  const drawerCounts = useMemo(() => {
    const isOut = (d) => {
      const dt = (d.doc_type || d.type || '').toLowerCase();
      const sub = (d.subject || '').toLowerCase();
      return dt.includes('صادر') || dt.includes('صادره') || sub.includes('صادر');
    };
    const isProp = (d) => {
      const dt = (d.doc_type || d.type || '').toLowerCase();
      const sub = (d.subject || '').toLowerCase();
      return dt.includes('پیشنهاد') || dt.includes('وړانديز') || dt.includes('وړاندیز') || dt.includes('درخواستی');
    };
    const isInq = (d) => {
      const dt = (d.doc_type || d.type || '').toLowerCase();
      const sub = (d.subject || '').toLowerCase();
      return dt.includes('استعلام') || dt.includes('پوښتنلیک');
    };
    const isDec = (d) => {
      const dt = (d.doc_type || d.type || '').toLowerCase();
      return dt.includes('حکم') || dt.includes('مصوبه');
    };

    let inCount = 0;
    let outCount = 0;
    let propCount = 0;
    let inqCount = 0;
    let decCount = 0;

    documents.forEach((d) => {
      if (isOut(d)) outCount++;
      else if (isProp(d)) propCount++;
      else if (isInq(d)) inqCount++;
      else if (isDec(d)) decCount++;
      else inCount++;
    });

    return {
      incoming: inCount,
      outgoing: outCount,
      proposals: propCount,
      inquiries: inqCount,
      decrees: decCount,
      total: documents.length,
      inProgress: stats.inProgress,
      urgent: stats.overdue + stats.dueSoon,
    };
  }, [documents, stats]);

  const matchesActiveTab = (doc) => {
    const dt = (doc.doc_type || doc.type || '').toLowerCase();
    const sub = (doc.subject || '').toLowerCase();
    const combined = `${dt} ${sub}`;

    if (activeTab === 'outgoing') {
      return combined.includes('صادر') || combined.includes('صادره') || combined.includes('قرارداد') || combined.includes('راپور') || combined.includes('ګزارش');
    }
    if (activeTab === 'incoming') {
      if (combined.includes('صادر') || combined.includes('استعلام') || combined.includes('پیشنهاد') || combined.includes('وړاند')) return false;
      return combined.includes('وارد') || combined.includes('وارده') || combined.includes('مکتوب');
    }
    if (activeTab === 'proposals') {
      return combined.includes('پیشنهاد') || combined.includes('وړانديز') || combined.includes('وړاندیز') || combined.includes('غوښتنلیک') || combined.includes('درخواستی');
    }
    if (activeTab === 'inquiries') {
      return combined.includes('استعلام') || combined.includes('پوښتنلیک');
    }
    if (activeTab === 'decrees') {
      return combined.includes('حکم') || combined.includes('مصوبه') || !dt;
    }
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

    // Super Admin executes immediately without multi-sig delay
    if (isSuperAdmin) {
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

    // Regular users cannot perform sensitive status overrides
    if (!isAdmin) {
      setToastMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? 'د حالت بدلون یوازې د اډمینانو ګاو صندوق یا سوپر ادمین له لارې ترسره کیږي.'
            : 'تغییر وضعیت حساس تنها از طریق تایید ادمین‌ها مجاز است.',
      });
      return;
    }

    // Admin user: check Master Security Switch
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

    // Route through Multi-Admin Vault
    setVaultReason('');
    setVaultConfirmModal({
      actionType: newStatus === 'verified_approved' ? 'verify_approve_document' : 'update_document_status',
      doc,
      payload: {
        status: newStatus === 'verified_approved' ? 'completed_ontime' : newStatus,
        execution_status: newStatus,
        ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
      },
      title:
        lang === 'ps'
          ? `د سند حالت بدلول (${newStatus})`
          : `تغییر حالت سند (${newStatus})`,
    });
  };

  const handleDeleteOrRequest = async (doc) => {
    if (!isAdminOrSuper) {
      setToastMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? 'عادي کارکوونکي د سند د حذف صلاحیت نلري.'
            : 'کاربران عادی صلاحیت حذف سند را ندارند.',
      });
      return;
    }

    if (isAdmin && !adminsActionsEnabled) {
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
      title: isSuperAdmin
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

    // Super Admin 100% direct authority
    if (isSuperAdmin) {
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

    // Admin: submit into multi_admin_approvals
    if (!vaultReason.trim()) {
      setToastMsg({
        type: 'error',
        text: lang === 'ps' ? 'مهرباني وکړئ رسمي دلیل ولیکئ.' : 'لطفاً دلیل رسمی را بنویسید.',
      });
      return;
    }

    setVaultSubmitting(true);
    const { data: activeAdmins } = await supabase
      .from('profiles')
      .select('id, is_active')
      .eq('role', 'admin');
    const activeIds = (activeAdmins || []).filter((a) => a.is_active !== false).map((a) => a.id);

    const { error } = await supabase.from('multi_admin_approvals').insert([
      {
        action_type: actionType,
        target_table: 'documents',
        target_id: doc.id,
        target_label: `${doc.letter_number || '—'} — ${doc.subject || ''}`,
        payload,
        reason: vaultReason.trim(),
        initiated_by: user?.id || null,
        initiated_by_email: user?.email || '',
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

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="mudh-exec-bg relative min-h-screen overflow-x-hidden text-[#0F172A]">
      {/* Subtle low-opacity Islamic geometric lattice watermark pattern */}
      <div
        aria-hidden="true"
        className="mudh-islamic-lattice pointer-events-none fixed inset-0 z-0 opacity-[0.055]"
      />
      {/* Super Admin Impersonation Top Return Banner */}
      {impersonatedProfile && (
        <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 px-4 py-2 text-xs font-black text-[#082C56] shadow-md">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#082C56] p-1 text-amber-400">
              <Eye size={13} />
            </span>
            <span>
              {lang === 'ps'
                ? `تاسو اوس د (${impersonatedProfile.full_name || impersonatedProfile.email}) په حساب کې د نندارې (View Mode) په حال کې یاست.`
                : lang === 'dr'
                ? `شما اکنون در حساب (${impersonatedProfile.full_name || impersonatedProfile.email}) در حالت مشاهده (View Mode) قرار دارید.`
                : `Viewing as (${impersonatedProfile.full_name || impersonatedProfile.email}) [View Mode].`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setImpersonatedProfile(null)}
            className="rounded-xl bg-[#082C56] px-3.5 py-1 text-xs font-extrabold text-white hover:bg-[#0B3A70] transition shadow-xs cursor-pointer"
          >
            {lang === 'ps'
              ? 'بېرته سوپر ادمین ته ورګرځېدل'
              : lang === 'dr'
              ? 'بازگشت به سوپر ادمین'
              : 'Return to Super Admin'}
          </button>
        </div>
      )}

      <GlobalBlurShield
        enabled={blurShieldEnabled}
        suspendBlur={hardwarePromptActive}
        lang={lang}
      />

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
        avatarUrl={activeProfile?.avatar_url || DEFAULT_AVATAR_URL}
        isSuperAdmin={isSuperAdmin}
        isAdminOrSuper={isAdminOrSuper}
        adminsActionsEnabled={adminsActionsEnabled}
        appLockEnabled={Boolean(lockConfig.app_lock_enabled)}
        blurShieldEnabled={blurShieldEnabled}
        onToggleBlurShield={() => setBlurShieldEnabled((v) => !v)}
        unresolvedBreachCount={unresolvedBreachCount}
        onOpenLockSettings={() => {
          setLockModalInitialTab('lock');
          setShowLockSettings(true);
        }}
        onOpenProfile={() => {
          setLockModalInitialTab('profile');
          setShowLockSettings(true);
        }}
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
          if (!isAdminOrSuper) return;
          setIsSuperAdminView(false);
          setIsAdminsPanelView((v) => !v);
        }}
        isAdminsPanelView={isAdminsPanelView}
        onToggleDrawer={() => setDrawerOpen((v) => !v)}
      />

      <main className="mudh-exec-workspace relative z-10 mx-auto max-w-[1440px] px-3 py-5 sm:px-6">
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

        {/* Strict DB-role rendering for Super Admin Panel wrapped in AntiCaptureZone */}
        {isSuperAdminView && isSuperAdmin ? (
          <AntiCaptureZone enabled={true}>
            <SuperAdminPanel
              lang={lang}
              user={user}
              profile={profile}
              adminsActionsEnabled={adminsActionsEnabled}
              onSecuritySettingsChanged={(val) => setAdminsActionsEnabled(val)}
              onDocsChanged={fetchDocuments}
              onBreachCountChanged={setUnresolvedBreachCount}
              onImpersonateUser={(target) => {
                setImpersonatedProfile(target);
                setIsSuperAdminView(false);
              }}
            />
          </AntiCaptureZone>
        ) : isAdminsPanelView && isAdminOrSuper ? (
          <AntiCaptureZone enabled={true}>
            <AdminsPanel
              lang={lang}
              user={user}
              profile={profile}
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
            onNavigateTab={(targetTab, filterKey) => {
              if (filterKey) setStatusFilter(filterKey);
              else setStatusFilter('all');
              setActiveTab(targetTab);
            }}
          />
        ) : activeTab === 'tracking_center' || activeTab === 'deadlines' ? (
          <TrackingTimeCenter
            documents={documents}
            routingMap={routingMap}
            loading={loadingDocs}
            lang={lang}
            user={user}
            profile={profile}
            adminsActionsEnabled={adminsActionsEnabled}
            onRefresh={fetchDocuments}
            onTrackDoc={setTrackingDoc}
            initialFilter={activeTab === 'deadlines' ? 'delayed' : 'all'}
          />
        ) : activeTab === 'organogram' ? (
          <AdminOrgManagementPanel lang={lang} profile={activeProfile} user={user} />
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
              isAdminOrSuper={isAdminOrSuper}
            />
          </>
        )}
      </main>

      <DocModal isOpen={showModal} onClose={() => setShowModal(false)} onSaved={fetchDocuments} user={user} lang={lang} />
      {trackingDoc && (
        <DocTrackingModal doc={trackingDoc} onClose={() => setTrackingDoc(null)} onUpdated={fetchDocuments} user={user} profile={profile} lang={lang} />
      )}

      {/* Multi-Sig Vault / Super Admin Action Confirmation Modal */}
      {vaultConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-lg rounded-2xl border border-[#C59B27]/60 border-t-[3px] border-t-[#C59B27] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#C8A24A]/30 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                {isSuperAdmin ? <Lock size={16} className="text-red-600" /> : <KeyRound size={16} className="text-[#B8892E]" />}
                <span>{vaultConfirmModal.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setVaultConfirmModal(null)}
                className="rounded-lg bg-slate-200 p-1 text-slate-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="font-mono font-extrabold text-[#0B3A70]">{vaultConfirmModal.doc?.letter_number}</div>
              <div className="mt-1 font-bold text-slate-800">{vaultConfirmModal.doc?.subject}</div>
            </div>

            {!isSuperAdmin && (
              <div className="mb-3">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'ps' ? 'د ګاو صندوق لپاره رسمي دلیل *' : 'دلیل رسمی برای گاوصندوق *'}
                </label>
                <textarea
                  rows={3}
                  value={vaultReason}
                  onChange={(e) => setVaultReason(e.target.value)}
                  placeholder={
                    lang === 'ps'
                      ? 'دا غوښتنه د ټولو فعالو اډمینانو تر تایید پورې نه عملي کیږي...'
                      : 'این درخواست پس از تأیید تمام ادمین‌های فعال اجرا خواهد شد...'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs outline-none focus:border-[#C8A24A]"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVaultConfirmModal(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                {lang === 'ps' ? 'لغوه' : 'لغو'}
              </button>
              <button
                type="button"
                disabled={vaultSubmitting}
                onClick={handleConfirmVaultOrSuperAction}
                className={`rounded-xl px-5 py-2 text-xs font-extrabold text-white ${
                  isSuperAdmin ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0B3A70] hover:bg-[#17569B]'
                }`}
              >
                {vaultSubmitting
                  ? '...'
                  : isSuperAdmin
                  ? lang === 'ps'
                    ? 'مستقیم اجرا'
                    : 'اجرای مستقیم'
                  : lang === 'ps'
                  ? 'ګاو صندوق ته استول'
                  : 'ارسال به گاوصندوق'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ProfileLockSettingsModal
        isOpen={showLockSettings}
        onClose={() => setShowLockSettings(false)}
        user={user}
        profile={profile}
        lang={lang}
        initialTab={lockModalInitialTab}
        onLockConfigUpdated={(patch) => {
          setLockConfigVersion((v) => v + 1);
          if (onProfileUpdated) onProfileUpdated(patch);
        }}
        onLockNow={() => setIsScreenLocked(true)}
        onHardwarePromptActive={setHardwarePromptActive}
        blurShieldEnabled={blurShieldEnabled}
        onToggleBlurShield={() => setBlurShieldEnabled((v) => !v)}
        onLogout={onLogout}
      />

      <NavigationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tabId) => {
          setIsSuperAdminView(false);
          setIsAdminsPanelView(false);
          setActiveTab(tabId);
          setStatusFilter('all');
        }}
        userName={displayUserName}
        userEmail={user?.email}
        avatarUrl={activeProfile?.avatar_url || DEFAULT_AVATAR_URL}
        lang={lang}
        isSuperAdmin={isSuperAdmin}
        counts={drawerCounts}
        onOpenSuperAdmin={() => {
          if (!isSuperAdmin) return;
          setIsAdminsPanelView(false);
          setIsSuperAdminView(true);
        }}
        onOpenSettings={() => {
          setLockModalInitialTab('lock');
          setShowLockSettings(true);
        }}
        onOpenProfile={() => {
          setLockModalInitialTab('profile');
          setShowLockSettings(true);
        }}
        onLogout={onLogout}
      />
    </div>
  );
}
