import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from './supabaseClient.js';
import { QRCodeSVG } from 'qrcode.react';
import mudhLogo from '../MUDH LOG.jpg';
import ieaLogo from '../EMART LOGO.jpg';
import {
  PlusCircle, BookOpen, LogOut, LayoutDashboard,
  ArrowLeftRight, Printer, Search, X, Plus, Trash2,
  FileSignature, BarChart3, ShieldCheck, ChevronDown,
  ChevronUp, MoreVertical, AlertTriangle, CheckCircle,
  Clock, AlertCircle, Archive, ExternalLink
} from 'lucide-react';

const DOC_TYPES = [
  'ps.decree_order',
  'ps.ministerial_directive',
  'ps.official_letter',
  'ps.public_complaint',
  'ps.report',
  'ps.proposal',
  'ps.complaint_petition',
  'ps.inquiry',
  'ps.decree_resolution',
  'ps.contract_mou',
];

const DECREE_SOURCES = [
  'ps.source_emir',
  'ps.source_pm',
  'ps.source_economic_commission',
  'ps.source_admin_commission',
  'ps.source_gdd',
  'ps.source_other_ministries',
];

const MUDH_ENTITIES = [
  'ps.entity_ministry',
  'ps.entity_minister_office',
  'ps.entity_internal_audit',
  'ps.entity_policy_planning',
  'ps.entity_coordination_provinces',
  'ps.entity_technical_archive',
  'ps.entity_legal_affairs',
  'ps.entity_institute_urban_housing',
  'ps.entity_darul_ensha',
  'ps.entity_technical_advisory',
  'ps.entity_vizah_board',
  'ps.entity_urban_affairs_deputy',
  'ps.entity_historic_cities',
  'ps.entity_survey_gis',
  'ps.entity_general_urban_planning',
  'ps.entity_urban_studies_national',
  'ps.entity_detailed_planning',
  'ps.entity_urban_infrastructure_design',
  'ps.entity_unplanned_areas',
  'ps.entity_housing_deputy',
  'ps.entity_investment_affairs',
  'ps.entity_housing_urban_operations',
  'ps.entity_general_building_design',
  'ps.entity_engineering_landscape_design',
  'ps.entity_building_design_facilities',
  'ps.entity_technical_infrastructure_design',
  'ps.entity_measurement_evaluation',
  'ps.entity_general_property_projects',
  'ps.entity_property_housing',
  'ps.entity_compliance_management',
  'ps.entity_loans_housing_fund',
  'ps.entity_new_kabul_city',
  'ps.entity_technical_new_kabul',
  'ps.entity_financial_admin_deputy',
  'ps.entity_quality_control',
  'ps.entity_urban_violations',
  'ps.entity_construction_supervision',
  'ps.entity_laboratory',
  'ps.entity_hr',
  'ps.entity_finance',
  'ps.entity_admin',
  'ps.entity_procurement',
  'ps.entity_public_relations',
  'ps.entity_it',
  'ps.entity_dawah_guidance',
  'ps.entity_kapisa',
  'ps.entity_parwan',
  'ps.entity_wardak',
  'ps.entity_logar',
  'ps.entity_nangarhar',
  'ps.entity_laghman',
  'ps.entity_panjshir',
  'ps.entity_baghlan',
  'ps.entity_bamyan',
  'ps.entity_ghazni',
  'ps.entity_paktika',
  'ps.entity_paktia',
  'ps.entity_khost',
  'ps.entity_kunar',
  'ps.entity_nuristan',
  'ps.entity_badakhshan',
  'ps.entity_takhar',
  'ps.entity_kunduz',
  'ps.entity_samangan',
  'ps.entity_balkh',
  'ps.entity_sar_e_pul',
  'ps.entity_ghor',
  'ps.entity_daykundi',
  'ps.entity_uruzgan',
  'ps.entity_zabul',
  'ps.entity_kandahar',
  'ps.entity_jawzjan',
  'ps.entity_faryab',
  'ps.entity_helmand',
  'ps.entity_badghis',
  'ps.entity_herat',
  'ps.entity_farah',
  'ps.entity_nimroz',
];

const PRIORITY_OPTIONS = [
  'ps.priority_normal',
  'ps.priority_urgent',
  'ps.priority_very_urgent',
  'ps.priority_report_required',
  'ps.priority_confidential',
];

const STATUS_OPTIONS = [
  'ps.status_in_progress',
  'ps.status_completed',
  'ps.status_completed_delayed',
  'ps.status_suspended',
  'ps.status_violated',
];

const ROUTING_TYPES = [
  'ps.routing_primary',
  'ps.routing_secondary',
  'ps.routing_review',
  'ps.routing_approval',
  'ps.routing_archive',
];

