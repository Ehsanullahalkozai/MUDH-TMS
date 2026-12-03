import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import {
  Send, PlusCircle, BookOpen, LogOut, Download, LayoutDashboard,
  ArrowLeftRight, Printer, Search, Eye, X, Plus, Trash2,
  FileSignature, BarChart3, ShieldCheck
} from 'lucide-react';

const DOC_TYPES = [
  'حکم (د مشرانو حکم)',
  'هدایت (د وزیر صاحب هدایت)',
  'مکتوب (رسمي لیک له بل وزارت څخه)',
  'غوښتنلیک (د خلکو او کارکوونکو غوښتنه)',
  'ګزارش (راپور د کار او پرمختګ په اړه)',
  'پیشنهاد (وړاندیز د نوي کار لپاره)',
  'شکایت او عریضه (د خلکو شکایت)',
  'استعلام (پوښتنه او معلومات غوښتل)',
  'فرمان او مصوبه (د لوړو مقاماتو پرېکړه)',
  'قرارداد او تفاهم لیک'
];

const DECREE_SOURCES = [
  'عاليقدر اميرالمؤمنين (حفظه الله)',
  'د رياست الوزراء عالي مقام',
  'اقتصادي کمېسيون',
  'اداري کمېسيون',
  'د چارو ادارې لوی رياست',
  'نور وزارتونه او خپلواکې ادارې'
];

