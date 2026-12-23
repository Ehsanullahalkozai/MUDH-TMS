import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  UserPlus,
  Trash2,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Eye,
  Mail,
  Lock,
  Unlock,
  Edit3,
  Power,
  X,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Cpu,
  Fingerprint,
  FileCheck2,
  Users,
  Ban,
  Check,
  GitBranch,
} from 'lucide-react';
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import AdminOrgManagementPanel from './AdminOrgManagementPanel.jsx';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';
import { setLocalLockCache } from '../utils/appLockCrypto.js';
import { insertSealedAuditLog, verifyAuditRecordSeal } from '../utils/zeroTrustSecurity.js';
import { DEFAULT_AVATAR_URL } from '../utils/ministryHierarchy.js';

export default function SuperAdminPanel({
  lang = 'ps',
  user = null,
  profile = null,
  adminsActionsEnabled = true,
  onSecuritySettingsChanged,
  onDocsChanged,
  onImpersonateUser,
  onBreachCountChanged,
}) {
  const isSuperAdmin = profile?.role === 'super_admin';
  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const tr = (ps, dr, en) => (isPs ? ps : isEn ? en : dr);

  const [activeSection, setActiveSection] = useState(() => {
    try {
      const hash = window.location.hash || '';
      if (hash.startsWith('#/super-admin/')) {
        const sec = decodeURIComponent(hash.slice('#/super-admin/'.length));
        if (['users', 'units', 'breaches', 'devices', 'audit'].includes(sec)) return sec;
      }
      const saved = localStorage.getItem('mudh_super_admin_section');
      if (saved && ['users', 'units', 'breaches', 'devices', 'audit'].includes(saved)) return saved;
    } catch {}
    return 'users';
  }); // 'users' | 'units' | 'breaches' | 'devices' | 'audit'

  useEffect(() => {
    try {
      localStorage.setItem('mudh_super_admin_section', activeSection);
      const nextHash = `#/super-admin/${encodeURIComponent(activeSection)}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    } catch {}
  }, [activeSection]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Zero-Trust Security states
  const [breaches, setBreaches] = useState([]);
  const [devices, setDevices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditVerificationMap, setAuditVerificationMap] = useState({});
  const [loadingSecurityData, setLoadingSecurityData] = useState(false);
  const [zeroTrustMigrationMissing, setZeroTrustMigrationMissing] = useState(false);

  // Create form state
  const [fullName, setFullName] = useState('');
  const [lastName, setLastName] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sectorId, setSectorId] = useState(MUDH_ORGANOGRAM[0]?.id || '');
  const [department, setDepartment] = useState(MUDH_ORGANOGRAM[0]?.units[0]?.ps || '');
  const [email, setEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('12345678');
  const [role, setRole] = useState('user');

  // Edit modal state
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    last_name: '',
    phone_number: '',
    position_title: '',
    sector: '',
    department: '',
    role: 'user',
    is_active: true,
  });

  // Delete & App Lock Reset confirmation modal states
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetLockTarget, setResetLockTarget] = useState(null);

  const selectedSector = MUDH_ORGANOGRAM.find((s) => s.id === sectorId) || MUDH_ORGANOGRAM[0];

  const handleSectorChange = (newId) => {
    setSectorId(newId);
    const sec = MUDH_ORGANOGRAM.find((s) => s.id === newId);
    if (sec?.units?.length) setDepartment(sec.units[0][lang] || sec.units[0].ps);
  };

  const fetchUsers = async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else if (data) {
      setUsers(data);
    }
    setLoading(false);
  };

  const fetchZeroTrustData = async () => {
    if (!isSuperAdmin) return;
    setLoadingSecurityData(true);
    try {
      const [breachRes, deviceRes, auditRes] = await Promise.all([
        supabase
          .from('security_breach_alerts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('trusted_devices')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('security_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      const tableMissing =
        (breachRes.error && /relation|does not exist|schema cache/i.test(breachRes.error.message || '')) ||
        (deviceRes.error && /relation|does not exist|schema cache/i.test(deviceRes.error.message || ''));

      setZeroTrustMigrationMissing(Boolean(tableMissing));

      if (!breachRes.error && breachRes.data) {
        setBreaches(breachRes.data);
        const unresolved = breachRes.data.filter((b) => !b.is_resolved).length;
        if (onBreachCountChanged) onBreachCountChanged(unresolved);
      }
      if (!deviceRes.error && deviceRes.data) {
        setDevices(deviceRes.data);
      }
      if (!auditRes.error && auditRes.data) {
        setAuditLogs(auditRes.data);
        const results = await Promise.all(
          auditRes.data.map(async (row) => {
            const res = await verifyAuditRecordSeal(row);
            return [row.id, res.status];
          })
        );
        const map = {};
        results.forEach(([id, status]) => {
          map[id] = status;
        });
        setAuditVerificationMap(map);
      }
    } catch {
      // Graceful fallback
    }
    setLoadingSecurityData(false);
  };

  const refreshAll = async () => {
    await Promise.all([fetchUsers(), fetchZeroTrustData()]);
  };

  useEffect(() => {
    if (isSuperAdmin) {
      refreshAll();
    }
  }, [isSuperAdmin]);

  const unresolvedBreaches = useMemo(
    () => breaches.filter((b) => !b.is_resolved),
    [breaches]
  );

  const pendingDevicesCount = useMemo(
    () => devices.filter((d) => !d.is_approved && !d.is_revoked).length,
    [devices]
  );

  const auditStats = useMemo(() => {
    let verified = 0;
    let tampered = 0;
    let unsealed = 0;
    auditLogs.forEach((row) => {
      const st = auditVerificationMap[row.id];
      if (st === 'verified') verified++;
      else if (st === 'tampered') tampered++;
      else unsealed++;
    });
    return { total: auditLogs.length, verified, tampered, unsealed };
  }, [auditLogs, auditVerificationMap]);

  const handleToggleMasterSecurity = async () => {
    setTogglingLock(true);
    setMsg({ type: '', text: '' });
    const nextValue = !adminsActionsEnabled;

    const { error } = await supabase
      .from('system_security_settings')
      .upsert(
        {
          id: 1,
          admins_actions_enabled: nextValue,
          updated_by: profile?.id || null,
          updated_by_email: profile?.email || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      await insertSealedAuditLog({
        actorId: profile?.id || null,
        actorEmail: profile?.email || 'super_admin',
        action: nextValue ? 'MASTER_SWITCH_UNLOCKED' : 'MASTER_SWITCH_LOCKED',
        targetTable: 'system_security_settings',
        targetId: '1',
        details: nextValue
          ? 'Super Admin enabled admin sensitive actions'
          : 'Super Admin locked all admin sensitive actions',
      });
      if (onSecuritySettingsChanged) await onSecuritySettingsChanged(nextValue);
      setMsg({
        type: 'success',
        text: nextValue
          ? tr(
              'د اډمینانو حساس عملیات فعال شول.',
              'عملیات حساس ادمین‌ها فعال شد.',
              'Admin sensitive actions unlocked.'
            )
          : tr(
              'کلیدي قفل بند شو! اډمینان اوس هیڅ حساس کار نشي کولی.',
              'قفل کلیدی بسته شد! ادمین‌ها اکنون هیچ اقدام حساسی انجام داده نمی‌توانند.',
              'Master Security Lock engaged! Admins are blocked from sensitive actions.'
            ),
      });
      await fetchZeroTrustData();
    }
    setTogglingLock(false);
  };

  const handleResolveBreach = async (alertRow) => {
    setSubmitting(true);
    const { error } = await supabase
      .from('security_breach_alerts')
      .update({
        is_resolved: true,
        resolved_by: profile?.id || null,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', alertRow.id);

    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      await insertSealedAuditLog({
        actorId: profile?.id || null,
        actorEmail: profile?.email || 'super_admin',
        action: 'BREACH_ALERT_RESOLVED',
        targetTable: 'security_breach_alerts',
        targetId: alertRow.id,
        details: `Resolved ${alertRow.breach_type} alert for ${alertRow.target_email || 'unknown'} (IP: ${alertRow.client_ip || 'unknown'})`,
      });
      await fetchZeroTrustData();
    }
    setSubmitting(false);
  };

  const handleDecideDevice = async (deviceRow, decision) => {
    setSubmitting(true);
    setMsg({ type: '', text: '' });
    const { error } = await supabase.rpc('super_admin_decide_device', {
      p_device_id: deviceRow.id,
      p_decision: decision,
    });

    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      setMsg({
        type: 'success',
        text:
          decision === 'approve'
            ? tr(
                `د (${deviceRow.user_email}) وسیله تایید او ثبت شوه.`,
                `دستگاه (${deviceRow.user_email}) تأیید و ثبت شد.`,
                `Device approved for (${deviceRow.user_email}).`
              )
            : tr(
                `د (${deviceRow.user_email}) وسیله مسدود او لغوه شوه.`,
                `دستگاه (${deviceRow.user_email}) مسدود و لغو شد.`,
                `Device revoked for (${deviceRow.user_email}).`
              ),
      });
      await fetchZeroTrustData();
    }
    setSubmitting(false);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg({ type: '', text: '' });

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phoneNumber.trim() || null;
      const sectorName = selectedSector ? selectedSector[lang] || selectedSector.ps : '';

      const isolatedClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data, error } = await isolatedClient.auth.signUp({
        email: cleanEmail,
        password: tempPassword,
        options: {
          data: {
            full_name: fullName.trim(),
            last_name: lastName.trim(),
            position_title: positionTitle.trim(),
            phone_number: cleanPhone,
            sector: sectorName,
            department,
            role,
            avatar_url: DEFAULT_AVATAR_URL,
          },
        },
      });

      if (error) throw error;

      if (data?.user?.id) {
        const baseUserPayload = {
          id: data.user.id,
          email: cleanEmail,
          first_name: fullName.trim(),
          full_name: fullName.trim(),
          last_name: lastName.trim(),
          position_title: positionTitle.trim() || null,
          job_title: positionTitle.trim() || null,
          phone_number: cleanPhone,
          sector: sectorName,
          deputy_ministry: sectorName,
          department,
          directorate: department,
          role,
          is_active: true,
        };
        const { error: upsertErr } = await supabase
          .from('profiles')
          .upsert({ ...baseUserPayload, avatar_url: DEFAULT_AVATAR_URL });
        if (upsertErr && /avatar_url|column/i.test(upsertErr.message || '')) {
          await supabase.from('profiles').upsert(baseUserPayload);
        } else if (upsertErr) {
          throw upsertErr;
        }

        await insertSealedAuditLog({
          actorId: profile?.id || null,
          actorEmail: profile?.email || 'super_admin',
          action: 'SUPER_ADMIN_CREATE_USER',
          targetTable: 'profiles',
          targetId: cleanEmail,
          details: `Created ${role} (${cleanEmail}) with phone_number=${cleanPhone || 'N/A'}`,
        });
      }

      setMsg({
        type: 'success',
        text: tr(
          `حساب جوړ شو! موقتي پاسورډ: ${tempPassword}`,
          `حساب ساخته شد! رمز موقت: ${tempPassword}`,
          `Account created! Temporary password: ${tempPassword}`
        ),
      });
      setFullName('');
      setLastName('');
      setPositionTitle('');
      setPhoneNumber('');
      setEmail('');
      await refreshAll();
      if (onDocsChanged) onDocsChanged();
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Error creating user' });
    }
    setSubmitting(false);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditForm({
      full_name: u.full_name || '',
      last_name: u.last_name || '',
      phone_number: u.phone_number || u.phone || '',
      position_title: u.position_title || u.job_title || '',
      sector: u.sector || u.deputy_ministry || '',
      department: u.department || u.directorate || '',
      role: u.role || 'user',
      is_active: u.is_active !== false,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    setMsg({ type: '', text: '' });

    const cleanPhone = editForm.phone_number.trim() || null;
    const isTargetSelfSuper = editingUser.id === profile?.id && editingUser.role === 'super_admin';

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: editForm.full_name.trim(),
        first_name: editForm.full_name.trim(),
        last_name: editForm.last_name.trim(),
        phone_number: cleanPhone,
        position_title: editForm.position_title.trim() || null,
        job_title: editForm.position_title.trim() || null,
        sector: editForm.sector.trim() || null,
        deputy_ministry: editForm.sector.trim() || null,
        department: editForm.department.trim() || null,
        directorate: editForm.department.trim() || null,
        role: isTargetSelfSuper ? 'super_admin' : editForm.role,
        is_active: isTargetSelfSuper ? true : editForm.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq('id', editingUser.id);

    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      await insertSealedAuditLog({
        actorId: profile?.id || null,
        actorEmail: profile?.email || 'super_admin',
        action: 'SUPER_ADMIN_UPDATE_USER',
        targetTable: 'profiles',
        targetId: editingUser.email || editingUser.id,
        details: `Updated user role=${editForm.role}, active=${editForm.is_active}, phone_number=${cleanPhone || 'N/A'}`,
      });
      setMsg({
        type: 'success',
        text: tr(
          'د کارکوونکي معلومات په بریالیتوب سره تعدیل شول.',
          'مشخصات کاربر با موفقیت ویرایش شد.',
          'User profile updated successfully.'
        ),
      });
      setEditingUser(null);
      await refreshAll();
    }
    setSubmitting(false);
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.role === 'super_admin' || deleteTarget.id === profile?.id) {
      setDeleteTarget(null);
      return;
    }

    setSubmitting(true);
    setMsg({ type: '', text: '' });

    const { error: rpcErr } = await supabase.rpc('admin_delete_user', {
      target_user_id: deleteTarget.id,
    });
    if (rpcErr) {
      const { error: delErr } = await supabase.from('profiles').delete().eq('id', deleteTarget.id);
      if (delErr) {
        setMsg({ type: 'error', text: delErr.message });
        setSubmitting(false);
        setDeleteTarget(null);
        return;
      }
    }

    await insertSealedAuditLog({
      actorId: profile?.id || null,
      actorEmail: profile?.email || 'super_admin',
      action: 'SUPER_ADMIN_DELETE_USER',
      targetTable: 'profiles',
      targetId: deleteTarget.email || deleteTarget.id,
      details: `Deleted account ${deleteTarget.email}`,
    });

    setUsers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setMsg({
      type: 'success',
      text: tr(
        `حساب (${deleteTarget.email}) حذف شو.`,
        `حساب (${deleteTarget.email}) حذف شد.`,
        `Account (${deleteTarget.email}) deleted.`
      ),
    });
    setDeleteTarget(null);
    await fetchZeroTrustData();
    setSubmitting(false);
  };

  const handleConfirmResetAppLock = async () => {
    if (!resetLockTarget) return;
    setSubmitting(true);
    setMsg({ type: '', text: '' });

    const { error: rpcErr } = await supabase.rpc('super_admin_reset_app_lock', {
      target_user_id: resetLockTarget.id,
    });

    if (rpcErr) {
      const { error: updErr } = await supabase
        .from('profiles')
        .update({
          app_lock_enabled: false,
          app_lock_method: 'pin',
          app_lock_pin_hash: null,
          app_lock_pattern_hash: null,
          app_lock_biometric_enabled: false,
          app_lock_webauthn_id: null,
          app_lock_webauthn_pub: null,
          app_lock_face_enabled: false,
          app_lock_face_descriptor: null,
          app_lock_updated_at: new Date().toISOString(),
        })
        .eq('id', resetLockTarget.id);

      if (updErr) {
        setMsg({ type: 'error', text: updErr.message });
        setSubmitting(false);
        setResetLockTarget(null);
        return;
      }
    }

    await insertSealedAuditLog({
      actorId: profile?.id || null,
      actorEmail: profile?.email || 'super_admin',
      action: 'SUPER_ADMIN_RESET_APP_LOCK',
      targetTable: 'profiles',
      targetId: resetLockTarget.email || resetLockTarget.id,
      details: `Reset App Lock for ${resetLockTarget.email}`,
    });

    setLocalLockCache(resetLockTarget.id, null);
    setUsers((prev) =>
      prev.map((item) =>
        item.id === resetLockTarget.id
          ? {
              ...item,
              app_lock_enabled: false,
              app_lock_pin_hash: null,
              app_lock_pattern_hash: null,
              app_lock_biometric_enabled: false,
              app_lock_webauthn_id: null,
              app_lock_face_enabled: false,
              app_lock_face_descriptor: null,
            }
          : item
      )
    );
    setMsg({
      type: 'success',
      text: tr(
        `د (${resetLockTarget.full_name || resetLockTarget.email}) هېر شوی قفل خلاص او ریسټ شو!`,
        `قفل فراموش‌شده (${resetLockTarget.full_name || resetLockTarget.email}) باز و ریست شد!`,
        `App Lock reset for (${resetLockTarget.full_name || resetLockTarget.email})!`
      ),
    });
    setResetLockTarget(null);
    await fetchZeroTrustData();
    setSubmitting(false);
  };

  // Strict DB-role guard: NEVER render for non-super_admin
  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">
      {/* Super Admin Zero-Trust Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#082C56] via-[#0B3A70] to-[#0F172A] p-5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5C158] text-[#082C56]">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 className="text-base font-extrabold">
              {tr(
                'د سوپر ادمین ۱۰۰٪ واک او Zero-Trust امنیتي قوماندې مرکز',
                'پنل صلاحیت ۱۰۰٪ و مرکز فرماندهی امنیتی Zero-Trust سوپر ادمین',
                'Super Admin 100% Authority & Zero-Trust Security Command'
              )}
            </h2>
            <p className="text-xs text-sky-200">
              {tr(
                'د وسیلو کریپټوګرافیک هویت، د غلا/هیک خبرتیاوې، SHA-512 مهر شوي لاګونه او بشپړ بشري کنټرول.',
                'هویت کریپتوگرافیک دستگاه‌ها، هشدارهای نفوذ، لاگ‌های مهرشده SHA-512 و کنترول کامل کاربران.',
                'Hardware-Bound Device DNA, Intruder Breach Alerts, SHA-512 Sealed Audit Logs & Full User Control.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={refreshAll}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25"
        >
          <RefreshCw size={14} className={loading || loadingSecurityData ? 'animate-spin' : ''} />
          <span>{tr('تازه کول', 'تازه‌سازی', 'Refresh')}</span>
        </button>
      </div>

      {/* Prominent Red Security Breach Alert Banner */}
      {unresolvedBreaches.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-red-600 bg-gradient-to-r from-red-700 via-red-600 to-rose-700 p-4 text-white shadow-lg">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <ShieldAlert size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold">
                  {tr(
                    `امنیتي خطر خبرتیا! (${unresolvedBreaches.length} فعاله پېښې)`,
                    `هشدار خطر امنیتی! (${unresolvedBreaches.length} رویداد فعال)`,
                    `Security Breach Alert! (${unresolvedBreaches.length} Active Incidents)`
                  )}
                </h3>
              </div>
              <p className="mt-1 text-xs text-red-100">
                {tr(
                  'د سیستم د پاسورډ یا قفل ماتولو غیرمجاز هڅه یا له نامعلومې وسیلې څخه د ننوتلو هڅه ثبت شوې ده.',
                  'تلاش غیرمجاز برای شکستن رمز یا قفل و یا ورود از دستگاه ناشناس در سیستم ثبت شده است.',
                  'Unauthorized unlock attempts or untrusted privileged device logins have been intercepted and logged.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('breaches')}
            className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-red-700 shadow hover:bg-red-50"
          >
            {tr('خبرتیاوې کتل', 'مشاهده هشدارها', 'Inspect Alerts')}
          </button>
        </div>
      )}

      {/* Migration Notice if 005 SQL has not yet been executed */}
      {zeroTrustMigrationMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400 bg-amber-50 p-4 text-xs font-bold text-amber-950">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <div>
            {tr(
              'د Zero-Trust امنیتي جدولونو (Device DNA، امنیتي خطر خبرتیا او SHA-512 لاګ مهر) د بشپړ فعالولو لپاره د supabase/migrations/005_zero_trust_security.sql فایل په خپل Supabase SQL Editor کې اجرا کړئ.',
              'برای فعال‌سازی کامل جدول‌های امنیتی Zero-Trust (Device DNA، هشدار نفوذ و مهر SHA-512)، فایل supabase/migrations/005_zero_trust_security.sql را در Supabase SQL Editor اجرا کنید.',
              'Run supabase/migrations/005_zero_trust_security.sql in your Supabase SQL Editor to activate Device DNA, Breach Alerts, and SHA-512 Audit Seals.'
            )}
          </div>
        </div>
      )}

      {/* Zero-Trust Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveSection('users')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSection === 'users'
              ? 'bg-[#082C56] text-white shadow'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Users size={15} />
          <span>{tr('کارکوونکي او کلیدي قفل', 'کارمندان و قفل کلیدی', 'Users & Master Lock')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('units')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSection === 'units'
              ? 'bg-[#082C56] text-white shadow'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <GitBranch size={15} />
          <span>{tr('د اداري جوړښت او کارمندانو مدیریت', 'مدیریت ساختار اداری و کارمندان', 'Org Structure & Staff Management')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('breaches')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSection === 'breaches'
              ? 'bg-red-700 text-white shadow'
              : unresolvedBreaches.length > 0
              ? 'bg-red-50 text-red-700 hover:bg-red-100'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ShieldAlert size={15} />
          <span>{tr('امنیتي خطر خبرتیاوې', 'هشدارهای خطر امنیتی', 'Security Breach Alerts')}</span>
          {unresolvedBreaches.length > 0 && (
            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-red-700">
              {unresolvedBreaches.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('devices')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSection === 'devices'
              ? 'bg-[#082C56] text-white shadow'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Cpu size={15} />
          <span>{tr('د وسیلو کریپټوګرافیک هویت (Device DNA)', 'هویت دستگاه‌ها (Device DNA)', 'Device DNA Registry')}</span>
          {pendingDevicesCount > 0 && (
            <span className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              {pendingDevicesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('audit')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            activeSection === 'audit'
              ? 'bg-[#082C56] text-white shadow'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FileCheck2 size={15} />
          <span>{tr('SHA-512 ډیجیټلي مهر لاګونه', 'لاگ‌های مهرشده SHA-512', 'SHA-512 Audit Seals')}</span>
          {auditStats.tampered > 0 && (
            <span className="rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              !{auditStats.tampered}
            </span>
          )}
        </button>
      </div>

      {msg.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-extrabold ${
            msg.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-700'
              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
          }`}
        >
          {msg.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{msg.text}</span>
        </div>
      )}

      {activeSection === 'units' && <AdminOrgManagementPanel lang={lang} profile={profile} user={user} />}

      {/* ==================== SECTION 1: USERS & MASTER SWITCH ==================== */}
      {activeSection === 'users' && (
        <>
          {/* Master Security Switch */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 p-5 shadow-sm transition ${
              adminsActionsEnabled
                ? 'border-emerald-400 bg-gradient-to-r from-emerald-50 to-white'
                : 'border-red-500 bg-gradient-to-r from-red-50 to-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow ${
                  adminsActionsEnabled ? 'bg-emerald-600' : 'bg-red-600'
                }`}
              >
                {adminsActionsEnabled ? <Unlock size={24} /> : <Lock size={24} />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#0F172A]">
                    {tr(
                      'کلیدي امنیتي قفل (Master Security Switch)',
                      'قفل امنیتی کلیدی (Master Security Switch)',
                      'Master Security Switch (Admins Lock)'
                    )}
                  </h3>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold ${
                      adminsActionsEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {adminsActionsEnabled
                      ? tr('فعال (اډمینان کار کولی شي)', 'فعال (ادمین‌ها مجاز اند)', 'ENABLED')
                      : tr('بند (ټول اډمینان قفل دي)', 'قفل (ادمین‌ها مسدود اند)', 'LOCKED (Admins Blocked)')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'که دا کلیدي قفل بند کړئ، هیڅ اډمین نشي کولی حساس عملیات پیل یا تایید کړي؛ یوازې سوپر اډمین ۱۰۰٪ مستقیم واک لري.',
                    'در صورت غیرفعال شدن این قفل، هیچ ادمینی نمی‌تواند اقدامات حساس را آغاز یا تأیید کند؛ تنها سوپر ادمین صلاحیت مستقیم دارد.',
                    'When disabled, regular admins cannot initiate or approve any sensitive actions. Super Admin retains 100% direct authority.'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={togglingLock}
              onClick={handleToggleMasterSecurity}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-white shadow-md transition ${
                adminsActionsEnabled ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Power size={16} />
              <span>
                {togglingLock
                  ? '...'
                  : adminsActionsEnabled
                  ? tr('د اډمینانو واک بندول (Lock)', 'قفل کردن صلاحیت ادمین‌ها', 'Lock Admin Actions')
                  : tr('د اډمینانو واک فعالول (Unlock)', 'فعال کردن صلاحیت ادمین‌ها', 'Unlock Admin Actions')}
              </span>
            </button>
          </div>

          {/* Create User / Admin Form */}
          <div className="rounded-2xl border border-[#C8A24A]/40 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 font-extrabold text-[#0B3A70]">
              <UserPlus size={18} />
              <span>
                {tr(
                  'د نوي کارکوونکي یا اډمین مستقیم ثبتول',
                  'ثبت مستقیم کارمند یا ادمین جدید',
                  'Directly Register New User or Admin'
                )}
              </span>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('نوم *', 'نام *', 'First Name *')}</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('تخلص *', 'تخلص *', 'Last Name *')}</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {tr('د موبایل شمېره (+93 او ۹ عدده)', 'شماره موبایل (+93 و ۹ رقم)', 'Mobile Number (+93 & 9 digits)')}
                  </label>
                  <InternationalPhoneInput value={phoneNumber} onChange={setPhoneNumber} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('دنده / بست', 'وظیفه / بست', 'Position / Title')}</label>
                  <input
                    type="text"
                    value={positionTitle}
                    onChange={(e) => setPositionTitle(e.target.value)}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {tr('معینیت / اړونده برخه', 'معینیت / بخش مربوطه', 'Sector / Deputy')}
                  </label>
                  <select
                    value={sectorId}
                    onChange={(e) => handleSectorChange(e.target.value)}
                    className="input-box w-full font-semibold"
                  >
                    {MUDH_ORGANOGRAM.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec[lang] || sec.ps}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('ریاست / آمریت', 'ریاست / آمریت', 'Directorate / Unit')}</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="input-box w-full font-bold"
                  >
                    {(selectedSector?.units || []).map((u, i) => (
                      <option key={i} value={u[lang] || u.ps}>
                        {u[lang] || u.ps}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('ایمیل *', 'ایمیل *', 'Email *')}</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@mudh.gov.af"
                      className="input-box w-full pl-9 pr-3 text-left"
                    />
                    <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('موقتي پاسورډ *', 'رمز موقت *', 'Initial Password *')}</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      minLength={6}
                      dir="ltr"
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      className="input-box w-full pl-9 pr-3 text-left font-mono font-bold"
                    />
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('د صلاحیت کچه', 'سطح صلاحیت', 'Role')}</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="input-box w-full font-bold">
                    <option value="user">{tr('عادي کارکوونکی (user)', 'کارمند عادی (user)', 'Regular User (user)')}</option>
                    <option value="officer">{tr('مسلکي کارکوونکی (officer)', 'کارشناس (officer)', 'Officer (officer)')}</option>
                    <option value="tracking_team">{tr('د تعقیب ټیم (tracking_team)', 'تیم تعقیب (tracking_team)', 'Tracking Team (tracking_team)')}</option>
                    <option value="director">{tr('رئیس / آمر (director)', 'رئیس / آمر (director)', 'Director (director)')}</option>
                    <option value="admin">{tr('اډمین — د ګاو صندوق شریک (admin)', 'ادمین — شریک گاوصندوق (admin)', 'Admin — Vault Keyholder (admin)')}</option>
                  </select>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-navy w-full py-3 text-sm font-extrabold">
                <UserPlus size={16} />
                <span>
                  {submitting
                    ? '...'
                    : tr('د کارکوونکي / اډمین حساب جوړول', 'ایجاد حساب کارمند / ادمین', 'Create User / Admin Account')}
                </span>
              </button>
            </form>
          </div>

          {/* Users & Admins Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-800">
                {tr(
                  `د کارکوونکو او اډمینانو بشپړ لیست (${users.length})`,
                  `لیست کامل کارمندان و ادمین‌ها (${users.length})`,
                  `All Users & Admins (${users.length})`
                )}
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                    <th className="px-3 py-3 text-start">{tr('نوم او دنده', 'نام و وظیفه', 'Name & Title')}</th>
                    <th className="px-3 py-3 text-start">{tr('ایمیل', 'ایمیل', 'Email')}</th>
                    <th className="px-3 py-3 text-start">{tr('موبایل شمېره', 'شماره موبایل', 'Mobile')}</th>
                    <th className="px-3 py-3 text-start">{tr('ریاست / معینیت', 'ریاست / معینیت', 'Directorate')}</th>
                    <th className="px-3 py-3 text-start">{tr('صلاحیت او حالت', 'صلاحیت و وضعیت', 'Role & Status')}</th>
                    <th className="px-3 py-3 text-start">{tr('د سوپر ادمین کنټرول', 'کنترول سوپر ادمین', 'Controls')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">...</td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">
                        {tr('تر اوسه کارکوونکی ثبت شوی نه دی.', 'هنوز کارمندی ثبت نشده است.', 'No users found.')}
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isRowSuper = u.role === 'super_admin';
                      const isSelf = u.id === profile?.id;
                      const displayPhone = u.phone_number || u.phone || '—';
                      const isActive = u.is_active !== false;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="px-3 py-3">
                            <div className="font-extrabold text-slate-900">
                              {u.full_name} {u.last_name}
                            </div>
                            <div className="text-[11px] text-slate-500">{u.position_title || u.job_title || '—'}</div>
                          </td>
                          <td dir="ltr" className="px-3 py-3 text-left font-mono text-[11px] font-semibold text-sky-900">
                            {u.email}
                          </td>
                          <td dir="ltr" className="px-3 py-3 text-left font-mono text-[11px] font-bold text-slate-700">
                            {displayPhone}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-bold text-slate-800">{u.department || u.directorate || '—'}</div>
                            <div className="text-[10px] text-slate-500">{u.sector || u.deputy_ministry || ''}</div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold ${
                                  isRowSuper
                                    ? 'bg-[#0F172A] text-[#E5C158]'
                                    : u.role === 'admin'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-slate-100 text-[#0B3A70]'
                                }`}
                              >
                                {isRowSuper ? 'SUPER ADMIN' : u.role || 'user'}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {isActive ? tr('فعال', 'فعال', 'Active') : tr('بند', 'غیرفعال', 'Inactive')}
                              </span>
                              {u.app_lock_enabled && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                  <Lock size={10} />
                                  <span>{u.app_lock_method || 'PIN'}</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-600"
                              >
                                <Edit3 size={12} />
                                <span>{tr('تعدیل', 'ویرایش', 'Edit')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetLockTarget(u)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                              >
                                <KeyRound size={12} />
                                <span>{tr('د قفل ریسټ', 'ریست قفل', 'Reset Lock')}</span>
                              </button>
                              {onImpersonateUser && !isRowSuper && (
                                <button
                                  type="button"
                                  onClick={() => onImpersonateUser(u)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#17569B]"
                                >
                                  <Eye size={12} />
                                  <span>{tr('لیدل', 'مشاهده', 'View')}</span>
                                </button>
                              )}
                              {!isRowSuper && !isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(u)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                                >
                                  <Trash2 size={12} />
                                  <span>{tr('حذف', 'حذف', 'Delete')}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ==================== SECTION 2: SECURITY BREACH ALERTS ==================== */}
      {activeSection === 'breaches' && (
        <div className="rounded-2xl border-2 border-red-300 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-red-100 pb-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-red-700">
              <ShieldAlert size={18} />
              <span>
                {tr(
                  `د امنیتي خطر خبرتیاوې او د هیک ضد راپور (${breaches.length})`,
                  `هشدارهای خطر امنیتی و گزارش ضد نفوذ (${breaches.length})`,
                  `Security Breach Alerts & Intruder Lockouts (${breaches.length})`
                )}
              </span>
            </div>
          </div>

          {breaches.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-6 text-center text-xs font-bold text-emerald-800">
              {tr(
                'تر اوسه هیڅ امنیتي سرغړونه یا مشکوکه هڅه ثبت شوې نه ده.',
                'تا اکنون هیچ تخطی امنیتی یا تلاش مشکوک ثبت نشده است.',
                'No security breaches or suspicious lockouts recorded.'
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-red-200 bg-red-50 font-extrabold text-red-900">
                    <th className="px-3 py-3 text-start">{tr('وخت', 'زمان', 'Timestamp')}</th>
                    <th className="px-3 py-3 text-start">{tr('په نښه شوی حساب', 'حساب هدف', 'Target Email')}</th>
                    <th className="px-3 py-3 text-start">{tr('د خطر ډول', 'نوع خطر', 'Breach Type')}</th>
                    <th className="px-3 py-3 text-start">{tr('IP او وسیله', 'IP و دستگاه', 'IP & Browser / DNA')}</th>
                    <th className="px-3 py-3 text-start">{tr('جزئیات', 'جزئیات', 'Details')}</th>
                    <th className="px-3 py-3 text-start">{tr('حالت / اقدام', 'وضعیت / اقدام', 'Status / Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {breaches.map((b) => (
                    <tr key={b.id} className={b.is_resolved ? 'bg-white' : 'bg-red-50/40'}>
                      <td dir="ltr" className="px-3 py-3 font-mono text-[11px] text-slate-600">
                        {new Date(b.created_at).toLocaleString()}
                      </td>
                      <td dir="ltr" className="px-3 py-3 font-mono text-[11px] font-bold text-[#0F172A]">
                        {b.target_email || 'unknown'}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-md bg-red-100 px-2 py-0.5 font-mono text-[10px] font-extrabold text-red-800">
                          {b.breach_type}
                        </span>
                        <div className="mt-1 text-[10px] text-slate-500">
                          {tr(
                            `${b.attempt_count || 3} غلطې هڅې • ${b.lockout_minutes || 15} دقیقې قفل`,
                            `${b.attempt_count || 3} تلاش نادرست • ${b.lockout_minutes || 15} دقیقه قفل`,
                            `${b.attempt_count || 3} failed attempts • ${b.lockout_minutes || 15}m lock`
                          )}
                        </div>
                      </td>
                      <td dir="ltr" className="px-3 py-3 text-left text-[11px]">
                        <div className="font-mono font-bold text-[#0B3A70]">IP: {b.client_ip || 'unknown'}</div>
                        <div className="max-w-[220px] truncate text-[10px] text-slate-500" title={b.browser_info || ''}>
                          {b.browser_info || '—'}
                        </div>
                        {b.device_dna_hash && (
                          <div className="font-mono text-[10px] text-slate-400">
                            DNA: {b.device_dna_hash.slice(0, 14)}…
                          </div>
                        )}
                      </td>
                      <td className="max-w-[240px] px-3 py-3 text-[11px] text-slate-700">{b.details || '—'}</td>
                      <td className="px-3 py-3">
                        {b.is_resolved ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                            <CheckCircle2 size={12} />
                            <span>{tr('حل شوی', 'بررسی شده', 'Resolved')}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleResolveBreach(b)}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-red-700"
                          >
                            <Check size={12} />
                            <span>{tr('تایید او حل کول', 'بستن هشدار', 'Resolve Alert')}</span>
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
      )}

      {/* ==================== SECTION 3: HARDWARE DEVICE DNA REGISTRY ==================== */}
      {activeSection === 'devices' && (
        <div className="rounded-2xl border border-[#C8A24A]/60 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
              <Fingerprint size={18} className="text-[#C8A24A]" />
              <span>
                {tr(
                  `د وسیلو ځانګړی کریپټوګرافیک هویت (${devices.length})`,
                  `ثبت هویت کریپتوگرافیک دستگاه‌ها (${devices.length})`,
                  `Hardware-Bound Device DNA Registry (${devices.length})`
                )}
              </span>
            </div>
          </div>

          {devices.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-xs font-semibold text-slate-500">
              {tr(
                'تر اوسه د اډمین یا سوپر ادمین کومه وسیله ثبت شوې نه ده.',
                'تا اکنون هیچ دستگاهی برای ادمین یا سوپر ادمین ثبت نشده است.',
                'No privileged devices registered yet.'
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                    <th className="px-3 py-3 text-start">{tr('حساب او رول', 'حساب و نقش', 'Account & Role')}</th>
                    <th className="px-3 py-3 text-start">{tr('د وسیلې نوم او سیسټم', 'نام و مشخصات دستگاه', 'Device & Platform')}</th>
                    <th className="px-3 py-3 text-start">{tr('SHA-512 Device DNA', 'SHA-512 Device DNA', 'SHA-512 Device DNA')}</th>
                    <th className="px-3 py-3 text-start">{tr('وروستۍ لیدنه', 'آخرین فعالیت', 'Last Seen')}</th>
                    <th className="px-3 py-3 text-start">{tr('حالت', 'وضعیت', 'Status')}</th>
                    <th className="px-3 py-3 text-start">{tr('د سوپر ادمین پریکړه', 'تصمیم سوپر ادمین', 'Decision')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {devices.map((d) => {
                    const isSelfPrimary =
                      d.user_id === profile?.id && d.is_approved && !d.is_revoked;
                    return (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3">
                          <div dir="ltr" className="font-mono text-[11px] font-bold text-[#0F172A]">
                            {d.user_email}
                          </div>
                          <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-[#0B3A70]">
                            {d.user_role}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-bold text-slate-800">{d.device_label || '—'}</div>
                          <div className="text-[10px] text-slate-500">{d.platform_info || '—'}</div>
                          {d.webauthn_key_id && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                              <KeyRound size={10} />
                              <span>WebAuthn Key</span>
                            </span>
                          )}
                        </td>
                        <td dir="ltr" className="px-3 py-3 font-mono text-[10px] text-slate-600">
                          {d.device_dna_hash ? `${d.device_dna_hash.slice(0, 24)}…` : '—'}
                        </td>
                        <td dir="ltr" className="px-3 py-3 font-mono text-[10px] text-slate-500">
                          {d.last_seen_at ? new Date(d.last_seen_at).toLocaleString() : '—'}
                        </td>
                        <td className="px-3 py-3">
                          {d.is_revoked ? (
                            <span className="rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-extrabold text-red-800">
                              {tr('مسدود', 'مسدودشده', 'Revoked')}
                            </span>
                          ) : d.is_approved ? (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                              {tr('باوري (تایید)', 'مورد اعتماد', 'Trusted')}
                            </span>
                          ) : (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                              {tr('اجازې ته منتظر', 'در انتظار اجازه', 'Pending')}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(!d.is_approved || d.is_revoked) && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleDecideDevice(d, 'approve')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700"
                              >
                                <Check size={12} />
                                <span>{tr('تاییدول', 'تأیید', 'Approve')}</span>
                              </button>
                            )}
                            {!d.is_revoked && !isSelfPrimary && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleDecideDevice(d, 'revoke')}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-red-700"
                              >
                                <Ban size={12} />
                                <span>{tr('لغوه / بندول', 'لغو / مسدود', 'Revoke')}</span>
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
      )}

      {/* ==================== SECTION 4: SHA-512 CRYPTOGRAPHIC AUDIT SEALS ==================== */}
      {activeSection === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0B3A70]">
              <FileCheck2 size={18} className="text-[#C8A24A]" />
              <span>
                {tr(
                  'د SHA-512 کریپټوګرافیک مهر تایید (Audit Seal Verification)',
                  'تأیید مهر کریپتوگرافیک SHA-512 لاگ‌های امنیتی',
                  'SHA-512 Cryptographic Audit Seal Verification'
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
              <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-emerald-800">
                {tr(`تایید شوي: ${auditStats.verified}`, `تأییدشده: ${auditStats.verified}`, `Verified: ${auditStats.verified}`)}
              </span>
              {auditStats.tampered > 0 && (
                <span className="rounded-md bg-red-600 px-2.5 py-1 text-white">
                  {tr(`لاسوهنه شوې: ${auditStats.tampered}`, `دستکاری‌شده: ${auditStats.tampered}`, `TAMPERED: ${auditStats.tampered}`)}
                </span>
              )}
              {auditStats.unsealed > 0 && (
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-600">
                  {tr(`بې مهره: ${auditStats.unsealed}`, `بدون مهر: ${auditStats.unsealed}`, `Unsealed: ${auditStats.unsealed}`)}
                </span>
              )}
            </div>
          </div>

          {auditStats.tampered > 0 && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-red-600 bg-red-50 p-3 text-xs font-extrabold text-red-800">
              <ShieldAlert size={18} className="shrink-0 text-red-600" />
              <span>
                {tr(
                  `خبرداری! په ډیټابیس کې ${auditStats.tampered} ریکارډونو کې غیرمجاز بدلون (Tampering) کشف شو!`,
                  `هشدار! دستکاری غیرمجاز در ${auditStats.tampered} ریکارد دیتابیس کشف شد!`,
                  `WARNING! Cryptographic SHA-512 mismatch detected in ${auditStats.tampered} record(s) — database tampering suspected!`
                )}
              </span>
            </div>
          )}

          {auditLogs.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-xs font-semibold text-slate-500">
              {tr('تر اوسه امنیتي لاګ نشته.', 'هنوز لاگ امنیتی ثبت نشده است.', 'No audit records found.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-start text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                    <th className="px-3 py-3 text-start">{tr('وخت', 'زمان', 'Time')}</th>
                    <th className="px-3 py-3 text-start">{tr('اجرا کوونکی', 'انجام‌دهنده', 'Actor')}</th>
                    <th className="px-3 py-3 text-start">{tr('عمل', 'اقدام', 'Action')}</th>
                    <th className="px-3 py-3 text-start">{tr('جزئیات', 'جزئیات', 'Details')}</th>
                    <th className="px-3 py-3 text-start">{tr('SHA-512 مهر', 'مهر SHA-512', 'SHA-512 Seal')}</th>
                    <th className="px-3 py-3 text-start">{tr('د روغتیا تایید', 'تأیید صحت', 'Integrity')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((row) => {
                    const sealStatus = auditVerificationMap[row.id] || 'unsealed';
                    return (
                      <tr
                        key={row.id}
                        className={sealStatus === 'tampered' ? 'bg-red-50' : 'hover:bg-slate-50'}
                      >
                        <td dir="ltr" className="px-3 py-2.5 font-mono text-[10px] text-slate-500">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                        <td dir="ltr" className="px-3 py-2.5 font-mono text-[11px] font-bold text-slate-800">
                          {row.actor_email || '—'}
                          {row.client_ip && (
                            <div className="text-[10px] font-normal text-slate-400">IP: {row.client_ip}</div>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0B3A70]">
                            {row.action}
                          </span>
                        </td>
                        <td className="max-w-[260px] px-3 py-2.5 text-[11px] text-slate-700">
                          {row.details || '—'}
                        </td>
                        <td dir="ltr" className="px-3 py-2.5 font-mono text-[10px] text-slate-500">
                          {row.seal_sha512 ? `${row.seal_sha512.slice(0, 20)}…` : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          {sealStatus === 'verified' ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                              <CheckCircle2 size={11} />
                              <span>{tr('مهر سم دی', 'مهر سالم است', 'Verified SHA-512')}</span>
                            </span>
                          ) : sealStatus === 'tampered' ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                              <AlertTriangle size={11} />
                              <span>{tr('تبدیل شوی!', 'دستکاری‌شده!', 'TAMPERED')}</span>
                            </span>
                          ) : (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                              {tr('پخوانی ریکارډ', 'ریکارد قبلی', 'Unsealed')}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit User/Admin Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-2xl rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#C8A24A]/30 pb-3">
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {tr(
                  `د کارکوونکي تعدیل: ${editingUser.email}`,
                  `ویرایش کاربر: ${editingUser.email}`,
                  `Edit User: ${editingUser.email}`
                )}
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg bg-slate-200 p-1 text-slate-700"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('نوم', 'نام', 'First Name')}</label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name}
                    onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('تخلص', 'تخلص', 'Last Name')}</label>
                  <input
                    type="text"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    {tr('موبایل شمېره', 'شماره موبایل', 'Mobile Number')}
                  </label>
                  <InternationalPhoneInput
                    value={editForm.phone_number}
                    onChange={(val) => setEditForm((f) => ({ ...f, phone_number: val }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('دنده / بست', 'وظیفه / بست', 'Position / Title')}</label>
                  <input
                    type="text"
                    value={editForm.position_title}
                    onChange={(e) => setEditForm((f) => ({ ...f, position_title: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('معینیت / برخه', 'معینیت / بخش', 'Sector / Deputy')}</label>
                  <input
                    type="text"
                    value={editForm.sector}
                    onChange={(e) => setEditForm((f) => ({ ...f, sector: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('ریاست / آمریت', 'ریاست / آمریت', 'Directorate / Unit')}</label>
                  <input
                    type="text"
                    value={editForm.department}
                    onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{tr('د صلاحیت کچه', 'سطح صلاحیت', 'Role')}</label>
                  <select
                    disabled={editingUser.role === 'super_admin'}
                    value={editForm.role}
                    onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                    className="input-box w-full font-bold"
                  >
                    <option value="user">user</option>
                    <option value="officer">officer</option>
                    <option value="tracking_team">tracking_team</option>
                    <option value="director">director</option>
                    <option value="admin">admin</option>
                    {editingUser.role === 'super_admin' && <option value="super_admin">super_admin</option>}
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 font-bold text-slate-800">
                    <input
                      type="checkbox"
                      disabled={editingUser.role === 'super_admin'}
                      checked={editForm.is_active}
                      onChange={(e) => setEditForm((f) => ({ ...f, is_active: e.target.checked }))}
                    />
                    <span>{tr('اکاونټ فعال دی', 'حساب فعال است', 'Account Active')}</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-bold text-slate-700"
                >
                  {tr('لغوه کول', 'لغو', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#0B3A70] px-5 py-2 font-extrabold text-white hover:bg-[#17569B]"
                >
                  {submitting ? '...' : tr('بدلونونه ثبتول', 'ذخیره تغییرات', 'Save Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-md rounded-2xl border-2 border-red-400 bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-red-700">
              {tr('د کارکوونکي د حذف تایید', 'تأیید حذف کاربر', 'Confirm Account Deletion')}
            </h3>
            <p className="mt-2 text-xs text-slate-700">
              {tr(
                `آیا ډاډه یاست چې (${deleteTarget.full_name || deleteTarget.email}) په بشپړ ډول حذف شي؟`,
                `آیا مطمئن هستید که حساب (${deleteTarget.full_name || deleteTarget.email}) به طور کامل حذف شود؟`,
                `Are you sure you want to permanently delete (${deleteTarget.full_name || deleteTarget.email})?`
              )}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                {tr('لغوه', 'لغو', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDeleteUser}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700"
              >
                {submitting ? '...' : tr('هو، حذف یې کړه', 'بله، حذف شود', 'Yes, Delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Forgotten App Lock Confirmation Modal */}
      {resetLockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-md rounded-2xl border-2 border-indigo-400 bg-white p-5 shadow-2xl"
          >
            <h3 className="text-sm font-extrabold text-indigo-900">
              {tr('د هېر شوي سکرین قفل ریسټ او خلاصول', 'ریست و باز کردن قفل فراموش‌شده', 'Reset Forgotten App Lock')}
            </h3>
            <p className="mt-2 text-xs text-slate-700">
              {tr(
                `آیا د (${resetLockTarget.full_name || resetLockTarget.email}) پین کوډ، Pattern او بایومیټریک قفل ریسټ او خلاص شي؟`,
                `آیا پین کد، الگو و قفل بیومتریک برای (${resetLockTarget.full_name || resetLockTarget.email}) ریست و باز شود؟`,
                `Reset PIN, Pattern, and Biometric App Lock for (${resetLockTarget.full_name || resetLockTarget.email})?`
              )}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetLockTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                {tr('لغوه', 'لغو', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmResetAppLock}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
              >
                {submitting ? '...' : tr('هو، قفل خلاص کړه', 'بله، قفل باز شود', 'Yes, Reset Lock')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

