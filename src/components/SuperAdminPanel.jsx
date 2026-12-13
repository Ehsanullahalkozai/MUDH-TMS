import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  UserPlus,
  Trash2,
  RefreshCw,
  ShieldCheck,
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
} from 'lucide-react';
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';
import { setLocalLockCache } from '../utils/appLockCrypto.js';

export default function SuperAdminPanel({
  lang = 'ps',
  profile = null,
  adminsActionsEnabled = true,
  onSecuritySettingsChanged,
  onDocsChanged,
  onImpersonateUser,
}) {
  // Strict DB-role guard: NEVER render for non-super_admin
  if (profile?.role !== 'super_admin') {
    return null;
  }

  const isPs = lang === 'ps';
  const isEn = lang === 'en';
  const isRtl = !isEn;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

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

  useEffect(() => {
    fetchUsers();
  }, []);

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
      await supabase.from('security_audit_logs').insert([
        {
          actor_id: profile?.id || null,
          actor_email: profile?.email || 'super_admin',
          action: nextValue ? 'MASTER_SWITCH_UNLOCKED' : 'MASTER_SWITCH_LOCKED',
          target_table: 'system_security_settings',
          target_id: '1',
          details: nextValue
            ? 'Super Admin enabled admin sensitive actions'
            : 'Super Admin locked all admin sensitive actions',
        },
      ]);
      if (onSecuritySettingsChanged) await onSecuritySettingsChanged(nextValue);
      setMsg({
        type: 'success',
        text: nextValue
          ? isPs
            ? '✓ د اډمینانو حساس عملیات فعال شول.'
            : isEn
            ? '✓ Admin sensitive actions unlocked.'
            : '✓ عملیات حساس ادمین‌ها فعال شد.'
          : isPs
          ? '🔒 کلیدي قفل بند شو! اډمینان اوس هیڅ حساس کار نشي کولی.'
          : isEn
          ? '🔒 Master Security Lock engaged! Admins are blocked from sensitive actions.'
          : '🔒 قفل کلیدی بسته شد! ادمین‌ها اکنون هیچ اقدام حساسی انجام داده نمی‌توانند.',
      });
    }
    setTogglingLock(false);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg({ type: '', text: '' });

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phoneNumber.trim() || null;
      const sectorName = selectedSector ? selectedSector[lang] || selectedSector.ps : '';

      // Isolated auth client so Super Admin session stays intact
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
          },
        },
      });

      if (error) throw error;

      if (data?.user?.id) {
        const { error: upsertErr } = await supabase.from('profiles').upsert({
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
        });
        if (upsertErr) throw upsertErr;

        await supabase.from('security_audit_logs').insert([
          {
            actor_id: profile?.id || null,
            actor_email: profile?.email || 'super_admin',
            action: 'SUPER_ADMIN_CREATE_USER',
            target_table: 'profiles',
            target_id: cleanEmail,
            details: `Created ${role} (${cleanEmail}) with phone_number=${cleanPhone || 'N/A'}`,
          },
        ]);
      }

      setMsg({
        type: 'success',
        text: isPs
          ? `✓ حساب جوړ شو! موقتي پاسورډ: ${tempPassword}`
          : isEn
          ? `✓ Account created! Temporary password: ${tempPassword}`
          : `✓ حساب ساخته شد! رمز موقت: ${tempPassword}`,
      });
      setFullName('');
      setLastName('');
      setPositionTitle('');
      setPhoneNumber('');
      setEmail('');
      await fetchUsers();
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
      await supabase.from('security_audit_logs').insert([
        {
          actor_id: profile?.id || null,
          actor_email: profile?.email || 'super_admin',
          action: 'SUPER_ADMIN_UPDATE_USER',
          target_table: 'profiles',
          target_id: editingUser.email || editingUser.id,
          details: `Updated user role=${editForm.role}, active=${editForm.is_active}, phone_number=${cleanPhone || 'N/A'}`,
        },
      ]);
      setMsg({
        type: 'success',
        text: isPs
          ? '✓ د کارکوونکي معلومات په بریالیتوب سره تعدیل شول.'
          : isEn
          ? '✓ User profile updated successfully.'
          : '✓ مشخصات کاربر با موفقیت ویرایش شد.',
      });
      setEditingUser(null);
      await fetchUsers();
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

    await supabase.from('security_audit_logs').insert([
      {
        actor_id: profile?.id || null,
        actor_email: profile?.email || 'super_admin',
        action: 'SUPER_ADMIN_DELETE_USER',
        target_table: 'profiles',
        target_id: deleteTarget.email || deleteTarget.id,
        details: `Deleted account ${deleteTarget.email}`,
      },
    ]);

    setUsers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setMsg({
      type: 'success',
      text: isPs
        ? `✓ حساب (${deleteTarget.email}) حذف شو.`
        : isEn
        ? `✓ Account (${deleteTarget.email}) deleted.`
        : `✓ حساب (${deleteTarget.email}) حذف شد.`,
    });
    setDeleteTarget(null);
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
      text: isPs
        ? `✓ د (${resetLockTarget.full_name || resetLockTarget.email}) هېر شوی قفل خلاص او ریسټ شو!`
        : isEn
        ? `✓ App Lock reset for (${resetLockTarget.full_name || resetLockTarget.email})!`
        : `✓ قفل فراموش‌شده (${resetLockTarget.full_name || resetLockTarget.email}) باز و ریست شد!`,
    });
    setResetLockTarget(null);
    setSubmitting(false);
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">
      {/* Super Admin Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#082C56] p-5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5C158] text-[#082C56]">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 className="text-base font-extrabold">
              {isPs
                ? 'د سوپر ادمین ۱۰۰٪ واک او امنیتي کنټرول پینل'
                : isEn
                ? 'Super Admin 100% Authority & Security Control Panel'
                : 'پنل صلاحیت ۱۰۰٪ و کنترول امنیتی سوپر ادمین'}
            </h2>
            <p className="text-xs text-sky-200">
              {isPs
                ? 'کارکوونکي او اډمینان مستقیم ثبت، تعدیل او حذف کړئ، او د کلیدي قفل له لارې د اډمینانو واک کنټرول کړئ.'
                : isEn
                ? 'Directly create, edit, or delete users & admins, and control the Master Security Switch.'
                : 'ثبت، ویرایش و حذف مستقیم کارمندان و ادمین‌ها، و کنترول قفل امنیتی سیستم.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchUsers}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white hover:bg-white/25"
        >
          <RefreshCw size={14} />
          <span>{isPs ? 'تازه کول' : isEn ? 'Refresh' : 'تازه‌سازی'}</span>
        </button>
      </div>

      {/* Master Security Switch (system_security_settings.admins_actions_enabled) */}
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
                {isPs
                  ? 'کلیدي امنیتي قفل (Master Security Switch)'
                  : isEn
                  ? 'Master Security Switch (Admins Lock)'
                  : 'قفل امنیتی کلیدی (Master Security Switch)'}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  adminsActionsEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                }`}
              >
                {adminsActionsEnabled
                  ? isPs
                    ? 'فعال (اډمینان کار کولی شي)'
                    : isEn
                    ? 'ENABLED'
                    : 'فعال (ادمین‌ها مجاز اند)'
                  : isPs
                  ? 'بند (ټول اډمینان قفل دي)'
                  : isEn
                  ? 'LOCKED (Admins Blocked)'
                  : 'قفل (ادمین‌ها مسدود اند)'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {isPs
                ? 'که دا کلیدي قفل بند کړئ، هیڅ اډمین نشي کولی حساس عملیات پیل یا تایید کړي؛ یوازې سوپر اډمین ۱۰۰٪ مستقیم واک لري.'
                : isEn
                ? 'When disabled, regular admins cannot initiate or approve any sensitive actions. Super Admin retains 100% direct authority.'
                : 'در صورت غیرفعال شدن این قفل، هیچ ادمینی نمی‌تواند اقدامات حساس را آغاز یا تأیید کند؛ تنها سوپر ادمین صلاحیت مستقیم دارد.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={togglingLock}
          onClick={handleToggleMasterSecurity}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-white shadow-md transition ${
            adminsActionsEnabled
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <Power size={16} />
          <span>
            {togglingLock
              ? '...'
              : adminsActionsEnabled
              ? isPs
                ? 'د اډمینانو واک بندول (Lock)'
                : isEn
                ? 'Lock Admin Actions'
                : 'قفل کردن صلاحیت ادمین‌ها'
              : isPs
              ? 'د اډمینانو واک فعالول (Unlock)'
              : isEn
              ? 'Unlock Admin Actions'
              : 'فعال کردن صلاحیت ادمین‌ها'}
          </span>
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

      {/* Create User / Admin Form */}
      <div className="rounded-2xl border border-[#C8A24A]/40 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 font-extrabold text-[#0B3A70]">
          <UserPlus size={18} />
          <span>
            {isPs
              ? 'د نوي کارکوونکي یا اډمین مستقیم ثبتول'
              : isEn
              ? 'Directly Register New User or Admin'
              : 'ثبت مستقیم کارمند یا ادمین جدید'}
          </span>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'نوم *' : isEn ? 'First Name *' : 'نام *'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-box w-full"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'تخلص *' : isEn ? 'Last Name *' : 'تخلص *'}
              </label>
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
                {isPs
                  ? 'د موبایل شمېره (+93 او ۹ عدده)'
                  : isEn
                  ? 'Mobile Number (+93 & 9 digits)'
                  : 'شماره موبایل (+93 و ۹ رقم)'}
              </label>
              <InternationalPhoneInput value={phoneNumber} onChange={setPhoneNumber} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'دنده / بست' : isEn ? 'Position / Title' : 'وظیفه / بست'}
              </label>
              <input
                type="text"
                value={positionTitle}
                onChange={(e) => setPositionTitle(e.target.value)}
                className="input-box w-full"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'معینیت / اړونده برخه' : isEn ? 'Sector / Deputy' : 'معینیت / بخش مربوطه'}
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
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'ریاست / آمریت' : isEn ? 'Directorate / Unit' : 'ریاست / آمریت'}
              </label>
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
              <label className="mb-1 block font-bold text-slate-700">Email *</label>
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
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'موقتي پاسورډ *' : isEn ? 'Initial Password *' : 'رمز موقت *'}
              </label>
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
              <label className="mb-1 block font-bold text-slate-700">
                {isPs ? 'د صلاحیت کچه (Role)' : isEn ? 'Role' : 'صلاحیت (Role)'}
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input-box w-full font-bold"
              >
                <option value="user">{isPs ? 'عادي کارکوونکی (user)' : 'کارمند عادی (user)'}</option>
                <option value="officer">{isPs ? 'مسلکي کارکوونکی (officer)' : 'کارشناس (officer)'}</option>
                <option value="tracking_team">{isPs ? 'د تعقیب ټیم (tracking_team)' : 'تیم تعقیب (tracking_team)'}</option>
                <option value="director">{isPs ? 'رئیس / آمر (director)' : 'رئیس / آمر (director)'}</option>
                <option value="admin">{isPs ? 'ادمین — د ګاو صندوق شریک (admin)' : 'ادمین (admin)'}</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-navy w-full py-3 text-sm font-extrabold">
            <UserPlus size={16} />
            <span>
              {submitting
                ? '...'
                : isPs
                ? 'د کارکوونکي / اډمین حساب جوړول'
                : isEn
                ? 'Create User / Admin Account'
                : 'ایجاد حساب کارمند / ادمین'}
            </span>
          </button>
        </form>
      </div>

      {/* Users & Admins Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800">
            {isPs
              ? `د کارکوونکو او اډمینانو بشپړ لیست (${users.length})`
              : isEn
              ? `All Users & Admins (${users.length})`
              : `لیست کامل کارمندان و ادمین‌ها (${users.length})`}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                <th className="px-3 py-3 text-start">{isPs ? 'نوم او دنده' : isEn ? 'Name & Title' : 'نام و وظیفه'}</th>
                <th className="px-3 py-3 text-start">Email</th>
                <th className="px-3 py-3 text-start">{isPs ? 'موبایل شمېره' : isEn ? 'Mobile' : 'شماره موبایل'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'ریاست / معینیت' : isEn ? 'Directorate' : 'ریاست / معینیت'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'صلاحیت او حالت' : isEn ? 'Role & Status' : 'صلاحیت و وضعیت'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'د سوپر ادمین کنټرول' : isEn ? 'Controls' : 'کنترول سوپر ادمین'}</th>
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
                    {isPs ? 'تر اوسه کارکوونکی ثبت شوی نه دی.' : isEn ? 'No users found.' : 'هنوز کارمندی ثبت نشده است.'}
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
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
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
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {isActive ? (isPs ? 'فعال' : isEn ? 'Active' : 'فعال') : isPs ? 'بند' : isEn ? 'Inactive' : 'غیرفعال'}
                          </span>
                          {u.app_lock_enabled && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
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
                            <span>{isPs ? 'تعدیل' : isEn ? 'Edit' : 'ویرایش'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setResetLockTarget(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                          >
                            <KeyRound size={12} />
                            <span>{isPs ? 'د قفل ریسټ' : isEn ? 'Reset Lock' : 'ریست قفل'}</span>
                          </button>
                          {onImpersonateUser && !isRowSuper && (
                            <button
                              type="button"
                              onClick={() => onImpersonateUser(u)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#17569B]"
                            >
                              <Eye size={12} />
                              <span>{isPs ? 'لیدل' : isEn ? 'View' : 'مشاهده'}</span>
                            </button>
                          )}
                          {!isRowSuper && !isSelf && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                            >
                              <Trash2 size={12} />
                              <span>{isPs ? 'حذف' : isEn ? 'Delete' : 'حذف'}</span>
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

      {/* Edit User/Admin Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-2xl rounded-2xl border-2 border-[#C8A24A] bg-[#FAF8F2] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#C8A24A]/30 pb-3">
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                {isPs
                  ? `د کارکوونکي تعدیل: ${editingUser.email}`
                  : isEn
                  ? `Edit User: ${editingUser.email}`
                  : `ویرایش کاربر: ${editingUser.email}`}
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
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'نوم' : 'نام'}</label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name}
                    onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'تخلص' : 'تخلص'}</label>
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
                    {isPs ? 'موبایل شمېره (phone_number)' : 'شماره موبایل (phone_number)'}
                  </label>
                  <InternationalPhoneInput
                    value={editForm.phone_number}
                    onChange={(val) => setEditForm((f) => ({ ...f, phone_number: val }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'دنده / بست' : 'وظیفه / بست'}</label>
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
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'معینیت / برخه' : 'معینیت / بخش'}</label>
                  <input
                    type="text"
                    value={editForm.sector}
                    onChange={(e) => setEditForm((f) => ({ ...f, sector: e.target.value }))}
                    className="input-box w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'ریاست / آمریت' : 'ریاست / آمریت'}</label>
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
                  <label className="mb-1 block font-bold text-slate-700">{isPs ? 'د صلاحیت کچه (Role)' : 'صلاحیت (Role)'}</label>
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
                    <span>{isPs ? 'اکاونټ فعال دی (Active)' : isEn ? 'Account Active' : 'حساب فعال است'}</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-bold text-slate-700"
                >
                  {isPs ? 'لغوه کول' : isEn ? 'Cancel' : 'لغو'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#0B3A70] px-5 py-2 font-extrabold text-white hover:bg-[#17569B]"
                >
                  {submitting ? '...' : isPs ? 'بدلونونه ثبتول' : isEn ? 'Save Changes' : 'ذخیره تغییرات'}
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
              {isPs ? 'د کارکوونکي د حذف تایید' : isEn ? 'Confirm Account Deletion' : 'تأیید حذف کاربر'}
            </h3>
            <p className="mt-2 text-xs text-slate-700">
              {isPs
                ? `آیا ډاډه یاست چې (${deleteTarget.full_name || deleteTarget.email}) په بشپړ ډول حذف شي؟`
                : isEn
                ? `Are you sure you want to permanently delete (${deleteTarget.full_name || deleteTarget.email})?`
                : `آیا مطمئن هستید که حساب (${deleteTarget.full_name || deleteTarget.email}) به طور کامل حذف شود؟`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                {isPs ? 'لغوه' : isEn ? 'Cancel' : 'لغو'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDeleteUser}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700"
              >
                {submitting ? '...' : isPs ? 'هو، حذف یې کړه' : isEn ? 'Yes, Delete' : 'بله، حذف شود'}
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
              {isPs ? 'د هېر شوي سکرین قفل ریسټ او خلاصول' : isEn ? 'Reset Forgotten App Lock' : 'ریست و باز کردن قفل فراموش‌شده'}
            </h3>
            <p className="mt-2 text-xs text-slate-700">
              {isPs
                ? `آیا د (${resetLockTarget.full_name || resetLockTarget.email}) پین کوډ، Pattern او بایومیټریک قفل ریسټ او خلاص شي؟`
                : isEn
                ? `Reset PIN, Pattern, and Biometric App Lock for (${resetLockTarget.full_name || resetLockTarget.email})?`
                : `آیا پین کد، الگو و قفل بیومتریک برای (${resetLockTarget.full_name || resetLockTarget.email}) ریست و باز شود؟`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetLockTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                {isPs ? 'لغوه' : isEn ? 'Cancel' : 'لغو'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmResetAppLock}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
              >
                {submitting ? '...' : isPs ? 'هو، قفل خلاص کړه' : isEn ? 'Yes, Reset Lock' : 'بله، قفل باز شود'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
