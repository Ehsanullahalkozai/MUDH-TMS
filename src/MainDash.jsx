import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient.js';
import { QRCodeSVG } from 'qrcode.react';
import {
  PlusCircle, BookOpen, LogOut, LayoutDashboard,
  ArrowLeftRight, Printer, Search, X, Plus, Trash2,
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
  'مقام محترم وزارت شهرسازی و مسکن',
  'ریاست دفتر',
  'ریاست تفتیش داخلی',
  'ریاست پالیسی و پلان',
  'ریاست هماهنگی و ارتباط با ولایات',
  'آمریت آرشیف تخنیکی',
  'ریاست امور حقوقی',
  'ریاست انستیتوت شهرسازی و مسکن',
  'ریاست دارالانشاء اسکان دایمی امور مهاجرین',
  'مشاوریت تخنیکی',
  'بورد ویزه نقشه‌ها',
  'معینیت امور شهری',
  'ریاست حفاظت از شهرهای قدیم',
  'ریاست سروی و GIS',
  'ریاست عمومی شهرسازی',
  'ریاست مطالعات شهری و پلان‌های جامع ملی',
  'ریاست پلان‌های تفصیلی',
  'ریاست طراحی زیربنای شهری',
  'ریاست بهسازی ساحات غیرپلانی',
  'معینیت مسکن و امور ساختمانی',
  'ریاست تنظیم امور سرمایه‌گذاری',
  'واحد عملیاتی انکشاف مسکن و شهرسازی',
  'ریاست عمومی طرح دیزاین ساختمان و تأسیسات ساختمانی',
  'ریاست طرح مهندسی و لندسکیپ',
  'ریاست دیزاین ساختمان و تأسیسات ساختمانی',
  'ریاست دیزاین زیربناهای تخنیکی',
  'ریاست سنجش و برآورد',
  'ریاست عمومی انسجام املاک و پروژه‌ها',
  'ریاست انسجام املاک و اسکان',
  'ریاست مدیریت تطبیق و تنظیم پروژه‌ها',
  'آمریت مقروضیت‌ها و صندوق وجهی مسکن',
  'ریاست عمومی انکشاف شهر کابل جدید',
  'معاونیت تخنیکی انکشاف شهر کابل جدید',
  'معینیت مالی و اداری',
  'ریاست عمومی کنترول کیفیت و رسیدگی به تخلفات شهری',
  'ریاست رسیدگی به تخلفات شهری',
  'ریاست نظارت از تطبیق پروژه‌های ساختمانی و زیربنایی',
  'ریاست لابراتوار',
  'ریاست امور کارکنان',
  'ریاست مالی',
  'ریاست اداری',
  'ریاست تدارکات',
  'ریاست ارتباطات عامه',
  'ریاست تکنالوژی معلوماتی',
  'ریاست دعوت و ارشاد',
  'ریاست شهرسازی و مسکن ولایت کاپیسا',
  'ریاست شهرسازی و مسکن ولایت پروان',
  'ریاست شهرسازی و مسکن ولایت میدان وردک',
  'ریاست شهرسازی و مسکن ولایت لوگر',
  'ریاست شهرسازی و مسکن ولایت ننگرهار',
  'ریاست شهرسازی و مسکن ولایت لغمان',
  'ریاست شهرسازی و مسکن ولایت پنجشیر',
  'ریاست شهرسازی و مسکن ولایت بغلان',
  'ریاست شهرسازی و مسکن ولایت بامیان',
  'ریاست شهرسازی و مسکن ولایت غزنی',
  'ریاست شهرسازی و مسکن ولایت پکتیکا',
  'ریاست شهرسازی و مسکن ولایت پکتیا',
  'ریاست شهرسازی و مسکن ولایت خوست',
  'ریاست شهرسازی و مسکن ولایت کنر',
  'ریاست شهرسازی و مسکن ولایت نورستان',
  'ریاست شهرسازی و مسکن ولایت بدخشان',
  'ریاست شهرسازی و مسکن ولایت تخار',
  'ریاست شهرسازی و مسکن ولایت کندز',
  'ریاست شهرسازی و مسکن ولایت سمنگان',
  'ریاست شهرسازی و مسکن ولایت بلخ',
  'ریاست شهرسازی و مسکن ولایت سرپل',
  'ریاست شهرسازی و مسکن ولایت غور',
  'ریاست شهرسازی و مسکن ولایت دایکندی',
  'ریاست شهرسازی و مسکن ولایت ارزگان',
  'ریاست شهرسازی و مسکن ولایت زابل',
  'ریاست شهرسازی و مسکن ولایت کندهار',
  'ریاست شهرسازی و مسکن ولایت جوزجان',
  'ریاست شهرسازی و مسکن ولایت فاریاب',
  'ریاست شهرسازی و مسکن ولایت هلمند',
  'ریاست شهرسازی و مسکن ولایت بادغیس',
  'ریاست شهرسازی و مسکن ولایت هرات',
  'ریاست شهرسازی و مسکن ولایت فراه',
  'ریاست شهرسازی و مسکن ولایت نیمروز'
];
function StatCard({ title, count, border, onClick }) {
  return (
    <div onClick={onClick} className={`bg-white p-3 rounded-xl shadow border-r-4 ${border} cursor-pointer hover:shadow-md transition`}>
      <p className="text-xs text-gray-500">{title}</p>
      <p className="text-xl font-bold text-[#0A192F] mt-1">{count}</p>
    </div>
  );
}