function StatCard({ title, count, border, onClick, icon, color }) {
  return (
    <button
      onClick={onClick}
      className={`bg-white p-4 rounded-xl shadow border-l-4 ${border} cursor-pointer hover:shadow-md transition flex items-center gap-3 group`}
      type="button"
    >
      <div className={`p-3 rounded-lg ${color} group-hover:scale-105 transition-transform`}>
        {icon && <icon className="w-6 h-6 text-white" />}
      </div>
      <div className="flex-1 min-w-0 text-left rtl:text-right">
        <p className="text-xs text-gray-500 rtl:text-right">{title}</p>
        <p className="text-xl font-bold text-[#0A192F] mt-1">{count}</p>
      </div>
    </button>
  );
}

function StatusBadge({ status, t }) {
  const statusConfig = useMemo(() => {
    switch (status) {
      case t.dashboard.status.completed:
        return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
      case t.dashboard.status.completedDelayed:
        return { bg: 'bg-teal-100', text: 'text-teal-700', icon: CheckCircle };
      case t.dashboard.status.inProgress:
        return { bg: 'bg-blue-100', text: 'text-blue-700', icon: Clock };
      case t.dashboard.status.delayed:
        return { bg: 'bg-red-100', text: 'text-red-700', icon: AlertTriangle };
      case t.dashboard.status.suspended:
        return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Archive };
      case t.dashboard.status.violated:
        return { bg: 'bg-rose-100', text: 'text-rose-700', icon: AlertCircle };
      default:
        return { bg: 'bg-gray-100', text: 'text-gray-700', icon: null };
    }
  }, [status, t]);

  const Icon = statusConfig.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${statusConfig.bg} ${statusConfig.text}`}>
      {Icon && <Icon className="w-3 h-3" />}
      {status}
    </span>
  );
}

function TimeHealthBadge({ health, t }) {
  const config = useMemo(() => {
    if (health === t.dashboard.timeHealth.completedOnTime) return { bg: 'bg-emerald-50', text: 'text-emerald-700' };
    if (health === t.dashboard.timeHealth.completedDelayed) return { bg: 'bg-teal-50', text: 'text-teal-700' };
    if (health.includes(t.dashboard.timeHealth.critical.split(' ')[0])) return { bg: 'bg-red-50', text: 'text-red-700' };
    if (health.includes(t.dashboard.timeHealth.nearDeadline.split(' ')[0])) return { bg: 'bg-amber-50', text: 'text-amber-700' };
    return { bg: 'bg-emerald-50', text: 'text-emerald-700' };
  }, [health, t]);

  return (
    <span className={`inline-block px-2 py-0.5 rounded font-bold text-xs ${config.bg} ${config.text}`}>
      {health}
    </span>
  );
}

export default function Dashboard({ user, profile, onLogout, lang, setLang, t }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyMyDept, setOnlyMyDept] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Create Document State
  const [docCategory, setDocCategory] = useState(DOC_TYPES[0]);
  const [letterNumber, setLetterNumber] = useState('');
  const [decreeDate, setDecreeDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [decreeSource, setDecreeSource] = useState(DECREE_SOURCES[0]);
  const [issuerAuthority, setIssuerAuthority] = useState(MUDH_ENTITIES[4]);
  const [arrivalDate, setArrivalDate] = useState(new Date().toISOString().split('T')[0]);
  const [ministerInstruction, setMinisterInstruction] = useState('');
  const [priority, setPriority] = useState(PRIORITY_OPTIONS[0]);
  const [deadlineYears, setDeadlineYears] = useState(0);
  const [deadlineMonths, setDeadlineMonths] = useState(0);
  const [deadlineDays, setDeadlineDays] = useState(15);
  const [targetEntity, setTargetEntity] = useState(MUDH_ENTITIES[1]);
  const [scanFile, setScanFile] = useState(null);
  const [customColumns, setCustomColumns] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  // Document Detail Modal State
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [routingHistory, setRoutingHistory] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);

  // Letter Generator State
  const [letterDraft, setLetterDraft] = useState({
    toEntity: MUDH_ENTITIES[10],
    letterNo: '',
    letterDate: new Date().toISOString().split('T')[0],
    subject: '',
    body: '',
    signerTitle: 'ps.signer_minister',
  });

  // Routing Form State
  const [routeForm, setRouteForm] = useState({
    from_entity: MUDH_ENTITIES[1],
    to_entity: MUDH_ENTITIES[18],
    routing_type: ROUTING_TYPES[0],
    instruction_note: '',
    estimated_days: 5,
    delay_reason: '',
    new_status: STATUS_OPTIONS[0],
  });
  const [routeFile, setRouteFile] = useState(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    const { data: docsData } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (docsData) setDocuments(docsData);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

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
        type: t[docCategory] || docCategory,
        doc_category: t[docCategory] || docCategory,
        letter_number: letterNumber,
        subject: subject,
        sender_receiver: t[targetEntity] || targetEntity,
        decree_source: t[decreeSource] || decreeSource,
        issuer_authority: t[issuerAuthority] || issuerAuthority,
        decree_date: decreeDate,
        arrival_date: arrivalDate,
        minister_instruction: ministerInstruction,
        urgency: t[priority] || priority,
        priority: t[priority] || priority,
        deadline_years: Number(deadlineYears),
        deadline_months: Number(deadlineMonths),
        deadline_days: Number(deadlineDays),
        due_date: calculatedDueDate,
        status: t.dashboard.status.inProgress,
        execution_status: t.dashboard.status.inProgress,
        scan_url: scanUrl,
        qr_code_hash: qrHash,
        custom_fields: customFieldsObj,
        department_id: profile?.department_id || null,
        created_by: user?.id || null
      }])
      .select();

    if (error) {
      setMessage(t.common.error + ': ' + error.message);
    } else if (data && data.length > 0) {
      await supabase.from('document_routing').insert([{
        document_id: data[0].id,
        step_order: 1,
        from_entity: t[decreeSource] || decreeSource,
        to_entity: t[targetEntity] || targetEntity,
        routing_type: t.create.fields.routing_primary || 'مواصلت او لومړنی حکم',
        instruction_note: ministerInstruction || t.create.fields.registered || 'ثبت او راجستر شو',
        estimated_days: Number(deadlineDays),
        action_scan_url: scanUrl,
        digital_signature: `${profile?.full_name || user?.email || t.common.user}`,
        created_by: user?.id || null
      }]);

      setMessage(t.create.success);
      setLetterNumber('');
      setSubject('');
      setMinisterInstruction('');
      setCustomColumns([]);
      setScanFile(null);
      await fetchDocuments();
      setActiveTab('dashboard');
    }
    setSubmitting(false);
  };

  const openDocumentDetails = async (doc) => {
    setSelectedDoc(doc);
    setRouteForm({
      from_entity: doc.sender_receiver || MUDH_ENTITIES[1],
      to_entity: MUDH_ENTITIES[18],
      routing_type: ROUTING_TYPES[0],
      instruction_note: '',
      estimated_days: 5,
      delay_reason: '',
      new_status: doc.execution_status || t.dashboard.status.inProgress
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
      digital_signature: `${profile?.full_name || user?.email || t.common.user} | ${new Date().toLocaleString('en-GB')}`,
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
    fetchDocuments();
    setSubmitting(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (onLogout) onLogout();
  };

  const todayObj = new Date();
  const today = todayObj.toISOString().split('T')[0];

  const enrichedDocs = useMemo(() => documents.map((d) => {
    const baseStatus = d.execution_status || d.status || t.dashboard.status.inProgress;
    const startObj = d.arrival_date ? new Date(d.arrival_date) : new Date(d.created_at);
    const dueObj = d.due_date ? new Date(d.due_date) : null;

    const elapsedDays = Math.max(0, Math.floor((todayObj - startObj) / (1000 * 60 * 60 * 24)));
    const remainingDays = dueObj ? Math.ceil((dueObj - todayObj) / (1000 * 60 * 60 * 24)) : null;

    const isOverdue = dueObj && d.due_date < today && !baseStatus.includes(t.dashboard.status.completed.split(' ')[0]);
    const computedStatus = isOverdue && baseStatus === t.dashboard.status.inProgress ? `${t.dashboard.status.inProgress} د ځنډ سره` : baseStatus;

    let timeHealth = t.dashboard.timeHealth.onTime;
    if (computedStatus === t.dashboard.status.completed) timeHealth = t.dashboard.timeHealth.completedOnTime;
    else if (computedStatus === `${t.dashboard.status.completed} د ځنډ سره`) timeHealth = t.dashboard.timeHealth.completedDelayed;
    else if (isOverdue) timeHealth = `${t.dashboard.timeHealth.critical} (${Math.abs(remainingDays)} ${t.common.days})`;
    else if (remainingDays !== null && remainingDays <= 3) timeHealth = `${t.dashboard.timeHealth.nearDeadline} (${remainingDays} ${t.common.days})`;

    return { ...d, computedStatus, isOverdue, elapsedDays, remainingDays, timeHealth };
  }), [documents, today, t]);

  const stats = useMemo(() => ({
    total: enrichedDocs.length,
    completedOnTime: enrichedDocs.filter((d) => d.computedStatus === t.dashboard.status.completed).length,
    completedDelayed: enrichedDocs.filter((d) => d.computedStatus === `${t.dashboard.status.completed} د ځنډ سره`).length,
    inProgress: enrichedDocs.filter((d) => d.computedStatus === t.dashboard.status.inProgress).length,
    delayed: enrichedDocs.filter((d) => d.computedStatus === `${t.dashboard.status.inProgress} د ځنډ سره`).length,
    suspended: enrichedDocs.filter((d) => d.computedStatus === t.dashboard.status.suspended).length,
    violated: enrichedDocs.filter((d) => d.computedStatus === t.dashboard.status.violated).length
  }), [enrichedDocs, t]);

  const filteredDocs = useMemo(() => enrichedDocs.filter((doc) => {
    const matchesSearch =
      (doc.subject || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.letter_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (doc.sender_receiver || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || doc.computedStatus === statusFilter;
    const matchesDept = !onlyMyDept || (profile?.departments?.name && doc.sender_receiver === profile.departments.name);
    return matchesSearch && matchesStatus && matchesDept;
  }), [enrichedDocs, searchTerm, statusFilter, onlyMyDept, profile]);

  if (loading) {
    return (
      <div dir={t.dir} className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#C8A24A] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[#0F172A] font-medium">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  const LangSwitcher = ({ className = '' }) => (
    <div className={`inline-flex items-center gap-1 pill-gold px-1 py-1 rounded-full ${className}`} role="group" aria-label="Select language">
      {[
        { code: 'ps', label: 'پښتو' },
        { code: 'dr', label: 'دری' },
        { code: 'en', label: 'English' }
      ].map(({ code, label }, idx) => (
        <React.Fragment key={code}>
          {idx > 0 && <span className="text-[#C8A24A] px-1" aria-hidden="true">|</span>}
          <button
            type="button"
            onClick={() => setLang(code)}
            className={`px-3 py-1.5 rounded-full font-semibold text-sm transition-all duration-200 ${
              lang === code ? 'bg-[#0F172A] text-white shadow-md' : 'text-[#1F2937] bg-transparent hover:bg-[#F1F5F9]'
            }`}
            aria-pressed={lang === code}
            aria-label={label}
          >
            {label}
          </button>
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div dir={t.dir} className="min-h-screen bg-gray-100 flex flex-col md:flex-row" style={{ fontFamily: t.isRtl ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', Tahoma, serif" : "'Plus Jakarta Sans', Tahoma, sans-serif" }}>
      <aside className={`w-full md:w-64 bg-[#0A192F] text-white flex flex-col justify-between p-4 shadow-xl print:hidden fixed md:static inset-y-0 left-0 z-50 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="border-b border-[#D4AF37]/30 pb-4 w-full">
              <h2 className="text-lg font-bold text-[#D4AF37]">{t.sidebar.title}</h2>
              <p className="text-xs text-gray-300 mt-1">{t.sidebar.subtitle}</p>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-2 text-gray-400 hover:text-white"
              aria-label={t.common.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mb-6 p-3 bg-[#112240] rounded-lg">
            <p className="text-xs text-gray-400">{t.common.user}</p>
            <p className="font-medium text-sm truncate">{profile?.full_name || user?.email || t.sidebar.userRole}</p>
            <span className="inline-block mt-1 px-2 py-0.5 text-[11px] bg-[#D4AF37]/20 text-[#D4AF37] rounded">
              {profile?.departments?.name || t.common.all_departments}
            </span>
          </div>

          <nav className="space-y-1.5" aria-label="Main navigation">
            <button onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'dashboard' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <LayoutDashboard className="w-4 h-4" />
              <span>{t.sidebar.nav.dashboard}</span>
            </button>
            <button onClick={() => { setActiveTab('create'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'create' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <PlusCircle className="w-4 h-4" />
              <span>{t.sidebar.nav.create}</span>
            </button>
            <button onClick={() => { setActiveTab('letter'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'letter' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <FileSignature className="w-4 h-4" />
              <span>{t.sidebar.nav.letter}</span>
            </button>
            <button onClick={() => { setActiveTab('analytics'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'analytics' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <BarChart3 className="w-4 h-4" />
              <span>{t.sidebar.nav.analytics}</span>
            </button>
            <button onClick={() => { setShowReportModal(true); setSidebarOpen(false); }} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm hover:bg-[#112240] text-[#D4AF37] transition">
              <Printer className="w-4 h-4" />
              <span>{t.sidebar.nav.report}</span>
            </button>
            <button onClick={() => { setActiveTab('library'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${activeTab === 'library' ? 'bg-[#D4AF37] text-[#0A192F] font-bold' : 'hover:bg-[#112240]'}`}>
              <BookOpen className="w-4 h-4" />
              <span>{t.sidebar.nav.library}</span>
            </button>
          </nav>
        </div>

        <button onClick={handleSignOut} className="mt-6 w-full flex items-center justify-center gap-2 bg-red-600/80 hover:bg-red-600 text-white py-2 rounded-lg text-sm transition">
          <LogOut className="w-4 h-4" />
          <span>{t.sidebar.logout}</span>
        </button>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <main className="flex-1 flex flex-col md:ml-0">
        <header className="w-full bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3 sticky top-0 z-30 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="md:hidden p-2 text-gray-600 hover:text-gray-900"
                aria-label="Open menu"
              >
                <LayoutDashboard className="w-6 h-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full border border-[#C8A24A] overflow-hidden flex-shrink-0">
                  <img src={mudhLogo} alt="MUDH" className="w-full h-full object-cover" />
                </div>
                <div className="w-8 h-8 rounded-full border border-[#C8A24A] overflow-hidden flex-shrink-0">
                  <img src={ieaLogo} alt="IEA" className="w-full h-full object-cover" />
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F192F] hidden sm:block">{t.dashboard.title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <LangSwitcher />
              <div className="hidden sm:block w-px h-6 bg-gray-300"></div>
              <span className="text-sm text-gray-600 font-medium">{profile?.departments?.name || t.common.all_departments}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <h2 className="text-2xl font-bold text-[#0A192F]">{t.dashboard.title}</h2>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  {profile?.departments?.name && (
                    <button
                      onClick={() => setOnlyMyDept(!onlyMyDept)}
                      className={`px-4 py-2 rounded-lg text-sm font-bold border transition ${onlyMyDept ? 'bg-[#D4AF37] text-[#0A192F]' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
                    >
                      {onlyMyDept ? t.dashboard.showAll : t.dashboard.showMyDept}
                    </button>
                  )}
                  <button onClick={() => setActiveTab('create')} className="bg-[#0A192F] text-[#D4AF37] px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2">
                    <PlusCircle className="w-4 h-4" /> {t.dashboard.newDocument}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
                <StatCard title={t.dashboard.stats.total} count={stats.total} border="border-[#0A192F]" onClick={() => setStatusFilter('ALL')} icon={FileSignature} color="bg-[#0A192F]" />
                <StatCard title={t.dashboard.stats.completedOnTime} count={stats.completedOnTime} border="border-emerald-600" onClick={() => setStatusFilter(t.dashboard.status.completed)} icon={CheckCircle} color="bg-emerald-600" />
                <StatCard title={t.dashboard.stats.completedDelayed} count={stats.completedDelayed} border="border-teal-600" onClick={() => setStatusFilter(`${t.dashboard.status.completed} د ځنډ سره`)} icon={CheckCircle} color="bg-teal-600" />
                <StatCard title={t.dashboard.stats.inProgress} count={stats.inProgress} border="border-blue-600" onClick={() => setStatusFilter(t.dashboard.status.inProgress)} icon={Clock} color="bg-blue-600" />
                <StatCard title={t.dashboard.stats.delayed} count={stats.delayed} border="border-red-600" onClick={() => setStatusFilter(`${t.dashboard.status.inProgress} د ځنډ سره`)} icon={AlertTriangle} color="bg-red-600" />
                <StatCard title={t.dashboard.stats.suspended} count={stats.suspended} border="border-amber-500" onClick={() => setStatusFilter(t.dashboard.status.suspended)} icon={Archive} color="bg-amber-500" />
                <StatCard title={t.dashboard.stats.violated} count={stats.violated} border="border-rose-700" onClick={() => setStatusFilter(t.dashboard.status.violated)} icon={AlertCircle} color="bg-rose-700" />
              </div>

              <div className="bg-white p-3 rounded-xl shadow flex items-center gap-3">
                <Search className="text-gray-400 w-5 h-5 flex-shrink-0" />
                <input
                  type="text"
                  placeholder={t.dashboard.searchPlaceholder}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-sm outline-none bg-transparent"
                />
              </div>

              <div className="bg-white rounded-xl shadow overflow-x-auto">
                <table className="w-full text-sm" role="grid">
                  <thead className="bg-[#0A192F] text-[#D4AF37]">
                    <tr>
                      <th className="p-3 font-medium">{t.dashboard.table.number}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.subject}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.department}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.routing}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.timeManagement}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.status}</th>
                      <th className="p-3 font-medium">{t.dashboard.table.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredDocs.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-6 text-center text-gray-500">{t.common.noData}</td>
                      </tr>
                    ) : (
                      filteredDocs.map((doc) => (
                        <tr key={doc.id} className="hover:bg-gray-50">
                          <td className="p-3 font-mono font-bold text-[#0A192F] whitespace-nowrap">{doc.letter_number}</td>
                          <td className="p-3 max-w-xs">
                            <span className="font-medium block truncate">{doc.subject}</span>
                            <span className="text-[11px] text-gray-500">{doc.doc_category || doc.type}</span>
                          </td>
                          <td className="p-3 text-xs text-blue-700 font-medium truncate max-w-[150px]">{doc.sender_receiver}</td>
                          <td className="p-3 text-xs font-mono whitespace-nowrap">
                            <div>{t.dashboard.table.startDate}: {doc.arrival_date || '-'}</div>
                            <div className="font-bold text-[#0A192F]">{t.dashboard.table.dueDate}: {doc.due_date || '-'}</div>
                          </td>
                          <td className="p-3 text-xs">
                            <div className="text-gray-600">{t.dashboard.table.elapsedDays}: {doc.elapsedDays} {t.common.days}</div>
                            <TimeHealthBadge health={doc.timeHealth} t={t} />
                          </td>
                          <td className="p-3">
                            <StatusBadge status={doc.computedStatus} t={t} />
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => openDocumentDetails(doc)}
                              className="bg-[#0A192F] text-[#D4AF37] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-[#112240] transition"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" /> {t.dashboard.table.trackBtn}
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
            <div className="max-w-4xl bg-white p-6 rounded-xl shadow space-y-6 animate-fade-in">
              <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3">{t.create.title}</h2>
              {message && <div className="p-3 rounded bg-blue-50 text-blue-800 text-sm font-bold">{message}</div>}

              <form onSubmit={handleCreateDocument} className="space-y-5 text-sm" noValidate>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.type} <span className="text-red-500">*</span></label>
                    <select value={docCategory} onChange={(e) => setDocCategory(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                      {DOC_TYPES.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.letterNumber} <span className="text-red-500">*</span></label>
                    <input type="text" required value={letterNumber} onChange={(e) => setLetterNumber(e.target.value)} className="w-full border rounded-lg p-2.5" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.decreeDate} <span className="text-red-500">*</span></label>
                    <input type="date" required value={decreeDate} onChange={(e) => setDecreeDate(e.target.value)} className="w-full border rounded-lg p-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block font-medium mb-1">{t.create.fields.subject} <span className="text-red-500">*</span></label>
                  <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full border rounded-lg p-2.5" />
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.decreeSource}</label>
                    <select value={decreeSource} onChange={(e) => setDecreeSource(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                      {DECREE_SOURCES.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.issuerAuthority}</label>
                    <input type="text" value={issuerAuthority} onChange={(e) => setIssuerAuthority(e.target.value)} className="w-full border rounded-lg p-2.5" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.arrivalDate}</label>
                    <input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} className="w-full border rounded-lg p-2.5" />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block font-medium mb-1">{t.create.fields.ministerInstruction}</label>
                    <input type="text" value={ministerInstruction} onChange={(e) => setMinisterInstruction(e.target.value)} className="w-full border rounded-lg p-2.5" />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.priority}</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full border rounded-lg p-2.5 bg-gray-50">
                      {PRIORITY_OPTIONS.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border">
                  <div>
                    <label className="block font-bold text-[#0A192F] mb-2">{t.create.fields.deadline}</label>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t.create.fields.years}</label>
                        <input type="number" min="0" placeholder="0" value={deadlineYears} onChange={(e) => setDeadlineYears(e.target.value)} className="w-full border rounded p-2" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t.create.fields.months}</label>
                        <input type="number" min="0" placeholder="0" value={deadlineMonths} onChange={(e) => setDeadlineMonths(e.target.value)} className="w-full border rounded p-2" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">{t.create.fields.days}</label>
                        <input type="number" min="0" placeholder="15" value={deadlineDays} onChange={(e) => setDeadlineDays(e.target.value)} className="w-full border rounded p-2" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">{t.create.fields.targetEntity}</label>
                    <select value={targetEntity} onChange={(e) => setTargetEntity(e.target.value)} className="w-full border rounded p-2 bg-white">
                      {MUDH_ENTITIES.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                    </select>
                  </div>
                </div>

                <div className="border-t border-b py-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0A192F]">{t.create.fields.customFields}</span>
                    <button type="button" onClick={handleAddColumn} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg flex items-center gap-1 font-bold">
                      <Plus className="w-3.5 h-3.5" /> {t.create.fields.addField}
                    </button>
                  </div>
                  {customColumns.map((col, idx) => (
                    <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                      <input type="text" placeholder={t.create.fields.fieldName} value={col.name} onChange={(e) => handleColumnChange(idx, 'name', e.target.value)} className="col-span-2 border rounded p-2" />
                      <input type="text" placeholder={t.create.fields.fieldValue} value={col.value} onChange={(e) => handleColumnChange(idx, 'value', e.target.value)} className="col-span-2 border rounded p-2" />
                      <button type="button" onClick={() => handleRemoveColumn(idx)} className="text-red-600 p-2 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-medium mb-1">{t.create.fields.scanFile}</label>
                  <input type="file" onChange={(e) => setScanFile(e.target.files[0])} className="w-full border rounded-lg p-2 text-xs" />
                </div>

                <button type="submit" disabled={submitting} className="w-full bg-[#0A192F] text-[#D4AF37] py-3 rounded-xl font-bold text-base hover:bg-[#112240] transition">
                  {submitting ? t.create.submitting : t.create.submit}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'letter' && (
            <div className="max-w-4xl bg-white p-6 rounded-xl shadow space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b pb-3 gap-3">
                <h2 className="text-xl font-bold text-[#0A192F]">{t.letter.title}</h2>
                <button onClick={() => window.print()} className="bg-[#0A192F] text-[#D4AF37] px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                  <Printer className="w-4 h-4" /> {t.letter.print}
                </button>
              </div>
              <div className="grid md:grid-cols-3 gap-4 text-sm print:hidden">
                <div>
                  <label className="block mb-1 font-medium">{t.letter.fields.toEntity}</label>
                  <select value={letterDraft.toEntity} onChange={(e) => setLetterDraft({ ...letterDraft, toEntity: e.target.value })} className="w-full border rounded p-2">
                    {MUDH_ENTITIES.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">{t.letter.fields.letterNo}</label>
                  <input type="text" value={letterDraft.letterNo} onChange={(e) => setLetterDraft({ ...letterDraft, letterNo: e.target.value })} className="w-full border rounded p-2" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">{t.letter.fields.letterDate}</label>
                  <input type="date" value={letterDraft.letterDate} onChange={(e) => setLetterDraft({ ...letterDraft, letterDate: e.target.value })} className="w-full border rounded p-2" />
                </div>
                <div className="md:col-span-3">
                  <label className="block mb-1 font-medium">{t.letter.fields.subject}</label>
                  <input type="text" value={letterDraft.subject} onChange={(e) => setLetterDraft({ ...letterDraft, subject: e.target.value })} className="w-full border rounded p-2" />
                </div>
                <div className="md:col-span-3">
                  <label className="block mb-1 font-medium">{t.letter.fields.body}</label>
                  <textarea rows="5" value={letterDraft.body} onChange={(e) => setLetterDraft({ ...letterDraft, body: e.target.value })} className="w-full border rounded p-2" />
                </div>
              </div>

              <div className="border-2 border-gray-800 p-8 rounded-lg bg-white space-y-6 mt-4 print:hidden">
                <div className="flex justify-between items-center border-b-2 border-black pb-4">
                  <div className="flex items-center gap-2 text-right rtl:text-right text-xs space-y-1">
                    <div className="w-10 h-10 rounded-full border border-[#C8A24A] overflow-hidden flex-shrink-0">
                      <img src={mudhLogo} alt="MUDH" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-bold">{t.letter.preview.header}</p>
                      <p className="font-bold">{t.letter.preview.ministry}</p>
                      <p>{t.letter.preview.office}</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <ShieldCheck className="w-10 h-10 mx-auto text-[#0A192F]" />
                    <p className="text-xs font-bold mt-1 nastaliq">{t.bismillah}</p>
                  </div>
                  <div className="flex items-center gap-2 text-left rtl:text-left text-xs space-y-1">
                    <div>
                      <p>{t.letter.fields.letterNo}: {letterDraft.letterNo || '---'}</p>
                      <p>{t.letter.fields.letterDate}: {letterDraft.letterDate}</p>
                      <QRCodeSVG value={`MUDH-LETTER-${letterDraft.letterNo || 'DRAFT'}`} size={48} />
                    </div>
                    <div className="w-10 h-10 rounded-full border border-[#C8A24A] overflow-hidden flex-shrink-0">
                      <img src={ieaLogo} alt="IEA" className="w-full h-full object-cover" />
                    </div>
                  </div>
                </div>
                <div className="space-y-4 text-sm leading-7">
                  <p className="font-bold">{t.letter.preview.to} {t[letterDraft.toEntity] || letterDraft.toEntity}!</p>
                  <p className="font-bold">{t.letter.preview.subject} {letterDraft.subject || '---'}</p>
                  <p className="whitespace-pre-line">{letterDraft.body || t.letter.preview.body_placeholder}</p>
                </div>
                <div className="pt-8 text-left rtl:text-left text-sm font-bold">
                  <p>{t.letter.preview.regards}</p>
                  <p className="mt-2">{t[letterDraft.signerTitle] || letterDraft.signerTitle}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="bg-white p-6 rounded-xl shadow space-y-4 animate-fade-in">
              <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3">{t.analytics.title}</h2>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                  <p className="text-sm text-emerald-800">{t.analytics.completionRate}</p>
                  <p className="text-3xl font-bold text-emerald-700 mt-1">
                    {stats.total > 0 ? Math.round(((stats.completedOnTime + stats.completedDelayed) / stats.total) * 100) : 0}%
                  </p>
                </div>
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <p className="text-sm text-blue-800">{t.analytics.inProgress}</p>
                  <p className="text-3xl font-bold text-blue-700 mt-1">{stats.inProgress}</p>
                </div>
                <div className="p-4 bg-red-50 rounded-xl border border-red-200">
                  <p className="text-sm text-red-800">{t.analytics.delayed}</p>
                  <p className="text-3xl font-bold text-red-700 mt-1">{stats.delayed}</p>
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <h3 className="font-bold text-[#0A192F] mb-3">{t.common.department_performance}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100 text-gray-700">
                      <tr>
                        <th className="p-3 text-left rtl:text-right font-medium">{t.dashboard.table.department}</th>
                        <th className="p-3 text-center font-medium">{t.dashboard.stats.total}</th>
                        <th className="p-3 text-center font-medium">{t.dashboard.stats.completedOnTime}</th>
                        <th className="p-3 text-center font-medium">{t.dashboard.stats.delayed}</th>
                        <th className="p-3 text-center font-medium">{t.analytics.completionRate}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {MUDH_ENTITIES.slice(0, 20).map((ent) => {
                        const deptDocs = enrichedDocs.filter(d => d.sender_receiver === ent || d.sender_receiver === t[ent]);
                        const deptTotal = deptDocs.length;
                        const deptCompleted = deptDocs.filter(d => d.computedStatus === t.dashboard.status.completed).length;
                        const deptDelayed = deptDocs.filter(d => d.computedStatus === `${t.dashboard.status.inProgress} د ځنډ سره`).length;
                        const rate = deptTotal > 0 ? Math.round((deptCompleted / deptTotal) * 100) : 0;
                        return (
                          <tr key={ent} className="hover:bg-white">
                            <td className="p-3 text-left rtl:text-right text-xs">{t[ent] || ent}</td>
                            <td className="p-3 text-center">{deptTotal}</td>
                            <td className="p-3 text-center text-emerald-700">{deptCompleted}</td>
                            <td className="p-3 text-center text-red-700">{deptDelayed}</td>
                            <td className="p-3 text-center font-bold">{rate}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'library' && (
            <div className="bg-white p-6 rounded-xl shadow space-y-6 animate-fade-in">
              <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl text-xs space-y-1.5 leading-6">
                <h3 className="font-bold text-sm text-[#0A192F]">{t.library.guide}</h3>
                <p>• <strong>{t.library.rules.veryUrgent.split(':')[0]}:</strong> {t.library.rules.veryUrgent.split(':').slice(1).join(':')}</p>
                <p>• <strong>{t.library.rules.urgent.split(':')[0]}:</strong> {t.library.rules.urgent.split(':').slice(1).join(':')}</p>
                <p>• <strong>{t.library.rules.normal.split(':')[0]}:</strong> {t.library.rules.normal.split(':').slice(1).join(':')}</p>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#0A192F] border-b pb-3 mb-4">{t.library.title}</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {MUDH_ENTITIES.map((ent, idx) => (
                    <div key={idx} className="p-2.5 bg-gray-50 rounded border flex items-center gap-2">
                      <span className="font-bold text-[#0A192F]">{idx + 1}.</span>
                      <span>{t[ent] || ent}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {selectedDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto" onClick={(e) => { if (e.target === e.currentTarget) setSelectedDoc(null); }}>
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0A192F]">{t.detail.title} {selectedDoc.subject}</h3>
                <p className="text-xs text-gray-500">{t.dashboard.table.number}: {selectedDoc.letter_number} | {t.dashboard.table.department}: {selectedDoc.sender_receiver}</p>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="p-1 text-gray-500 hover:text-black" aria-label={t.detail.close}><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto bg-gray-50 p-3 rounded-lg text-xs">
              <p className="font-bold text-[#0A192F] mb-2">{t.detail.history}</p>
              {routingHistory.length === 0 ? (
                <p className="text-gray-500 text-center py-4">{t.common.no_history}</p>
              ) : (
                routingHistory.map((step, i) => (
                  <div key={i} className="p-2 bg-white rounded border">
                    <span className="font-bold">{step.step_order}. {t.detail.step} {t[step.from_entity] || step.from_entity} {t.detail.to} {t[step.to_entity] || step.to_entity}</span>
                    <p className="text-gray-600 mt-1">{step.instruction_note}</p>
                    {step.delay_reason && <p className="text-red-600 mt-0.5">{t.detail.delayReason} {step.delay_reason}</p>}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleForwardDocument} className="space-y-3 text-sm border-t pt-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.detail.newStatus}</label>
                  <select value={routeForm.new_status} onChange={(e) => setRouteForm({ ...routeForm, new_status: e.target.value })} className="w-full border rounded p-2">
                    {STATUS_OPTIONS.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.detail.to}</label>
                  <select value={routeForm.to_entity} onChange={(e) => setRouteForm({ ...routeForm, to_entity: e.target.value })} className="w-full border rounded p-2">
                    {MUDH_ENTITIES.map((key) => <option key={key} value={key}>{t[key] || key}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">{t.detail.instruction}</label>
                  <input type="text" required value={routeForm.instruction_note} onChange={(e) => setRouteForm({ ...routeForm, instruction_note: e.target.value })} className="w-full border rounded p-2" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t.detail.delayReason}</label>
                  <input type="text" placeholder={t.common.optional} value={routeForm.delay_reason} onChange={(e) => setRouteForm({ ...routeForm, delay_reason: e.target.value })} className="w-full border rounded p-2" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">{t.create.fields.scanFile}</label>
                <input type="file" onChange={(e) => setRouteFile(e.target.files[0])} className="w-full border rounded p-2 text-xs" />
              </div>
              <button type="submit" disabled={submitting} className="w-full bg-[#0A192F] text-[#D4AF37] py-2.5 rounded-lg font-bold">
                {submitting ? t.detail.submitting : t.detail.forwardBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={(e) => { if (e.target === e.currentTarget) setShowReportModal(false); }}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-[#0A192F]">{t.report.title}</h3>
              <button onClick={() => setShowReportModal(false)} className="p-1 text-gray-500 hover:text-black" aria-label={t.report.close}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-sm space-y-2">
              <p>{t.report.total} <strong>{stats.total}</strong></p>
              <p>{t.report.completedOnTime} <strong className="text-emerald-700">{stats.completedOnTime}</strong></p>
              <p>{t.report.completedDelayed} <strong className="text-teal-700">{stats.completedDelayed}</strong></p>
              <p>{t.report.inProgress} <strong className="text-blue-700">{stats.inProgress}</strong></p>
              <p>{t.report.delayed} <strong className="text-red-600">{stats.delayed}</strong></p>
            </div>
            <button onClick={() => window.print()} className="w-full bg-[#0A192F] text-[#D4AF37] py-2.5 rounded-lg font-bold">{t.report.print}</button>
          </div>
        </div>
      )}
    </div>
  );
}