const MUDH_ENTITIES = [
  'د وزارت مقام دفتر',
  'ارشیف مدیریت',
  'د مسکن او ودانیزو چارو معینیت',
  'د ښاري چارو معینیت',
  'د مالي او اداري چارو معینیت',
  'د طرح او ډیزاین عمومي ریاست',
  'د برآورد ریاست',
  'د ښاري پلان جوړونې ریاست',
  'د کور جوړونې ریاست',
  'د تدارکاتو ریاست',
  'د بشري سرچینو ریاست',
  'د پلان او پالیسۍ ریاست'
];
export default function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyMyDept, setOnlyMyDept] = useState(false);

  const [docCategory, setDocCategory] = useState(DOC_TYPES[0]);
  const [letterNumber, setLetterNumber] = useState('');
  const [decreeDate, setDecreeDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [decreeSource, setDecreeSource] = useState(DECREE_SOURCES[0]);
  const [issuerAuthority, setIssuerAuthority] = useState('د چارو ادارې لوی ریاست');
  const [arrivalDate, setArrivalDate] = useState(new Date().toISOString().split('T')[0]);
  const [ministerInstruction, setMinisterInstruction] = useState('');
  const [priority, setPriority] = useState('عادي');
  const [deadlineYears, setDeadlineYears] = useState(0);
  const [deadlineMonths, setDeadlineMonths] = useState(0);
  const [deadlineDays, setDeadlineDays] = useState(15);
  const [targetEntity, setTargetEntity] = useState(MUDH_ENTITIES[0]);
  const [scanFile, setScanFile] = useState(null);
  const [customColumns, setCustomColumns] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [routingHistory, setRoutingHistory] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [letterDraft, setLetterDraft] = useState({
    toEntity: '',
    letterNo: '',
    letterDate: new Date().toISOString().split('T')[0],
    subject: '',
    body: '',
    signerTitle: 'د کور او ښار جوړولو وزير'
  });

  const [routeForm, setRouteForm] = useState({
    from_entity: MUDH_ENTITIES[0],
    to_entity: MUDH_ENTITIES[2],
    routing_type: 'اصلي اجراات',
    instruction_note: '',
    estimated_days: 5,
    delay_reason: '',
    new_status: 'جریان'
  });
  const [routeFile, setRouteFile] = useState(null);

  useEffect(() => {
    fetchUserData();
  }, [user]);

  const fetchUserData = async () => {
    setLoading(true);
    const { data: profileData } = await supabase.from('profiles').select('*, departments(name)').eq('id', user.id).single();
    if (profileData) setProfile(profileData);
    const { data: docsData } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (docsData) setDocuments(docsData);
    const { data: refData } = await supabase.from('reference_library').select('*').order('created_at', { ascending: false });
    if (refData) setReferences(refData);
    setLoading(false);
  };
  const handleAddColumn = () => setCustomColumns([...customColumns, { name: '', value: '' }]);
  const handleRemoveColumn = (index) => setCustomColumns(customColumns.filter((_, i) => i !== index));
  const handleColumnChange = (index, field, val) => {
    const updated = [...customColumns];
    updated[index][field] = val;
    setCustomColumns(updated);
  };

  const calculateDeadlineDate = (startDate, years, months, days) => {
    const date = new Date(startDate);
    date.setFullYear(date.getFullYear() + Number(years || 0));
    date.setMonth(date.getMonth() + Number(months || 0));
    date.setDate(date.getDate() + Number(days || 0));
    return date.toISOString().split('T')[0];
  };

  const handleFileUpload = async (file) => {
    if (!file) return null;
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const { error } = await supabase.storage.from('documents_scans').upload(fileName, file);
    if (error) return null;
    const { data } = supabase.storage.from('documents_scans').getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleCreateDocument = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    const scanUrl = await handleFileUpload(scanFile);
    const calculatedDueDate = calculateDeadlineDate(arrivalDate, deadlineYears, deadlineMonths, deadlineDays);
    const qrHash = `MUDH-${Date.now().toString().slice(-6)}`;

    const customFieldsObj = {};
    customColumns.forEach((col) => {
      if (col.name.trim()) customFieldsObj[col.name.trim()] = col.value;
    });

    const { data, error } = await supabase
      .from('documents')
      .insert([
        {
          type: docCategory,
          doc_category: docCategory,
          letter_number: letterNumber,
          subject: subject,
          sender_receiver: targetEntity,
          decree_source: decreeSource,
          issuer_authority: issuerAuthority,
          decree_date: decreeDate,
          arrival_date: arrivalDate,
          minister_instruction: ministerInstruction,
          urgency: priority,
          priority: priority,
          deadline_years: deadlineYears,
          deadline_months: deadlineMonths,
          deadline_days: deadlineDays,
          due_date: calculatedDueDate,
          status: 'جریان',
          execution_status: 'جریان',
          scan_url: scanUrl,
          qr_code_hash: qrHash,
          custom_fields: customFieldsObj,
          department_id: profile?.department_id || null,
          created_by: user.id
        }
      ])
      .select();

    if (error) {
      setMessage('تېروتنه: ' + error.message);
    } else if (data) {
      await supabase.from('document_routing').insert([
        {
          document_id: data[0].id,
          step_order: 1,
          from_entity: decreeSource,
          to_entity: targetEntity,
          routing_type: 'مواصلت او لومړنی حکم',
          instruction_note: ministerInstruction || 'ثبت او راجستر شو',
          estimated_days: deadlineDays,
          action_scan_url: scanUrl,
          digital_signature: `${profile?.full_name || user.email}`,
          created_by: user.id
        }
      ]);

      setMessage('حکم / سند په بریالیتوب سره ثبت شو!');
      setLetterNumber('');
      setSubject('');
      setMinisterInstruction('');
      setCustomColumns([]);
      setScanFile(null);
      fetchUserData();
      setActiveTab('dashboard');
    }
    setSubmitting(false);
  };

  const openDocumentDetails = async (doc) => {
    setSelectedDoc(doc);
    setRouteForm({
      from_entity: doc.sender_receiver || MUDH_ENTITIES[0],
      to_entity: MUDH_ENTITIES[2],
      routing_type: 'اصلي اجراات',
      instruction_note: '',
      estimated_days: 5,
      delay_reason: '',
      new_status: doc.execution_status || 'جریان'
    });

    const { data } = await supabase
      .from('document_routing')
      .select('*')
      .eq('document_id', doc.id)
      .order('created_at', { ascending: true });

    setRoutingHistory(data || []);
  };

  const handleForwardDocument = async (e) => {
    e.preventDefault();
    if (!selectedDoc) return;
    setSubmitting(true);

    const actionScanUrl = await handleFileUpload(routeFile);
    const nextStep = routingHistory.length + 1;

    await supabase.from('document_routing').insert([
      {
        document_id: selectedDoc.id,
        step_order: nextStep,
        from_entity: routeForm.from_entity,
        to_entity: routeForm.to_entity,
        routing_type: routeForm.routing_type,
        instruction_note: routeForm.instruction_note,
        estimated_days: routeForm.estimated_days,
        delay_reason: routeForm.delay_reason,
        action_scan_url: actionScanUrl,
        digital_signature: `${profile?.full_name || user.email} | ${new Date().toLocaleString('en-GB')}`,
        created_by: user.id
      }
    ]);

    await supabase
      .from('documents')
      .update({
        sender_receiver: routeForm.to_entity,
        execution_status: routeForm.new_status,
        status: routeForm.new_status
      })
      .eq('id', selectedDoc.id);

    setRouteFile(null);
    await openDocumentDetails({
      ...selectedDoc,
      sender_receiver: routeForm.to_entity,
      execution_status: routeForm.new_status
    });
    fetchUserData();
    setSubmitting(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (onLogout) onLogout();
  };

  const today = new Date().toISOString().split('T')[0];
  const enrichedDocs = documents.map((d) => {
    const baseStatus = d.execution_status || d.status || 'جریان';
    const isOverdue = d.due_date && d.due_date < today && !baseStatus.includes('تحقق');
    const computedStatus = isOverdue && baseStatus === 'جریان' ? 'جریان د ځنډ سره' : baseStatus;
    return { ...d, computedStatus, isOverdue };
  });

  const stats = {
    total: enrichedDocs.length,
    completedOnTime: enrichedDocs.filter((d) => d.computedStatus === 'تحقق').length,
    completedDelayed: enrichedDocs.filter((d) => d.computedStatus === 'تحقق د ځنډ سره').length,
    inProgress: enrichedDocs.filter((d) => d.computedStatus === 'جریان').length,
    delayed: enrichedDocs.filter((d) => d.computedStatus === 'جریان د ځنډ سره').length,
    suspended: enrichedDocs.filter((d) => d.computedStatus === 'تعلیق حالت').length,
    violated: enrichedDocs.filter((d) => d.computedStatus === 'د حکم خلاف').length
  };

  const filteredDocs = enrichedDocs.filter((doc) => {
    const matchesSearch =
      (doc.subject || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.letter_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.sender_receiver || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || doc.computedStatus === statusFilter;
    const matchesDept = !onlyMyDept || (profile?.departments?.name && doc.sender_receiver === profile.departments.name);
    return matchesSearch && matchesStatus && matchesDept;
  });

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#0A192F] text-[#D4AF37] flex items-center justify-center text-lg">
        معلومات راغوښتل کېږي...
      </div>
    );
  }
  return (
    <div dir="rtl" className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      <aside className="w-full md:w-64 bg-[#0A192F] text-white flex flex-col justify-between p-4 shadow-xl print:hidden">
        <div>
          <div className="border-b border-[#D4AF37]/30 pb-4 mb-4 text-center">
            <h2 className="text-lg font-bold text-[#D4AF37]">د کور او ښار جوړولو وزارت</h2>
            <p className="text-xs text-gray-300 mt-1">{profile?.departments?.name || 'د احکامو د تعقیب سیستم'}</p>
            <span className="inline-block mt-2 px-2 py-0.5 text-[11px] bg-[#D4AF37]/20 text-[#D4AF37] rounded">
              {profile?.full_name || user?.email}
            </span>
          </div>

          <nav className="space-y-1.5">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'dashboard' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <LayoutDashboard className="w-4 h-4" />
              <span>عمومي ډشبورډ او تعقیب</span>
            </button>
            <button onClick={() => setActiveTab('create')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'create' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <PlusCircle className="w-4 h-4" />
              <span>د نوي حکم / سند ثبتول</span>
            </button>
            <button onClick={() => setActiveTab('letter')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'letter' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <FileSignature className="w-4 h-4" />
              <span>رسمي مکتوب جوړوونکی</span>
            </button>
            <button onClick={() => setActiveTab('analytics')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'analytics' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <BarChart3 className="w-4 h-4" />
              <span>د ریاستونو ارزونه او ګراف</span>
            </button>
            <button onClick={() => setShowReportModal(true)} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm hover:bg-[#112240] text-[#D4AF37] transition">
              <Printer className="w-4 h-4" />
              <span>د وزیر صاحب ګزارش (PDF)</span>
            </button>
            <button onClick={() => setActiveTab('library')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'library' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <BookOpen className="w-4 h-4" />
              <span>لایحې، وضایف او چارت</span>
            </button>
          </nav>
        </div>

        <button onClick={handleSignOut} className="mt-6 w-full flex items-center justify-center gap-2 bg-red-600/80 hover:bg-red-600 text-white py-2 rounded-lg text-sm transition">
          <LogOut className="w-4 h-4" />
          <span>وتل (Logout)</span>
        </button>
      </aside>

      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <h1 className="text-2xl font-bold text-[#0A192F]">د احکامو او اسنادو تعقیب او وضعیت</h1>
              <div className="flex gap-2">
                {profile?.departments?.name && (
                  <button onClick={() => setOnlyMyDept(!onlyMyDept)} className={`px-3 py-2 rounded-lg text-xs font-bold border ${onlyMyDept ? 'bg-[#D4AF37] text-[#0A192F]' : 'bg-white text-gray-700'}`}>
                    {onlyMyDept ? 'ټول وزارت ښودل' : 'یوازې زما د ریاست اسناد'}
                  </button>
                )}
                <button onClick={() => setActiveTab('create')} className="bg-[#0A192F] text-[#D4AF37] px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                  <PlusCircle className="w-4 h-4" /> نوی حکم / سند
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <StatCard title="ټول اسناد" count={stats.total} border="border-[#0A192F]" onClick={() => setStatusFilter('ALL')} />
              <StatCard title="تحقق (په وخت)" count={stats.completedOnTime} border="border-emerald-600" onClick={() => setStatusFilter('تحقق')} />
              <StatCard title="تحقق د ځنډ سره" count={stats.completedDelayed} border="border-teal-600" onClick={() => setStatusFilter('تحقق د ځنډ سره')} />
              <StatCard title="په جریان کې" count={stats.inProgress} border="border-blue-600" onClick={() => setStatusFilter('جریان')} />
              <StatCard title="جریان د ځنډ سره" count={stats.delayed} border="border-red-600" onClick={() => setStatusFilter('جریان د ځنډ سره')} />
              <StatCard title="تعلیق حالت" count={stats.suspended} border="border-amber-500" onClick={() => setStatusFilter('تعلیق حالت')} />
              <StatCard title="د حکم خلاف" count={stats.violated} border="border-rose-700" onClick={() => setStatusFilter('د حکم خلاف')} />
            </div>

            <div className="bg-white p-3 rounded-xl shadow flex items-center gap-3">
              <Search className="text-gray-400 w-5 h-5" />
              <input type="text" placeholder="د ګڼې، موضوع یا اړونده ریاست له مخې لټون..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full text-sm outline-none" />
            </div>

            <div className="bg-white rounded-xl shadow overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#0A192F] text-[#D4AF37]">
                  <tr>
                    <th className="p-3">ګڼه</th>
                    <th className="p-3">نوعه</th>
                    <th className="p-3">موضوع</th>
                    <th className="p-3">مرجع</th>
                    <th className="p-3">اوسنی ځای</th>
                    <th className="p-3">ضرب‌الاجل</th>
                    <th className="p-3">حالت</th>
                    <th className="p-3">اجراات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredDocs.length === 0 ? (
                    <tr><td colSpan="8" className="p-6 text-center text-gray-500">هیڅ سند ونه موندل شو.</td></tr>
                  ) : (
                    filteredDocs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold text-[#0A192F]">{doc.letter_number}</td>
                        <td className="p-3 text-xs">{doc.doc_category || doc.type}</td>
                        <td className="p-3 font-medium">{doc.subject}</td>
                        <td className="p-3 text-xs text-gray-600">{doc.decree_source || '-'}</td>
                        <td className="p-3 text-xs text-blue-700 font-medium">{doc.sender_receiver}</td>
                        <td className="p-3 text-xs font-mono">
                          {doc.due_date || '-'}
                          {doc.isOverdue && <span className="block text-red-600 font-bold">مهلت تېر!</span>}
                        </td>
                        <td className="p-3"><span className="px-2 py-1 rounded-full text-xs bg-gray-100 font-bold">{doc.computedStatus}</span></td>
                        <td className="p-3">
                          <button onClick={() => openDocumentDetails(doc)} className="bg-[#0A192F] text-[#D4AF37] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                            <ArrowLeftRight className="w-3.5 h-3.5" /> تعقیب / ارجاع
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {activeTab === 'create' && (
          <div className="max-w-4xl bg-white p-6 rounded-xl shadow space-y-5">
            <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3">د نوي حکم یا رسمي سند ثبتول</h2>
            {message && <div className="p-3 rounded bg-blue-50 text-blue-800 text-sm">{message}</div>}

            <form onSubmit={handleCreateDocument} className="space-y-4 text-sm">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium mb-1">د سند نوعه *</label>
                  <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                    {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">د حکم / مکتوب ګڼه *</label>
                  <input type="text" required value={letterNumber} onChange={(e) => setLetterNumber(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block font-medium mb-1">د حکم / سند نېټه *</label>
                  <input type="date" required value={decreeDate} onChange={(e) => setDecreeDate(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">موضوع *</label>
                <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full border rounded-lg p-2.5" />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-medium mb-1">د حکم مرجع</label>
                  <select value={decreeSource} onChange={(e) => setDecreeSource(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                    {DECREE_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">ابلاغوونکې مرجع</label>
                  <input type="text" value={issuerAuthority} onChange={(e) => setIssuerAuthority(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block font-medium mb-1">وزارت ته د مواصلت نېټه</label>
                  <input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-medium mb-1">د وزارت مقام (وزیر صاحب) هدایت متن</label>
                  <input type="text" value={ministerInstruction} onChange={(e) => setMinisterInstruction(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block font-medium mb-1">استعجالیت</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                    <option value="عادي">عادي</option>
                    <option value="عاجل">عاجل</option>
                    <option value="ګزارش طلب">ګزارش طلب</option>
                    <option value="محرم">محرم</option>
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 bg-gray-50 p-3 rounded-lg border">
                <div>
                  <label className="block font-bold text-[#0A192F] mb-1">ضرب‌الاجل (کال / میاشت / ورځ):</label>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" min="0" placeholder="کال" value={deadlineYears} onChange={(e) => setDeadlineYears(e.target.value)} className="border rounded p-2" />
                    <input type="number" min="0" placeholder="میاشت" value={deadlineMonths} onChange={(e) => setDeadlineMonths(e.target.value)} className="border rounded p-2" />
                    <input type="number" min="0" placeholder="ورځې" value={deadlineDays} onChange={(e) => setDeadlineDays(e.target.value)} className="border rounded p-2" />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-[#0A192F] mb-1">لومړنۍ ارجاع (معینیت/ریاست):</label>
                  <select value={targetEntity} onChange={(e) => setTargetEntity(e.target.value)} className="w-full border rounded p-2 bg-white">
                    {MUDH_ENTITIES.map((ent) => <option key={ent} value={ent}>{ent}</option>)}
                  </select>
                </div>
              </div>

              <div className="border-t border-b py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A192F]">اضافي کالمونه:</span>
                  <button type="button" onClick={handleAddColumn} className="flex items-center gap-1 bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1.5 rounded-lg text-xs font-bold">
                    <Plus className="w-4 h-4" /> نوی کالم زیاتول (هدایت متن، حکم سند...)
                  </button>
                </div>
                {customColumns.map((col, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-gray-50 p-2.5 rounded-lg border">
                    <input type="text" placeholder="د کالم نوم" value={col.name} onChange={(e) => handleColumnChange(idx, 'name', e.target.value)} className="md:col-span-4 border rounded p-2 bg-white font-bold" />
                    <input type="text" placeholder="معلومات..." value={col.value} onChange={(e) => handleColumnChange(idx, 'value', e.target.value)} className="md:col-span-7 border rounded p-2 bg-white" />
                    <button type="button" onClick={() => handleRemoveColumn(idx)} className="md:col-span-1 text-red-600 p-2 flex justify-center"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-medium mb-1">د اصلي حکم هارډ سکن (PDF / انځور)</label>
                <input type="file" accept="image/*,.pdf" onChange={(e) => setScanFile(e.target.files[0])} className="w-full border rounded-lg p-2" />
              </div>

              <button type="submit" disabled={submitting} className="bg-[#0A192F] text-[#D4AF37] font-bold px-6 py-2.5 rounded-lg">
                {submitting ? 'ثبتېږي...' : 'ثبت او QR Code جوړول'}
              </button>
            </form>
          </div>
        )}
        {activeTab === 'letter' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-5 rounded-xl shadow space-y-3 print:hidden">
              <h2 className="text-lg font-bold text-[#0A192F]">د امارت اسلامي افغانستان په رسمي سرپاڼه د مکتوب / حکم لیکل</h2>
              <div className="grid md:grid-cols-3 gap-3 text-sm">
                <input type="text" placeholder="مخاطب اداره" value={letterDraft.toEntity} onChange={(e) => setLetterDraft({ ...letterDraft, toEntity: e.target.value })} className="border rounded p-2" />
                <input type="text" placeholder="د مکتوب ګڼه" value={letterDraft.letterNo} onChange={(e) => setLetterDraft({ ...letterDraft, letterNo: e.target.value })} className="border rounded p-2" />
                <input type="date" value={letterDraft.letterDate} onChange={(e) => setLetterDraft({ ...letterDraft, letterDate: e.target.value })} className="border rounded p-2" />
                <input type="text" placeholder="موضوع" value={letterDraft.subject} onChange={(e) => setLetterDraft({ ...letterDraft, subject: e.target.value })} className="md:col-span-2 border rounded p-2" />
                <input type="text" placeholder="د لاسلیک کوونکي مقام" value={letterDraft.signerTitle} onChange={(e) => setLetterDraft({ ...letterDraft, signerTitle: e.target.value })} className="border rounded p-2" />
                <textarea rows="5" placeholder="د مکتوب یا ځوابي ګزارش متن..." value={letterDraft.body} onChange={(e) => setLetterDraft({ ...letterDraft, body: e.target.value })} className="md:col-span-3 border rounded p-2" />
              </div>
              <button onClick={() => window.print()} className="bg-[#0A192F] text-[#D4AF37] px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                <Printer className="w-4 h-4" /> رسمي مکتوب چاپ / PDF خوندي کول
              </button>
            </div>

            <div className="bg-white p-10 rounded-xl shadow border-2 border-gray-300 space-y-6 text-black">
              <div className="flex justify-between items-center border-b-2 border-black pb-4 text-center">
                <div className="text-xs font-bold space-y-1">
                  <p>د افغانستان اسلامي امارت</p>
                  <p>د کور او ښار جوړولو وزارت</p>
                  <p>د مقام دفتر / تعقیب آمریت</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-base">بسم الله الرحمن الرحیم</p>
                  <QRCodeSVG value={`MUDH-LETTER-${letterDraft.letterNo || '001'}`} size={54} className="mx-auto mt-1" />
                </div>
                <div className="text-xs text-left space-y-1">
                  <p><strong>ګڼه:</strong> {letterDraft.letterNo || '...........'}</p>
                  <p><strong>نېټه:</strong> {letterDraft.letterDate}</p>
                </div>
              </div>

              <div className="space-y-4 text-sm leading-8">
                <p className="font-bold">محترم {letterDraft.toEntity || '................................................'} ته!</p>
                <p className="font-bold">موضوع: {letterDraft.subject || '................................................'}</p>
                <p className="font-bold">السلام علیکم ورحمة الله وبرکاته؛</p>
                <p className="whitespace-pre-line min-h-[140px]">{letterDraft.body || 'د مکتوب متن دلته راځي...'}</p>
              </div>

              <div className="pt-10 flex justify-end">
                <div className="text-center space-y-1">
                  <p className="font-bold text-sm">والسلام</p>
                  <p className="font-bold text-sm">{letterDraft.signerTitle}</p>
                  <p className="text-[11px] text-emerald-700 flex items-center gap-1 justify-center">
                    <ShieldCheck className="w-3.5 h-3.5" /> برېښنايي تاییدي: {profile?.full_name || user?.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#0A192F]">د معینیتونو او ریاستونو د اجرااتو او ځنډ ارزونه</h2>
            <div className="bg-white p-6 rounded-xl shadow space-y-4">
              {MUDH_ENTITIES.map((entity) => {
                const entityDocs = enrichedDocs.filter((d) => d.sender_receiver === entity);
                const entityDelayed = entityDocs.filter((d) => d.computedStatus.includes('ځنډ')).length;
                if (entityDocs.length === 0) return null;
                return (
                  
                    <div className="flex justify-between text-sm font-bold">
                      <span>{entity}</span>
                      <span>ټول: {entityDocs.length} | ځنډېدلي: <span className="text-red-600">{entityDelayed}</span></span>
                    </div>
                    <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden flex">
                      
                      
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0A192F]">د لایحو، لایحه وظایف او تشکل چارت کتابتون</h2>
            {references.length === 0 ? (
              <div className="bg-white p-6 rounded-xl shadow text-sm text-gray-500">تر اوسه کومه لایحه یا تشکل چارت نه دی اپلوډ شوی.</div>
            ) : (
              <div className="grid md:grid-cols-3 gap-4">
                {references.map((item) => (
                  <div key={item.id} className="bg-white p-5 rounded-xl shadow border flex flex-col justify-between">
                    <div>
                      <span className="text-xs px-2 py-1 rounded bg-[#0A192F] text-[#D4AF37]">{item.category}</span>
                      <h3 className="font-bold text-gray-800 mt-3">{item.title}</h3>
                    </div>
                    <a href={item.file_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-[#D4AF37] py-2 rounded-lg text-sm font-medium">
                      <Download className="w-4 h-4" /> <span>کتل / ډاونلوډ</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      {selectedDoc && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-start border-b pb-4">
              <div>
                <span className="text-xs font-mono text-gray-500">QR کوډ: {selectedDoc.qr_code_hash || selectedDoc.letter_number}</span>
                <h2 className="text-xl font-bold text-[#0A192F]">{selectedDoc.subject}</h2>
                <p className="text-xs text-gray-600 mt-1">مرجع: {selectedDoc.decree_source} | ضرب‌الاجل: {selectedDoc.due_date}</p>
              </div>
              <div className="flex items-center gap-3">
                <QRCodeSVG value={`https://pages.dev{selectedDoc.qr_code_hash || selectedDoc.id}`} size={64} />
                <button onClick={() => setSelectedDoc(null)} className="text-gray-500 hover:text-black"><X size={24} /></button>
              </div>
            </div>

            {selectedDoc.custom_fields && Object.keys(selectedDoc.custom_fields).length > 0 && (
              <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-xl grid md:grid-cols-2 gap-2 text-xs">
                {Object.entries(selectedDoc.custom_fields).map(([key, val]) => (
                  <div key={key}><strong className="text-[#0A192F]">{key}: </strong><span>{val}</span></div>
                ))}
              </div>
            )}

            {selectedDoc.scan_url && (
              <a href={selectedDoc.scan_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-bold">
                <Eye size={14} /> د اصلي حکم سکن شوی فایل کتل
              </a>
            )}

            <div className="space-y-2">
              <h3 className="font-bold text-sm text-[#0A192F]">د حکم سلسله‌وار حرکت او اجراات:</h3>
              {routingHistory.map((step, idx) => (
                <div key={step.id} className="bg-gray-50 p-3 rounded-lg border text-xs space-y-1">
                  <div className="font-bold text-[#0A192F]">پړاو {idx + 1}: له ({step.from_entity}) ⬅️ ته ({step.to_entity}) [{step.routing_type}]</div>
                  <p>{step.instruction_note}</p>
                  <div className="flex flex-wrap gap-3 text-gray-500">
                    <span>تخمیني وخت: {step.estimated_days || 0} ورځې</span>
                    {step.delay_reason && <span className="text-red-600 font-bold">د ځنډ لامل: {step.delay_reason}</span>}
                    {step.digital_signature && <span className="text-emerald-700">تاییدي: {step.digital_signature}</span>}
                    {step.action_scan_url && <a href={step.action_scan_url} target="_blank" rel="noreferrer" className="text-blue-600 underline">سکن کتل</a>}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleForwardDocument} className="bg-gray-100 p-4 rounded-xl space-y-3 text-xs">
              <h4 className="font-bold text-sm text-[#0A192F]">بلې مرجع ته ارجاع یا د حالت تازه کول:</h4>
              <div className="grid md:grid-cols-3 gap-3">
                 setRouteForm({ ...routeForm, from_entity: e.target.value })} className="border rounded p-2 bg-white">
                  {MUDH_ENTITIES.map((e) => <option key={e} value={e}>له: {e}</option>)}
                </select>
                 setRouteForm({ ...routeForm, to_entity: e.target.value })} className="border rounded p-2 bg-white">
                  {MUDH_ENTITIES.map((e) => <option key={e} value={e}>ته: {e}</option>)}
                </select>
                <select value={routeForm.routing_type} onChange={(e) => setRouteForm({ ...routeForm, routing_type: e.target.value })} className="border rounded p-2 bg-white">
                  <option value="اصلي اجراات">اصلي اجراات</option>
                  <option value="د ارتباط له حیثه">د ارتباط له حیثه بلې ادارې ته</option>
                  <option value="هماهنګي">د څو ادارو ترمنځ همغږي</option>
                  <option value="بېرته مقام ته">بېرته د وزیر صاحب امضا ته</option>
                </select>
                <input required type="text" placeholder="حکم یا د اجرااتو لنډیز..." value={routeForm.instruction_note} onChange={(e) => setRouteForm({ ...routeForm, instruction_note: e.target.value })} className="md:col-span-2 border rounded p-2 bg-white" />
                <input type="number" min="0" placeholder="تخمیني ورځې" value={routeForm.estimated_days} onChange={(e) => setRouteForm({ ...routeForm, estimated_days: e.target.value })} className="border rounded p-2 bg-white" />
                <select value={routeForm.new_status} onChange={(e) => setRouteForm({ ...routeForm, new_status: e.target.value })} className="border rounded p-2 bg-white">
                  <option value="جریان">جریان</option>
                  <option value="جریان د ځنډ سره">جریان د ځنډ سره</option>
                  <option value="تحقق">تحقق (په وخت بشپړ شو)</option>
                  <option value="تحقق د ځنډ سره">تحقق د ځنډ سره</option>
                  <option value="تعلیق حالت">تعلیق حالت</option>
                  <option value="د حکم خلاف">د حکم خلاف اجراات</option>
                </select>
                <input type="text" placeholder="د ځنډ لامل (که وي)" value={routeForm.delay_reason} onChange={(e) => setRouteForm({ ...routeForm, delay_reason: e.target.value })} className="border rounded p-2 bg-white" />
                <input type="file" onChange={(e) => setRouteFile(e.target.files[0])} className="border rounded p-1.5 bg-white" />
              </div>
              <button type="submit" disabled={submitting} className="bg-[#0A192F] text-[#D4AF37] font-bold px-4 py-2 rounded-lg">
                {submitting ? 'ثبتېږي...' : 'برېښنايي تاییدي او لېږل'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full p-8 space-y-5">
            <div className="flex justify-between items-center border-b-2 border-black pb-3">
              <div>
                <h2 className="text-lg font-bold">د افغانستان اسلامي امارت - د کور او ښار جوړولو وزارت</h2>
                <p className="text-xs text-gray-600">د عالي مقاماتو د احکامو د تعقیب او تحقق عمومي ګزارش</p>
              </div>
              <div className="flex gap-2 print:hidden">
                <button onClick={() => window.print()} className="bg-[#0A192F] text-white px-4 py-2 rounded text-xs">چاپ / PDF خوندي کول</button>
                <button onClick={() => setShowReportModal(false)} className="bg-gray-200 px-3 py-2 rounded text-xs">بندول</button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs text-center">
              <div className="border p-2 rounded"><strong>ټول احکام:</strong> {stats.total}</div>
              <div className="border p-2 rounded text-emerald-700"><strong>تحقق (په وخت):</strong> {stats.completedOnTime}</div>
              <div className="border p-2 rounded text-teal-700"><strong>تحقق د ځنډ سره:</strong> {stats.completedDelayed}</div>
              <div className="border p-2 rounded text-blue-700"><strong>په جریان کې:</strong> {stats.inProgress}</div>
              <div className="border p-2 rounded text-red-700"><strong>جریان د ځنډ سره:</strong> {stats.delayed}</div>
              <div className="border p-2 rounded text-amber-700"><strong>تعلیق / د حکم خلاف:</strong> {stats.suspended + stats.violated}</div>
            </div>

            <table className="w-full border-collapse border border-gray-400 text-xs text-right">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border border-gray-400 p-2">ګڼه</th>
                  <th className="border border-gray-400 p-2">مرجع</th>
                  <th className="border border-gray-400 p-2">موضوع</th>
                  <th className="border border-gray-400 p-2">اوسنی ځای</th>
                  <th className="border border-gray-400 p-2">ضرب‌الاجل</th>
                  <th className="border border-gray-400 p-2">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {enrichedDocs.map((d) => (
                  <tr key={d.id}>
                    <td className="border border-gray-400 p-2">{d.letter_number}</td>
                    <td className="border border-gray-400 p-2">{d.decree_source}</td>
                    <td className="border border-gray-400 p-2">{d.subject}</td>
                    <td className="border border-gray-400 p-2">{d.sender_receiver}</td>
                    <td className="border border-gray-400 p-2">{d.due_date}</td>
                    <td className="border border-gray-400 p-2 font-bold">{d.computedStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, count, border, onClick }) {
  return (
    <button onClick={onClick} className={`bg-white p-3 rounded-xl shadow text-right border-b-4 ${border} hover:bg-gray-50 transition`}>
      <p className="text-[11px] text-gray-500">{title}</p>
      <p className="text-xl font-bold text-[#0A192F] mt-1">{count}</p>
    </button>
  );
}
