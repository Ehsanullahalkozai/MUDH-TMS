import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  PauseCircle,
  PlayCircle,
  Flag,
  Search,
  ShieldCheck,
  Hourglass,
  GitBranch,
  Scale,
  X,
  CheckCheck,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { analyzeDocumentTime } from '../utils/timeEngine.js';

const CENTER_LABELS = {
  ps: {
    heading: 'د تعقیب او وخت مدیریت مرکز',
    subheading:
      'د احکامو او مکتوبونو د دقیق وخت محاسبه، د اصلاحاتو پر مهال د ساعت درول (Clock Pause)، د تحقق تایید او وزیر صاحب ته د ځنډېدلو اسنادو وړاندې کول.',
    all: 'ټول اسناد',
    achieved: 'تحقق موندلي',
    unapproved: 'نا تایید شوي',
    inProgress: 'په جریان کې',
    paused: 'اصلاحاتو ته استول شوي (ساعت درول)',
    delayed: 'ځنډېدلي احکام',
    flaggedForMinister: 'وزیر صاحب ته د تصمیم لپاره',
    searchPlaceholder: 'د سند شمېره، موضوع، ریاست یا مرحله ولټوئ...',
    colDoc: 'سند او موضوع',
    colUnit: 'اړونده مرجع او مرحله',
    colTime: 'د وخت محاسبه (کال، میاشت، ورځ)',
    colStatus: 'حالت او تاییدي',
    colActions: 'د تعقیب ټیم کړنې',
    elapsedLabel: 'تېر شوی فعال وخت:',
    plannedLabel: 'ټاکل شوی مهلت:',
    pausedLabel: 'درول شوی وخت:',
    delayLabel: 'د ځنډ موده:',
    remainingLabel: 'پاتې وخت:',
    approveBtn: 'تایید (Approve)',
    flagBtn: 'د ځنډ نښه (Flag)',
    pauseBtn: 'اصلاحات / ساعت درول',
    resumeBtn: 'ساعت فعالول',
    trackBtn: 'تعقیب / راجع کول',
    resolveFlagBtn: 'تصمیم ثبت شو',
    approvedBadge: 'تایید شوی',
    unapprovedBadge: 'نا تایید شوی',
    pausedBadge: 'ساعت درول شوی',
    flaggedBadge: 'وزیر صاحب ته د تصمیم لپاره',
    ministerSectionTitle: 'وزیر صاحب ته د تصمیم لپاره نښه شوي اسناد',
    noDocs: 'په دې کټګورۍ کې کوم سند ونه موندل شو.',
    readOnlyNote: 'تاسو د لیدلو حالت کې یاست؛ د تایید، ساعت درولو او نښه کولو صلاحیت یوازې د تعقیب ټیم او مدیرانو سره دی.',
    modalApproveTitle: 'د تحقق موندلي سند تایید (Approve)',
    modalFlagTitle: 'وزیر صاحب ته د ځنډ نښه لګول (Flag for Minister)',
    modalPauseTitle: 'اصلاحاتو ته استول او ساعت درول (Clock Pause)',
    modalNoteLabel: 'ملاحظات / دلیل',
    modalNotePlaceholder: 'تفصیل یا دلیل دلته ولیکئ...',
    confirm: 'تایید او ثبتول',
    cancel: 'لغوه کول',
  },
  dr: {
    heading: 'مرکز تعقیب و مدیریت زمان',
    subheading:
      'محاسبه دقیق زمان احکام و مکاتیب، توقف ساعت هنگام اصلاحات (Clock Pause)، تأیید تحقق و ارجاع موارد دارای تأخیر برای تصمیم مقام محترم وزارت.',
    all: 'همه اسناد',
    achieved: 'تحقق‌یافته',
    unapproved: 'تأیید نشده',
    inProgress: 'در جریان',
    paused: 'ارسال به اصلاحات (توقف ساعت)',
    delayed: 'احکام دارای تأخیر',
    flaggedForMinister: 'جهت تصمیم مقام وزارت',
    searchPlaceholder: 'جستجو بر اساس شماره، موضوع، ریاست یا مرحله...',
    colDoc: 'سند و موضوع',
    colUnit: 'مرجع مربوطه و مرحله',
    colTime: 'محاسبه زمان (سال، ماه، روز)',
    colStatus: 'حالت و تأییدیه',
    colActions: 'اقدامات تیم تعقیب',
    elapsedLabel: 'زمان فعال گذشته:',
    plannedLabel: 'مهلت تعیین‌شده:',
    pausedLabel: 'زمان متوقف‌شده:',
    delayLabel: 'مدت تأخیر:',
    remainingLabel: 'زمان باقی‌مانده:',
    approveBtn: 'تأیید (Approve)',
    flagBtn: 'نشان تأخیر (Flag)',
    pauseBtn: 'اصلاحات / توقف ساعت',
    resumeBtn: 'فعال‌سازی ساعت',
    trackBtn: 'تعقیب / ارجاع',
    resolveFlagBtn: 'تصمیم ثبت شد',
    approvedBadge: 'تأیید شده',
    unapprovedBadge: 'تأیید نشده',
    pausedBadge: 'ساعت متوقف',
    flaggedBadge: 'جهت تصمیم مقام وزارت',
    ministerSectionTitle: 'اسناد نشان‌شده برای تصمیم مقام محترم وزارت',
    noDocs: 'هیچ سندی در این بخش یافت نشد.',
    readOnlyNote: 'شما در حالت مشاهده هستید؛ صلاحیت تأیید، توقف ساعت و نشان‌گذاری فقط مربوط به تیم تعقیب و مدیران است.',
    modalApproveTitle: 'تأیید سند تحقق‌یافته (Approve)',
    modalFlagTitle: 'ثبت نشان تأخیر برای مقام وزارت (Flag)',
    modalPauseTitle: 'ارسال به اصلاحات و توقف ساعت (Clock Pause)',
    modalNoteLabel: 'ملاحظات / دلیل',
    modalNotePlaceholder: 'توضیحات یا دلیل را اینجا بنویسید...',
    confirm: 'تأیید و ثبت',
    cancel: 'لغو',
  },
  en: {
    heading: 'Tracking & Time Management Center',
    subheading:
      'Exact Y/M/D duration tracking, revision clock pause, achievement verification, and flagging delayed directives for the Minister.',
    all: 'All Records',
    achieved: 'Achieved',
    unapproved: 'Unapproved',
    inProgress: 'In Progress',
    paused: 'Sent for Revisions (Clock Paused)',
    delayed: 'Delayed Directives',
    flaggedForMinister: 'Flagged for Minister',
    searchPlaceholder: 'Search by number, subject, directorate, or stage...',
    colDoc: 'Document & Subject',
    colUnit: 'Directorate & Stage',
    colTime: 'Time Calculation (Y / M / D)',
    colStatus: 'Status & Verification',
    colActions: 'Tracking Team Actions',
    elapsedLabel: 'Active Elapsed:',
    plannedLabel: 'Planned SLA:',
    pausedLabel: 'Clock Paused:',
    delayLabel: 'Delay:',
    remainingLabel: 'Remaining:',
    approveBtn: 'Approve',
    flagBtn: 'Flag Delay',
    pauseBtn: 'Revisions / Pause Clock',
    resumeBtn: 'Resume Clock',
    trackBtn: 'Track / Route',
    resolveFlagBtn: 'Mark Decided',
    approvedBadge: 'Approved',
    unapprovedBadge: 'Unapproved',
    pausedBadge: 'Clock Paused',
    flaggedBadge: 'For Minister Decision',
    ministerSectionTitle: 'Flagged Directives Awaiting Minister Decision',
    noDocs: 'No documents match this filter.',
    readOnlyNote: 'View-only mode: Approve, Clock Pause, and Minister Flag actions are restricted to Tracking Team and Admins.',
    modalApproveTitle: 'Approve Achieved Document',
    modalFlagTitle: 'Flag Delayed Document for Minister Decision',
    modalPauseTitle: 'Send for Revisions & Pause Clock',
    modalNoteLabel: 'Notes / Reason',
    modalNotePlaceholder: 'Enter reason or notes...',
    confirm: 'Confirm & Save',
    cancel: 'Cancel',
  },
};