export default function Dashboard({ user, profile, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Admin role checks
  const isAdmin = profile?.role === 'admin' || profile?.role === 'super_admin';
  const isSuperAdmin = profile?.role === 'super_admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyMyDept, setOnlyMyDept] = useState(false);

  const [docCategory, setDocCategory] = useState(DOC_TYPES[0]);
  const [letterNumber, setLetterNumber] = useState('');
  const [decreeDate, setDecreeDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [decreeSource, setDecreeSource] = useState(DECREE_SOURCES[0]);
  const [issuerAuthority, setIssuerAuthority] = useState('د چارو ادارې لوی رياست');
  const [arrivalDate, setArrivalDate] = useState(new Date().toISOString().split('T')[0]);
  const [ministerInstruction, setMinisterInstruction] = useState('');
  const [priority, setPriority] = useState('عادي');
  const [deadlineYears, setDeadlineYears] = useState(0);
  const [deadlineMonths, setDeadlineMonths] = useState(0);
  const [deadlineDays, setDeadlineDays] = useState(15);
  const [targetEntity, setTargetEntity] = useState(MUDH_ENTITIES[1]);
  const [scanFile, setScanFile] = useState(null);
  const [customColumns, setCustomColumns] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [routingHistory, setRoutingHistory] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [letterDraft, setLetterDraft] = useState({
    toEntity: MUDH_ENTITIES[11],
    letterNo: '',
    letterDate: new Date().toISOString().split('T')[0],
    subject: '',
    body: '',
    signerTitle: 'د کور او ښار جوړولو وزير'
  });

  const [routeForm, setRouteForm] = useState({
    from_entity: MUDH_ENTITIES[1],
    to_entity: MUDH_ENTITIES[19],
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
    if (user?.id) {
      const { data: profileData } = await supabase.from('profiles').select('*, departments(name)').eq('id', user.id).single();
      if (profileData) setProfile(profileData);
    }
    const { data: docsData } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (docsData) setDocuments(docsData);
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
      .insert([{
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
        deadline_years: Number(deadlineYears),
        deadline_months: Number(deadlineMonths),
        deadline_days: Number(deadlineDays),
        due_date: calculatedDueDate,
        status: 'جریان',
        execution_status: 'جریان',
        scan_url: scanUrl,
        qr_code_hash: qrHash,
        custom_fields: customFieldsObj,
        department_id: profile?.department_id || null,
        created_by: user?.id || null
      }])
      .select();

    if (error) {
      setMessage('تېروتنه: ' + error.message);
    } else if (data && data.length > 0) {
      await supabase.from('document_routing').insert([{
        document_id: data[0].id,
        step_order: 1,
        from_entity: decreeSource,
        to_entity: targetEntity,
        routing_type: 'مواصلت او لومړنی حکم',
        instruction_note: ministerInstruction || 'ثبت او راجستر شو',
        estimated_days: Number(deadlineDays),
        action_scan_url: scanUrl,
        digital_signature: `${profile?.full_name || user?.email || 'کارمند ثبت'}`,
        created_by: user?.id || null
      }]);

      setMessage('حکم / سند په بریالیتوب سره ثبت شو!');
      setLetterNumber('');
      setSubject('');
      setMinisterInstruction('');
      setCustomColumns([]);
      setScanFile(null);
      await fetchUserData();
      setActiveTab('dashboard');
    }
    setSubmitting(false);
  };
  const openDocumentDetails = async (doc) => {
    setSelectedDoc(doc);
    setRouteForm({
      from_entity: doc.sender_receiver || MUDH_ENTITIES[1],
      to_entity: MUDH_ENTITIES[19],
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

    await supabase.from('document_routing').insert([{
      document_id: selectedDoc.id,
      step_order: nextStep,
      from_entity: routeForm.from_entity,
      to_entity: routeForm.to_entity,
      routing_type: routeForm.routing_type,
      instruction_note: routeForm.instruction_note,
      estimated_days: Number(routeForm.estimated_days),
      delay_reason: routeForm.delay_reason,
      action_scan_url: actionScanUrl,
      digital_signature: `${profile?.full_name || user?.email || 'کارمند'} | ${new Date().toLocaleString('en-GB')}`,
      created_by: user?.id || null
    }]);

    await supabase.from('documents').update({
      sender_receiver: routeForm.to_entity,
      execution_status: routeForm.new_status,
      status: routeForm.new_status
    }).eq('id', selectedDoc.id);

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

  const todayObj = new Date();
  const today = todayObj.toISOString().split('T')[0];

  const enrichedDocs = documents.map((d) => {
    const baseStatus = d.execution_status || d.status || 'جریان';
    const startObj = d.arrival_date ? new Date(d.arrival_date) : new Date(d.created_at);
    const dueObj = d.due_date ? new Date(d.due_date) : null;

    const elapsedDays = Math.max(0, Math.floor((todayObj - startObj) / (1000 * 60 * 60 * 24)));
    const remainingDays = dueObj ? Math.ceil((dueObj - todayObj) / (1000 * 60 * 60 * 24)) : null;

    const isOverdue = dueObj && d.due_date < today && !baseStatus.includes('تحقق');
    const computedStatus = isOverdue && baseStatus === 'جریان' ? 'جریان د ځنډ سره' : baseStatus;

    let timeHealth = 'په وخت روان دی';
    if (computedStatus === 'تحقق') timeHealth = 'پر وخت بشپړ شوی';
    else if (computedStatus === 'تحقق د ځنډ سره') timeHealth = 'له ځنډ سره بشپړ شوی';
    else if (isOverdue) timeHealth = `بحراني ځنډ (${Math.abs(remainingDays)} ورځې تېرې)`;
    else if (remainingDays !== null && remainingDays <= 3) timeHealth = `ضرب‌الاجل نږدې (${remainingDays} ورځې پاتې)`;

    return { ...d, computedStatus, isOverdue, elapsedDays, remainingDays, timeHealth };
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
            <p className="text-xs text-gray-300 mt-1">{profile?.departments?.name || 'د احکامو او مکاتیبو د تعقیب سیستم'}</p>
            <span className="inline-block mt-2 px-2 py-0.5 text-[11px] bg-[#D4AF37]/20 text-[#D4AF37] rounded">
              {profile?.full_name || user?.email || 'مدیر سیستم'}
            </span>
          </div>

          <nav className="space-y-1.5">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'dashboard' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <LayoutDashboard className="w-4 h-4" />
              <span>عمومي ډشبورډ او مدیریت زمان</span>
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
              <span>د ریاستونو ارزونه او انحراف</span>
            </button>
            <button onClick={() => setShowReportModal(true)} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm hover:bg-[#112240] text-[#D4AF37] transition">
              <Printer className="w-4 h-4" />
              <span>د وزیر صاحب ګزارش (PDF)</span>
            </button>
            <button onClick={() => setActiveTab('library')} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'library' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <BookOpen className="w-4 h-4" />
              <span>تشکیل (۷۸ ریاستونه) او رهنما</span>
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
              <h1 className="text-2xl font-bold text-[#0A192F]">د احکامو تعقیب او د وخت مدیریت</h1>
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
                    <th className="p-3">موضوع</th>
                    <th className="p-3">مسئول ریاست</th>
                    <th className="p-3">مواصلت / سررسید</th>
                    <th className="p-3">مدیریت زمان</th>
                    <th className="p-3">حالت</th>
                    <th className="p-3">اجراات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredDocs.length === 0 ? (
                    <tr><td colSpan="7" className="p-6 text-center text-gray-500">هیڅ سند ونه موندل شو.</td></tr>
                  ) : (
                    filteredDocs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold text-[#0A192F]">{doc.letter_number}</td>
                        <td className="p-3">
                          <span className="font-medium block">{doc.subject}</span>
                          <span className="text-[11px] text-gray-500">{doc.doc_category || doc.type}</span>
                        </td>
                        <td className="p-3 text-xs text-blue-700 font-medium">{doc.sender_receiver}</td>
                        <td className="p-3 text-xs font-mono">
                          <div>شروع: {doc.arrival_date || '-'}</div>
                          <div className="font-bold text-[#0A192F]">پای: {doc.due_date || '-'}</div>
                        </td>
                        <td className="p-3 text-xs">
                          <div className="text-gray-600">سپری شوي: {doc.elapsedDays} ورځې</div>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded font-bold ${doc.isOverdue ? 'bg-red-100 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                            {doc.timeHealth}
                          </span>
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
            {message && <div className="p-3 rounded bg-blue-50 text-blue-800 text-sm font-bold">{message}</div>}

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
                    <option value="اشد عاجل">اشد عاجل</option>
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
                  <label className="block font-bold text-[#0A192F] mb-1">لومړنۍ ارجاع (۷۸ معینیتونه او ریاستونه):</label>
                  <select value={targetEntity} onChange={(e) => setTargetEntity(e.target.value)} className="w-full border rounded p-2 bg-white">
                    {MUDH_ENTITIES.map((ent) => <option key={ent} value={ent}>{ent}</option>)}
                  </select>
                </div>
              </div>

              <div className="border-t border-b py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A192F]">اضافي ستونونه / فیلډونه (اختیاري)</span>
                  <button type="button" onClick={handleAddColumn} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg flex items-center gap-1 font-bold">
                    <Plus className="w-3.5 h-3.5" /> نوی فیلډ اضافه کول
                  </button>
                </div>
                {customColumns.map((col, idx) => (
                  <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                    <input type="text" placeholder="د فیلډ نوم" value={col.name} onChange={(e) => handleColumnChange(idx, 'name', e.target.value)} className="col-span-2 border rounded p-2" />
                    <input type="text" placeholder="معلومات" value={col.value} onChange={(e) => handleColumnChange(idx, 'value', e.target.value)} className="col-span-2 border rounded p-2" />
                    <button type="button" onClick={() => handleRemoveColumn(idx)} className="text-red-600 p-2"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-medium mb-1">د اصلي سند سکن یا فایل (PDF / انځور)</label>
                <input type="file" onChange={(e) => setScanFile(e.target.files[0])} className="w-full border rounded-lg p-2 text-xs" />
              </div>

              <button type="submit" disabled={submitting} className="w-full bg-[#0A192F] text-[#D4AF37] py-3 rounded-xl font-bold text-base hover:bg-[#112240] transition">
                {submitting ? 'په حال د ثبتولو...' : 'ثبتول او راجستر کول'}
              </button>
            </form>
          </div>
        )}
        {activeTab === 'letter' && (
          <div className="max-w-4xl bg-white p-6 rounded-xl shadow space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-xl font-bold text-[#0A192F]">رسمي مکتوب جوړوونکی (له QR کوډ سره)</h2>
              <button onClick={() => window.print()} className="bg-[#0A192F] text-[#D4AF37] px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                <Printer className="w-4 h-4" /> چاپ / PDF
              </button>
            </div>
            <div className="grid md:grid-cols-3 gap-4 text-sm print:hidden">
              <div>
                <label className="block mb-1 font-medium">مخاطب ریاست / اداره:</label>
                <select value={letterDraft.toEntity} onChange={(e) => setLetterDraft({ ...letterDraft, toEntity: e.target.value })} className="w-full border rounded p-2">
                  {MUDH_ENTITIES.map((ent) => <option key={ent} value={ent}>{ent}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-medium">د مکتوب ګڼه:</label>
                <input type="text" value={letterDraft.letterNo} onChange={(e) => setLetterDraft({ ...letterDraft, letterNo: e.target.value })} className="w-full border rounded p-2" />
              </div>
              <div>
                <label className="block mb-1 font-medium">نېټه:</label>
                <input type="date" value={letterDraft.letterDate} onChange={(e) => setLetterDraft({ ...letterDraft, letterDate: e.target.value })} className="w-full border rounded p-2" />
              </div>
              <div className="md:col-span-3">
                <label className="block mb-1 font-medium">موضوع:</label>
                <input type="text" value={letterDraft.subject} onChange={(e) => setLetterDraft({ ...letterDraft, subject: e.target.value })} className="w-full border rounded p-2" />
              </div>
              <div className="md:col-span-3">
                <label className="block mb-1 font-medium">د مکتوب متن:</label>
                <textarea rows="5" value={letterDraft.body} onChange={(e) => setLetterDraft({ ...letterDraft, body: e.target.value })} className="w-full border rounded p-2" />
              </div>
            </div>

            <div className="border-2 border-gray-800 p-8 rounded-lg bg-white space-y-6 mt-4">
              <div className="flex justify-between items-center border-b-2 border-black pb-4">
                <div className="text-right text-xs space-y-1">
                  <p className="font-bold">د افغانستان اسلامي امارت</p>
                  <p className="font-bold">د کور او ښار جوړولو وزارت</p>
                  <p>د مقام دفتر ریاست</p>
                </div>
                <div className="text-center">
                  <ShieldCheck className="w-10 h-10 mx-auto text-[#0A192F]" />
                  <p className="text-xs font-bold mt-1">بسم الله الرحمن الرحیم</p>
                </div>
                <div className="text-left text-xs space-y-1">
                  <p>ګڼه: {letterDraft.letterNo || '---'}</p>
                  <p>نېټه: {letterDraft.letterDate}</p>
                  <QRCodeSVG value={`MUDH-LETTER-${letterDraft.letterNo || 'DRAFT'}`} size={48} />
                </div>
              </div>
              <div className="space-y-4 text-sm leading-7">
                <p className="font-bold">محترم {letterDraft.toEntity} ته!</p>
                <p className="font-bold">موضوع: {letterDraft.subject || '---'}</p>
                <p className="whitespace-pre-line">{letterDraft.body || 'د مکتوب متن دلته راځي...'}</p>
              </div>
              <div className="pt-8 text-left text-sm font-bold">
                <p>والسلام</p>
                <p className="mt-2">{letterDraft.signerTitle}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="bg-white p-6 rounded-xl shadow space-y-4">
            <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3">د ریاستونو د اجرااتو او مدیریت زمان لنډیز</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <p className="text-sm text-emerald-800">د تحقق فیصدي</p>
                <p className="text-3xl font-bold text-emerald-700 mt-1">
                  {stats.total > 0 ? Math.round(((stats.completedOnTime + stats.completedDelayed) / stats.total) * 100) : 0}%
                </p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                <p className="text-sm text-blue-800">په جریان کې اسناد</p>
                <p className="text-3xl font-bold text-blue-700 mt-1">{stats.inProgress}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                <p className="text-sm text-red-800">د ځنډ سره مخ اسناد</p>
                <p className="text-3xl font-bold text-red-700 mt-1">{stats.delayed}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="bg-white p-6 rounded-xl shadow space-y-6">
            <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl text-xs space-y-1.5 leading-6">
              <h3 className="font-bold text-sm text-[#0A192F]">د احکامو او هدایاتو د پیګیري کاري رهنمود:</h3>
              <p>• <strong>اشد عاجل:</strong> باید تر ۲۴ ساعتونو پورې لومړني اجراات او راپور یې ثبت شي.</p>
              <p>• <strong>عاجل:</strong> باید تر ۳ کاري ورځو پورې بشپړ او پایله یې سیستم ته پورته شي.</p>
              <p>• <strong>عادي او ګزارش طلب:</strong> د ټاکل شوي ضرب‌الاجل تر ختمېدو مخکې باید د تحقق اسناد ضمیمه شي.</p>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3 mb-4">د وزارت تشکیل (۷۸ مرکزي او ولایتي ریاستونه - ۱۴۰۵)</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {MUDH_ENTITIES.map((ent, idx) => (
                  <div key={idx} className="p-2.5 bg-gray-50 rounded border flex items-center gap-2">
                    <span className="font-bold text-[#0A192F]">{idx + 1}.</span>
                    <span>{ent}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
      {selectedDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0A192F]">تعقیب او ارجاع: {selectedDoc.subject}</h3>
                <p className="text-xs text-gray-500">ګڼه: {selectedDoc.letter_number} | اوسنی ځای: {selectedDoc.sender_receiver}</p>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="p-1 text-gray-500 hover:text-black"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto bg-gray-50 p-3 rounded-lg text-xs">
              <p className="font-bold text-[#0A192F]">د ارجاعاتو تاریخچه:</p>
              {routingHistory.map((step, i) => (
                <div key={i} className="p-2 bg-white rounded border">
                  <span className="font-bold">{step.step_order}. له {step.from_entity} → {step.to_entity}</span>
                  <p className="text-gray-600 mt-1">{step.instruction_note}</p>
                  {step.delay_reason && <p className="text-red-600 mt-0.5">د ځنډ علت: {step.delay_reason}</p>}
                </div>
              ))}
            </div>

            <form onSubmit={handleForwardDocument} className="space-y-3 text-sm border-t pt-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">بل ریاست ته ارجاع:</label>
                  <select value={routeForm.to_entity} onChange={(e) => setRouteForm({ ...routeForm, to_entity: e.target.value })} className="w-full border rounded p-2">
                    {MUDH_ENTITIES.map((ent) => <option key={ent} value={ent}>{ent}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">نوی حالت:</label>
                  <select value={routeForm.new_status} onChange={(e) => setRouteForm({ ...routeForm, new_status: e.target.value })} className="w-full border rounded p-2">
                    <option value="جریان">جریان</option>
                    <option value="تحقق">تحقق</option>
                    <option value="تحقق د ځنډ سره">تحقق د ځنډ سره</option>
                    <option value="تعلیق حالت">تعلیق حالت</option>
                    <option value="د حکم خلاف">د حکم خلاف</option>
                  </select>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">د اجرااتو شرحه / هدایت:</label>
                  <input type="text" required value={routeForm.instruction_note} onChange={(e) => setRouteForm({ ...routeForm, instruction_note: e.target.value })} className="w-full border rounded p-2" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">د ځنډ علت (که ځنډ شوی وي):</label>
                  <input type="text" placeholder="اختیاري" value={routeForm.delay_reason} onChange={(e) => setRouteForm({ ...routeForm, delay_reason: e.target.value })} className="w-full border rounded p-2" />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="w-full bg-[#0A192F] text-[#D4AF37] py-2.5 rounded-lg font-bold">
                {submitting ? 'ثبتېږي...' : 'ارجاع او حالت ثبتول'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-[#0A192F]">د وزیر صاحب لپاره تحلیلي او مدیریت زمان راپور</h3>
              <button onClick={() => setShowReportModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-sm space-y-2">
              <p>ټول ثبت شوي احکام او اسناد: <strong>{stats.total}</strong></p>
              <p>تحقق موندلي (په وخت): <strong className="text-emerald-700">{stats.completedOnTime}</strong></p>
              <p>تحقق د ځنډ سره: <strong className="text-teal-700">{stats.completedDelayed}</strong></p>
              <p>په جریان کې: <strong className="text-blue-700">{stats.inProgress}</strong></p>
              <p>د ځنډ سره مخ اسناد: <strong className="text-red-600">{stats.delayed}</strong></p>
            </div>
            <button onClick={() => window.print()} className="w-full bg-[#0A192F] text-[#D4AF37] py-2.5 rounded-lg font-bold">چاپ / PDF</button>
          </div>
        </div>
      )}
    </div>
  );
}
