import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../supabaseClient.js';

export default function DocModal({ isOpen, onClose, onSaved, departments, user, labels }) {
  const [letterNumber, setLetterNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [senderReceiver, setSenderReceiver] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('in_progress');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!letterNumber.trim() || !subject.trim()) return;

    setSaving(true);
    setErrorMsg('');

    const payload = {
      letter_number: letterNumber.trim(),
      subject: subject.trim(),
      sender_receiver: senderReceiver.trim() || null,
      department_id: departmentId || null,
      due_date: dueDate || null,
      notes: notes.trim() || null,
      status: status,
      execution_status: status,
      created_by: user?.id || null,
    };

    const { error } = await supabase.from('documents').insert([payload]);
    setSaving(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setLetterNumber('');
    setSubject('');
    setSenderReceiver('');
    setDepartmentId('');
    setDueDate('');
    setStatus('in_progress');
    setNotes('');
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#C8A24A] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-bold text-[#0F172A]">{labels.modalTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#334155]">
                {labels.letterNo} *
              </label>
              <input
                type="text"
                required
                value={letterNumber}
                onChange={(e) => setLetterNumber(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#334155]">
                {labels.status}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                <option value="in_progress">{labels.inProgress}</option>
                <option value="due_soon">{labels.dueSoon}</option>
                <option value="overdue">{labels.overdue}</option>
                <option value="completed_ontime">{labels.completedOnTime}</option>
                <option value="completed_delayed">{labels.completedDelayed}</option>
                <option value="suspended">{labels.suspended}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#334155]">
              {labels.subject} *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#334155]">
                {labels.senderReceiver}
              </label>
              <input
                type="text"
                value={senderReceiver}
                onChange={(e) => setSenderReceiver(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#334155]">
                {labels.department}
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="input-box w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">—</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#334155]">
              {labels.dueDate}
            </label>
            <input
              type="date"
              dir="ltr"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#334155]">
              {labels.notes}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-box w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {labels.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-navy rounded-xl px-5 py-2 text-xs font-bold text-white"
            >
              {saving ? labels.loading : labels.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
