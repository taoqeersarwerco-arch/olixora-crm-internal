import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Compass, 
  ShieldCheck, 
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
  ArrowRight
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
  saveMountainGuides, 
  getMetaConfig, 
  saveMetaConfig, 
  testMetaConnection,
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

  // Normalize default tab
  const resolvedTab = (defaultTab === 'members' || defaultTab === 'roles') ? 'team' : (defaultTab || 'team');
  const [activeTab, setActiveTab] = useState(resolvedTab);

  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // Tab 1: Team & Staff
  const [teamMembers, setTeamMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Operations Lead');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  // Tab 1 (Part 2): Mountain Guides & Field Leaders
  const [mountainGuides, setMountainGuides] = useState([]);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [guideFormData, setGuideFormData] = useState({
    name: '',
    phone: '',
    role: 'High-Altitude Expedition Leader',
    base_hub: 'Sankri / Dehradun',
    certifications: 'NIM Uttarkashi (Advance)',
    emergency_contact: '',
    assigned_routes: ''
  });

  // Tab 2: Brand Identity & Operational Hubs
  const [brandForm, setBrandForm] = useState({
    company_name: 'Olixora Travels',
    company_tagline: 'Plan Less, Explore More',
    company_website: 'https://olixoratravels.com',
    company_address: 'Dehradun & Leh, India',
    support_email: 'info@olixoratravels.com',
    booking_email: 'customercare@olixoratravels.com',
    logo_url: '',
    signature_url: '',
    transit_hubs: DEFAULT_TRANSIT_HUBS
  });
  const [newHubInput, setNewHubInput] = useState('');
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // Tab 3: Remittance, Invoicing & Mountain Protocols
  const [financeForm, setFinanceForm] = useState({
    bank_name: '',
    account_name: '',
    account_number: '',
    ifsc_code: '',
    branch: '',
    upi_id: '',
    gstin: '',
    advance_amount_default: 500,
    settlement_timing: 'Day 01 Rendezvous arrival via UPI / Cash',
    terms_text: ''
  });
  const [isSavingFinance, setIsSavingFinance] = useState(false);

  // Tab 4: Connected Systems & Meta Graph API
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

  // Security / Password Form
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });

  // Load Organization Data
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
      setTeamMembers(Array.isArray(members) ? members : []);
      setMountainGuides(Array.isArray(guides) ? guides : []);

      if (orgConfig) {
        setBrandForm({
          company_name: orgConfig.company_name,
          company_tagline: orgConfig.company_tagline || 'Plan Less, Explore More',
          company_website: orgConfig.company_website,
          company_address: orgConfig.company_address,
          support_email: orgConfig.support_email,
          booking_email: orgConfig.booking_email,
          logo_url: orgConfig.logo_url,
          signature_url: orgConfig.signature_url,
          transit_hubs: orgConfig.transit_hubs || DEFAULT_TRANSIT_HUBS
        });

        setFinanceForm({
          bank_name: orgConfig.bank_details?.bank_name || '',
          account_name: orgConfig.bank_details?.account_name || '',
          account_number: orgConfig.bank_details?.account_number || '',
          ifsc_code: orgConfig.bank_details?.ifsc_code || '',
          branch: orgConfig.bank_details?.branch || '',
          upi_id: orgConfig.bank_details?.upi_id || 'olixora@okaxis',
          gstin: orgConfig.bank_details?.gstin || '',
          advance_amount_default: orgConfig.advance_amount_default || 500,
          settlement_timing: orgConfig.settlement_timing || 'Day 01 Rendezvous arrival via UPI / Cash',
          terms_text: orgConfig.terms_text || ''
        });
      }

      if (meta) {
        setMetaForm(meta);
      }

    } catch (err) {
      console.error('Error loading organization:', err);
    } finally {
      setLoading(false);
    }
  }

  // --- TEAM MEMBER ACTIONS ---
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      showAlert('Required', 'Please enter a valid work email address.', 'warning');
      return;
    }

    try {
      setIsSendingInvite(true);
      await addTeamMember({
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        first_name: inviteFirstName || inviteEmail.split('@')[0],
        last_name: inviteLastName || ''
      });

      showAlert('Team Member Added', `${inviteEmail} has been added with ${inviteRole} permissions.`, 'success');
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
    const confirmed = await showConfirm('Remove Teammate', `Are you sure you want to revoke access for ${name}?`, 'Remove Access', true);
    if (!confirmed) return;

    try {
      await removeTeamMember(id);
      showAlert('Removed', `${name} has been removed.`, 'success');
      setTeamMembers(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  // --- MOUNTAIN GUIDES ACTIONS ---
  const handleSaveGuide = (e) => {
    e.preventDefault();
    if (!guideFormData.name.trim() || !guideFormData.phone.trim()) {
      showAlert('Required', 'Guide name and phone number are required.', 'warning');
      return;
    }

    const newGuide = {
      id: `guide-${Date.now()}`,
      ...guideFormData
    };

    const updated = [...mountainGuides, newGuide];
    setMountainGuides(updated);
    saveMountainGuides(updated);
    setIsGuideModalOpen(false);
    showAlert('Guide Registered', `${newGuide.name} has been registered to Olixora field operations.`, 'success');

    setGuideFormData({
      name: '',
      phone: '',
      role: 'High-Altitude Expedition Leader',
      base_hub: 'Sankri / Dehradun',
      certifications: 'NIM Uttarkashi (Advance)',
      emergency_contact: '',
      assigned_routes: ''
    });
  };

  const handleDeleteGuide = async (id, name) => {
    const confirmed = await showConfirm('Remove Guide', `Remove ${name} from field operations directory?`, 'Remove', true);
    if (confirmed) {
      const updated = mountainGuides.filter(g => g.id !== id);
      setMountainGuides(updated);
      saveMountainGuides(updated);
      showAlert('Removed', `${name} has been removed.`, 'success');
    }
  };

  // --- BRAND & HUBS ACTIONS ---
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
      await saveOrganizationConfig({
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
      showAlert('Brand Saved', 'Brand identity, official tagline, and transit hubs updated successfully.', 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingBrand(false);
    }
  };

  // --- FINANCE ACTIONS ---
  const handleSaveFinance = async (e) => {
    e.preventDefault();
    try {
      setIsSavingFinance(true);
      await saveOrganizationConfig({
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
      showAlert('Financial Standards Saved', 'Bank remittance, UPI ID, and mountain protocols saved.', 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingFinance(false);
    }
  };

  // --- META GRAPH API ACTIONS ---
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

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans animate-fadeIn">
      
      {/* ── 1. PAGE HERO HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
              Organization &amp; Standards
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/20">
              Operational Hub
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            Manage your internal team, registered mountain guides, invoice banking remittance, and connected APIs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#6B7280]">Operating as:</span>
          <span className="text-xs font-bold text-[#1E5338] px-3 py-1 rounded-xl bg-[#EAF3ED] border border-[#1E5338]/20">
            {currentUser?.email || 'taoqeersarwer.co@gmail.com'}
          </span>
        </div>
      </div>

      {/* ── 2. THE 4 OPERATIONAL HUBS NAVIGATION TABS ── */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs border-b border-[#EBECEB] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`font-bold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'team'
              ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Users size={14} />
          <span>Team &amp; Mountain Guides</span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338]">
            {allDisplayMembers.length + mountainGuides.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('brand')}
          className={`font-bold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'brand'
              ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Compass size={14} />
          <span>Brand &amp; Operational Hubs</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`font-bold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'finance'
              ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <CreditCard size={14} />
          <span>Remittance &amp; Invoicing</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('integrations')}
          className={`font-bold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'integrations'
              ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Plug size={14} />
          <span>Connected Systems &amp; Meta API</span>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        </button>
      </div>

      {/* ── 3. TAB 1: TEAM & MOUNTAIN GUIDES ── */}
      {activeTab === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 cols): Staff List & Mountain Guides Directory */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Section A: Internal Workspace Staff */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-serif font-bold text-[#111827]">Workspace Staff &amp; Operators</h3>
                  <p className="text-xs text-[#6B7280]">Team members with secure login access to Olixora CRM.</p>
                </div>
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search staff..."
                    className="pl-7 pr-3 py-1.5 rounded-xl border border-[#EBECEB] text-xs text-[#111827] outline-none focus:border-[#1E5338] w-48"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EBECEB] text-[11px] font-bold text-[#8B98A5] uppercase tracking-wider bg-[#F8F9FA]">
                      <th className="py-2.5 px-3">OPERATOR / EMAIL</th>
                      <th className="py-2.5 px-3">WORKSPACE ROLE</th>
                      <th className="py-2.5 px-3">ACCESS LEVEL</th>
                      <th className="py-2.5 px-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBECEB]">
                    {allDisplayMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3 px-3">
                          <span className="font-bold text-[#111827] block text-xs">
                            {m.first_name} {m.last_name}
                          </span>
                          <span className="text-[11px] text-[#6B7280]">{m.email}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            m.id === 'founder' 
                              ? 'bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/30' 
                              : 'bg-blue-50 text-blue-700'
                          }`}>
                            {m.role || 'Operations Lead'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-[#4B5563] font-semibold">
                          {m.id === 'founder' ? 'Full Authority' : 'Bookings & Expeditions'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {m.id !== 'founder' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id, `${m.first_name} ${m.last_name}`)}
                              className="p-1 text-[#9CA3AF] hover:text-rose-600 transition-colors"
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

            {/* Section B: Mountain Guides & Field Leaders */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-serif font-bold text-[#111827]">Mountain Guides &amp; Field Leaders</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338]">
                      {mountainGuides.length} active
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280]">Certified alpine leaders and instructors assigned to live expeditions.</p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsGuideModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#1E5338] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs hover:bg-[#163E2B] transition-colors cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Register Guide</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mountainGuides.map(g => (
                  <div key={g.id} className="p-4 rounded-xl border border-[#EBECEB] bg-[#FDFEFE] hover:border-[#D1D5DB] transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div>
                          <h4 className="font-bold text-xs text-[#111827]">{g.name}</h4>
                          <span className="text-[11px] font-semibold text-[#1E5338] block">{g.role}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGuide(g.id, g.name)}
                          className="p-1 text-[#9CA3AF] hover:text-rose-600 transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="space-y-1 text-[11px] text-[#4B5563] mt-2 pt-2 border-t border-[#EBECEB]">
                        <div className="flex items-center gap-1.5">
                          <MapPin size={11} className="text-[#9CA3AF]" />
                          <span>Hub: <strong>{g.base_hub}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone size={11} className="text-[#9CA3AF]" />
                          <span>Contact: <strong>{g.phone}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Award size={11} className="text-[#1E5338]" />
                          <span className="line-clamp-1">{g.certifications}</span>
                        </div>
                      </div>
                    </div>

                    {g.assigned_routes && (
                      <div className="mt-3 pt-2 border-t border-[#EBECEB] text-[10px] text-[#6B7280]">
                        Routes: <span className="font-semibold text-[#111827]">{g.assigned_routes}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column (4 cols): Add Teammate Box */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-xl font-serif font-bold text-[#111827] tracking-tight">
                Grant Workspace Access
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 mb-5">
                Add an operational team member to manage travelers and vouchers.
              </p>

              <form onSubmit={handleAddMember} className="space-y-4 text-xs">
                <div>
                  <label className="text-xs font-bold text-[#374151] block mb-1">Work Email *</label>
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
                    <label className="text-xs font-bold text-[#374151] block mb-1">First Name</label>
                    <input
                      type="text"
                      value={inviteFirstName}
                      onChange={e => setInviteFirstName(e.target.value)}
                      placeholder="e.g. Rahul"
                      className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#374151] block mb-1">Last Name</label>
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
                  <label className="text-xs font-bold text-[#374151] block mb-1">Operational Role</label>
                  <select
                    value={inviteRole}
                    onChange={e => setInviteRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs font-bold bg-white outline-none focus:border-[#1E5338] cursor-pointer"
                  >
                    <option value="Operations Lead">Operations Lead</option>
                    <option value="Trip Coordinator">Trip Coordinator</option>
                    <option value="Booking Agent">Booking Agent</option>
                    <option value="Super Admin">Super Admin</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSendingInvite}
                  className="w-full py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <span>{isSendingInvite ? 'Registering...' : 'Add Team Member'}</span>
                  <ArrowRight size={13} />
                </button>
              </form>
            </div>
          </div>

        </div>
      )}

      {/* ── 4. TAB 2: BRAND IDENTITY & OPERATIONAL HUBS ── */}
      {activeTab === 'brand' && (
        <form onSubmit={handleSaveBrand} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (7 cols): Brand Profile & Tagline */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <h3 className="text-base font-serif font-bold text-[#111827]">Brand Identity &amp; Communications</h3>
              <p className="text-xs text-[#6B7280]">Official company credentials that print on confirmation vouchers and invoices.</p>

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
                    Official Tagline (Strict)
                  </label>
                  <input
                    type="text"
                    required
                    value={brandForm.company_tagline}
                    onChange={e => setBrandForm({ ...brandForm, company_tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-extrabold text-[#1E5338] outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Official Support Email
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
                    Customer Care / Booking Email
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
                    Official Website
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
                    Headquarters / Operational Base Address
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
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-serif font-bold text-[#111827]">Operational Transit Hubs</h3>
                  <p className="text-xs text-[#6B7280]">Base transit rendezvous points available in dossiers and invoices.</p>
                </div>
              </div>

              {/* Hub Tags */}
              <div className="flex flex-wrap gap-2 pt-2">
                {brandForm.transit_hubs.map(hub => (
                  <span 
                    key={hub}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EAF3ED] border border-[#1E5338]/30 text-xs font-bold text-[#1E5338]"
                  >
                    <span>{hub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHub(hub)}
                      className="hover:text-rose-600 transition-colors"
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
                  placeholder="e.g. SANKRI / DEHRADUN"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs uppercase font-bold outline-none focus:border-[#1E5338]"
                />
                <button
                  type="button"
                  onClick={handleAddHub}
                  className="px-4 py-2 rounded-xl bg-white border border-[#1E5338] text-[#1E5338] text-xs font-bold hover:bg-[#EAF3ED] transition-colors cursor-pointer"
                >
                  + Add Hub
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingBrand}
              className="px-5 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{isSavingBrand ? 'Saving Brand...' : 'Save Brand Settings'}</span>
            </button>
          </div>

          {/* Right Column (5 cols): Logo & Signature Preview */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <h3 className="text-base font-serif font-bold text-[#111827]">Visual Assets</h3>
              <p className="text-xs text-[#6B7280]">Official vector logo and director's signature for generated documents.</p>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Logo Image URL
                </label>
                <input
                  type="url"
                  value={brandForm.logo_url}
                  onChange={e => setBrandForm({ ...brandForm, logo_url: e.target.value })}
                  placeholder="https://.../logo.png"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
                {brandForm.logo_url && (
                  <div className="mt-2 p-3 bg-[#F8F9FA] rounded-xl border border-[#EBECEB] flex items-center justify-center">
                    <img src={brandForm.logo_url} alt="Logo Preview" className="h-10 object-contain" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Director / Authorized Signature URL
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
                    <img src={brandForm.signature_url} alt="Signature Preview" className="h-10 object-contain" />
                  </div>
                )}
              </div>
            </div>
          </div>

        </form>
      )}

      {/* ── 5. TAB 3: REMITTANCE, INVOICING & PROTOCOLS ── */}
      {activeTab === 'finance' && (
        <form onSubmit={handleSaveFinance} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (7 cols): Bank Remittance & UPI ID */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <h3 className="text-base font-serif font-bold text-[#111827]">Remittance &amp; Bank Account Details</h3>
              <p className="text-xs text-[#6B7280]">These banking figures auto-populate onto generated tax invoices and payment vouchers.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Bank Name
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
                    Account Beneficiary Name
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
                    IFSC Code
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
                    Official UPI ID (Instant Transfer)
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
                    GSTIN / Tax Registration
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

            {/* Mountain Protocols & Leave-No-Trace Clause */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div>
                <h3 className="text-base font-serif font-bold text-[#111827]">Standard Mountain Operational Protocol</h3>
                <p className="text-xs text-[#6B7280]">Default Leave-No-Trace and forest clearance terms printed on booking vouchers.</p>
              </div>

              <div>
                <textarea
                  rows={4}
                  value={financeForm.terms_text}
                  onChange={e => setFinanceForm({ ...financeForm, terms_text: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[#D1D5DB] text-xs text-[#374151] leading-relaxed outline-none focus:border-[#1E5338]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingFinance}
              className="px-5 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{isSavingFinance ? 'Saving...' : 'Save Remittance Standards'}</span>
            </button>
          </div>

          {/* Right Column (5 cols): Default Policies */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4 text-xs">
              <h3 className="text-base font-serif font-bold text-[#111827]">Settlement Standards</h3>
              <p className="text-xs text-[#6B7280]">Rules governing advance deposits and Day 01 rendezvous balances.</p>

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

              <div className="p-3 bg-[#EAF3ED] border border-[#1E5338]/20 rounded-xl text-[11px] text-[#1E5338] leading-relaxed">
                <strong>Live Operational Effect:</strong> When creating or updating a customer dossier, these default parameters ensure zero calculations reset on page reload.
              </div>
            </div>
          </div>

        </form>
      )}

      {/* ── 6. TAB 4: CONNECTED SYSTEMS & META GRAPH API ── */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (7 cols): Meta Graph API Integration */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Meta Graph API Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center">
                    <InstagramIcon size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-serif font-bold text-[#111827]">Meta Graph API (Instagram Tracker)</h3>
                    <p className="text-xs text-[#6B7280]">Official Meta API connection for automated likes, comments, and reach polling.</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/20">
                  @olixora_travels
                </span>
              </div>

              <form onSubmit={handleSaveMeta} className="space-y-4 text-xs pt-2">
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
                      className="text-[11px] font-bold text-[#1E5338] flex items-center gap-1"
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
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAF9] border border-[#EBECEB]">
                  <div>
                    <span className="text-xs font-bold text-[#111827] block">Daily 24-Hour Automated Refresh</span>
                    <span className="text-[11px] text-[#6B7280]">Silently updates likes and comments across published reels at midnight.</span>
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
                <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  metaTestResult.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {metaTestResult.success ? (
                    <div>
                      <strong>Connected to:</strong> {metaTestResult.accountName} (ID: {metaTestResult.accountId})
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

            {/* Step-by-Step Meta Token Guidance Box */}
            <div className="p-5 rounded-2xl bg-[#F8F9FA] border border-[#EBECEB] text-xs space-y-2.5">
              <h4 className="font-serif font-bold text-[#111827] flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#1E5338]" />
                <span>How to Get Your Official Meta Graph Token in 3 Minutes</span>
              </h4>
              <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-[#4B5563] leading-relaxed">
                <li>Log in to <strong><a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-[#1E5338] underline">developers.facebook.com</a></strong> with the Facebook account managing @olixora_travels.</li>
                <li>Go to <strong>Tools $\rightarrow$ Graph API Explorer</strong>.</li>
                <li>Select your Meta App and add permissions: <code>instagram_basic</code>, <code>pages_show_list</code>.</li>
                <li>Click <strong>Generate Access Token</strong> $\rightarrow$ copy and paste above.</li>
              </ol>
            </div>

          </div>

          {/* Right Column (5 cols): Hostinger & Supabase Status Cards */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Hostinger SMTP Relay Card */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#EBECEB]">
                <span className="text-[11px] font-bold text-[#8B98A5] uppercase tracking-wider">DOMAIN EMAIL (SMTP)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#1E5338]">
                  Active Relay
                </span>
              </div>

              <div>
                <span className="font-bold text-sm text-[#111827] block">Hostinger Mailbox Relay</span>
                <span className="text-[11px] text-[#6B7280]">smtp.hostinger.com:465 (SSL)</span>
              </div>

              <div className="space-y-1.5 pt-2 text-[11px] text-[#4B5563]">
                <div className="flex justify-between">
                  <span>Sender Account:</span>
                  <span className="font-bold text-[#111827]">customercare@olixoratravels.com</span>
                </div>
                <div className="flex justify-between">
                  <span>Auto-BCC Archive:</span>
                  <span className="font-bold text-[#1E5338]">Enabled (Direct to Sent)</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Security:</span>
                  <span className="font-bold text-[#111827]">SSL / TLS Enforced</span>
                </div>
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
                  <span>Storage Buckets:</span>
                  <span className="font-bold text-[#111827]">avatars, invoices</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ── 7. REGISTER MOUNTAIN GUIDE MODAL ── */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-[#EBECEB]">
            <div className="px-6 py-4 border-b border-[#EBECEB] flex items-center justify-between bg-[#F8F9FA]">
              <h3 className="text-base font-serif font-bold text-[#111827]">Register Mountain Guide / Instructor</h3>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="text-[#9CA3AF] hover:text-[#111827]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveGuide} className="p-6 space-y-4 text-xs">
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
                    Field Role
                  </label>
                  <select
                    value={guideFormData.role}
                    onChange={e => setGuideFormData({ ...guideFormData, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] font-semibold text-[#111827] bg-white outline-none focus:border-[#1E5338] cursor-pointer"
                  >
                    <option value="High-Altitude Expedition Leader">High-Altitude Expedition Leader</option>
                    <option value="Lead Alpine Ski & Avalanche Instructor">Lead Ski & Avalanche Instructor</option>
                    <option value="Senior Technical Route Marshal">Senior Technical Route Marshal</option>
                    <option value="Base Camp Logistics Director">Base Camp Logistics Director</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                    Operational Base Hub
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

              <div>
                <label className="block text-[11px] font-bold text-[#4B5563] uppercase tracking-wider mb-1">
                  Assigned Routes / Specialties
                </label>
                <input
                  type="text"
                  value={guideFormData.assigned_routes}
                  onChange={e => setGuideFormData({ ...guideFormData, assigned_routes: e.target.value })}
                  placeholder="Kedarkantha, Pangarchula, Gulmarg Powder"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D5DB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#EBECEB]">
                <button
                  type="button"
                  onClick={() => setIsGuideModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#D1D5DB] text-xs font-semibold text-[#4B5563] hover:bg-[#F8F9FA] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  Register Guide
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
