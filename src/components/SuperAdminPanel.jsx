import UserManagement from './UserManagement.jsx';
import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  UserCheck,
  UserX,
  CheckCircle2,
  XCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../supabaseClient.js';

export default function SuperAdminPanel({ lang = 'ps', onDocsChanged }) {
  const isRtl = lang === 'ps' || lang === 'dr';
  const [profiles, setProfiles] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    const { data: profData } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (profData) setProfiles(profData);

    const { data: appData } = await supabase
      .from('super_admin_approvals')
      .select('*')
      .order('created_at', { ascending: false });
    if (appData) setApprovals(appData);

    const { data: logData } = await supabase
      .from('security_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(25);
    if (logData) setAuditLogs(logData);

    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleRoleChange = async (prof, nextRole) => {
    if (prof.is_protected) return;
    await supabase.from('profiles').update({ role: nextRole }).eq('id', prof.id);
    await supabase.from('security_audit_logs').insert([
      {
        actor_email: 'Super Admin',
        action: 'CHANGE_ROLE',
        target_table: 'profiles',
        target_id: prof.email,
        details: `Role changed to ${nextRole}`,
        user_agent: navigator.userAgent,
      },
    ]);
    fetchAll();
  };

  const handleToggleActive = async (prof) => {
    if (prof.is_protected) return;
    const nextState = prof.is_active === false;
    await supabase.from('profiles').update({ is_active: nextState }).eq('id', prof.id);
    await supabase.from('security_audit_logs').insert([
      {
        actor_email: 'Super Admin',
        action: nextState ? 'ACTIVATE_USER' : 'BLOCK_USER',
        target_table: 'profiles',
        target_id: prof.email,
        details: `Account status set to ${nextState ? 'Active' : 'Blocked'}`,
        user_agent: navigator.userAgent,
      },
    ]);
    fetchAll();
  };

  const handleApprovalDecision = async (reqItem, decision) => {
    await supabase
      .from('super_admin_approvals')
      .update({ status: decision, reviewed_at: new Date().toISOString() })
      .eq('id', reqItem.id);

    if (decision === 'approved' && reqItem.target_doc_id) {
      if (reqItem.action_type === 'delete') {
        await supabase.from('documents').delete().eq('id', reqItem.target_doc_id);
      } else if (reqItem.action_type === 'cancel') {
        await supabase
          .from('documents')
          .update({ status: 'suspended', execution_status: 'suspended' })
          .eq('id', reqItem.target_doc_id);
      }
      if (onDocsChanged) onDocsChanged();
    }

    await supabase.from('security_audit_logs').insert([
      {
        actor_email: 'Super Admin',
        action: `APPROVAL_${decision.toUpperCase()}`,
        target_table: 'documents',
        target_id: reqItem.target_letter_number || String(reqItem.target_doc_id),
        details: `Action ${reqItem.action_type} was ${decision}`,
        user_agent: navigator.userAgent,
      },
    ]);
    fetchAll();
  };
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#C8A24A] bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] p-4 text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C8A24A]/20 text-[#E5C158]">
            <ShieldAlert size={24} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#FAF6EE]">
              {lang === 'ps'
                ? 'د سوپر ادمین ځانګړی امنیتي او کنټرول پینل (احسان الله الکوزی)'
                : lang === 'dr'
                ? 'پنل ویژه امنیتی و کنترول سوپر ادمین (احسان الله الکوزی)'
                : 'Super Admin Security & Control Panel (Ehsanullah Alokozai)'}
            </h2>
            <p className="text-xs text-slate-300">
              {lang === 'ps'
                ? 'Zero-Trust امنیت فعال دی: هیڅ ادمین یا کارکوونکی ستاسو له تایید پرته سند نشي حذفولی.'
                : lang === 'dr'
                ? 'امنیت Zero-Trust فعال است: هیچ ادمین یا کاربری بدون تایید شما نمی‌تواند سندی را حذف کند.'
                : 'Zero-Trust Security Active: No admin or user can delete records without your approval.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchAll}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8A24A] bg-white/10 px-3.5 py-2 text-xs font-bold text-[#FAF6EE] hover:bg-white/20"
        >
          <RefreshCw size={14} />
          <span>{lang === 'ps' ? 'تازه کول' : lang === 'dr' ? 'بروزرسانی' : 'Refresh'}</span>
        </button>
      </div>
<UserManagement lang={lang} onUserCreated={fetchAll} />

      <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
          {lang === 'ps'
            ? 'د ادمینانو غوښتنې چې ستاسو تایید ته انتظار باسي'
            : lang === 'dr'
            ? 'درخواست‌های ادمین‌ها که منتظر تایید شما هستند'
            : 'Admin Requests Awaiting Super Admin Approval'}
        </h3>

        {approvals.filter((a) => a.status === 'pending').length === 0 ? (
          <p className="text-xs text-slate-500">
            {lang === 'ps'
              ? 'اوسمهال کومه معطله غوښتنه نشته.'
              : lang === 'dr'
              ? 'در حال حاضر هیچ درخواست منتظر تایید وجود ندارد.'
              : 'No pending approval requests at the moment.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {approvals
              .filter((a) => a.status === 'pending')
              .map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A]">
                      {req.requested_by_name || req.requested_by_email} —{' '}
                      <span className="text-red-700">{req.action_type?.toUpperCase()}</span> (
                      {req.target_letter_number})
                    </p>
                    {req.reason && <p className="mt-1 text-slate-700">{req.reason}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprovalDecision(req, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 size={14} />
                      <span>{lang === 'ps' ? 'تایید' : lang === 'dr' ? 'تایید' : 'Approve'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprovalDecision(req, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 font-bold text-white hover:bg-red-800"
                    >
                      <XCircle size={14} />
                      <span>{lang === 'ps' ? 'ردول' : lang === 'dr' ? 'رد' : 'Reject'}</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-extrabold text-[#0F172A]">
          {lang === 'ps'
            ? 'د کارکوونکو او ادمینانو د صلاحیتونو کنټرول'
            : lang === 'dr'
            ? 'کنترول صلاحیت‌های کاربران و ادمین‌ها'
            : 'Users & Admins Access Control'}
        </h3>

        {loading ? (
          <p className="text-xs text-slate-500">...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-[#C8A24A]/30 bg-[#FAF6EE] font-bold text-[#0F172A]">
                  <th className="px-3 py-3 text-start">{lang === 'ps' ? 'نوم' : lang === 'dr' ? 'نام' : 'Name'}</th>
                  <th className="px-3 py-3 text-start">Email</th>
                  <th className="px-3 py-3 text-start">{lang === 'ps' ? 'صلاحیت' : lang === 'dr' ? 'صلاحیت' : 'Role'}</th>
                  <th className="px-3 py-3 text-start">{lang === 'ps' ? 'حالت' : lang === 'dr' ? 'وضعیت' : 'Status'}</th>
                  <th className="px-3 py-3 text-start">{lang === 'ps' ? 'کنټرول' : lang === 'dr' ? 'کنترول' : 'Control'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((prof) => (
                  <tr key={prof.id} className="hover:bg-[#FAF8F2]">
                    <td className="px-3 py-3 font-bold text-[#0F172A]">
                      {prof.full_name || prof.full_name_en || '—'}
                    </td>
                    <td dir="ltr" className="px-3 py-3 text-start font-mono text-slate-600">
                      {prof.email}
                    </td>
                    <td className="px-3 py-3">
                      {prof.is_protected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0F172A] px-2.5 py-1 font-bold text-[#E5C158]">
                          <Lock size={11} />
                          Super Admin
                        </span>
                      ) : (
                        <select
                          value={prof.role || 'user'}
                          onChange={(e) => handleRoleChange(prof, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold text-[#0F172A]"
                        >
                          <option value="user">User (کارکوونکی)</option>
                          <option value="admin">Admin (مدیر ریاست)</option>
                        </select>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {prof.is_active !== false ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                          {lang === 'ps' ? 'فعال' : lang === 'dr' ? 'فعال' : 'Active'}
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-800">
                          {lang === 'ps' ? 'بند شوی' : lang === 'dr' ? 'مسدود' : 'Blocked'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {prof.is_protected ? (
                        <span className="text-[11px] font-semibold text-slate-400">Protected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(prof)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold text-white ${
                            prof.is_active !== false
                              ? 'bg-red-700 hover:bg-red-800'
                              : 'bg-emerald-700 hover:bg-emerald-800'
                          }`}
                        >
                          {prof.is_active !== false ? (
                            <>
                              <UserX size={13} />
                              <span>{lang === 'ps' ? 'بندول' : lang === 'dr' ? 'مسدود' : 'Block'}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck size={13} />
                              <span>{lang === 'ps' ? 'فعالول' : lang === 'dr' ? 'فعال‌سازی' : 'Activate'}</span>
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#C8A24A]/50 bg-white p-5 shadow-sm">
        <h3 className="mb-3 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
          <ShieldCheck size={16} className="text-emerald-700" />
          <span>
            {lang === 'ps'
              ? 'د سایبري امنیت او فعالیتونو نه پاکېدونکی ریکارډ (Immutable Audit Log)'
              : lang === 'dr'
              ? 'ثبت غیرقابل حذف فعالیت‌ها و امنیت سایبری (Immutable Audit Log)'
              : 'Immutable Cybersecurity & Activity Audit Log'}
          </span>
        </h3>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">
            {lang === 'ps'
              ? 'د امنیتي څارنې سیسټم فعال دی؛ هر نوی فعالیت دلته ثبتېږي.'
              : lang === 'dr'
              ? 'سیستم نظارت امنیتی فعال است؛ هر فعالیت جدید اینجا ثبت می‌شود.'
              : 'Security monitoring is active; every new action is logged here.'}
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAF8F2] p-2.5"
              >
                <div>
                  <span className="font-bold text-[#0F172A]">{log.action}</span> —{' '}
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <span dir="ltr" className="font-mono text-[11px] text-slate-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
