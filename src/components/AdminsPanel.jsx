import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Lock,
  Unlock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  Clock,
  Users,
  Zap,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';

const ACTION_LABELS = {
  delete_document: {
    ps: 'د سند حذفول',
    dr: 'حذف سند',
    en: 'Delete Document',
  },
  update_document_status: {
    ps: 'د سند د حالت مهم بدلون',
    dr: 'تغییر مهم حالت سند',
    en: 'Change Document Status',
  },
  verify_approve_document: {
    ps: 'د تحقق وروستی تایید',
    dr: 'تأیید نهایی تحقق',
    en: 'Final Verification Approval',
  },
  flag_for_minister: {
    ps: 'وزیر صاحب ته د ځنډ نښه',
    dr: 'نشان تأخیر برای مقام وزارت',
    en: 'Flag for Minister',
  },
  clock_pause: {
    ps: 'اصلاحاتو ته استول / ساعت درول',
    dr: 'ارسال به اصلاحات / توقف ساعت',
    en: 'Pause SLA Clock',
  },
  clock_resume: {
    ps: 'ساعت بیا فعالول',
    dr: 'فعال‌سازی مجدد ساعت',
    en: 'Resume SLA Clock',
  },
  resolve_flag: {
    ps: 'د وزیر صاحب تصمیم ثبتول',
    dr: 'ثبت تصمیم مقام وزارت',
    en: 'Record Minister Decision',
  },
  critical_document_edit: {
    ps: 'د سند مهم تغیرات',
    dr: 'تغییرات مهم سند',
    en: 'Critical Document Edit',
  },
};

