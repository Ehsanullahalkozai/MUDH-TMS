import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { UserPlus, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import { DEFAULT_AVATAR_URL } from '../utils/ministryHierarchy.js';

export default function UserManagement({ lang = 'ps', onUserCreated }) {
  const isRtl = lang === 'ps' || lang === 'dr';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [sectorId, setSectorId] = useState(MUDH_ORGANOGRAM[0]?.id || '');
  const [directorate, setDirectorate] = useState(MUDH_ORGANOGRAM[0]?.units[0]?.ps || '');
  const [email, setEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [role, setRole] = useState('user');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const selectedSector = MUDH_ORGANOGRAM.find((s) => s.id === sectorId) || MUDH_ORGANOGRAM[0];

  const handleSectorChange = (newSectorId) => {
    setSectorId(newSectorId);
    const sec = MUDH_ORGANOGRAM.find((s) => s.id === newSectorId);
    if (sec && sec.units.length > 0) {
      setDirectorate(sec.units[0][lang] || sec.units[0].ps);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim() || tempPassword.length < 6) {
      setStatusMsg({
        type: 'error',
        text:
          lang === 'ps'
            ? 'نوم، ایمیل او لږ تر لږه ۶ توري پاسورډ ضروري دي.'
            : lang === 'dr'
            ? 'نام، ایمیل و حداقل ۶ کاراکتر رمز عبور ضروری است.'
            : 'First name, email, and at least 6-character password are required.',
      });
      return;
    }

    setSaving(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const isolatedAuthClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

      const { data: signUpData, error: signUpError } = await isolatedAuthClient.auth.signUp({
        email: email.trim().toLowerCase(),
        password: tempPassword,
        options: {
          data: { full_name: fullName, role, avatar_url: DEFAULT_AVATAR_URL },
        },
      });

      if (signUpError) throw signUpError;

      const newUserId = signUpData?.user?.id;
      if (newUserId) {
        const baseProfileRow = {
          id: newUserId,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          full_name: fullName,
          full_name_en: fullName,
          phone_number: phone.trim() || null,
          job_title: jobTitle.trim() || null,
          deputy_ministry: selectedSector?.[lang] || selectedSector?.ps || '',
          directorate: directorate,
          email: email.trim().toLowerCase(),
          role: role,
          is_active: true,
          is_protected: false,
          must_change_password: true,
        };
        const { error: upErr } = await supabase.from('profiles').upsert([
          { ...baseProfileRow, avatar_url: DEFAULT_AVATAR_URL },
        ]);
        if (upErr && /avatar_url|column/i.test(upErr.message || '')) {
          await supabase.from('profiles').upsert([baseProfileRow]);
        }

        await supabase.from('security_audit_logs').insert([
          {
            actor_email: 'Super Admin',
            action: 'CREATE_USER',
            target_table: 'profiles',
            target_id: email.trim().toLowerCase(),
            details: `Created ${role} account for ${fullName} (${directorate})`,
            user_agent: navigator.userAgent,
          },
        ]);
      }

      setStatusMsg({
        type: 'success',
        text:
          lang === 'ps'
            ? `نوی حساب د (${fullName}) لپاره په بریالیتوب سره جوړ شو! موقتي پاسورډ: ${tempPassword}`
            : lang === 'dr'
            ? `حساب جدید برای (${fullName}) با موفقیت ساخته شد! رمز موقت: ${tempPassword}`
            : `Account created for ${fullName}! Temporary Password: ${tempPassword}`,
      });

      setFirstName('');
      setLastName('');
      setPhone('');
      setJobTitle('');
      setEmail('');
      setTempPassword('');
      if (onUserCreated) onUserCreated();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }

    setSaving(false);
  };
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="rounded-2xl border-2 border-[#C8A24A]/60 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2 border-b border-[#C8A24A]/30 pb-3">
        <UserPlus size={20} className="text-[#B8892E]" />
        <h3 className="text-base font-extrabold text-[#0F172A]">
          {lang === 'ps'
            ? 'د نوي کارکوونکي یا مدیر ثبتول (یوازې د سوپر ادمین په واک کې)'
            : lang === 'dr'
            ? 'ثبت کاربر یا مدیر جدید (فقط در اختیار سوپر ادمین)'
            : 'Register New Employee / Directorate Admin (Super Admin Only)'}
        </h3>
      </div>

      {statusMsg.text && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-xs font-bold ${
            statusMsg.type === 'success'
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {statusMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'نوم *' : lang === 'dr' ? 'نام *' : 'First Name *'}
            </label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'تخلص *' : lang === 'dr' ? 'تخلص *' : 'Last Name *'}
            </label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'د موبایل شمېره' : lang === 'dr' ? 'شماره موبایل' : 'Mobile Number'}
            </label>
            <input
              type="tel"
              dir="ltr"
              placeholder="+93 7..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-start font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'دنده / بست' : lang === 'dr' ? 'وظیفه / بست' : 'Position / Title'}
            </label>
            <input
              type="text"
              placeholder={lang === 'ps' ? 'مثلاً: د پلان انجنیر' : lang === 'dr' ? 'مثلاً: انجنیر پلان' : 'e.g. Planning Engineer'}
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'معینیت / اړونده برخه' : lang === 'dr' ? 'معینیت / بخش مربوطه' : 'Deputy Ministry / Sector'}
            </label>
            <select
              value={sectorId}
              onChange={(e) => handleSectorChange(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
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
              {lang === 'ps' ? 'ریاست / آمریت' : lang === 'dr' ? 'ریاست / آمریت' : 'Directorate / Unit'}
            </label>
            <select
              value={directorate}
              onChange={(e) => setDirectorate(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold"
            >
              {(selectedSector?.units || []).map((u, i) => (
                <option key={i} value={u[lang] || u.ps}>
                  {u[lang] || u.ps}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Email *</label>
            <input
              type="email"
              required
              dir="ltr"
              placeholder="name@mudh.gov.af"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-start font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'اختیاري موقتي پاسورډ *' : lang === 'dr' ? 'رمز عبور موقت اختیاری *' : 'Initial Temp Password *'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                dir="ltr"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 pe-9 text-start font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-500"
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {lang === 'ps' ? 'د صلاحیت کچه (Role)' : lang === 'dr' ? 'سطح صلاحیت (Role)' : 'Access Role'}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-bold text-[#0F172A]"
            >
              <option value="user">{lang === 'ps' ? 'عادي کارمند / متخصص (User)' : 'کارمند / متخصص (User)'}</option>
              <option value="tracking_team">{lang === 'ps' ? 'د تعقیب او پیګیرۍ ټیم (Tracking)' : 'تیم تعقیب و پیگیری'}</option>
              <option value="admin">{lang === 'ps' ? 'د ریاست / آمریت مدیر (Admin)' : 'مدیر ریاست / آمریت (Admin)'}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="btn-navy inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm"
          >
            <UserPlus size={15} />
            <span>
              {saving
                ? '...'
                : lang === 'ps'
                ? 'د کارکوونکي حساب جوړول'
                : lang === 'dr'
                ? 'ایجاد حساب کاربری'
                : 'Create User Account'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
