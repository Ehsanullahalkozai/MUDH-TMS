import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import {
  FileText, Send, Inbox, FileCheck, HelpCircle, AlertTriangle,
  Clock, PlusCircle, BookOpen, LogOut, Download, LayoutDashboard
} from 'lucide-react';

export default function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);

  const [docType, setDocType] = useState('Incoming');
  const [letterNumber, setLetterNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [senderReceiver, setSenderReceiver] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchUserData();
  }, [user]);

  const fetchUserData = async () => {
    setLoading(true);
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*, departments(name)')
      .eq('id', user.id)
      .single();

    if (profileData) setProfile(profileData);

    const { data: docsData } = await supabase
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });

    if (docsData) setDocuments(docsData);

    const { data: refData } = await supabase
      .from('reference_library')
      .select('*')
      .order('created_at', { ascending: false });

    if (refData) setReferences(refData);
    setLoading(false);
  };
  const handleCreateDocument = async (e) => {
    e.preventDefault();
    if (!profile?.department_id) {
      setMessage('تېروتنه: ستاسو حساب له کوم ریاست سره نه دی تړل شوی.');
      return;
    }
    setSubmitting(true);
    setMessage('');

    const { error } = await supabase.from('documents').insert([
      {
        type: docType,
        letter_number: letterNumber,
        subject: subject,
        sender_receiver: senderReceiver,
        due_date: dueDate || null,
        priority: priority,
        status: 'Draft',
        department_id: profile.department_id,
        created_by: user.id,
      },
    ]);

    if (error) {
      setMessage('تېروتنه: سند ثبت نه شو.');
    } else {
      setMessage('سند په بریالیتوب سره ثبت شو!');
      setLetterNumber('');
      setSubject('');
      setSenderReceiver('');
      setDueDate('');
      fetchUserData();
    }
    setSubmitting(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (onLogout) onLogout();
  };

  const counts = {
    Incoming: documents.filter((d) => d.type === 'Incoming').length,
    Outgoing: documents.filter((d) => d.type === 'Outgoing').length,
    Proposal: documents.filter((d) => d.type === 'Proposal').length,
    Decree: documents.filter((d) => d.type === 'Decree').length,
    Inquiry: documents.filter((d) => d.type === 'Inquiry').length,
  };

  const urgentDocs = documents.filter((d) => d.priority === 'Urgent' && d.status !== 'Archived');
  const today = new Date().toISOString().split('T');
  const overdueDocs = documents.filter(
    (d) => d.due_date && d.due_date < today && d.status !== 'Signed' && d.status !== 'Archived'
  );

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#0A192F] text-[#D4AF37] flex items-center justify-center text-lg">
        معلومات راغوښتل کېږي...
      </div>
    );
  }
  return (
    <div dir="rtl" className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-[#0A192F] text-white flex flex-col justify-between p-4 shadow-xl">
        <div>
          <div className="border-b border-[#D4AF37]/30 pb-4 mb-4 text-center">
            <h2 className="text-lg font-bold text-[#D4AF37]">د کور او ښار جوړولو وزارت</h2>
            <p className="text-xs text-gray-300 mt-1">{profile?.departments?.name || 'ریاست نه دی ټاکل شوی'}</p>
            <span className="inline-block mt-2 px-2 py-0.5 text-[11px] bg-[#D4AF37]/20 text-[#D4AF37] rounded">
              {profile?.full_name} ({profile?.role})
            </span>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${
                activeTab === 'dashboard' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>عمومي ډشبورډ</span>
            </button>

            <button
              onClick={() => setActiveTab('create')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${
                activeTab === 'create' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>د نوي سند ثبتول</span>
            </button>

            <button
              onClick={() => setActiveTab('library')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${
                activeTab === 'library' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>لایحې، وضایف او چارت</span>
            </button>
          </nav>
        </div>

        <button
          onClick={handleSignOut}
          className="mt-6 w-full flex items-center justify-center gap-2 bg-red-600/80 hover:bg-red-600 text-white py-2 rounded-lg text-sm transition"
        >
          <LogOut className="w-4 h-4" />
          <span>وتل (Logout)</span>
        </button>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-[#0A192F]">د اسنادو لنډیز او وضعیت</h1>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <StatCard title="وارده مکتوبونه" count={counts.Incoming} icon={<Inbox className="text-blue-600" />} />
              <StatCard title="صادره مکتوبونه" count={counts.Outgoing} icon={<Send className="text-green-600" />} />
              <StatCard title="وړاندیزونه" count={counts.Proposal} icon={<FileText className="text-purple-600" />} />
              <StatCard title="احکام" count={counts.Decree} icon={<FileCheck className="text-[#D4AF37]" />} />
              <StatCard title="استعلامونه" count={counts.Inquiry} icon={<HelpCircle className="text-orange-600" />} />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl shadow border-r-4 border-amber-500">
                <h3 className="font-bold text-[#0A192F] flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <span>عاجل اسناد ({urgentDocs.length})</span>
                </h3>
                {urgentDocs.length === 0 ? (
                  <p className="text-xs text-gray-500">عاجل اسناد نشته.</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {urgentDocs.map((doc) => (
                      <li key={doc.id} className="p-2 bg-amber-50 rounded flex justify-between">
                        <span>{doc.subject}</span>
                        <span className="text-xs font-mono text-gray-600">#{doc.letter_number}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white p-5 rounded-xl shadow border-r-4 border-red-600">
                <h3 className="font-bold text-[#0A192F] flex items-center gap-2 mb-3">
                  <Clock className="w-5 h-5 text-red-600" />
                  <span>ځنډېدلي اسناد ({overdueDocs.length})</span>
                </h3>
                {overdueDocs.length === 0 ? (
                  <p className="text-xs text-gray-500">ځنډېدلي اسناد نشته.</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {overdueDocs.map((doc) => (
                      <li key={doc.id} className="p-2 bg-red-50 rounded flex justify-between">
                        <span>{doc.subject}</span>
                        <span className="text-xs text-red-600">{doc.due_date}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'create' && (
          <div className="max-w-2xl bg-white p-6 rounded-xl shadow">
            <h2 className="text-xl font-bold text-[#0A192F] mb-4">د نوي سند / مکتوب ثبتول</h2>
            {message && (
              <div className="mb-4 p-3 rounded bg-blue-50 text-blue-800 text-sm border border-blue-200">
                {message}
              </div>
            )}
            <form onSubmit={handleCreateDocument} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">د سند ډول</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-gray-50"
                  >
                    <option value="Incoming">وارده مکتوب</option>
                    <option value="Outgoing">صادره مکتوب</option>
                    <option value="Proposal">وړاندیز (Proposal)</option>
                    <option value="Decree">حکم (Decree)</option>
                    <option value="Inquiry">استعلام (Inquiry)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">د مکتوب / سند ګڼه</label>
                  <input
                    type="text"
                    required
                    value={letterNumber}
                    onChange={(e) => setLetterNumber(e.target.value)}
                    className="w-full border rounded-lg p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">موضوع</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full border rounded-lg p-2.5"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">مرجع</label>
                  <input
                    type="text"
                    required
                    value={senderReceiver}
                    onChange={(e) => setSenderReceiver(e.target.value)}
                    className="w-full border rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">د اجرا وروستۍ نېټه</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full border rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">لومړیتوب</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full border rounded-lg p-2.5 bg-gray-50"
                  >
                    <option value="Normal">عادي</option>
                    <option value="Urgent">عاجل</option>
                    <option value="Confidential">محرم</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="bg-[#0A192F] hover:bg-[#112240] text-[#D4AF37] font-bold px-6 py-2.5 rounded-lg transition"
              >
                {submitting ? 'ثبتېږي...' : 'سند ثبت کړئ'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0A192F]">د لایحو، لایحه وظایف او تشکل چارت کتابتون</h2>
            {references.length === 0 ? (
              <div className="bg-white p-6 rounded-xl shadow text-sm text-gray-500">
                تر اوسه کومه لایحه یا تشکل چارت نه دی اپلوډ شوی.
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-4">
                {references.map((item) => (
                  <div key={item.id} className="bg-white p-5 rounded-xl shadow border border-gray-200 flex flex-col justify-between">
                    <div>
                      <span className="text-xs px-2 py-1 rounded bg-[#0A192F] text-[#D4AF37]">
                        {item.category === 'Bylaw' ? 'لایحه' : item.category === 'Job Description' ? 'لایحه وظایف' : 'تشکل چارت'}
                      </span>
                      <h3 className="font-bold text-gray-800 mt-3">{item.title}</h3>
                    </div>
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-[#D4AF37] hover:text-[#0A192F] text-gray-800 py-2 rounded-lg text-sm font-medium transition"
                    >
                      <Download className="w-4 h-4" />
                      <span>کتل / ډاونلوډ</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ title, count, icon }) {
  return (
    <div className="bg-white p-4 rounded-xl shadow flex items-center justify-between border-b-2 border-[#0A192F]">
      <div>
        <p className="text-xs text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-[#0A192F] mt-1">{count}</p>
      </div>
      <div className="p-2.5 bg-gray-50 rounded-lg">{icon}</div>
    </div>
  );
}