export default function AdminsPanel({
  lang = 'ps',
  user,
  profile,
  documents = [],
  adminsActionsEnabled = true,
  onDocsChanged,
}) {
  const userRole = (profile?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdminOrSuper = userRole === 'admin' || isSuperAdmin;

  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const [activeAdmins, setActiveAdmins] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [noteById, setNoteById] = useState({});

  // New sensitive action initiation form
  const [selectedDocId, setSelectedDocId] = useState('');
  const [actionType, setActionType] = useState('delete_document');
  const [targetStatus, setTargetStatus] = useState('verified_approved');
  const [editedSubject, setEditedSubject] = useState('');
  const [reason, setReason] = useState('');

  const fetchVaultData = async () => {
    if (!isAdminOrSuper) return;
    setLoading(true);
    const [{ data: adminRows }, { data: approvalRows, error: appErr }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, last_name, role, is_active, department')
        .eq('role', 'admin')
        .order('created_at', { ascending: true }),
      supabase
        .from('multi_admin_approvals')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    if (adminRows) {
      setActiveAdmins(adminRows.filter((a) => a.is_active !== false));
    }
    if (appErr) {
      setFeedback({ type: 'error', text: appErr.message });
    } else if (approvalRows) {
      setApprovals(approvalRows);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAdminOrSuper) {
      fetchVaultData();
    }
  }, [isAdminOrSuper]);

  const isLockedForAdmins = !adminsActionsEnabled && !isSuperAdmin;

  const handleInitiateRequest = async (e) => {
    e.preventDefault();
    if (isLockedForAdmins) {
      setFeedback({
        type: 'error',
        text: isPs
          ? 'د سوپر ادمین لخوا کلیدي امنیتي قفل بند دی!'
          : isEn
          ? 'Admin actions are locked by Super Admin.'
          : 'قفل امنیتی توسط سوپر ادمین بسته است!',
      });
      return;
    }

    if (!selectedDocId || !reason.trim()) {
      setFeedback({
        type: 'error',
        text: isPs
          ? 'مهرباني وکړئ سند وټاکئ او دلیل ولیکئ.'
          : isEn
          ? 'Please select a document and provide a reason.'
          : 'لطفاً سند را انتخاب نموده و دلیل را بنویسید.',
      });
      return;
    }

    const doc = documents.find((d) => d.id === selectedDocId);
    if (!doc) return;

    setSubmitting(true);
    setFeedback({ type: '', text: '' });

    let payload = {};
    if (actionType === 'update_document_status' || actionType === 'verify_approve_document') {
      const isComplete = targetStatus === 'completed_ontime' || targetStatus === 'completed_delayed' || targetStatus === 'verified_approved';
      payload = {
        status: targetStatus === 'verified_approved' ? 'completed_ontime' : targetStatus,
        execution_status: targetStatus,
        ...(isComplete ? { completion_date: new Date().toISOString().split('T')[0] } : {}),
      };
    } else if (actionType === 'critical_document_edit') {
      payload = {
        subject: editedSubject.trim() || doc.subject,
      };
    }

    const { error } = await supabase.from('multi_admin_approvals').insert([
      {
        action_type: actionType,
        target_table: 'documents',
        target_id: doc.id,
        target_label: `${doc.letter_number || '—'} — ${doc.subject || ''}`,
        payload,
        reason: reason.trim(),
        initiated_by: user?.id || null,
        initiated_by_email: user?.email || profile?.email || '',
        initiated_by_name: profile?.full_name || user?.email || '',
        required_admin_ids: activeAdmins.map((a) => a.id),
        approved_by_ids: [],
        approvals_log: [],
        status: 'pending',
      },
    ]);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setFeedback({
        type: 'success',
        text: isPs
          ? '🔐 غوښتنه د ګاو صندوق (Multi-Admin Vault) ته ثبت شوه! تر هغه چې ټول فعال اډمینان تایید نه کړي، عملي نه کیږي.'
          : isEn
          ? '🔐 Request logged in Multi-Admin Vault! It will execute only after ALL active admins approve.'
          : '🔐 درخواست در گاوصندوق چندامضایی ثبت شد! تا زمانی که همه ادمین‌های فعال تأیید نکنند، اجرا نمی‌شود.',
      });
      setSelectedDocId('');
      setEditedSubject('');
      setReason('');
      await fetchVaultData();
    }
    setSubmitting(false);
  };

  const handleApproveVaultAction = async (reqId) => {
    if (isLockedForAdmins) {
      setFeedback({
        type: 'error',
        text: isPs
          ? 'د سوپر ادمین لخوا قفل بند دی!'
          : isEn
          ? 'Master Security Lock is engaged by Super Admin!'
          : 'قفل توسط سوپر ادمین بسته است!',
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', text: '' });

    const { data, error } = await supabase.rpc('approve_multi_sig_action', {
      p_approval_id: reqId,
      p_note: noteById[reqId] || null,
    });

    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      const executed = Boolean(data?.executed);
      setFeedback({
        type: 'success',
        text: executed
          ? isPs
            ? '✓ ټول اډمینان تایید شول او اقدام په بریالیتوب سره عملي شو!'
            : isEn
            ? '✓ All required approvals collected — action executed!'
            : '✓ تأیید همه ادمین‌ها تکمیل شد و اقدام اجرا گردید!'
          : isPs
          ? `🔑 ستاسو کلید ثبت شو (${data?.approved_count || 0}/${data?.required_count || activeAdmins.length}). د نورو اډمینانو تایید ته انتظار دی.`
          : isEn
          ? `🔑 Your key recorded (${data?.approved_count || 0}/${data?.required_count || activeAdmins.length}). Waiting for remaining admins.`
          : `🔑 کلید شما ثبت شد (${data?.approved_count || 0}/${data?.required_count || activeAdmins.length}). در انتظار تأیید سایر ادمین‌ها.`,
      });
      await fetchVaultData();
      if (executed && onDocsChanged) await onDocsChanged();
    }
    setSubmitting(false);
  };

  const handleRejectVaultAction = async (reqId) => {
    if (isLockedForAdmins) return;
    setSubmitting(true);
    const { error } = await supabase.rpc('reject_multi_sig_action', {
      p_approval_id: reqId,
      p_note: noteById[reqId] || null,
    });
    if (error) {
      setFeedback({ type: 'error', text: error.message });
    } else {
      setFeedback({
        type: 'success',
        text: isPs ? 'غوښتنه رد شوه.' : isEn ? 'Request rejected.' : 'درخواست رد شد.',
      });
      await fetchVaultData();
    }
    setSubmitting(false);
  };

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const historyApprovals = approvals.filter((a) => a.status !== 'pending');

  // Strict DB-role guard: regular users cannot render this panel
  if (!isAdminOrSuper) {
    return null;
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C8A24A] bg-gradient-to-r from-[#0F172A] via-[#0B3A70] to-[#082C56] p-5 text-white shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E5C158] text-[#082C56] shadow">
            <KeyRound size={24} />
          </div>
          <div>
            <h2 className="text-base font-extrabold sm:text-lg">
              {isPs
                ? 'د اډمینانو ځانګړی پینل — ګډ امنیتي ګاو صندوق (Multi-Signature Vault)'
                : isEn
                ? 'Admins Panel — Multi-Signature Safe Box'
                : 'پنل ویژه ادمین‌ها — گاوصندوق امنیتی چندامضایی'}
            </h2>
            <p className="mt-1 text-xs text-sky-200">
              {isPs
                ? 'هر حساس اقدام یوازې هغه وخت عملي کیږي چې ټول فعال ثبت شوي اډمینان یې په خپلو اکاونټونو کې د کلید (Approve) له لارې تایید کړي.'
                : isEn
                ? 'Sensitive actions remain locked in the vault until every active registered admin signs off with their key.'
                : 'هر اقدام حساس تنها زمانی اجرا می‌شود که تمام ادمین‌های فعال ثبت‌شده آن را در حساب خود تأیید کنند.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchVaultData}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25"
        >
          <RefreshCw size={14} />
          <span>{isPs ? 'تازه کول' : isEn ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </div>

      {/* Master Security Switch Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
          adminsActionsEnabled
            ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
            : 'border-red-400 bg-red-50 text-red-950'
        }`}
      >
        <div className="flex items-center gap-3">
          {adminsActionsEnabled ? (
            <Unlock size={22} className="shrink-0 text-emerald-600" />
          ) : (
            <Lock size={22} className="shrink-0 text-red-600" />
          )}
          <div className="text-xs">
            <div className="font-extrabold">
              {adminsActionsEnabled
                ? isPs
                  ? 'د سوپر ادمین امنیتي کلید خلاص دی — اډمینان کولی شي غوښتنې پیل او تایید کړي'
                  : isEn
                  ? 'Master Security Switch is OPEN — Multi-Admin Vault active'
                  : 'قفل امنیتی سوپر ادمین باز است — ادمین‌ها می‌توانند اقدامات را ثبت و تأیید کنند'
                : isPs
                ? '🔒 د سوپر ادمین لخوا کلیدي قفل بند شوی دی! اډمینان اوس هیڅ حساس کار نشي کولی.'
                : isEn
                ? '🔒 Master Security Switch is LOCKED by Super Admin! Admin actions are blocked.'
                : '🔒 قفل کلیدی توسط سوپر ادمین بسته شده است! ادمین‌ها هیچ اقدام حساسی انجام داده نمی‌توانند.'}
            </div>
            {isSuperAdmin && !adminsActionsEnabled && (
              <div className="mt-0.5 text-[11px] font-bold text-red-800">
                {isPs
                  ? 'یادونه: تاسو سوپر ادمین یاست او بیا هم ۱۰۰٪ مستقیم واک لرئ.'
                  : isEn
                  ? 'Note: As Super Admin, you still retain 100% direct authority.'
                  : 'توجه: شما سوپر ادمین هستید و کماکان صلاحیت مستقیم ۱۰۰٪ دارید.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Admin Keyholders Strip */}
      <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0B3A70]">
            <Users size={16} />
            <span>
              {isPs
                ? `د ګاو صندوق فعال کلید لرونکي اډمینان (${activeAdmins.length} شریکان)`
                : isEn
                ? `Active Admin Keyholders (${activeAdmins.length})`
                : `ادمین‌های فعال دارنده کلید (${activeAdmins.length} شریک)`}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {activeAdmins.length === 0 ? (
            <span className="text-xs text-slate-500">
              {isPs
                ? 'تر اوسه کوم فعال اډمین (admin) ثبت شوی نه دی.'
                : isEn
                ? 'No active admins registered yet.'
                : 'هنوز هیچ ادمین فعالی ثبت نشده است.'}
            </span>
          ) : (
            activeAdmins.map((adm) => (
              <div
                key={adm.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[#C8A24A]/60 bg-[#FAF6EE] px-3 py-1.5 text-xs font-bold text-[#0F172A]"
              >
                <KeyRound size={13} className="text-[#B8892E]" />
                <span>{adm.full_name ? `${adm.full_name} ${adm.last_name || ''}`.trim() : adm.email}</span>
                <span className="font-mono text-[10px] text-slate-500">({adm.email})</span>
              </div>
            ))
          )}
        </div>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
            feedback.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {feedback.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Initiate Sensitive Multi-Sig Action */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-xs font-extrabold text-[#0B3A70]">
          <PlusCircle size={17} />
          <span>
            {isPs
              ? 'د نوي حساس اقدام پیل کول (د ټولو اډمینانو ګډ تایید ته اړتیا لري)'
              : isEn
              ? 'Initiate Sensitive Action (Requires All Active Admins)'
              : 'آغاز اقدام حساس جدید (نیازمند تأیید تمام ادمین‌ها)'}
          </span>
        </div>

        <form onSubmit={handleInitiateRequest} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {isPs ? 'اړونده سند *' : isEn ? 'Target Document *' : 'سند مربوطه *'}
            </label>
            <select
              required
              disabled={isLockedForAdmins}
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="input-box w-full font-bold"
            >
              <option value="">{isPs ? '-- سند وټاکئ --' : isEn ? '-- Select Document --' : '-- انتخاب سند --'}</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.letter_number} — {(d.subject || '').slice(0, 45)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {isPs ? 'د حساس اقدام ډول *' : isEn ? 'Action Type *' : 'نوع اقدام حساس *'}
            </label>
            <select
              disabled={isLockedForAdmins}
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="input-box w-full font-bold"
            >
              <option value="delete_document">{ACTION_LABELS.delete_document[lang] || ACTION_LABELS.delete_document.ps}</option>
              <option value="verify_approve_document">{ACTION_LABELS.verify_approve_document[lang] || ACTION_LABELS.verify_approve_document.ps}</option>
              <option value="update_document_status">{ACTION_LABELS.update_document_status[lang] || ACTION_LABELS.update_document_status.ps}</option>
              <option value="critical_document_edit">{ACTION_LABELS.critical_document_edit[lang] || ACTION_LABELS.critical_document_edit.ps}</option>
            </select>
          </div>

          {(actionType === 'update_document_status' || actionType === 'verify_approve_document') && (
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'نوی حالت' : isEn ? 'Target Status' : 'حالت جدید'}
              </label>
              <select
                disabled={isLockedForAdmins}
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="input-box w-full font-bold"
              >
                <option value="verified_approved">
                  {isPs ? 'تایید شوی (verified_approved)' : isEn ? 'Verified Approved' : 'تأیید شده (verified_approved)'}
                </option>
                <option value="completed_ontime">
                  {isPs ? 'پر وخت بشپړ (completed_ontime)' : isEn ? 'Completed On-Time' : 'تکمیل به‌موقع (completed_ontime)'}
                </option>
                <option value="completed_delayed">
                  {isPs ? 'له ځنډ سره (completed_delayed)' : isEn ? 'Completed Delayed' : 'تکمیل با تأخیر (completed_delayed)'}
                </option>
                <option value="suspended">
                  {isPs ? 'معلق / حقوقي (suspended)' : isEn ? 'Suspended / Legal' : 'معلق / حقوقی (suspended)'}
                </option>
                <option value="in_progress">
                  {isPs ? 'تر کار لاندې (in_progress)' : isEn ? 'In Progress' : 'تحت کار (in_progress)'}
                </option>
              </select>
            </div>
          )}

          {actionType === 'critical_document_edit' && (
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'نوی موضوع' : isEn ? 'Updated Subject' : 'موضوع جدید'}
              </label>
              <input
                type="text"
                disabled={isLockedForAdmins}
                value={editedSubject}
                onChange={(e) => setEditedSubject(e.target.value)}
                className="input-box w-full"
              />
            </div>
          )}

          <div className={actionType === 'delete_document' ? 'lg:col-span-2' : ''}>
            <label className="mb-1 block font-bold text-slate-700">
              {isPs ? 'رسمي دلیل / ملاحظات *' : isEn ? 'Official Reason *' : 'دلیل رسمی *'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                disabled={isLockedForAdmins}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={isPs ? 'د اقدام دلیل ولیکئ...' : isEn ? 'Reason for action...' : 'دلیل اقدام را بنویسید...'}
                className="input-box w-full"
              />
              <button
                type="submit"
                disabled={submitting || isLockedForAdmins}
                className="shrink-0 rounded-xl bg-[#0B3A70] px-4 py-2 font-extrabold text-white hover:bg-[#17569B] disabled:opacity-50"
              >
                {submitting ? '...' : isPs ? 'ګاو صندوق ته ثبت' : isEn ? 'Submit to Vault' : 'ثبت در گاوصندوق'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Pending Multi-Admin Approvals Vault */}
      <div className="rounded-2xl border-2 border-[#C8A24A]/60 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
            <ShieldCheck size={18} className="text-[#B8892E]" />
            <span>
              {isPs
                ? `د تایید په تمه حساس عملیات (${pendingApprovals.length})`
                : isEn
                ? `Pending Vault Approvals (${pendingApprovals.length})`
                : `اقدامات در انتظار تأیید همه ادمین‌ها (${pendingApprovals.length})`}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-400">...</div>
        ) : pendingApprovals.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-6 text-center text-xs font-semibold text-slate-500">
            {isPs
              ? 'اوسمهال په ګاو صندوق کې کومه پاتې غوښتنه نشته.'
              : isEn
              ? 'No pending multi-signature requests in the vault.'
              : 'در حال حاضر هیچ درخواستی در انتظار تأیید نیست.'}
          </div>
        ) : (
          <div className="space-y-4">
            {pendingApprovals.map((req) => {
              const approvedIds = Array.isArray(req.approved_by_ids) ? req.approved_by_ids : [];
              const totalKeys = activeAdmins.length || (req.required_admin_ids?.length || 1);
              const myApproved = approvedIds.includes(user?.id);
              const actionTitle = ACTION_LABELS[req.action_type]?.[lang] || ACTION_LABELS[req.action_type]?.ps || req.action_type;

              return (
                <div key={req.id} className="rounded-2xl border border-[#C8A24A]/50 bg-[#FAF8F2] p-4 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-extrabold text-[#E5C158]">
                          {actionTitle}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#0B3A70]">
                          {req.target_label || req.target_id}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700">
                        <span className="text-slate-500">{isPs ? 'پیل کوونکی: ' : isEn ? 'Initiated by: ' : 'آغازکننده: '}</span>
                        <span className="font-bold">{req.initiated_by_name || req.initiated_by_email}</span>
                        {' • '}
                        <span className="text-slate-500">{new Date(req.created_at).toLocaleString()}</span>
                      </div>
                      <div className="rounded-lg bg-white px-3 py-1.5 text-xs text-slate-800 border border-slate-200">
                        <span className="font-bold">{isPs ? 'دلیل: ' : isEn ? 'Reason: ' : 'دلیل: '}</span>
                        {req.reason}
                      </div>
                    </div>

                    {/* Progress Counter */}
                    <div className="rounded-xl border border-[#C8A24A] bg-white px-4 py-2 text-center">
                      <div className="text-[10px] font-bold text-slate-500">
                        {isPs ? 'راټول شوي کلیدونه' : isEn ? 'Keys Collected' : 'کلیدهای جمع‌شده'}
                      </div>
                      <div className="font-mono text-lg font-extrabold text-[#0B3A70]">
                        {approvedIds.length} / {totalKeys}
                      </div>
                    </div>
                  </div>

                  {/* Per-Admin Key Status */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeAdmins.map((adm) => {
                      const signed = approvedIds.includes(adm.id);
                      return (
                        <span
                          key={adm.id}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            signed
                              ? 'border border-emerald-300 bg-emerald-100 text-emerald-900'
                              : 'border border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          {signed ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                          <span>{adm.full_name || adm.email}</span>
                          <span>
                            {signed
                              ? isPs
                                ? '(تایید)'
                                : isEn
                                ? '(Signed)'
                                : '(تأیید)'
                              : isPs
                              ? '(انتظار)'
                              : isEn
                              ? '(Pending)'
                              : '(انتظار)'}
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  {/* Approval Controls */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <input
                      type="text"
                      disabled={isLockedForAdmins}
                      value={noteById[req.id] || ''}
                      onChange={(e) => setNoteById((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder={isPs ? 'د تایید یا رد ملاحظات...' : isEn ? 'Approval/rejection note...' : 'ملاحظات تأیید یا رد...'}
                      className="input-box flex-1 min-w-[200px] py-1.5 text-xs"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      {!myApproved && !isSuperAdmin && (
                        <button
                          type="button"
                          disabled={submitting || isLockedForAdmins}
                          onClick={() => handleApproveVaultAction(req.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <KeyRound size={14} />
                          <span>{isPs ? 'تایید (کلید ورکول)' : isEn ? 'Approve (Sign Key)' : 'تأیید (امضای کلید)'}</span>
                        </button>
                      )}

                      {myApproved && !isSuperAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-extrabold text-emerald-800">
                          <CheckCircle2 size={14} />
                          <span>{isPs ? 'ستاسو کلید ثبت شوی' : isEn ? 'You Signed' : 'کلید شما ثبت شده'}</span>
                        </span>
                      )}

                      {isSuperAdmin && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleApproveVaultAction(req.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-[#E5C158] hover:brightness-110"
                        >
                          <Zap size={14} />
                          <span>{isPs ? 'د سوپر ادمین مستقیم اجرا' : isEn ? 'Super Admin Direct Execute' : 'اجرای مستقیم سوپر ادمین'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={submitting || isLockedForAdmins}
                        onClick={() => handleRejectVaultAction(req.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        <XCircle size={14} />
                        <span>{isPs ? 'ردول' : isEn ? 'Reject' : 'رد'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Vault Audit History */}
      {historyApprovals.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-xs font-extrabold text-slate-700">
            {isPs ? 'د ګاو صندوق بشپړ شوي / رد شوي عملیات' : isEn ? 'Completed / Rejected Vault Log' : 'تاریخچه عملیات تکمیل / رد شده'}
          </h3>
          <div className="space-y-2 text-xs">
            {historyApprovals.slice(0, 15).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
              >
                <div>
                  <span className="font-extrabold text-[#0B3A70]">
                    {ACTION_LABELS[item.action_type]?.[lang] || item.action_type}
                  </span>
                  {' — '}
                  <span className="font-semibold text-slate-800">{item.target_label}</span>
                  <div className="text-[11px] text-slate-500">{item.execution_result || item.reason}</div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    item.status === 'executed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {item.status === 'executed'
                    ? isPs
                      ? 'عملي شوی'
                      : isEn
                      ? 'Executed'
                      : 'اجرا شده'
                    : isPs
                    ? 'رد شوی'
                    : isEn
                    ? 'Rejected'
                    : 'رد شده'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
