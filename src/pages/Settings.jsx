import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Compass, 
  CreditCard, 
  Plug, 
  Plus, 
  Trash2, 
  Check, 
  RefreshCw, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Save, 
  AlertCircle, 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Award, 
  Lock, 
  Sparkles, 
  X,
  Search,
  ArrowRight,
  QrCode,
  Send,
  CheckCircle2,
  Copy,
  Smartphone,
  Shield,
  FileCode2,
  Layers
} from 'lucide-react';
import { 
  getTeamMembers, 
  addTeamMember, 
  removeTeamMember, 
  getCurrentUser,
  updateUserPassword
} from '../services/api';
import { 
  getOrganizationConfig, 
  saveOrganizationConfig, 
  getMountainGuides, 
  saveMountainGuide,
  deleteMountainGuide, 
  getMetaConfig, 
  saveMetaConfig, 
  testMetaConnection,
  generateUpiPaymentDetails,
  sendHostingerDiagnosticPing,
  DEFAULT_TRANSIT_HUBS
} from '../services/organizationService';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';

// Standalone Vector Instagram Icon
function InstagramIcon({ size = 15, className = "" }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
    </svg>
  );
}

export default function Settings({ defaultTab = 'team' }) {
  const { showAlert, showConfirm } = useDialog();
  const { refreshSettings } = useCompanySettings();

  // Normalize default tab ('members' / 'roles' / 'team' -> 'team')
  const resolvedTab = (defaultTab === 'members' || defaultTab === 'roles') ? 'team' : (defaultTab || 'team');
  const [activeTab, setActiveTab] = useState(resolvedTab);

  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [dbSyncStatus, setDbSyncStatus] = useState('Checking connection...');

  // ── TAB 1: TEAM & ACCESS CONTROL ──
  const [teamMembers, setTeamMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Operations Lead');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  // ── TAB 2: MOUNTAIN GUIDES & FIELD LEADERS ──
  const [mountainGuides, setMountainGuides] = useState([]);
  const [guideSearch, setGuideSearch] = useState('');
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [editingGuideId, setEditingGuideId] = useState(null);
  const [guideFormData, setGuideFormData] = useState({
    name: '',
    phone: '',
    role: 'High-Altitude Expedition Leader',
    base_hub: 'Sankri / Dehradun',
    certifications: 'NIM Uttarkashi (Advance), IMF Certified',
    emergency_contact: '',
    assigned_routes: 'Kedarkantha, Har Ki Dun',
    status: 'Active'
  });

  // ── TAB 3: BRAND & OPERATIONAL HUBS ──
  const [brandForm, setBrandForm] = useState({
    company_name: 'Olixora',
    company_tagline: 'Plan Less, Explore More',
    company_website: 'https://olixoratravels.com',
    company_address: 'Giridih, Jharkhand - 815301',
    support_email: 'info@olixoratravels.com',
    booking_email: 'customercare@olixoratravels.com',
    logo_url: '',
    signature_url: '',
    transit_hubs: DEFAULT_TRANSIT_HUBS
  });
  const [newHubInput, setNewHubInput] = useState('');
  const [logoPreviewBg, setLogoPreviewBg] = useState('light'); // 'light' | 'dark'
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // ── TAB 4: REMITTANCE, INVOICING & LEGAL PROTOCOLS ──
  const [financeForm, setFinanceForm] = useState({
    bank_name: 'HDFC Bank',
    account_name: 'Olixora Travels',
    account_number: '50200089123456',
    ifsc_code: 'HDFC0001234',
    branch: 'Dehradun Alpine Branch',
    upi_id: 'olixora@okaxis',
    gstin: '05AAAAO0000A1Z5',
    advance_amount_default: 500,
    settlement_timing: 'Day 01 Rendezvous arrival via UPI / Cash',
    terms_text: ''
  });
  const [isSavingFinance, setIsSavingFinance] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // ── TAB 5: CONNECTED SYSTEMS & COMMUNICATIONS ──
  const [metaForm, setMetaForm] = useState({
    ig_handle: 'olixora_travels',
    meta_token: '',
    ig_business_id: '',
    auto_sync_24h: true
  });
  const [showMetaToken, setShowMetaToken] = useState(false);
  const [isTestingMeta, setIsTestingMeta] = useState(false);
  const [metaTestResult, setMetaTestResult] = useState(null);
  const [isSavingMeta, setIsSavingMeta] = useState(false);

  // SMTP Test Diagnostics
  const [testRecipientEmail, setTestRecipientEmail] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState(null);

  // Password Update
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Load Organization Data on Mount
  useEffect(() => {
    loadAllOrganizationData();
  }, []);

  async function loadAllOrganizationData() {
    try {
      setLoading(true);
      const [user, members, orgConfig, guides, meta] = await Promise.all([
        getCurrentUser().catch(() => null),
        getTeamMembers().catch(() => []),
        getOrganizationConfig(),
        getMountainGuides(),
        getMetaConfig()
      ]);

      setCurrentUser(user);
      if (user?.email && !testRecipientEmail) {
        setTestRecipientEmail(user.email);
      }

      setTeamMembers(Array.isArray(members) ? members : []);
      setMountainGuides(Array.isArray(guides) ? guides : []);

      if (orgConfig) {
        setBrandForm({
          company_name: orgConfig.company_name || 'Olixora',
          company_tagline: orgConfig.company_tagline || 'Plan Less, Explore More',
          company_website: orgConfig.company_website || 'https://olixoratravels.com',
          company_address: orgConfig.company_address || 'Giridih, Jharkhand - 815301',
          support_email: orgConfig.support_email || 'info@olixoratravels.com',
          booking_email: orgConfig.booking_email || 'customercare@olixoratravels.com',
          logo_url: orgConfig.logo_url || '',
          signature_url: orgConfig.signature_url || '',
          transit_hubs: orgConfig.transit_hubs || DEFAULT_TRANSIT_HUBS
        });

        setFinanceForm({
          bank_name: orgConfig.bank_details?.bank_name || 'HDFC Bank',
          account_name: orgConfig.bank_details?.account_name || 'Olixora Travels',
          account_number: orgConfig.bank_details?.account_number || '',
          ifsc_code: orgConfig.bank_details?.ifsc_code || '',
          branch: orgConfig.bank_details?.branch || '',
          upi_id: orgConfig.bank_details?.upi_id || 'olixora@okaxis',
          gstin: orgConfig.bank_details?.gstin || '',
          advance_amount_default: orgConfig.advance_amount_default ?? 500,
          settlement_timing: orgConfig.settlement_timing || 'Day 01 Rendezvous arrival via UPI / Cash',
          terms_text: orgConfig.terms_text || ''
        });
      }

      if (meta) {
        setMetaForm(meta);
      }

      setDbSyncStatus('Cloud Synchronized');
    } catch (err) {
      console.error('Error loading organization data:', err);
      setDbSyncStatus('Local Cache Mode');
    } finally {
      setLoading(false);
    }
  }

  // ── TEAM MEMBER ACTIONS ──
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      showAlert('Email Required', 'Please enter a valid work email address.', 'warning');
      return;
    }

    try {
      setIsSendingInvite(true);
      await addTeamMember({
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        first_name: inviteFirstName.trim() || inviteEmail.split('@')[0],
        last_name: inviteLastName.trim() || ''
      });

      showAlert('Team Member Added', `${inviteEmail} has been granted access with ${inviteRole} permissions.`, 'success');
      setInviteEmail('');
      setInviteFirstName('');
      setInviteLastName('');
      
      const updated = await getTeamMembers().catch(() => []);
      setTeamMembers(updated);
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSendingInvite(false);
    }
  };

  const handleRemoveMember = async (id, name) => {
    const confirmed = await showConfirm(
      'Revoke Workspace Access', 
      `Are you sure you want to revoke CRM access for ${name}?`, 
      'Revoke Access', 
      true
    );
    if (!confirmed) return;

    try {
      await removeTeamMember(id);
      showAlert('Access Revoked', `${name} has been removed from workspace operators.`, 'success');
      setTeamMembers(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 6) {
      showAlert('Password Length', 'Password must be at least 6 characters.', 'warning');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showAlert('Password Mismatch', 'New password and confirmation do not match.', 'warning');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await updateUserPassword(passwordForm.newPassword);
      showAlert('Password Updated', 'Your operator credentials have been securely updated.', 'success');
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // ── MOUNTAIN GUIDES ACTIONS ──
  const handleOpenAddGuide = () => {
    setEditingGuideId(null);
    setGuideFormData({
      name: '',
      phone: '',
      role: 'High-Altitude Expedition Leader',
      base_hub: 'Sankri / Dehradun',
      certifications: 'NIM Uttarkashi (Advance), IMF Certified',
      emergency_contact: '',
      assigned_routes: '',
      status: 'Active'
    });
    setIsGuideModalOpen(true);
  };

  const handleOpenEditGuide = (guide) => {
    setEditingGuideId(guide.id);
    setGuideFormData({
      name: guide.name || '',
      phone: guide.phone || '',
      role: guide.role || 'High-Altitude Expedition Leader',
      base_hub: guide.base_hub || 'Sankri / Dehradun',
      certifications: guide.certifications || '',
      emergency_contact: guide.emergency_contact || '',
      assigned_routes: guide.assigned_routes || '',
      status: guide.status || 'Active'
    });
    setIsGuideModalOpen(true);
  };

  const handleSaveGuideSubmit = async (e) => {
    e.preventDefault();
    if (!guideFormData.name.trim() || !guideFormData.phone.trim()) {
      showAlert('Required Fields', 'Guide full name and primary phone/WhatsApp number are required.', 'warning');
      return;
    }

    try {
      const guidePayload = {
        ...guideFormData,
        id: editingGuideId || undefined
      };

      const saved = await saveMountainGuide(guidePayload);
      showAlert(
        editingGuideId ? 'Guide Updated' : 'Guide Registered',
        `${saved.name} is saved to Olixora field operations.`,
        'success'
      );

      const refreshed = await getMountainGuides();
      setMountainGuides(refreshed);
      setIsGuideModalOpen(false);
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  const handleDeleteGuideConfirm = async (id, name) => {
    const confirmed = await showConfirm(
      'Remove Mountain Guide',
      `Are you sure you want to delete ${name} from field operations directory?`,
      'Remove',
      true
    );
    if (confirmed) {
      await deleteMountainGuide(id);
      setMountainGuides(prev => prev.filter(g => g.id !== id));
      showAlert('Removed', `${name} has been removed from active rosters.`, 'success');
    }
  };

  const handleToggleGuideStatus = async (guide) => {
    const nextStatus = guide.status === 'Active' ? 'On-Expedition' : (guide.status === 'On-Expedition' ? 'Off-Duty' : 'Active');
    const updated = { ...guide, status: nextStatus };
    await saveMountainGuide(updated);
    setMountainGuides(prev => prev.map(g => g.id === guide.id ? updated : g));
  };

  // ── BRAND & TRANSIT HUBS ACTIONS ──
  const handleAddHub = () => {
    if (!newHubInput.trim()) return;
    const clean = newHubInput.trim().toUpperCase();
    if (!brandForm.transit_hubs.includes(clean)) {
      setBrandForm(prev => ({
        ...prev,
        transit_hubs: [...prev.transit_hubs, clean]
      }));
    }
    setNewHubInput('');
  };

  const handleRemoveHub = (hubToRemove) => {
    setBrandForm(prev => ({
      ...prev,
      transit_hubs: prev.transit_hubs.filter(h => h !== hubToRemove)
    }));
  };

  const handleSaveBrand = async (e) => {
    e.preventDefault();
    try {
      setIsSavingBrand(true);
      const res = await saveOrganizationConfig({
        ...brandForm,
        bank_details: {
          bank_name: financeForm.bank_name,
          account_name: financeForm.account_name,
          account_number: financeForm.account_number,
          ifsc_code: financeForm.ifsc_code,
          branch: financeForm.branch,
          upi_id: financeForm.upi_id,
          gstin: financeForm.gstin
        },
        advance_amount_default: financeForm.advance_amount_default,
        settlement_timing: financeForm.settlement_timing,
        terms_text: financeForm.terms_text
      });

      refreshSettings();
      showAlert('Brand Saved', `Brand settings and transit hubs updated successfully (${res.mode} mode).`, 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingBrand(false);
    }
  };

  // ── REMITTANCE & FINANCE ACTIONS ──
  const handleSaveFinance = async (e) => {
    e.preventDefault();
    try {
      setIsSavingFinance(true);
      const res = await saveOrganizationConfig({
        ...brandForm,
        bank_details: {
          bank_name: financeForm.bank_name,
          account_name: financeForm.account_name,
          account_number: financeForm.account_number,
          ifsc_code: financeForm.ifsc_code,
          branch: financeForm.branch,
          upi_id: financeForm.upi_id,
          gstin: financeForm.gstin
        },
        advance_amount_default: financeForm.advance_amount_default,
        settlement_timing: financeForm.settlement_timing,
        terms_text: financeForm.terms_text
      });

      refreshSettings();
      showAlert('Remittance Standards Saved', `Bank remittance, UPI ID, and mountain legal protocols saved (${res.mode} mode).`, 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingFinance(false);
    }
  };

  // ── META GRAPH API ACTIONS ──
  const handleTestMetaConnection = async () => {
    if (!metaForm.meta_token) {
      showAlert('Token Required', 'Please enter your Meta Graph API Access Token before testing.', 'warning');
      return;
    }

    try {
      setIsTestingMeta(true);
      setMetaTestResult(null);

      const res = await testMetaConnection(metaForm.meta_token, metaForm.ig_business_id);
      setMetaTestResult(res);

      if (res.success) {
        showAlert('Meta API Verified', `Successfully connected to ${res.accountName}!`, 'success');
      } else {
        showAlert('Meta Connection Failed', res.error, 'error');
      }
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsTestingMeta(false);
    }
  };

  const handleSaveMeta = (e) => {
    e.preventDefault();
    try {
      setIsSavingMeta(true);
      saveMetaConfig(metaForm);
      showAlert('Meta Settings Saved', 'Instagram Graph API configuration updated and active for live polling.', 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingMeta(false);
    }
  };

  // ── SMTP TEST DIAGNOSTIC ACTION ──
  const handleSendTestSmtpPing = async () => {
    if (!testRecipientEmail || !testRecipientEmail.includes('@')) {
      showAlert('Valid Email Required', 'Please enter a valid recipient email to receive the test ping.', 'warning');
      return;
    }

    try {
      setIsSendingTestEmail(true);
      setSmtpTestResult(null);

      const res = await sendHostingerDiagnosticPing(testRecipientEmail);
      setSmtpTestResult(res);

      if (res.success) {
        showAlert('SMTP Verified', res.message, 'success');
      } else {
        showAlert('SMTP Relay Notice', res.error, 'warning');
      }
    } catch (err) {
      setSmtpTestResult({ success: false, error: err.message });
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  // Founder super admin representation
  const founderRecord = {
    id: 'founder',
    first_name: 'Taoqeer',
    last_name: 'Sarwer',
    email: 'taoqeersarwer.co@gmail.com',
    role: 'Founder & Super Admin',
    status: 'Owner'
  };

  const allDisplayMembers = [
    founderRecord,
    ...teamMembers.filter(m => m.email !== founderRecord.email)
  ].filter(m => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return `${m.first_name || ''} ${m.last_name || ''} ${m.email || ''}`.toLowerCase().includes(q);
  });

  const filteredGuides = mountainGuides.filter(g => {
    if (!guideSearch.trim()) return true;
    const q = guideSearch.toLowerCase();
    return `${g.name || ''} ${g.role || ''} ${g.base_hub || ''} ${g.assigned_routes || ''}`.toLowerCase().includes(q);
  });

  // Real-time Dynamic UPI QR Code
  const upiDetails = generateUpiPaymentDetails({
    upiId: financeForm.upi_id || 'olixora@okaxis',
    payeeName: brandForm.company_name || 'Olixora Travels',
    amount: financeForm.advance_amount_default,
    transactionNote: 'Olixora Mountain Expedition Advance'
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans animate-fadeIn">
      
      {/* ── 1. PAGE HERO HEADER WITH METRICS & STATUS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
              Organization &amp; Standards Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/25 shadow-2xs">
              Operations Center
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-1.5 font-normal">
            Enterprise administration: team permissions, field leaders, remittance ledgers, and communication gateways.
          </p>
        </div>

        {/* Status Indicators Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E5E7EB] text-xs shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[#6B7280]">Status:</span>
            <span className="font-bold text-[#111827]">{dbSyncStatus}</span>
          </div>
          
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF3ED] border border-[#1E5338]/20 text-xs text-[#1E5338] shadow-2xs">
            <Shield size={13} className="text-[#1E5338]" />
            <span className="font-semibold text-[11px] truncate max-w-[190px]">
              {currentUser?.email || 'taoqeersarwer.co@gmail.com'}
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. THE 5 OPERATIONAL PILLARS (NAVIGATION TABS) ── */}
      <div className="flex items-center gap-2 sm:gap-3 text-xs border-b border-[#EBECEB] pb-3 overflow-x-auto no-scrollbar flex-nowrap w-full">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`tab-pill shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'team'
              ? 'bg-[#1E5338] text-white shadow-xs'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <Users size={14} className="shrink-0" />
          <span className="hidden sm:inline">Team &amp; Access</span>
          <span className="sm:hidden">Team</span>
          <span className={`text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full ${
            activeTab === 'team' ? 'bg-white/20 text-white' : 'bg-[#EAF3ED] text-[#1E5338]'
          }`}>
            {allDisplayMembers.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('guides')}
          className={`tab-pill shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'guides'
              ? 'bg-[#1E5338] text-white shadow-xs'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <Award size={14} className="shrink-0" />
          <span className="hidden sm:inline">Mountain Guides</span>
          <span className="sm:hidden">Guides</span>
          <span className={`text-[10px] font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full ${
            activeTab === 'guides' ? 'bg-white/20 text-white' : 'bg-[#EAF3ED] text-[#1E5338]'
          }`}>
            {mountainGuides.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('brand')}
          className={`tab-pill shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'brand'
              ? 'bg-[#1E5338] text-white shadow-xs'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <Compass size={14} className="shrink-0" />
          <span className="hidden sm:inline">Brand &amp; Basecamps</span>
          <span className="sm:hidden">Brand</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`tab-pill shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'finance'
              ? 'bg-[#1E5338] text-white shadow-xs'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <CreditCard size={14} className="shrink-0" />
          <span className="hidden sm:inline">Remittance &amp; UPI</span>
          <span className="sm:hidden">Finance</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className={`tab-pill shrink-0 px-3 sm:px-3.5 py-2 rounded-xl font-bold cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
            activeTab === 'integrations'
              ? 'bg-[#1E5338] text-white shadow-xs'
              : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <Plug size={14} className="shrink-0" />
          <span className="hidden sm:inline">Gateways &amp; APIs</span>
          <span className="sm:hidden">Integrations</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        </button>
      </div>

      {/* ── 3. PILLAR 1: TEAM & ACCESS CONTROL ── */}
      {activeTab === 'team' && (
        <div key="team" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-tab-enter">
          
          {/* Left Column (8 cols): Staff Directory */}
          <div className="lg:col-span-8 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-serif font-bold text-[#111827]">Workspace Staff &amp; Operators</h3>
                  <p className="text-xs text-[#6B7280]">Authenticated team members managing bookings, dossiers, and dispatch operations.</p>
                </div>
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search operators..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-[#D1D5DB] text-xs text-[#111827] outline-none focus:border-[#1E5338] w-52"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#EBECEB]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EBECEB] text-[10.5px] font-bold text-[#6B7280] uppercase tracking-wider bg-[#F9FAFB]">
                      <th className="py-3 px-3.5">OPERATOR &amp; EMAIL</th>
                      <th className="py-3 px-3.5">SYSTEM ROLE</th>
                      <th className="py-3 px-3.5">PERMISSION SCOPE</th>
                      <th className="py-3 px-3.5 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBECEB]">
                    {allDisplayMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[#F9FAFB] transition-colors">
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-[#1E5338]/10 text-[#1E5338] font-bold text-xs flex items-center justify-center shrink-0">
                              {(m.first_name || m.email || 'O')[0].toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-[#111827] block text-xs">
                                {m.first_name} {m.last_name}
                              </span>
                              <span className="text-[11px] text-[#6B7280] font-mono">{m.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            m.id === 'founder' 
                              ? 'bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/30' 
                              : (m.role?.includes('Admin') ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200')
                          }`}>
                            {m.role || 'Operations Lead'}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-[11px] text-[#4B5563] font-medium">
                          {m.id === 'founder' ? 'Full Authority (Root)' : 'Expedition Management & Invoices'}
                        </td>
                        <td className="py-3 px-3.5 text-right">
                          {m.id !== 'founder' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id, `${m.first_name} ${m.last_name}`)}
                              className="p-1.5 text-[#9CA3AF] hover:text-rose-600 transition-colors rounded-lg hover:bg-rose-50 cursor-pointer"
                              title="Revoke access"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (4 cols): Grant Access & Security */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Grant Workspace Access Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-lg font-serif font-bold text-[#111827] tracking-tight">
                Grant Workspace Access
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 mb-4">
                Register a new operational staff member into the Olixora organization.
              </p>

              <form onSubmit={handleAddMember} className="space-y-3.5 text-xs">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#374151] block mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="teammate@olixoratravels.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-xs font-semibold outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#374151] block mb-1">First Name</label>
                    <input
                      type="text"
                      value={inviteFirstName}
                      onChange={e => setInviteFirstName(e.target.value)}
                      placeholder="e.g. Rahul"
                      className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#374151] block mb-1">Last Name</label>
                    <input
                      type="text"
                      value={inviteLastName}
                      onChange={e => setInviteLastName(e.target.value)}
                      placeholder="e.g. Verma"
                      className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#374151] block mb-1">Operational Role</label>
                  <select
                    value={inviteRole}
                    onChange={e => setInviteRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs font-bold bg-white outline-none focus:border-[#1E5338] cursor-pointer"
                  >
                    <option value="Operations Lead">Operations Lead</option>
                    <option value="Expedition Dispatcher">Expedition Dispatcher</option>
                    <option value="Booking Agent">Booking Agent</option>
                    <option value="Super Admin">Super Admin</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSendingInvite}
                  className="w-full py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50 mt-2"
                >
                  <span>{isSendingInvite ? 'Registering...' : 'Grant Access'}</span>
                  <ArrowRight size={13} />
                </button>
              </form>
            </div>

            {/* Operator Credentials Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs text-xs space-y-3">
              <div className="flex items-center gap-2">
                <Lock size={15} className="text-[#1E5338]" />
                <h4 className="font-serif font-bold text-sm text-[#111827]">Security &amp; Password</h4>
              </div>
              <p className="text-[#6B7280] text-[11px]">Update your master login credentials for this CRM workstation.</p>
              
              <form onSubmit={handleUpdatePassword} className="space-y-2.5 pt-1">
                <input
                  type="password"
                  placeholder="New Password (min 6 chars)"
                  value={passwordForm.newPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={passwordForm.confirmPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="w-full py-2 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827] text-xs font-bold transition-colors cursor-pointer"
                >
                  {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            </div>

          </div>

        </div>
      )}

      {/* ── 4. PILLAR 2: MOUNTAIN GUIDES & FIELD LEADERS ── */}
      {activeTab === 'guides' && (
        <div key="guides" className="space-y-6 animate-tab-enter">
          
          {/* Top Filter & Register Bar */}
          <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-serif font-bold text-[#111827]">Field Leadership Directory</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/20">
                  {mountainGuides.length} Registered Leaders
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Certified high-altitude trek leaders, avalanche safety marshals, and ski instructors across Himalayan sectors.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={guideSearch}
                  onChange={e => setGuideSearch(e.target.value)}
                  placeholder="Search by name, hub, route..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-[#D1D5DB] text-xs text-[#111827] outline-none focus:border-[#1E5338] w-64"
                />
              </div>

              <button
                type="button"
                onClick={handleOpenAddGuide}
                className="px-4 py-2 rounded-xl bg-[#1E5338] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs hover:bg-[#163E2B] transition-colors cursor-pointer shrink-0"
              >
                <Plus size={14} />
                <span>Register Guide</span>
              </button>
            </div>
          </div>

          {/* Bento Grid of Mountain Guides */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGuides.map(guide => (
              <div 
                key={guide.id}
                className="p-5 rounded-2xl bg-white border border-[#EBECEB] hover:border-[#CBD5E1] shadow-2xs transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Card Header: Name, Role & Status */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="font-bold text-sm text-[#111827]">{guide.name}</h4>
                      <span className="text-[11.5px] font-semibold text-[#1E5338] block mt-0.5">
                        {guide.role}
                      </span>
                    </div>

                    {/* Status Pill Toggle */}
                    <button
                      type="button"
                      onClick={() => handleToggleGuideStatus(guide)}
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                        guide.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : (guide.status === 'On-Expedition' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-gray-100 text-gray-700')
                      }`}
                      title="Click to cycle status: Active -> On-Expedition -> Off-Duty"
                    >
                      ● {guide.status || 'Active'}
                    </button>
                  </div>

                  {/* Operational Meta */}
                  <div className="space-y-1.5 text-xs text-[#4B5563] pt-2 border-t border-[#F1F5F9]">
                    <div className="flex items-center gap-2">
                      <MapPin size={12} className="text-[#9CA3AF] shrink-0" />
                      <span>Base: <strong>{guide.base_hub}</strong></span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Phone size={12} className="text-[#9CA3AF] shrink-0" />
                      <span>
                        <a 
                          href={`https://wa.me/${(guide.phone || '').replace(/[^0-9]/g, '')}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="hover:underline text-[#059669] font-semibold"
                        >
                          {guide.phone}
                        </a>
                      </span>
                    </div>

                    {guide.certifications && (
                      <div className="flex items-start gap-2 pt-0.5">
                        <Award size={12} className="text-[#1E5338] shrink-0 mt-0.5" />
                        <span className="text-[11px] text-[#334155] leading-snug font-medium line-clamp-2">
                          {guide.certifications}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Routes & Actions */}
                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <div className="text-[10.5px] text-[#64748B] truncate max-w-[180px]">
                    Routes: <strong className="text-[#111827]">{guide.assigned_routes || 'All Routes'}</strong>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEditGuide(guide)}
                      className="px-2.5 py-1 rounded-lg bg-[#F8F9FA] hover:bg-[#E5E7EB] text-[11px] font-bold text-[#4B5563] transition-colors cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGuideConfirm(guide.id, guide.name)}
                      className="p-1 rounded-lg text-[#9CA3AF] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove guide"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>
      )}

      {/* ── 5. PILLAR 3: BRAND IDENTITY & BASECAMPS ── */}
      {activeTab === 'brand' && (
        <form key="brand" onSubmit={handleSaveBrand} className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-tab-enter">
          
          {/* Left Column (7 cols): Brand Profile & Tagline */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div>
                <h3 className="text-base font-serif font-bold text-[#111827]">Brand Identity &amp; Communications</h3>
                <p className="text-xs text-[#6B7280]">Official company credentials rendered on tax invoices, booking emails, and vouchers.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Company Trade Name
                  </label>
                  <input
                    type="text"
                    required
                    value={brandForm.company_name}
                    onChange={e => setBrandForm({ ...brandForm, company_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Official Tagline (Strict Standard)
                  </label>
                  <input
                    type="text"
                    required
                    value={brandForm.company_tagline}
                    onChange={e => setBrandForm({ ...brandForm, company_tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-extrabold text-[#1E5338] outline-none focus:border-[#1E5338]"
                  />
                  <span className="text-[10px] text-[#6B7280] mt-1 block">Strictly: "Plan Less, Explore More"</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Operations Support Email
                  </label>
                  <input
                    type="email"
                    value={brandForm.support_email}
                    onChange={e => setBrandForm({ ...brandForm, support_email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Booking Dispatch Email
                  </label>
                  <input
                    type="email"
                    value={brandForm.booking_email}
                    onChange={e => setBrandForm({ ...brandForm, booking_email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Official Website URL
                  </label>
                  <input
                    type="url"
                    value={brandForm.company_website}
                    onChange={e => setBrandForm({ ...brandForm, company_website: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Headquarters / Basecamp Transit Address
                  </label>
                  <textarea
                    rows={2}
                    value={brandForm.company_address}
                    onChange={e => setBrandForm({ ...brandForm, company_address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>
            </div>

            {/* Operational Transit Hubs Manager */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div>
                <h3 className="text-base font-serif font-bold text-[#111827]">Operational Transit Ports &amp; Hubs</h3>
                <p className="text-xs text-[#6B7280]">Centralized rendezvous transit hubs dynamically available in the Invoice Studio and Trip Inventory.</p>
              </div>

              {/* Hub Tags */}
              <div className="flex flex-wrap gap-2 pt-1">
                {brandForm.transit_hubs.map(hub => (
                  <span 
                    key={hub}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF3ED] border border-[#1E5338]/25 text-xs font-bold text-[#1E5338]"
                  >
                    <span>{hub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHub(hub)}
                      className="hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add New Hub Row */}
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newHubInput}
                  onChange={e => setNewHubInput(e.target.value)}
                  placeholder="e.g. KARCHAM / SANGLA"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-[#D1D5DB] text-xs uppercase font-bold outline-none focus:border-[#1E5338]"
                />
                <button
                  type="button"
                  onClick={handleAddHub}
                  className="px-4 py-2 rounded-xl bg-white border border-[#1E5338] text-[#1E5338] text-xs font-bold hover:bg-[#EAF3ED] transition-colors cursor-pointer shrink-0"
                >
                  + Add Transit Port
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingBrand}
              className="px-6 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{isSavingBrand ? 'Saving Brand...' : 'Save Brand Settings'}</span>
            </button>
          </div>

          {/* Right Column (5 cols): Visual Asset Vault */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <h3 className="text-base font-serif font-bold text-[#111827]">Visual Asset Vault</h3>
              <p className="text-xs text-[#6B7280]">Official vector logo and authorized director signature used in invoices and emails.</p>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Logo Asset URL
                </label>
                <input
                  type="url"
                  value={brandForm.logo_url}
                  onChange={e => setBrandForm({ ...brandForm, logo_url: e.target.value })}
                  placeholder="https://.../logo.png"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
                
                {/* Logo Preview with Light/Dark Background Toggle */}
                {brandForm.logo_url && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between mb-1 text-[11px]">
                      <span className="text-[#6B7280] font-semibold">Test Render Parity:</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setLogoPreviewBg('light')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${logoPreviewBg === 'light' ? 'bg-[#111827] text-white' : 'bg-gray-100 text-gray-700'}`}
                        >
                          Light
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoPreviewBg('dark')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${logoPreviewBg === 'dark' ? 'bg-[#111827] text-white' : 'bg-gray-100 text-gray-700'}`}
                        >
                          Dark
                        </button>
                      </div>
                    </div>
                    <div className={`p-4 rounded-xl border border-[#EBECEB] flex items-center justify-center transition-colors ${
                      logoPreviewBg === 'dark' ? 'bg-[#0E1512]' : 'bg-[#F8F9FA]'
                    }`}>
                      <img src={brandForm.logo_url} alt="Logo Preview" className="h-10 object-contain max-w-[200px]" />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Executive Signature Asset URL
                </label>
                <input
                  type="url"
                  value={brandForm.signature_url}
                  onChange={e => setBrandForm({ ...brandForm, signature_url: e.target.value })}
                  placeholder="https://.../signature.png"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
                {brandForm.signature_url && (
                  <div className="mt-2 p-3 bg-[#F8F9FA] rounded-xl border border-[#EBECEB] flex items-center justify-center">
                    <img src={brandForm.signature_url} alt="Signature Preview" className="h-12 object-contain" />
                  </div>
                )}
              </div>
            </div>
          </div>

        </form>
      )}

      {/* ── 6. PILLAR 4: REMITTANCE, INVOICING & PROTOCOLS ── */}
      {activeTab === 'finance' && (
        <form key="finance" onSubmit={handleSaveFinance} className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-tab-enter">
          
          {/* Left Column (7 cols): Bank Remittance & UPI */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div>
                <h3 className="text-base font-serif font-bold text-[#111827]">Remittance &amp; Banking Ledger</h3>
                <p className="text-xs text-[#6B7280]">Official bank details automatically rendered onto booking confirmations and A4 tax invoices.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Bank Institution Name
                  </label>
                  <input
                    type="text"
                    value={financeForm.bank_name}
                    onChange={e => setFinanceForm({ ...financeForm, bank_name: e.target.value })}
                    placeholder="HDFC Bank"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Beneficiary Account Name
                  </label>
                  <input
                    type="text"
                    value={financeForm.account_name}
                    onChange={e => setFinanceForm({ ...financeForm, account_name: e.target.value })}
                    placeholder="Olixora Travels"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={financeForm.account_number}
                    onChange={e => setFinanceForm({ ...financeForm, account_number: e.target.value })}
                    placeholder="50200088912345"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-mono font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    IFSC Routing Code
                  </label>
                  <input
                    type="text"
                    value={financeForm.ifsc_code}
                    onChange={e => setFinanceForm({ ...financeForm, ifsc_code: e.target.value.toUpperCase() })}
                    placeholder="HDFC0001234"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-mono font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Official UPI ID (Instant VPA)
                  </label>
                  <input
                    type="text"
                    value={financeForm.upi_id}
                    onChange={e => setFinanceForm({ ...financeForm, upi_id: e.target.value })}
                    placeholder="olixora@okaxis"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-bold text-[#1E5338] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    GSTIN / Tax Identification
                  </label>
                  <input
                    type="text"
                    value={financeForm.gstin}
                    onChange={e => setFinanceForm({ ...financeForm, gstin: e.target.value.toUpperCase() })}
                    placeholder="05AAAAO0000A1Z5"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-mono text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>
            </div>

            {/* Standard Legal Protocol & Terms */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-3">
              <div>
                <h3 className="text-base font-serif font-bold text-[#111827]">Mountain Operational Protocols &amp; Legal Terms</h3>
                <p className="text-xs text-[#6B7280]">Default forest clearance, park regulations, and Leave-No-Trace conditions printed on vouchers.</p>
              </div>

              <textarea
                rows={4}
                value={financeForm.terms_text}
                onChange={e => setFinanceForm({ ...financeForm, terms_text: e.target.value })}
                className="w-full p-3.5 rounded-xl border border-[#D1D5DB] text-xs text-[#374151] leading-relaxed outline-none focus:border-[#1E5338]"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingFinance}
              className="px-6 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{isSavingFinance ? 'Saving...' : 'Save Remittance Standards'}</span>
            </button>
          </div>

          {/* Right Column (5 cols): Dynamic Live UPI QR Code Generator */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Live Interactive UPI QR Card */}
            <div className="p-6 rounded-2xl bg-gradient-to-b from-[#0E1512] to-[#070B09] border border-[#1A2922] text-white shadow-xl text-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <QrCode size={16} className="text-[#34D399]" />
                  <span className="font-bold text-sm tracking-tight">Live Dynamic UPI QR</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800/60 uppercase">
                  NPCI Standard
                </span>
              </div>

              {/* QR Code Container */}
              <div className="bg-white p-3.5 rounded-2xl mx-auto w-fit shadow-2xl">
                <img 
                  src={upiDetails.qrImageUrl} 
                  alt="UPI QR Code" 
                  className="w-44 h-44 object-contain block mx-auto rounded-lg"
                />
              </div>

              {/* Scannable Details */}
              <div className="space-y-1.5 text-center text-[11px] text-[#94A3B8]">
                <div className="text-white font-bold text-xs">{upiDetails.cleanName}</div>
                <div className="font-mono text-[#34D399] font-bold">{upiDetails.cleanUpi}</div>
                <p className="text-[10px] text-[#64748B] pt-1">
                  Scannable by PhonePe, Google Pay, Paytm, or BHIM for direct advance settlements.
                </p>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(upiDetails.cleanUpi);
                    setCopiedUpi(true);
                    setTimeout(() => setCopiedUpi(false), 2500);
                  }}
                  className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedUpi ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  <span>{copiedUpi ? 'Copied VPA!' : 'Copy UPI ID'}</span>
                </button>

                <a
                  href={upiDetails.upiUrl}
                  className="px-3.5 py-2 rounded-xl bg-[#054E2B] hover:bg-[#03381F] text-xs font-bold text-[#34D399] flex items-center justify-center gap-1 transition-colors"
                >
                  <Smartphone size={13} />
                  <span>Launch</span>
                </a>
              </div>
            </div>

            {/* Advance Booking Defaults */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-3.5 text-xs">
              <h3 className="text-base font-serif font-bold text-[#111827]">Settlement Standards</h3>
              
              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Default Advance Booking Deposit (₹ INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-bold text-[#6B7280]">₹</span>
                  <input
                    type="number"
                    value={financeForm.advance_amount_default}
                    onChange={e => setFinanceForm({ ...financeForm, advance_amount_default: Number(e.target.value) || 0 })}
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-[#D1D5DB] font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Rendezvous Settlement Due Time
                </label>
                <input
                  type="text"
                  value={financeForm.settlement_timing}
                  onChange={e => setFinanceForm({ ...financeForm, settlement_timing: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                />
              </div>
            </div>

          </div>

        </form>
      )}

      {/* ── 7. PILLAR 5: CONNECTED SYSTEMS & COMMUNICATIONS ── */}
      {activeTab === 'integrations' && (
        <div key="integrations" className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-tab-enter">
          
          {/* Left Column (7 cols): Meta Graph API Integration */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Meta Graph API Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow-xs">
                    <InstagramIcon size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#111827]">Meta Graph API (Instagram Social Tracker)</h3>
                    <p className="text-xs text-[#6B7280]">Official Meta API connection for automated likes, comments, and reach analytics.</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/20">
                  @{metaForm.ig_handle || 'olixora_travels'}
                </span>
              </div>

              <form onSubmit={handleSaveMeta} className="space-y-3.5 text-xs pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Instagram Account Handle
                  </label>
                  <input
                    type="text"
                    value={metaForm.ig_handle}
                    onChange={e => setMetaForm({ ...metaForm, ig_handle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#4B5563] uppercase tracking-wider">
                      Meta Graph Access Token (User / Page Token) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowMetaToken(!showMetaToken)}
                      className="text-[11px] font-bold text-[#1E5338] flex items-center gap-1 cursor-pointer"
                    >
                      {showMetaToken ? <EyeOff size={12} /> : <Eye size={12} />}
                      <span>{showMetaToken ? 'Hide' : 'Reveal'}</span>
                    </button>
                  </div>
                  <input
                    type={showMetaToken ? 'text' : 'password'}
                    value={metaForm.meta_token}
                    onChange={e => setMetaForm({ ...metaForm, meta_token: e.target.value })}
                    placeholder="EAABwz..."
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-mono text-xs text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Instagram Business Account ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={metaForm.ig_business_id}
                    onChange={e => setMetaForm({ ...metaForm, ig_business_id: e.target.value })}
                    placeholder="178414..."
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-mono text-xs text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>

                {/* 24h Background Polling Toggle */}
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F8FAF9] border border-[#EBECEB]">
                  <div>
                    <span className="text-xs font-bold text-[#111827] block">Daily 24-Hour Automated Refresh</span>
                    <span className="text-[11px] text-[#6B7280]">Silently polls published reels for reach, engagement, and follower growth.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaForm.auto_sync_24h}
                    onChange={e => setMetaForm({ ...metaForm, auto_sync_24h: e.target.checked })}
                    className="rounded border-[#D1D5DB] text-[#1E5338] focus:ring-[#1E5338] w-4 h-4 cursor-pointer"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleTestMetaConnection}
                    disabled={isTestingMeta || !metaForm.meta_token}
                    className="px-4 py-2 rounded-xl bg-white border border-[#1E5338] text-[#1E5338] text-xs font-bold flex items-center gap-1.5 hover:bg-[#EAF3ED] transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw size={13} className={isTestingMeta ? "animate-spin" : ""} />
                    <span>{isTestingMeta ? "Testing Token..." : "Test Connection"}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingMeta}
                    className="px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save size={14} />
                    <span>{isSavingMeta ? "Saving..." : "Save Meta Config"}</span>
                  </button>
                </div>
              </form>

              {/* Test Result Display */}
              {metaTestResult && (
                <div className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                  metaTestResult.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {metaTestResult.success ? (
                    <div>
                      <strong>Verified:</strong> Connected to {metaTestResult.accountName} (ID: {metaTestResult.accountId})
                      <p className="text-[11px] mt-0.5">Automated sync will poll official Meta metrics seamlessly.</p>
                    </div>
                  ) : (
                    <div>
                      <strong>Connection Error:</strong> {metaTestResult.error}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* SQL Migration Script Notice Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border border-emerald-200/80 text-xs space-y-2">
              <div className="flex items-center gap-2">
                <FileCode2 size={16} className="text-[#054E2B]" />
                <h4 className="font-serif font-bold text-sm text-[#054E2B]">Database Migration Script Available</h4>
              </div>
              <p className="text-[#334155] text-[11.5px] leading-relaxed">
                An enterprise database migration script is prepared at <code className="bg-white/80 px-1.5 py-0.5 rounded border border-emerald-200 font-mono text-[11px]">supabase/organization_schema.sql</code> to create the dedicated <code className="font-mono font-bold">mountain_guides</code> table and extend <code className="font-mono font-bold">company_settings</code>.
              </p>
            </div>

          </div>

          {/* Right Column (5 cols): Hostinger SMTP Diagnostics & Cloud Backend */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Hostinger SMTP Relay Card with Live Test Ping */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#EBECEB]">
                <div className="flex items-center gap-1.5">
                  <Mail size={15} className="text-[#1E5338]" />
                  <span className="text-[11px] font-bold text-[#111827] uppercase tracking-wider">Hostinger Mailbox Relay</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338]">
                  Port 465 (SSL)
                </span>
              </div>

              <div>
                <span className="font-bold text-sm text-[#111827] block">smtp.hostinger.com</span>
                <span className="text-[11px] text-[#6B7280]">Sender: bookings@olixoratravels.com</span>
              </div>

              <div className="space-y-1.5 pt-1 text-[11px] text-[#4B5563]">
                <div className="flex justify-between">
                  <span>Auto-BCC Archive:</span>
                  <span className="font-bold text-[#1E5338]">info@olixoratravels.com</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Security:</span>
                  <span className="font-bold text-[#111827]">SSL / TLS Enforced</span>
                </div>
              </div>

              {/* Live SMTP Diagnostic Test Ping */}
              <div className="pt-3 border-t border-[#EBECEB] space-y-2">
                <label className="text-[11px] font-bold text-[#374151] block uppercase tracking-wider">
                  Test SMTP Connection
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={testRecipientEmail}
                    onChange={e => setTestRecipientEmail(e.target.value)}
                    placeholder="operator@example.com"
                    className="flex-1 px-3 py-1.5 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                  />
                  <button
                    type="button"
                    disabled={isSendingTestEmail}
                    onClick={handleSendTestSmtpPing}
                    className="px-3.5 py-1.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-1 shadow-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isSendingTestEmail ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                    <span>{isSendingTestEmail ? 'Sending...' : 'Send Ping'}</span>
                  </button>
                </div>

                {smtpTestResult && (
                  <div className={`p-2.5 rounded-xl text-[11px] leading-relaxed mt-2 ${
                    smtpTestResult.success 
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                      : 'bg-amber-50 text-amber-900 border border-amber-200'
                  }`}>
                    {smtpTestResult.success ? (
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-emerald-700 shrink-0" />
                        <span>{smtpTestResult.message}</span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-1.5">
                        <AlertCircle size={13} className="text-amber-700 shrink-0 mt-0.5" />
                        <span>{smtpTestResult.error}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Supabase Cloud Status Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#EBECEB]">
                <span className="text-[11px] font-bold text-[#8B98A5] uppercase tracking-wider">CLOUD BACKEND</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  Online
                </span>
              </div>

              <div>
                <span className="font-bold text-sm text-[#111827] block">Supabase Managed Postgres</span>
                <span className="text-[11px] font-mono text-[#6B7280]">zhtflsdzawpmgsyastqa</span>
              </div>

              <div className="space-y-1.5 pt-2 text-[11px] text-[#4B5563]">
                <div className="flex justify-between">
                  <span>Edge Relay (Invoice):</span>
                  <span className="font-bold text-[#1E5338]">send-booking-invoice</span>
                </div>
                <div className="flex justify-between">
                  <span>Edge Relay (Social):</span>
                  <span className="font-bold text-[#1E5338]">sync-instagram-metrics</span>
                </div>
                <div className="flex justify-between">
                  <span>Active Storage:</span>
                  <span className="font-bold text-[#111827]">avatars, invoices</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ── 8. REGISTER / EDIT MOUNTAIN GUIDE MODAL ── */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md animate-backdrop-fade" onClick={() => setIsGuideModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-[#EBECEB] animate-modal-sheet sm:animate-modal-desktop z-10">
            <div className="px-6 py-4 border-b border-[#EBECEB] flex items-center justify-between bg-[#F8F9FA]">
              <div className="flex items-center gap-2">
                <Award size={16} className="text-[#1E5338]" />
                <h3 className="text-base font-serif font-bold text-[#111827]">
                  {editingGuideId ? 'Edit Mountain Leader Profile' : 'Register Mountain Guide / Instructor'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="text-[#9CA3AF] hover:text-[#111827] p-1 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveGuideSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={guideFormData.name}
                    onChange={e => setGuideFormData({ ...guideFormData, name: e.target.value })}
                    placeholder="e.g. Virendra Rawat"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-bold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={guideFormData.phone}
                    onChange={e => setGuideFormData({ ...guideFormData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Field Operational Role
                  </label>
                  <select
                    value={guideFormData.role}
                    onChange={e => setGuideFormData({ ...guideFormData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] bg-white outline-none focus:border-[#1E5338] cursor-pointer"
                  >
                    <option value="Senior High-Altitude Trek Leader">Senior High-Altitude Trek Leader</option>
                    <option value="Lead Alpine Ski & Avalanche Instructor">Lead Ski & Avalanche Instructor</option>
                    <option value="Senior Technical Route Marshal">Senior Technical Route Marshal</option>
                    <option value="Wilderness First Responder">Wilderness First Responder</option>
                    <option value="Base Camp Logistics Director">Base Camp Logistics Director</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Base Transit Hub
                  </label>
                  <input
                    type="text"
                    value={guideFormData.base_hub}
                    onChange={e => setGuideFormData({ ...guideFormData, base_hub: e.target.value })}
                    placeholder="Sankri / Dehradun"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] outline-none focus:border-[#1E5338]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Certifications &amp; Mountaineering Institutes
                </label>
                <input
                  type="text"
                  value={guideFormData.certifications}
                  onChange={e => setGuideFormData({ ...guideFormData, certifications: e.target.value })}
                  placeholder="e.g. NIM Uttarkashi (Advance), IMF Certified, Wilderness First Responder"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Emergency Base Contact
                  </label>
                  <input
                    type="tel"
                    value={guideFormData.emergency_contact}
                    onChange={e => setGuideFormData({ ...guideFormData, emergency_contact: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Operational Status
                  </label>
                  <select
                    value={guideFormData.status}
                    onChange={e => setGuideFormData({ ...guideFormData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] bg-white outline-none focus:border-[#1E5338] cursor-pointer"
                  >
                    <option value="Active">Active</option>
                    <option value="On-Expedition">On-Expedition</option>
                    <option value="Off-Duty">Off-Duty</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Assigned Routes / Specialties
                </label>
                <input
                  type="text"
                  value={guideFormData.assigned_routes}
                  onChange={e => setGuideFormData({ ...guideFormData, assigned_routes: e.target.value })}
                  placeholder="Kedarkantha, Pangarchulla Peak, Gulmarg Powder"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#EBECEB]">
                <button
                  type="button"
                  onClick={() => setIsGuideModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#4B5563] hover:bg-[#F8F9FA] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  {editingGuideId ? 'Update Guide' : 'Register Guide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