export default function TrackingTimeCenter({
  documents = [],
  routingMap = {},
  loading = false,
  lang = 'ps',
  user,
  profile,
  adminsActionsEnabled = true,
  onRefresh,
  onTrackDoc,
  initialFilter = 'all',
}) {
  const L = CENTER_LABELS[lang] || CENTER_LABELS.ps;
  const isRtl = lang === 'ps' || lang === 'dr';

  const userRole = (profile?.role || '').toLowerCase();
  const isSuper = userRole === 'super_admin';
  const isAdminRole = userRole === 'admin';
  const isLockedForAdmin = isAdminRole && !adminsActionsEnabled;
  const canManageTracking =
    isSuper || (!isLockedForAdmin && ['tracking_team', 'admin', 'manager'].includes(userRole));

  const [categoryFilter, setCategoryFilter] = useState(initialFilter || 'all');

  useEffect(() => {
    if (initialFilter) setCategoryFilter(initialFilter);
  }, [initialFilter]);

  const [searchTerm, setSearchTerm] = useState('');
  const [actionModal, setActionModal] = useState(null); // { type: 'approve' | 'flag' | 'pause', doc }
  const [actionNote, setActionNote] = useState('');
  const [assignModal, setAssignModal] = useState(null); // { doc, assignedTo, dueDate, priority, notes }
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const enrichedDocs = useMemo(() => {
    return documents.map((doc) => {
      const steps = routingMap[doc.id] || [];
      const timeInfo = analyzeDocumentTime(doc, steps, lang);
      const baseStatus = (doc.status || '').toLowerCase();
      const execStatus = (doc.execution_status || '').toLowerCase();
      const isSuspended = baseStatus === 'suspended' || execStatus === 'suspended' || execStatus === 'legal_review';

      const isAchieved = timeInfo.isCompleted;
      const isUnapproved = isAchieved && !timeInfo.isVerifiedApproved;
      const isPaused = timeInfo.isPaused;
      const isFlagged = timeInfo.isFlaggedForMinister;
      const isDelayedBucket =
        !isPaused &&
        (isFlagged ||
          baseStatus === 'completed_delayed' ||
          execStatus === 'completed_delayed' ||
          (!isAchieved && !isSuspended && timeInfo.isDelayed));
      const isInProgressBucket = !isAchieved && !isPaused && !isSuspended && !isDelayedBucket;

      return {
        doc,
        steps,
        timeInfo,
        isSuspended,
        isAchieved,
        isUnapproved,
        isPaused,
        isFlagged,
        isDelayedBucket,
        isInProgressBucket,
      };
    });
  }, [documents, routingMap, lang]);

  const counts = useMemo(() => {
    return enrichedDocs.reduce(
      (acc, item) => {
        acc.all += 1;
        if (item.isAchieved) acc.achieved += 1;
        if (item.isUnapproved) acc.unapproved += 1;
        if (item.isInProgressBucket) acc.inProgress += 1;
        if (item.isPaused) acc.paused += 1;
        if (item.isDelayedBucket) acc.delayed += 1;
        if (item.isFlagged) acc.flagged += 1;
        return acc;
      },
      { all: 0, achieved: 0, unapproved: 0, inProgress: 0, paused: 0, delayed: 0, flagged: 0 }
    );
  }, [enrichedDocs]);

  const flaggedItems = useMemo(
    () => enrichedDocs.filter((item) => item.isFlagged),
    [enrichedDocs]
  );

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return enrichedDocs.filter((item) => {
      if (categoryFilter === 'achieved' && !item.isAchieved) return false;
      if (categoryFilter === 'unapproved' && !item.isUnapproved) return false;
      if (categoryFilter === 'in_progress' && !item.isInProgressBucket) return false;
      if (categoryFilter === 'paused' && !item.isPaused) return false;
      if (categoryFilter === 'delayed' && !item.isDelayedBucket) return false;
      if (categoryFilter === 'flagged' && !item.isFlagged) return false;

      if (!q) return true;
      const d = item.doc;
      return [
        d.letter_number,
        d.decree_number,
        d.subject,
        d.sender_receiver,
        d.current_stage,
        d.minister_directive,
      ].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [enrichedDocs, categoryFilter, searchTerm]);

  const signerName =
    lang === 'en'
      ? profile?.full_name_en || user?.email || 'Tracking Team'
      : profile?.full_name || user?.email || 'د تعقیب ټیم';

  const executeTrackingAction = async (type, doc, noteText = '') => {
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const existingSteps = routingMap[doc.id] || [];
      const nextStepOrder = existingSteps.length + 1;
      const cleanNote = noteText.trim();

      if (isLockedForAdmin) {
        setFeedback({
          type: 'error',
          text:
            lang === 'ps'
              ? '🔒 د سوپر ادمین لخوا کلیدي قفل بند دی! اډمینان حساس عملیات نشي ترسره کولی.'
              : '🔒 قفل کلیدی توسط سوپر ادمین بسته است!',
        });
        setSubmitting(false);
        return;
      }

      // If caller is a regular Admin (not Super Admin), route sensitive action through Multi-Admin Vault
      if (isAdminRole && !isSuper) {
        const actionTypeMap = {
          approve: 'verify_approve_document',
          flag: 'flag_for_minister',
          pause: 'clock_pause',
          resume: 'clock_resume',
          resolve_flag: 'resolve_flag',
        };
        let payload = {};
        if (type === 'approve') {
          const nextBaseStatus =
            (doc.status || '').toLowerCase() === 'completed_delayed' ? 'completed_delayed' : 'completed_ontime';
          payload = {
            status: nextBaseStatus,
            execution_status: 'verified_approved',
            completion_date: doc.completion_date || new Date().toISOString().split('T')[0],
            from_entity: doc.sender_receiver || '—',
            to_entity: L.heading,
            routing_type: 'TRACKING_APPROVED',
            instruction_note: cleanNote || 'تحقق تایید شد',
          };
        } else if (type === 'flag') {
          const reasonText = cleanNote || doc.delay_reason || 'د ځنډ له امله وزیر صاحب ته راجع شو';
          payload = {
            status: doc.status || 'in_progress',
            execution_status: 'flagged_for_minister',
            delay_reason: reasonText,
            current_stage: lang === 'ps' ? 'وزیر صاحب ته د تصمیم لپاره' : 'جهت تصمیم مقام وزارت',
            from_entity: doc.sender_receiver || '—',
            to_entity: 'مقام محترم وزارت',
            routing_type: 'MINISTER_FLAGGED',
            instruction_note: reasonText,
          };
        } else if (type === 'pause') {
          const pauseReason = cleanNote || 'اصلاحاتو ته استول شوی — ساعت ودرول شو';
          payload = {
            status: 'revision_paused',
            execution_status: 'revision_paused',
            current_stage: lang === 'ps' ? 'اصلاحاتو ته استول شوی (ساعت درول)' : 'ارسال به اصلاحات (توقف ساعت)',
            from_entity: L.heading,
            to_entity: doc.sender_receiver || '—',
            routing_type: 'CLOCK_PAUSE',
            instruction_note: pauseReason,
          };
        } else if (type === 'resume') {
          payload = {
            status: 'in_progress',
            execution_status: 'in_progress',
            current_stage: lang === 'ps' ? 'تر کار لاندې (ساعت فعال)' : 'تحت کار (ساعت فعال)',
            from_entity: doc.sender_receiver || '—',
            to_entity: doc.sender_receiver || '—',
            routing_type: 'CLOCK_RESUME',
            instruction_note: 'ساعت بیا فعال شو',
          };
        } else if (type === 'resolve_flag') {
          const nextBase = doc.completion_date ? 'completed_delayed' : 'in_progress';
          payload = {
            status: nextBase,
            execution_status: nextBase,
            from_entity: 'مقام محترم وزارت',
            to_entity: doc.sender_receiver || '—',
            routing_type: 'MINISTER_RESOLVED',
            instruction_note: cleanNote || 'د وزیر صاحب تصمیم ثبت شو',
          };
        }

        const { data: activeAdmins } = await supabase
          .from('profiles')
          .select('id, is_active')
          .eq('role', 'admin');
        const activeIds = (activeAdmins || []).filter((a) => a.is_active !== false).map((a) => a.id);

        const { error: vaultErr } = await supabase.from('multi_admin_approvals').insert([
          {
            action_type: actionTypeMap[type] || 'update_document_status',
            target_table: 'documents',
            target_id: doc.id,
            target_label: `${doc.letter_number || '—'} — ${doc.subject || ''}`,
            payload,
            reason: cleanNote || `${type} action initiated from Tracking & Time Center`,
            initiated_by: user?.id || null,
            initiated_by_email: user?.email || '',
            initiated_by_name: signerName,
            required_admin_ids: activeIds,
            approved_by_ids: [],
            approvals_log: [],
            status: 'pending',
          },
        ]);
        if (vaultErr) throw vaultErr;

        setActionModal(null);
        setActionNote('');
        setFeedback({
          type: 'success',
          text:
            lang === 'ps'
              ? '🔐 غوښتنه د ګاو صندوق (Multi-Admin Vault) ته ثبت شوه! د ټولو اډمینانو تر تایید پورې نه عملي کیږي.'
              : '🔐 درخواست در گاوصندوق چندامضایی ثبت شد و پس از تأیید همه ادمین‌ها اجرا می‌شود.',
        });
        setSubmitting(false);
        return;
      }

      if (type === 'approve') {
        const nextBaseStatus =
          (doc.status || '').toLowerCase() === 'completed_delayed' ? 'completed_delayed' : 'completed_ontime';
        const { error } = await supabase
          .from('documents')
          .update({
            status: nextBaseStatus,
            execution_status: 'verified_approved',
            completion_date: doc.completion_date || new Date().toISOString().split('T')[0],
          })
          .eq('id', doc.id);
        if (error) throw error;

        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: nextStepOrder,
            from_entity: doc.sender_receiver || '—',
            to_entity: L.heading,
            routing_type: 'TRACKING_APPROVED',
            instruction_note:
              cleanNote || (lang === 'ps' ? 'تحقق د تعقیب ټیم لخوا تایید شو' : 'تحقق توسط تیم تعقیب تأیید شد'),
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      } else if (type === 'flag') {
        const reasonText =
          cleanNote ||
          doc.delay_reason ||
          (lang === 'ps'
            ? 'د ځنډ له امله وزیر صاحب ته د تصمیم لپاره وړاندې شو'
            : 'به دلیل تأخیر جهت تصمیم به مقام وزارت ارجاع شد');
        const { error } = await supabase
          .from('documents')
          .update({
            execution_status: 'flagged_for_minister',
            delay_reason: reasonText,
            current_stage: lang === 'ps' ? 'وزیر صاحب ته د تصمیم لپاره' : 'جهت تصمیم مقام وزارت',
          })
          .eq('id', doc.id);
        if (error) throw error;

        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: nextStepOrder,
            from_entity: doc.sender_receiver || '—',
            to_entity: lang === 'ps' ? 'مقام محترم وزارت' : 'مقام محترم وزارت',
            routing_type: 'MINISTER_FLAGGED',
            delay_reason: reasonText,
            instruction_note: reasonText,
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      } else if (type === 'pause') {
        const pauseReason =
          cleanNote ||
          (lang === 'ps' ? 'اصلاحاتو ته استول شوی — ساعت ودرول شو' : 'ارسال به اصلاحات — ساعت متوقف شد');
        const { error } = await supabase
          .from('documents')
          .update({
            status: 'revision_paused',
            execution_status: 'revision_paused',
            current_stage: lang === 'ps' ? 'اصلاحاتو ته استول شوی (ساعت درول)' : 'ارسال به اصلاحات (توقف ساعت)',
          })
          .eq('id', doc.id);
        if (error) throw error;

        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: nextStepOrder,
            from_entity: L.heading,
            to_entity: doc.sender_receiver || '—',
            routing_type: 'CLOCK_PAUSE',
            instruction_note: pauseReason,
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      } else if (type === 'resume') {
        const { error } = await supabase
          .from('documents')
          .update({
            status: 'in_progress',
            execution_status: 'in_progress',
            current_stage: lang === 'ps' ? 'تر کار لاندې (ساعت فعال)' : 'تحت کار (ساعت فعال)',
          })
          .eq('id', doc.id);
        if (error) throw error;

        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: nextStepOrder,
            from_entity: doc.sender_receiver || '—',
            to_entity: doc.sender_receiver || '—',
            routing_type: 'CLOCK_RESUME',
            instruction_note: lang === 'ps' ? 'اصلاحات بشپړ شول — ساعت بیا فعال شو' : 'اصلاحات تکمیل شد — ساعت دوباره فعال شد',
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      } else if (type === 'resolve_flag') {
        const nextBase = doc.completion_date ? 'completed_delayed' : 'in_progress';
        const { error } = await supabase
          .from('documents')
          .update({
            status: nextBase,
            execution_status: nextBase,
          })
          .eq('id', doc.id);
        if (error) throw error;

        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: nextStepOrder,
            from_entity: 'مقام محترم وزارت',
            to_entity: doc.sender_receiver || '—',
            routing_type: 'MINISTER_RESOLVED',
            instruction_note:
              cleanNote || (lang === 'ps' ? 'د وزیر صاحب تصمیم ثبت شو' : 'تصمیم مقام محترم وزارت ثبت شد'),
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      }

      setActionModal(null);
      setActionNote('');
      if (onRefresh) await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Action failed' });
    }
    setSubmitting(false);
  };

  const handleSaveAssignment = async () => {
    if (!assignModal?.doc) return;
    setSubmitting(true);
    try {
      const { doc, assignedTo, dueDate, priority, notes } = assignModal;
      const { error } = await supabase
        .from('documents')
        .update({
          due_date: dueDate || null,
          priority: priority || 'عادي',
          sender_receiver: assignedTo || doc.sender_receiver,
        })
        .eq('id', doc.id);
      if (error) throw error;

      if (notes || assignedTo || dueDate) {
        await supabase.from('document_routing').insert([
          {
            document_id: doc.id,
            step_order: (routingMap[doc.id]?.length || 0) + 1,
            from_entity: profile?.full_name || (lang === 'ps' ? 'د تعقیب ټیم' : 'تیم تعقیب'),
            to_entity: assignedTo || (lang === 'ps' ? 'اړونده مرجع' : 'مرجع مربوطه'),
            routing_type: 'TEAM_ASSIGNMENT',
            instruction_note: notes
              ? `${notes} (ضرب‌الاجل: ${dueDate || '—'})`
              : `ضرب‌الاجل: ${dueDate || '—'}، مسوول: ${assignedTo || '—'}`,
            digital_signature: signerName,
            created_by: user?.id || null,
          },
        ]);
      }

      setAssignModal(null);
      setFeedback({
        type: 'success',
        text:
          lang === 'ps'
            ? 'د تعقیب ټیم مسوول او وروستۍ نېټه په بریالیتوب ثبت شوه!'
            : 'مسوول تیم تعقیب و ضرب‌الاجل با موفقیت ثبت شد!',
      });
      if (onRefresh) await onRefresh();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Assignment failed' });
    }
    setSubmitting(false);
  };

  const kpiCards = [
    {
      key: 'achieved',
      label: L.achieved,
      count: counts.achieved,
      Icon: CheckCircle2,
      borderCls: 'border-emerald-500 ring-2 ring-emerald-500/20',
      iconBg: 'bg-emerald-100 text-emerald-700',
      countCls: 'text-emerald-800',
    },
    {
      key: 'unapproved',
      label: L.unapproved,
      count: counts.unapproved,
      Icon: ShieldCheck,
      borderCls: 'border-amber-500 ring-2 ring-amber-500/20',
      iconBg: 'bg-amber-100 text-amber-700',
      countCls: 'text-amber-800',
    },
    {
      key: 'in_progress',
      label: L.inProgress,
      count: counts.inProgress,
      Icon: Clock,
      borderCls: 'border-sky-500 ring-2 ring-sky-500/20',
      iconBg: 'bg-sky-100 text-sky-700',
      countCls: 'text-sky-800',
    },
    {
      key: 'paused',
      label: L.paused,
      count: counts.paused,
      Icon: PauseCircle,
      borderCls: 'border-indigo-500 ring-2 ring-indigo-500/20',
      iconBg: 'bg-indigo-100 text-indigo-700',
      countCls: 'text-indigo-800',
    },
    {
      key: 'delayed',
      label: L.delayed,
      count: counts.delayed,
      Icon: AlertTriangle,
      borderCls: 'border-red-500 ring-2 ring-red-500/20',
      iconBg: 'bg-red-100 text-red-700',
      countCls: 'text-red-800',
    },
  ];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border-2 border-[#C8A24A] bg-gradient-to-r from-[#082C56] via-[#0B3A70] to-[#0F172A] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C8A24A]/20 text-[#E5C158]">
              <Hourglass size={24} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#FAF6EE] sm:text-xl">{L.heading}</h2>
              <p className="mt-1 max-w-3xl text-xs text-sky-100/90">{L.subheading}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                categoryFilter === 'all'
                  ? 'bg-[#E5C158] text-[#082C56]'
                  : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {L.all} ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('flagged')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                categoryFilter === 'flagged'
                  ? 'bg-red-600 text-white ring-2 ring-white/50'
                  : 'border border-red-400/50 bg-red-600/25 text-red-100 hover:bg-red-600/40'
              }`}
            >
              <Flag size={14} />
              <span>
                {L.flaggedForMinister} ({counts.flagged})
              </span>
            </button>
          </div>
        </div>
      </div>

      {isLockedForAdmin ? (
        <div className="rounded-xl border border-red-400 bg-red-50 px-4 py-2.5 text-xs font-extrabold text-red-900">
          {lang === 'ps'
            ? '🔒 د سوپر ادمین لخوا کلیدي امنیتي قفل بند شوی دی — اډمینان حساس عملیات نشي کولی.'
            : '🔒 قفل کلیدی توسط سوپر ادمین بسته شده است — ادمین‌ها نمی‌توانند اقدامات حساس انجام دهند.'}
        </div>
      ) : !canManageTracking ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
          {L.readOnlyNote}
        </div>
      ) : null}

      {feedback.text && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-extrabold ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 5 Required KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.Icon;
          const active = categoryFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setCategoryFilter(active ? 'all' : card.key)}
              className={`flex items-center justify-between rounded-2xl border bg-white p-4 text-start shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                active ? card.borderCls : 'border-[#C8A24A]/40'
              }`}
            >
              <div className="pe-2">
                <div className="text-xs font-extrabold text-slate-700">{card.label}</div>
                <div className={`mt-2 text-2xl font-extrabold ${card.countCls}`}>{card.count}</div>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                <Icon size={22} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Flagged for Minister Decision Queue */}
      {flaggedItems.length > 0 && (
        <div className="rounded-2xl border-2 border-red-300 bg-gradient-to-b from-[#FFF8F8] to-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-red-200 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
                <Flag size={16} />
              </span>
              <h3 className="text-sm font-extrabold text-red-950">
                {L.ministerSectionTitle} ({flaggedItems.length})
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {flaggedItems.map(({ doc, timeInfo }) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-3 text-xs shadow-2xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0B3A70] px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
                      {doc.letter_number}
                    </span>
                    <span className="font-extrabold text-slate-900">{doc.subject}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {doc.sender_receiver || '—'} •{' '}
                    <span className="font-extrabold text-red-700">
                      {L.delayLabel} {timeInfo.delayFullYMD}
                    </span>
                  </div>
                  {timeInfo.flagReason && (
                    <div className="text-[11px] text-red-800">{timeInfo.flagReason}</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTrackDoc && onTrackDoc(doc)}
                    className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-200"
                  >
                    {L.trackBtn}
                  </button>
                  {canManageTracking && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => executeTrackingAction('resolve_flag', doc)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 font-bold text-white hover:bg-emerald-800"
                    >
                      <CheckCheck size={13} />
                      <span>{L.resolveFlagBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="relative w-full max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={L.searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 ps-9 pe-3 text-xs outline-none focus:border-[#0B3A70]"
          />
          <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="cursor-pointer rounded-lg border border-slate-300 bg-[#FAF8F2] px-3 py-2 text-xs font-extrabold text-[#0F172A] outline-none"
        >
          <option value="all">{L.all} ({counts.all})</option>
          <option value="achieved">{L.achieved} ({counts.achieved})</option>
          <option value="unapproved">{L.unapproved} ({counts.unapproved})</option>
          <option value="in_progress">{L.inProgress} ({counts.inProgress})</option>
          <option value="paused">{L.paused} ({counts.paused})</option>
          <option value="delayed">{L.delayed} ({counts.delayed})</option>
          <option value="flagged">{L.flaggedForMinister} ({counts.flagged})</option>
        </select>
      </div>

      {/* Main Tracking & Time Calculation Table */}
      <div className="overflow-hidden rounded-2xl border border-[#C8A24A]/50 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-xs font-semibold text-slate-500">...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-xs font-semibold text-slate-500">{L.noDocs}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-[#C8A24A]/30 bg-[#FAF6EE] font-extrabold text-[#0F172A]">
                  <th className="px-3.5 py-3 text-start">{L.colDoc}</th>
                  <th className="px-3.5 py-3 text-start">{L.colUnit}</th>
                  <th className="px-3.5 py-3 text-start">{L.colTime}</th>
                  <th className="px-3.5 py-3 text-start">{L.colStatus}</th>
                  <th className="px-3.5 py-3 text-start">{L.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map(
                  ({
                    doc,
                    timeInfo,
                    isAchieved,
                    isUnapproved,
                    isPaused,
                    isFlagged,
                    isDelayedBucket,
                    isSuspended,
                  }) => (
                    <tr key={doc.id} className="align-top hover:bg-[#FAF8F2]/70">
                      {/* Document & Subject */}
                      <td className="max-w-[270px] px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onTrackDoc && onTrackDoc(doc)}
                            className="rounded bg-[#0B3A70] px-2 py-0.5 font-mono text-[11px] font-extrabold text-white hover:brightness-110"
                          >
                            {doc.letter_number}
                          </button>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {doc.doc_type || 'مکتوب'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTrackDoc && onTrackDoc(doc)}
                          className="mt-1.5 block text-start font-extrabold text-slate-900 hover:text-[#0B3A70] hover:underline"
                        >
                          {doc.subject}
                        </button>
                        {doc.due_date && (
                          <div dir="ltr" className="mt-1 text-start font-mono text-[10px] text-slate-500">
                            Due: {doc.due_date}
                          </div>
                        )}
                      </td>

                      {/* Directorate & Current Stage */}
                      <td className="max-w-[230px] px-3.5 py-3">
                        <div className="font-bold text-slate-800">{doc.sender_receiver || '—'}</div>
                        <div className="mt-1 text-[11px] text-slate-600">{doc.current_stage || '—'}</div>
                        {isPaused && timeInfo.pauseReason && (
                          <div className="mt-1 rounded bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-800">
                            {timeInfo.pauseReason}
                          </div>
                        )}
                      </td>

                      {/* Exact Y/M/D Time Calculations */}
                      <td className="min-w-[280px] px-3.5 py-3">
                        <div className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-500">{L.elapsedLabel}</span>
                            <span className="font-extrabold text-[#0B3A70]">{timeInfo.elapsedFullYMD}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-500">{L.plannedLabel}</span>
                            <span className="font-bold text-slate-700">{timeInfo.plannedFullYMD}</span>
                          </div>
                          {(isPaused || timeInfo.pausedDays > 0) && (
                            <div className="flex items-center justify-between gap-2 text-indigo-700">
                              <span className="font-bold">{L.pausedLabel}</span>
                              <span className="font-extrabold">{timeInfo.pausedFullYMD}</span>
                            </div>
                          )}
                          {timeInfo.delayDays > 0 ? (
                            <div className="flex items-center justify-between gap-2 text-red-700">
                              <span className="font-bold">{L.delayLabel}</span>
                              <span className="font-extrabold">{timeInfo.delayFullYMD}</span>
                            </div>
                          ) : (
                            !isAchieved && (
                              <div className="flex items-center justify-between gap-2 text-emerald-700">
                                <span className="font-bold">{L.remainingLabel}</span>
                                <span className="font-extrabold">{timeInfo.remainingFullYMD}</span>
                              </div>
                            )
                          )}
                        </div>
                      </td>

                      {/* Status & Verification Badges */}
                      <td className="px-3.5 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          {isPaused ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-extrabold text-indigo-800">
                              <PauseCircle size={13} />
                              <span>{L.pausedBadge}</span>
                            </span>
                          ) : isAchieved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                              <CheckCircle2 size={13} />
                              <span>{L.achieved}</span>
                            </span>
                          ) : isDelayedBucket ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-extrabold text-red-800">
                              <AlertTriangle size={13} />
                              <span>{L.delayed}</span>
                            </span>
                          ) : isSuspended ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-extrabold text-purple-800">
                              <Scale size={13} />
                              <span>{lang === 'ps' ? 'ځنډول شوی' : 'معلق'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-extrabold text-sky-800">
                              <Clock size={13} />
                              <span>{L.inProgress}</span>
                            </span>
                          )}

                          {isAchieved && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                timeInfo.isVerifiedApproved
                                  ? 'bg-[#0F172A] text-[#E5C158]'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              <ShieldCheck size={12} />
                              <span>{timeInfo.isVerifiedApproved ? L.approvedBadge : L.unapprovedBadge}</span>
                            </span>
                          )}

                          {isFlagged && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-[10px] font-extrabold text-red-700">
                              <Flag size={11} />
                              <span>{L.flaggedBadge}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Tracking Team Actions */}
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canManageTracking && isUnapproved && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionNote('');
                                setActionModal({ type: 'approve', doc });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 size={13} />
                              <span>{L.approveBtn}</span>
                            </button>
                          )}

                          {canManageTracking && !isFlagged && !timeInfo.isVerifiedApproved && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionNote(doc.delay_reason || '');
                                setActionModal({ type: 'flag', doc });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-700"
                            >
                              <Flag size={13} />
                              <span>{L.flagBtn}</span>
                            </button>
                          )}

                          {canManageTracking && !isPaused && !timeInfo.isVerifiedApproved && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionNote('');
                                setActionModal({ type: 'pause', doc });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-indigo-700"
                            >
                              <PauseCircle size={13} />
                              <span>{L.pauseBtn}</span>
                            </button>
                          )}

                          {canManageTracking && isPaused && (
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => executeTrackingAction('resume', doc)}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-sky-800"
                            >
                              <PlayCircle size={13} />
                              <span>{L.resumeBtn}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setAssignModal({
                                doc,
                                assignedTo: doc.sender_receiver || '',
                                dueDate: doc.due_date || '',
                                priority: doc.priority || 'عادي',
                                notes: '',
                              })
                            }
                            title={lang === 'en' ? 'Assign / Set Deadline' : 'تخصیص / وروستۍ نېټه ټاکل'}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-amber-700 cursor-pointer"
                          >
                            <Clock size={13} />
                            <span>{lang === 'ps' ? 'تخصیص / ضرب‌الاجل' : lang === 'dr' ? 'تخصیص / مهلت' : 'Assign / SLA'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onTrackDoc && onTrackDoc(doc)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:brightness-110"
                          >
                            <GitBranch size={13} />
                            <span>{L.trackBtn}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* In-App Modal for Approve / Flag / Pause Reason */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-lg rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#C8A24A]/30 pb-2.5">
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {actionModal.type === 'approve'
                  ? L.modalApproveTitle
                  : actionModal.type === 'flag'
                  ? L.modalFlagTitle
                  : L.modalPauseTitle}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-lg bg-slate-200 p-1 text-slate-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="font-mono font-extrabold text-[#0B3A70]">{actionModal.doc.letter_number}</div>
              <div className="mt-1 font-bold text-slate-800">{actionModal.doc.subject}</div>
            </div>

            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{L.modalNoteLabel}</label>
              <textarea
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={L.modalNotePlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-[#0F172A] outline-none focus:border-[#C8A24A]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
              >
                {L.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => executeTrackingAction(actionModal.type, actionModal.doc, actionNote)}
                className={`rounded-xl px-5 py-2 text-xs font-extrabold text-white ${
                  actionModal.type === 'approve'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : actionModal.type === 'flag'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {submitting ? '...' : L.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Follow-up Team Assignment & Deadline SLA Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-lg rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#C8A24A]/30 pb-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                <Clock size={17} className="text-[#B8892E]" />
                <span>
                  {lang === 'ps'
                    ? 'د تعقیب ټیم تخصیص او د ضرب‌الاجل ټاکل'
                    : lang === 'dr'
                    ? 'تخصیص تیم تعقیب و تعیین ضرب‌الاجل'
                    : 'Assign Follow-up & Set Target Deadline'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="rounded-lg bg-slate-200 p-1 text-slate-700 hover:bg-slate-300 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="font-mono font-extrabold text-[#0B3A70]">
                {assignModal.doc.letter_number || '—'}
              </div>
              <div className="mt-1 font-bold text-slate-800">
                {assignModal.doc.subject || '—'}
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'ps'
                    ? 'د تعقیب مسوول غړی / مرجع *'
                    : lang === 'dr'
                    ? 'عضو مسوول پیگیری / مرجع مربوطه *'
                    : 'Assigned Follow-up Officer / Directorate *'}
                </label>
                <input
                  type="text"
                  value={assignModal.assignedTo}
                  onChange={(e) =>
                    setAssignModal((prev) => ({ ...prev, assignedTo: e.target.value }))
                  }
                  placeholder={lang === 'ps' ? 'د کارکوونکي نوم یا مرجع ولیکئ...' : 'نام کارمند یا مرجع را بنویسید...'}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#0F172A] outline-none focus:border-[#C8A24A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === 'ps'
                      ? 'د اجرا وروستۍ نېټه (Deadline) *'
                      : lang === 'dr'
                      ? 'تاریخ ضرب‌الاجل (Deadline) *'
                      : 'Target Due Date *'}
                  </label>
                  <input
                    type="date"
                    value={assignModal.dueDate}
                    onChange={(e) =>
                      setAssignModal((prev) => ({ ...prev, dueDate: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#0F172A] outline-none focus:border-[#C8A24A]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {lang === 'ps' ? 'لومړیتوب (Priority)' : lang === 'dr' ? 'اولویت (Priority)' : 'Priority'}
                  </label>
                  <select
                    value={assignModal.priority}
                    onChange={(e) =>
                      setAssignModal((prev) => ({ ...prev, priority: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#0F172A] outline-none focus:border-[#C8A24A]"
                  >
                    <option value="عادي">{lang === 'en' ? 'Normal' : 'عادي'}</option>
                    <option value="عاجل">{lang === 'en' ? 'Urgent' : 'عاجل'}</option>
                    <option value="ډېر عاجل">{lang === 'en' ? 'Very Urgent' : 'ډېر عاجل'}</option>
                    <option value="فوري">{lang === 'en' ? 'Immediate' : 'فوري'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  {lang === 'ps' ? 'د تعقیب یادښت او لارښوونه' : lang === 'dr' ? 'یادداشت و هدایت پیگیری' : 'Follow-up Status Notes'}
                </label>
                <textarea
                  rows={2}
                  value={assignModal.notes}
                  onChange={(e) =>
                    setAssignModal((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder={lang === 'ps' ? 'د اجرا لارښوونه او ملاحظات دلته اضافه کړئ...' : 'هدایت و ملاحظات را اینجا بنویسید...'}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#0F172A] outline-none focus:border-[#C8A24A]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {L.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveAssignment}
                className="rounded-xl bg-amber-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-amber-700 cursor-pointer shadow-sm"
              >
                {submitting ? '...' : lang === 'ps' ? 'ثبت او تایید' : lang === 'dr' ? 'ثبت و تأیید' : 'Save & Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
