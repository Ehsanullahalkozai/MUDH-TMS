import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2, RefreshCw, ShieldCheck, Eye, Mail, Lock } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { MUDH_ORGANOGRAM } from '../data/mudhOrganogram.js';
import InternationalPhoneInput from './InternationalPhoneInput.jsx';

export default function SuperAdminPanel({ lang = 'ps', onImpersonateUser }) {
  const isPs = lang === 'ps';
  const isRtl = isPs || lang === 'dr';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [fullName, setFullName] = useState('');
  const [lastName, setLastName] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [sectorId, setSectorId] = useState(MUDH_ORGANOGRAM[0]?.id || '');
  const [department, setDepartment] = useState(MUDH_ORGANOGRAM[0]?.units[0]?.ps || '');
  const [email, setEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('12345678');
  const [role, setRole] = useState('officer');

  const selectedSector = MUDH_ORGANOGRAM.find((s) => s.id === sectorId) || MUDH_ORGANOGRAM[0];

  const handleSectorChange = (newId) => {
    setSectorId(newId);
    const sec = MUDH_ORGANOGRAM.find((s) => s.id === newId);
    if (sec?.units?.length) setDepartment(sec.units[0][lang] || sec.units[0].ps);
  };

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (data) setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg({ type: '', text: '' });

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: tempPassword,
      options: {
        data: {
          full_name: fullName.trim(),
          last_name: lastName.trim(),
          position_title: positionTitle.trim(),
          phone: phone.trim(),
          sector: selectedSector ? selectedSector[lang] || selectedSector.ps : '',
          department,
          role,
        },
      },
    });

    if (error) {
      setMsg({ type: 'error', text: error.message });
      setSubmitting(false);
      return;
    }

    if (data?.user?.id) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email: email.trim(),
        full_name: fullName.trim(),
        last_name: lastName.trim(),
        position_title: positionTitle.trim(),
        phone: phone.trim(),
        sector: selectedSector ? selectedSector[lang] || selectedSector.ps : '',
        department,
        role,
      });
    }

    setMsg({ type: 'success', text: `✓ حساب جوړ شو! موقتي پاسورډ: ${tempPassword}` });
    setFullName('');
    setLastName('');
    setPositionTitle('');
    setPhone('');
    setEmail('');
    setSubmitting(false);
    await fetchUsers();
  };

  const handleDeleteUser = async (u) => {
    if (u.email === 'ehsanullahalkozai@gmail.com') return;
    if (!window.confirm(`آیا (${u.full_name || u.email}) په بشپړ ډول حذف شي؟`)) return;
    const { error } = await supabase.rpc('admin_delete_user', { target_user_id: u.id });
    if (error) await supabase.from('profiles').delete().eq('id', u.id);
    setUsers((prev) => prev.filter((item) => item.id !== u.id));
  };
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#082C56] p-5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E5C158] text-[#082C56]">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2 className="text-base font-extrabold">د سوپر ادمین ځانګړی کنټرول پینل (احسان الله الکوزی)</h2>
            <p className="text-xs text-sky-200">د کارکوونکو ثبت، حذف، ایمیل/موبایل مدیریت او د هر کارکوونکي حساب ته مستقیم لاسرسی.</p>
          </div>
        </div>
        <button type="button" onClick={fetchUsers} className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-extrabold text-white">
          <RefreshCw size={14} /><span>تازه کول</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[#C8A24A]/40 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 font-extrabold text-[#0B3A70]">
          <UserPlus size={18} /><span>د نوي کارکوونکي ثبتول</span>
        </div>

        {msg.text && (
          <div className={`mb-4 rounded-xl p-3 text-xs font-extrabold ${msg.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">نوم *</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-box w-full" />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">تخلص *</label>
              <input type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="input-box w-full" />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">د موبایل شمېره (نړیوال معیار)</label>
              <InternationalPhoneInput value={phone} onChange={setPhone} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">دنده / بست</label>
              <input type="text" value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} className="input-box w-full" />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">معینیت / اړونده برخه</label>
              <select value={sectorId} onChange={(e) => handleSectorChange(e.target.value)} className="input-box w-full font-semibold">
                {MUDH_ORGANOGRAM.map((sec) => <option key={sec.id} value={sec.id}>{sec[lang] || sec.ps}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">ریاست / آمریت</label>
              <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-box w-full font-bold">
                {(selectedSector?.units || []).map((u, i) => <option key={i} value={u[lang] || u.ps}>{u[lang] || u.ps}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-slate-700">Email *</label>
              <div className="relative">
                <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@mudh.gov.af" className="input-box w-full pl-9 pr-3 text-left" />
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">اختیاري موقتي پاسورډ *</label>
              <div className="relative">
                <input type="text" required dir="ltr" value={tempPassword} onChange={(e) => setTempPassword(e.target.value)} className="input-box w-full pl-9 pr-3 text-left font-mono font-bold" />
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">د صلاحیت کچه (Role)</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="input-box w-full font-bold">
                <option value="officer">عادي کارمند (officer)</option>
                <option value="director">رئیس / آمر (director)</option>
                <option value="admin">ادمین (admin)</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-navy w-full py-3 text-sm font-extrabold">
            <UserPlus size={16} /><span>{submitting ? '...' : 'د کارکوونکي حساب جوړول'}</span>
          </button>
        </form>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-800">
            {isPs
              ? `د کارکوونکو او ادمینانو بشپړ لیست (${users.length})`
              : `لیست کامل کارمندان و ادمین‌ها (${users.length})`}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-start text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#FAF6EE] font-extrabold text-[#0B3A70]">
                <th className="px-3 py-3 text-start">{isPs ? 'نوم او دنده' : 'نام و وظیفه'}</th>
                <th className="px-3 py-3 text-start">Email</th>
                <th className="px-3 py-3 text-start">{isPs ? 'موبایل شمېره' : 'شماره موبایل'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'ریاست / معینیت' : 'ریاست / معینیت'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'صلاحیت' : 'صلاحیت'}</th>
                <th className="px-3 py-3 text-start">{isPs ? 'د سوپر ادمین کنټرول' : 'کنترول سوپر ادمین'}</th>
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
                    {isPs ? 'تر اوسه کارکوونکی ثبت شوی نه دی.' : 'هنوز کارمندی ثبت نشده است.'}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isOwner = u.email === 'ehsanullahalkozai@gmail.com';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3">
                        <div className="font-extrabold text-slate-900">
                          {u.full_name} {u.last_name}
                        </div>
                        <div className="text-[11px] text-slate-500">{u.position_title || '—'}</div>
                      </td>
                      <td dir="ltr" className="px-3 py-3 text-left font-mono text-[11px] font-semibold text-sky-900">
                        {u.email}
                      </td>
                      <td dir="ltr" className="px-3 py-3 text-left font-mono text-[11px] font-bold text-slate-700">
                        {u.phone || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-bold text-slate-800">{u.department || '—'}</div>
                        <div className="text-[10px] text-slate-500">{u.sector || ''}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B3A70]">
                          {isOwner ? 'SUPER ADMIN' : u.role || 'officer'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {onImpersonateUser && !isOwner && (
                            <button
                              type="button"
                              onClick={() => onImpersonateUser(u)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B3A70] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#17569B]"
                            >
                              <Eye size={12} />
                              <span>{isPs ? 'حساب ته ننوتل' : 'ورود به حساب'}</span>
                            </button>
                          )}
                          {!isOwner && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                            >
                              <Trash2 size={12} />
                              <span>{isPs ? 'حذف' : 'حذف'}</span>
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
    </div>
  );
}
