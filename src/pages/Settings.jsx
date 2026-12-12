import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Compass,
  CreditCard,
  Plug,
  Plus,
  Trash2,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Save,
  AlertCircle,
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
  Upload,
  SlidersHorizontal
} from 'lucide-react';
import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
  getCurrentUser,
  updateUserPassword,
  uploadCompanyAsset
} from '../services/api';
import {
  getOrganizationConfig,
  saveOrganizationConfig,
  saveBrandSettings,
  saveFinanceSettings,
  getMountainGuides,
  saveMountainGuide,
  deleteMountainGuide,
  getMetaConfig,
  saveMetaConfig,
  testMetaConnection,
  generateUpiPaymentDetails,
  sendHostingerDiagnosticPing,
  DEFAULT_TRANSIT_HUBS,
  DEFAULT_BANK_DETAILS
} from '../services/organizationService';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';
import { useBodyScrollLock } from '../hooks/useMobileViewport';
import ResponsiveActionButton, { MobileActionBar } from '../components/ResponsiveActionButton';
import OlixoraSelect from '../components/OlixoraSelect';
import { Button } from '@astryxdesign/core/Button';

const CLEARED_SAMPLE_GUIDES_KEY = 'olixora_cleared_sample_guides_v1';
const LAST_SYNC_MODE_KEY = 'olixora_org_sync_mode_v1';

// Standalone Vector Instagram Icon
function InstagramIcon({ size = 15, className = '' }) {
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
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const GUIDE_ROLE_OPTIONS = [
  'Senior High-Altitude Trek Leader',
  'Lead Alpine Ski & Avalanche Instructor',
  'Senior Technical Route Marshal',
  'Wilderness First Responder',
  'Base Camp Logistics Director'
];

export default function Settings({ defaultTab = 'team' }) {
  const { showAlert, showConfirm } = useDialog();
  const { refreshSettings } = useCompanySettings();

  const resolvedTab = defaultTab === 'members' || defaultTab === 'roles' ? 'team' : defaultTab || 'team';
  const [activeTab, setActiveTab] = useState(resolvedTab);

  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [dbSyncStatus, setDbSyncStatus] = useState('Checking sync...');
  const [lastSyncMode, setLastSyncMode] = useState(() => {
    try {
      return localStorage.getItem(LAST_SYNC_MODE_KEY) || 'cloud';
    } catch {
      return 'cloud';
    }
  });

  // ── TAB 1: TEAM & ACCESS CONTROL ──
  const [teamMembers, setTeamMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Operations Lead');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [copiedPortalLink, setCopiedPortalLink] = useState(false);

  // ── TAB 2: MOUNTAIN GUIDES & FIELD LEADERS ──
  const [mountainGuides, setMountainGuides] = useState([]);
  const [guideSearch, setGuideSearch] = useState('');
  const [guideStatusFilter, setGuideStatusFilter] = useState('All');
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [editingGuideId, setEditingGuideId] = useState(null);
  const [guideFormData, setGuideFormData] = useState({
    name: '',
    phone: '',
    role: GUIDE_ROLE_OPTIONS[0],
    base_hub: '',
    certifications: '',
    emergency_contact: '',
    assigned_routes: '',
    status: 'Active'
  });

  // ── TAB 3: BRAND & OPERATIONAL HUBS ──
  const [brandForm, setBrandForm] = useState({
    company_name: 'Olixora',
    company_tagline: 'Plan Less, Explore More',
    company_website: '',
    company_address: '',
    support_email: '',
    booking_email: '',
    logo_url: '',
    signature_url: '',
    transit_hubs: DEFAULT_TRANSIT_HUBS
  });
  const [newHubInput, setNewHubInput] = useState('');
  const [logoPreviewBg, setLogoPreviewBg] = useState('light');
  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(''); // 'logo' | 'signature' | ''

  // ── TAB 4: REMITTANCE, INVOICING & LEGAL PROTOCOLS ──
  const [financeForm, setFinanceForm] = useState({
    bank_name: '',
    account_name: '',
    account_number: '',
    ifsc_code: '',
    branch: '',
    upi_id: '',
    gstin: '',
    advance_amount_default: 500,
    settlement_timing: '',
    terms_text: ''
  });
  const [isSavingFinance, setIsSavingFinance] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [showQrOnMobile, setShowQrOnMobile] = useState(false);

  // ── TAB 5: CONNECTED SYSTEMS & COMMUNICATIONS ──
  const [metaForm, setMetaForm] = useState({
    ig_handle: '',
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

  useBodyScrollLock(isGuideModalOpen);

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
      if (user?.email) {
        setTestRecipientEmail((prev) => prev || user.email);
      }

      setTeamMembers(Array.isArray(members) ? members : []);

      // Filter out preplanted sample guides if user previously cleared sample presets
      let sampleGuidesCleared = false;
      try {
        sampleGuidesCleared = localStorage.getItem(CLEARED_SAMPLE_GUIDES_KEY) === 'true';
      } catch {}
      const normalizedGuides = Array.isArray(guides) ? guides : [];
      setMountainGuides(
        sampleGuidesCleared
          ? normalizedGuides.filter((g) => !String(g.id || '').startsWith('g-'))
          : normalizedGuides
      );

      if (orgConfig) {
        setBrandForm({
          company_name: orgConfig.company_name || 'Olixora',
          company_tagline: orgConfig.company_tagline || 'Plan Less, Explore More',
          company_website: orgConfig.company_website || '',
          company_address: orgConfig.company_address || '',
          support_email: orgConfig.support_email || '',
          booking_email: orgConfig.booking_email || '',
          logo_url: orgConfig.logo_url || '',
          signature_url: orgConfig.signature_url || '',
          transit_hubs: Array.isArray(orgConfig.transit_hubs) ? orgConfig.transit_hubs : DEFAULT_TRANSIT_HUBS
        });

        setFinanceForm({
          bank_name: orgConfig.bank_details?.bank_name || '',
          account_name: orgConfig.bank_details?.account_name || '',
          account_number: orgConfig.bank_details?.account_number || '',
          ifsc_code: orgConfig.bank_details?.ifsc_code || '',
          branch: orgConfig.bank_details?.branch || '',
          upi_id: orgConfig.bank_details?.upi_id || '',
          gstin: orgConfig.bank_details?.gstin || '',
          advance_amount_default: orgConfig.advance_amount_default ?? 500,
          settlement_timing: orgConfig.settlement_timing || '',
          terms_text: orgConfig.terms_text || ''
        });
      }

      if (meta) {
        setMetaForm(meta);
      }

      setDbSyncStatus(lastSyncMode === 'hybrid' ? 'Hybrid Schema Sync' : lastSyncMode === 'local' ? 'Local Cache Mode' : 'Cloud Connected');
    } catch (err) {
      console.error('Error loading organization data:', err);
      setDbSyncStatus('Local Cache Mode');
    } finally {
      setLoading(false);
    }
  }

  // ── DETECT PREPLANTED SAMPLE PRESETS ──
  const sampleAudit = useMemo(() => {
    const sampleAccount = financeForm.account_number === DEFAULT_BANK_DETAILS.account_number;
    const sampleUpi = financeForm.upi_id === DEFAULT_BANK_DETAILS.upi_id;
    const sampleGstin = financeForm.gstin === DEFAULT_BANK_DETAILS.gstin;
    const sampleIfsc = financeForm.ifsc_code === DEFAULT_BANK_DETAILS.ifsc_code;
    const hasSampleFinance = sampleAccount || sampleUpi || sampleGstin || sampleIfsc;
    const sampleGuidesCount = mountainGuides.filter((g) => String(g.id || '').startsWith('g-')).length;
    const missingVisualAssets = !brandForm.logo_url || !brandForm.signature_url;

    const totalFlags =
      (hasSampleFinance ? 1 : 0) +
      (sampleGuidesCount > 0 ? 1 : 0) +
      (missingVisualAssets ? 1 : 0);

    return {
      sampleAccount,
      sampleUpi,
      sampleGstin,
      sampleIfsc,
      hasSampleFinance,
      sampleGuidesCount,
      missingVisualAssets,
      totalFlags,
      readyPillars: 3 - totalFlags
    };
  }, [financeForm, mountainGuides, brandForm.logo_url, brandForm.signature_url]);

  const handleClearSamplePresets = async () => {
    const confirmed = await showConfirm(
      'Clear Preplanted Sample Presets',
      'This will wipe dummy banking/UPI/GST values (50200089123456, olixora@okaxis, 05AAAAO0000A1Z5) and sample template guides so you can input your verified live business records.',
      'Clear Sample Data',
      true
    );
    if (!confirmed) return;

    try {
      const cleanedFinance = {
        ...financeForm,
        bank_name: financeForm.bank_name === DEFAULT_BANK_DETAILS.bank_name ? '' : financeForm.bank_name,
        account_number: sampleAudit.sampleAccount ? '' : financeForm.account_number,
        ifsc_code: sampleAudit.sampleIfsc ? '' : financeForm.ifsc_code,
        branch: financeForm.branch === DEFAULT_BANK_DETAILS.branch ? '' : financeForm.branch,
        upi_id: sampleAudit.sampleUpi ? '' : financeForm.upi_id,
        gstin: sampleAudit.sampleGstin ? '' : financeForm.gstin
      };

      setFinanceForm(cleanedFinance);

      try {
        localStorage.setItem(CLEARED_SAMPLE_GUIDES_KEY, 'true');
      } catch {}
      setMountainGuides((prev) => prev.filter((g) => !String(g.id || '').startsWith('g-')));

      const res = await saveOrganizationConfig({
        ...brandForm,
        bank_details: {
          bank_name: cleanedFinance.bank_name,
          account_name: cleanedFinance.account_name,
          account_number: cleanedFinance.account_number,
          ifsc_code: cleanedFinance.ifsc_code,
          branch: cleanedFinance.branch,
          upi_id: cleanedFinance.upi_id,
          gstin: cleanedFinance.gstin
        },
        advance_amount_default: cleanedFinance.advance_amount_default,
        settlement_timing: cleanedFinance.settlement_timing,
        terms_text: cleanedFinance.terms_text
      });

      updateSyncBadge(res?.mode);
      refreshSettings();
      showAlert('Sample Presets Cleared', 'Placeholder banking/UPI/GST data and sample guides removed. Enter your real business details in Finance & Guides.', 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  const updateSyncBadge = (mode) => {
    const cleanMode = mode || 'cloud';
    setLastSyncMode(cleanMode);
    try {
      localStorage.setItem(LAST_SYNC_MODE_KEY, cleanMode);
    } catch {}
    setDbSyncStatus(
      cleanMode === 'cloud'
        ? 'Cloud Connected'
        : cleanMode === 'hybrid'
        ? 'Hybrid Schema Sync'
        : 'Local Cache Mode'
    );
  };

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

      showAlert(
        'Access Whitelisted',
        `${inviteEmail} is authorized with ${inviteRole} access. Share the workspace portal link so they can create their login password.`,
        'success'
      );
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

  const handleCopyPortalLink = () => {
    const portalUrl = `${window.location.origin}/auth`;
    navigator.clipboard.writeText(portalUrl);
    setCopiedPortalLink(true);
    setTimeout(() => setCopiedPortalLink(false), 2400);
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
      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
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
      role: GUIDE_ROLE_OPTIONS[0],
      base_hub: brandForm.transit_hubs[0] || '',
      certifications: '',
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
      role: GUIDE_ROLE_OPTIONS.includes(guide.role) ? guide.role : GUIDE_ROLE_OPTIONS[0],
      base_hub: guide.base_hub || '',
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
        `${saved.name} is saved to field operations.`,
        'success'
      );

      const refreshed = await getMountainGuides();
      let sampleCleared = false;
      try {
        sampleCleared = localStorage.getItem(CLEARED_SAMPLE_GUIDES_KEY) === 'true';
      } catch {}
      const list = Array.isArray(refreshed) ? refreshed : [];
      setMountainGuides(sampleCleared ? list.filter((g) => !String(g.id || '').startsWith('g-')) : list);
      setIsGuideModalOpen(false);
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  const handleDeleteGuideConfirm = async (id, name) => {
    const confirmed = await showConfirm(
      'Remove Mountain Guide',
      `Are you sure you want to delete ${name} from the field operations directory?`,
      'Remove',
      true
    );
    if (!confirmed) return;
    try {
      await deleteMountainGuide(id);
      const refreshed = await getMountainGuides();
      setMountainGuides(Array.isArray(refreshed) ? refreshed : []);
      showAlert('Removed', `${name} has been removed from active rosters.`, 'success');
    } catch (err) {
      showAlert('Delete Failed', err?.message || `Could not remove ${name} from cloud roster.`, 'error');
    }
  };

  const handleToggleGuideStatus = async (guide) => {
    const nextStatus =
      guide.status === 'Active' ? 'On-Expedition' : guide.status === 'On-Expedition' ? 'Off-Duty' : 'Active';
    const updated = { ...guide, status: nextStatus };
    await saveMountainGuide(updated);
    setMountainGuides((prev) => prev.map((g) => (g.id === guide.id ? updated : g)));
  };

  // ── BRAND & ASSET UPLOAD ACTIONS ──
  const handleAssetFileUpload = async (file, type) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showAlert('Invalid File', 'Please select a PNG, JPG, SVG, or WebP image file.', 'warning');
      return;
    }
    try {
      setUploadingAsset(type);
      const publicUrl = await uploadCompanyAsset(file, type);
      setBrandForm((prev) => ({
        ...prev,
        [type === 'logo' ? 'logo_url' : 'signature_url']: publicUrl
      }));
      showAlert(
        type === 'logo' ? 'Logo Uploaded' : 'Signature Uploaded',
        'Image uploaded to Supabase Cloud Storage. Click Save Brand Settings to publish across invoices.',
        'success'
      );
    } catch (err) {
      showAlert('Upload Error', err.message, 'error');
    } finally {
      setUploadingAsset('');
    }
  };

  const handleAddHub = () => {
    if (!newHubInput.trim()) return;
    const clean = newHubInput.trim().toUpperCase();
    if (!brandForm.transit_hubs.includes(clean)) {
      setBrandForm((prev) => ({
        ...prev,
        transit_hubs: [...prev.transit_hubs, clean]
      }));
    }
    setNewHubInput('');
  };

  const handleRemoveHub = (hubToRemove) => {
    setBrandForm((prev) => ({
      ...prev,
      transit_hubs: prev.transit_hubs.filter((h) => h !== hubToRemove)
    }));
  };

  const persistOrgPayload = async (nextBrand, nextFinance) => {
    const res = await saveOrganizationConfig({
      ...nextBrand,
      bank_details: {
        bank_name: nextFinance.bank_name,
        account_name: nextFinance.account_name,
        account_number: nextFinance.account_number,
        ifsc_code: nextFinance.ifsc_code,
        branch: nextFinance.branch,
        upi_id: nextFinance.upi_id,
        gstin: nextFinance.gstin
      },
      advance_amount_default: nextFinance.advance_amount_default,
      settlement_timing: nextFinance.settlement_timing,
      terms_text: nextFinance.terms_text
    });
    updateSyncBadge(res?.mode);
    refreshSettings();
    return res;
  };

  const handleSaveBrand = async (e) => {
    e.preventDefault();
    try {
      setIsSavingBrand(true);
      const res = await saveBrandSettings(brandForm);
      updateSyncBadge(res?.mode);
      refreshSettings();
      if (res.mode === 'local') {
        showAlert(
          'Saved Locally Only',
          `Brand settings were saved in this browser only (cloud sync failed: ${res.cloudError || 'unavailable'}). Other operators will not see this change.`,
          'warning'
        );
      } else {
        showAlert('Brand Saved', `Brand identity and transit hubs updated (${res.mode} sync).`, 'success');
      }
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingBrand(false);
    }
  };

  const handleSaveFinance = async (e) => {
    e.preventDefault();
    try {
      setIsSavingFinance(true);
      const res = await saveFinanceSettings(financeForm);
      updateSyncBadge(res?.mode);
      refreshSettings();
      if (res.mode === 'local') {
        showAlert(
          'Saved Locally Only',
          `Remittance standards were saved in this browser only (cloud sync failed: ${res.cloudError || 'unavailable'}). Other operators will not see this change.`,
          'warning'
        );
      } else {
        showAlert('Remittance Standards Saved', `Bank details, UPI ID, and legal terms saved (${res.mode} sync).`, 'success');
      }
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
        showAlert('Meta API Verified', `Connected to ${res.accountName}.`, 'success');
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
      showAlert('Meta Settings Saved', 'Instagram Graph API configuration updated for live polling.', 'success');
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSavingMeta(false);
    }
  };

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
    ...teamMembers.filter((m) => m.email !== founderRecord.email)
  ].filter((m) => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return `${m.first_name || ''} ${m.last_name || ''} ${m.email || ''}`.toLowerCase().includes(q);
  });

  const filteredGuides = mountainGuides.filter((g) => {
    const matchesStatus = guideStatusFilter === 'All' || (g.status || 'Active') === guideStatusFilter;
    if (!matchesStatus) return false;
    if (!guideSearch.trim()) return true;
    const q = guideSearch.toLowerCase();
    return `${g.name || ''} ${g.role || ''} ${g.base_hub || ''} ${g.assigned_routes || ''}`.toLowerCase().includes(q);
  });

  const upiDetails = generateUpiPaymentDetails({
    upiId: financeForm.upi_id || '',
    payeeName: financeForm.account_name || brandForm.company_name || 'Olixora Travels',
    amount: financeForm.advance_amount_default,
    transactionNote: `${brandForm.company_name || 'Olixora'} Expedition Advance`
  });

  const activeSenderEmail = brandForm.booking_email || 'bookings@olixoratravels.com';
  const activeArchiveEmail = brandForm.support_email || 'info@olixoratravels.com';

  return (
    <div className="flex flex-col gap-4 sm:gap-6 max-w-[1400px] mx-auto pb-28 sm:pb-16 font-sans animate-fadeIn">

      {/* ── 1. PAGE HERO HEADER (Responsive Downscaled Mobile Typography) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 pt-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#1D3B2C] tracking-tight">
              Organization &amp; Standards Hub
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold text-[#FF4A1C] bg-[#FFEBE5] border border-[#FF4A1C]/30">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C]" />
              Operations center
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#4E5D55] mt-1 font-normal leading-relaxed">
            Enterprise administration: operator access, mountain leaders, brand assets, UPI/bank remittance, and mail gateways.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] text-xs shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#FF4A1C] shrink-0" />
            <span className="text-[#7A857E]">Sync:</span>
            <span className="font-bold text-[#1D3B2C]">{dbSyncStatus}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] text-xs text-[#1D3B2C] shadow-2xs">
            <Shield size={14} className="shrink-0" />
            <span className="font-semibold text-[11px] truncate max-w-[180px] sm:max-w-[220px]">
              {currentUser?.email || 'taoqeersarwer.co@gmail.com'}
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. INTERACTIVE SETUP READINESS & SAMPLE PRESET AUDIT STRIP ── */}
      {!loading && sampleAudit.totalFlags > 0 && (
        <div className="rounded-2xl bg-[#E9E4DA] border border-[#FF4A1C]/35 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFEBE5] border border-[#FF4A1C]/35 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle size={17} />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-serif font-bold text-[#1D3B2C]">
                  Setup Readiness: {sampleAudit.readyPillars}/3 Core Pillars Verified
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#1D3B2C]">
                  Sample presets detected
                </span>
              </div>
              <p className="text-xs text-[#4E5D55] leading-relaxed">
                {[
                  sampleAudit.hasSampleFinance && 'Finance still contains preplanted bank/UPI/GST placeholders',
                  sampleAudit.sampleGuidesCount > 0 && `${sampleAudit.sampleGuidesCount} demo guide rows active`,
                  sampleAudit.missingVisualAssets && 'Logo or signature image URL missing'
                ]
                  .filter(Boolean)
                  .join(' · ')}
                .
              </p>
            </div>
          </div>

          <MobileActionBar>
            {sampleAudit.missingVisualAssets && (
              <ResponsiveActionButton
                label="Upload Logo"
                mobileIconOnly
                variant="secondary"
                size="sm"
                icon={<Upload size={14} />}
                onClick={() => setActiveTab('brand')}
              />
            )}
            {(sampleAudit.hasSampleFinance || sampleAudit.sampleGuidesCount > 0) && (
              <ResponsiveActionButton
                label="Clear Sample Presets"
                mobileLabel="Clear Presets"
                variant="primary"
                size="sm"
                icon={<Sparkles size={14} />}
                onClick={handleClearSamplePresets}
              />
            )}
          </MobileActionBar>
        </div>
      )}

      {/* ── 3. STICKY 5-PILLAR SEGMENTED NAVIGATION BAR ── */}
      <div className="sticky top-14 sm:top-16 lg:static z-20 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 py-2 sm:py-0 sm:pb-3 bg-[#E9E4DA]/95 backdrop-blur-md lg:bg-transparent border-b border-[#D4CEC2]">
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs overflow-x-auto no-scrollbar flex-nowrap w-full">
          {[
            { id: 'team', desktopLabel: 'Team & Access', mobileLabel: 'Team', icon: Users, badge: allDisplayMembers.length, alert: false },
            { id: 'guides', desktopLabel: 'Mountain Guides', mobileLabel: 'Guides', icon: Award, badge: mountainGuides.length, alert: sampleAudit.sampleGuidesCount > 0 },
            { id: 'brand', desktopLabel: 'Brand & Basecamps', mobileLabel: 'Brand', icon: Compass, alert: sampleAudit.missingVisualAssets },
            { id: 'finance', desktopLabel: 'Remittance & UPI', mobileLabel: 'Finance', icon: CreditCard, alert: sampleAudit.hasSampleFinance },
            { id: 'integrations', desktopLabel: 'Gateways & APIs', mobileLabel: 'Gateways', icon: Plug, dot: true }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`tab-pill shrink-0 h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5 sm:gap-2 border ${
                  isActive
                    ? 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C] shadow-xs'
                    : 'bg-[#FFFFFF] sm:bg-transparent text-[#4E5D55] border-[#D4CEC2] sm:border-transparent hover:text-[#1D3B2C] hover:bg-[#E9E4DA]'
                }`}
              >
                <Icon size={14} className="shrink-0" />
                <span className="hidden sm:inline">{tab.desktopLabel}</span>
                <span className="sm:hidden">{tab.mobileLabel}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full tabular-nums ${
                      isActive ? 'bg-[#FFFFFF]/20 text-[#F7F4EE]' : 'bg-[#E9E4DA] text-[#4E5D55]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {(tab.alert || tab.dot) && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#FF4A1C] shrink-0"
                    title={tab.alert ? 'Needs verification' : 'Active'}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── PILLAR 1: TEAM & ACCESS CONTROL ── */}
      {activeTab === 'team' && (
        <div key="team" className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 animate-tab-enter">

          {/* Left Column (8 cols): Staff Directory */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-5">
                <div>
                  <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                    Workspace Staff &amp; Operators
                  </h3>
                  <p className="text-xs text-[#4E5D55] mt-0.5">
                    Whitelisted operators authorized to manage travelers, itineraries, and invoices.
                  </p>
                </div>

                <div className="relative w-full sm:w-56 shrink-0">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search operators..."
                    className="w-full h-10 sm:h-9 pl-9 pr-8 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] placeholder:text-[#7A857E] outline-none focus:border-[#1D3B2C]"
                  />
                  {memberSearch && (
                    <button
                      type="button"
                      onClick={() => setMemberSearch('')}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg inline-flex items-center justify-center hover:bg-[#E9E4DA] cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile Operator Cards (<640px) */}
              <div className="sm:hidden divide-y divide-[#D4CEC2] rounded-xl border border-[#D4CEC2] overflow-hidden bg-[#E9E4DA]">
                {allDisplayMembers.map((m) => (
                  <div key={m.id} className="p-3.5 flex items-center justify-between gap-3 bg-[#FFFFFF]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-[#1D3B2C] font-bold text-xs flex items-center justify-center shrink-0">
                        {(m.first_name || m.email || 'O')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-[#1D3B2C] block text-xs truncate">
                          {m.first_name} {m.last_name}
                        </span>
                        <span className="text-[11px] text-[#4E5D55] font-mono block truncate">{m.email}</span>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/30">
                          {m.role || 'Operations Lead'}
                        </span>
                      </div>
                    </div>
                    {m.id !== 'founder' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.id, `${m.first_name} ${m.last_name}`)}
                        className="icon-btn-row shrink-0"
                        title="Revoke access"
                        aria-label="Revoke access"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Operator Table (sm+) */}
              <div className="hidden sm:block overflow-x-auto rounded-xl border border-[#D4CEC2]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D4CEC2] text-[11px] font-semibold text-[#4E5D55] bg-[#E9E4DA]">
                      <th className="py-2.5 px-4">Operator &amp; email</th>
                      <th className="py-2.5 px-4">System role</th>
                      <th className="py-2.5 px-4">Permission scope</th>
                      <th className="py-2.5 px-4 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4CEC2]/70">
                    {allDisplayMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[#E9E4DA] transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-[#1D3B2C] font-bold text-xs flex items-center justify-center shrink-0">
                              {(m.first_name || m.email || 'O')[0].toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-[#1D3B2C] block text-xs">
                                {m.first_name} {m.last_name}
                              </span>
                              <span className="text-[11px] text-[#7A857E] font-mono">{m.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                              m.id === 'founder'
                                ? 'bg-[#E9E4DA] text-[#1D3B2C] border-[#1D3B2C]/30'
                                : 'bg-[#FFEBE5] text-[#1D3B2C] border-[#FF4A1C]/35'
                            }`}
                          >
                            {m.role || 'Operations Lead'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[11.5px] text-[#4E5D55] font-medium">
                          {m.id === 'founder' ? 'Full Authority (Root)' : 'Expedition Management & Invoices'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {m.id !== 'founder' && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id, `${m.first_name} ${m.last_name}`)}
                              className="icon-btn-row ml-auto"
                              title="Revoke access"
                              aria-label="Revoke access"
                            >
                              <Trash2 size={15} />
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
          <div className="lg:col-span-4 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-[15px] sm:text-lg font-serif font-bold text-[#1D3B2C] tracking-tight">
                    Grant Workspace Access
                  </h3>
                  <p className="text-xs text-[#4E5D55] mt-0.5">
                    Whitelist a teammate&apos;s work email to join the CRM.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPortalLink}
                  className="h-8 px-2.5 rounded-xl bg-[#E9E4DA] hover:bg-[#FFEBE5] border border-[#D4CEC2] text-[10.5px] font-bold text-[#1D3B2C] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  title="Copy teammate login link"
                >
                  {copiedPortalLink ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedPortalLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>

              <form onSubmit={handleAddMember} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-[#4E5D55] block mb-1">
                    Work email *
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@yourdomain.com"
                    className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#4E5D55] block mb-1">First name</label>
                    <input
                      type="text"
                      value={inviteFirstName}
                      onChange={(e) => setInviteFirstName(e.target.value)}
                      placeholder="First name"
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#4E5D55] block mb-1">Last name</label>
                    <input
                      type="text"
                      value={inviteLastName}
                      onChange={(e) => setInviteLastName(e.target.value)}
                      placeholder="Last name"
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#4E5D55] block mb-1">Operational role</label>
                  <OlixoraSelect
                    label="Operational role"
                    value={inviteRole}
                    onChange={setInviteRole}
                    options={['Operations Lead', 'Expedition Dispatcher', 'Booking Agent', 'Super Admin']}
                    controlClassName="!bg-[#E9E4DA] !h-11 sm:!h-10 !font-bold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSendingInvite}
                  className="icon-btn-primary w-full justify-center mt-1"
                >
                  <span>{isSendingInvite ? 'Whitelisting...' : 'Grant Access'}</span>
                  <ArrowRight size={15} />
                </button>
              </form>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs text-xs space-y-3">
              <div className="flex items-center gap-2">
                <Lock size={15} />
                <h4 className="font-serif font-bold text-sm text-[#1D3B2C]">Security &amp; Password</h4>
              </div>
              <p className="text-[#4E5D55] text-[11px]">Update your operator password for this CRM workspace.</p>

              <form onSubmit={handleUpdatePassword} className="space-y-2.5 pt-1">
                <input
                  type="password"
                  placeholder="New Password (min 6 chars)"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />
                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full h-11 sm:h-10 px-3.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="icon-btn-secondary w-full justify-center"
                >
                  <Lock size={14} />
                  <span>{isUpdatingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── PILLAR 2: MOUNTAIN GUIDES & FIELD LEADERS ── */}
      {activeTab === 'guides' && (
        <div key="guides" className="space-y-4 sm:space-y-6 animate-tab-enter">
          <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                    Field Leadership Directory
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E9E4DA] text-[#1D3B2C] border border-[#D4CEC2] tabular-nums">
                    {mountainGuides.length} Registered
                  </span>
                </div>
                <p className="text-xs text-[#4E5D55] mt-0.5">
                  Tap a guide&apos;s status pill to cycle availability (Active → On-Expedition → Off-Duty).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={guideSearch}
                    onChange={(e) => setGuideSearch(e.target.value)}
                    placeholder="Search name, hub, route..."
                    className="w-full h-11 sm:h-10 pl-9 pr-8 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] placeholder:text-[#7A857E] outline-none focus:border-[#1D3B2C]"
                  />
                  {guideSearch && (
                    <button
                      type="button"
                      onClick={() => setGuideSearch('')}
                      aria-label="Clear guide search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg inline-flex items-center justify-center hover:bg-[#E9E4DA] cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddGuide}
                  className="icon-btn-primary w-full sm:w-auto justify-center shrink-0"
                >
                  <Plus size={16} />
                  <span>Register Guide</span>
                </button>
              </div>
            </div>

            {/* Interactive Status Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#D4CEC2]/70">
              {['All', 'Active', 'On-Expedition', 'Off-Duty'].map((status) => {
                const isSelected = guideStatusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setGuideStatusFilter(status)}
                    className={`tab-pill h-8 px-3 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer border ${
                      isSelected
                        ? 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C]'
                        : 'bg-[#E9E4DA] text-[#4E5D55] border-[#D4CEC2] hover:text-[#1D3B2C] hover:bg-[#E9E4DA]'
                    }`}
                  >
                    <SlidersHorizontal size={11} className="shrink-0" />
                    <span>{status}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredGuides.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] p-8 sm:p-10 text-center space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FFEBE5] border border-[#FF4A1C]/30 mx-auto flex items-center justify-center">
                <Award size={18} />
              </div>
              <h4 className="text-base font-serif font-bold text-[#1D3B2C]">No field guides listed</h4>
              <p className="text-xs text-[#4E5D55] max-w-md mx-auto">
                Add your verified mountain leaders and trek coordinators to track field availability and emergency contacts.
              </p>
              <button type="button" onClick={handleOpenAddGuide} className="icon-btn-primary mx-auto">
                <Plus size={16} />
                <span>Add First Guide</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredGuides.map((guide) => {
                const isSampleGuide = String(guide.id || '').startsWith('g-');
                return (
                  <div
                    key={guide.id}
                    className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] hover:border-[#D4CEC2] shadow-2xs transition-all flex flex-col justify-between space-y-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-sm text-[#1D3B2C] truncate">{guide.name}</h4>
                            {isSampleGuide && (
                              <span className="px-1.5 py-0.5 rounded bg-[#E9E4DA] border border-[#D4CEC2] text-[9px] font-bold text-[#7A857E] shrink-0">
                                Sample
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[#4E5D55] block mt-0.5 truncate">
                            {guide.role}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleGuideStatus(guide)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold font-mono leading-none transition-colors cursor-pointer shrink-0 ${
                            guide.status === 'Active' || guide.status === 'On-Expedition'
                              ? 'bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/35'
                              : 'bg-[#E9E4DA] text-[#4E5D55] border border-[#D4CEC2]'
                          }`}
                          title="Tap to cycle status"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4A1C] shrink-0" />
                          <span>{guide.status || 'Active'}</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs text-[#4E5D55] pt-2.5 border-t border-[#D4CEC2]/70">
                        <div className="flex items-center gap-2">
                          <MapPin size={13} className="shrink-0" />
                          <span className="truncate">
                            Base: <strong className="text-[#1D3B2C]">{guide.base_hub || 'Unassigned'}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Phone size={13} className="shrink-0" />
                          <a
                            href={`https://wa.me/${(guide.phone || '').replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:underline text-[#FF4A1C] font-semibold"
                          >
                            {guide.phone}
                          </a>
                        </div>

                        {guide.certifications && (
                          <div className="flex items-start gap-2 pt-0.5">
                            <Award size={13} className="shrink-0 mt-0.5" />
                            <span className="text-[11px] text-[#4E5D55] leading-snug line-clamp-2">
                              {guide.certifications}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#D4CEC2]/70 flex items-center justify-between gap-2 text-xs">
                      <div className="text-[11px] text-[#7A857E] truncate">
                        Routes: <strong className="text-[#1D3B2C]">{guide.assigned_routes || 'All Routes'}</strong>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditGuide(guide)}
                          className="h-8 px-3 inline-flex items-center justify-center rounded-xl bg-[#E9E4DA] hover:bg-[#E9E4DA] border border-[#D4CEC2] text-[11px] font-bold text-[#1D3B2C] transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGuideConfirm(guide.id, guide.name)}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-xl border border-[#D4CEC2] hover:bg-[#FFEBE5] transition-colors cursor-pointer shrink-0"
                          title="Remove guide"
                          aria-label="Remove guide"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── PILLAR 3: BRAND IDENTITY & BASECAMPS ── */}
      {activeTab === 'brand' && (
        <form key="brand" onSubmit={handleSaveBrand} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 animate-tab-enter">

          {/* Left Column (7 cols): Brand Profile & Transit Hubs */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
              <div>
                <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                  Brand Identity &amp; Communications
                </h3>
                <p className="text-xs text-[#4E5D55] mt-0.5">
                  Synchronized into all A4 tax invoices, Hostinger booking vouchers, and campaign templates.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Company trade name</label>
                  <input
                    type="text"
                    required
                    value={brandForm.company_name}
                    onChange={(e) => setBrandForm({ ...brandForm, company_name: e.target.value })}
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Official tagline</label>
                  <input
                    type="text"
                    required
                    value={brandForm.company_tagline}
                    onChange={(e) => setBrandForm({ ...brandForm, company_tagline: e.target.value })}
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Operations support email</label>
                  <input
                    type="email"
                    value={brandForm.support_email}
                    onChange={(e) => setBrandForm({ ...brandForm, support_email: e.target.value })}
                    placeholder="support@yourdomain.com"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Booking dispatch email</label>
                  <input
                    type="email"
                    value={brandForm.booking_email}
                    onChange={(e) => setBrandForm({ ...brandForm, booking_email: e.target.value })}
                    placeholder="bookings@yourdomain.com"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Official website URL</label>
                  <input
                    type="url"
                    value={brandForm.company_website}
                    onChange={(e) => setBrandForm({ ...brandForm, company_website: e.target.value })}
                    placeholder="https://yourdomain.com"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Headquarters / basecamp address
                  </label>
                  <textarea
                    rows={2}
                    value={brandForm.company_address}
                    onChange={(e) => setBrandForm({ ...brandForm, company_address: e.target.value })}
                    placeholder="City, State - PIN Code"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>
              </div>
            </div>

            {/* Operational Transit Hubs Manager */}
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
              <div>
                <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                  Operational Transit Ports &amp; Hubs
                </h3>
                <p className="text-xs text-[#4E5D55] mt-0.5">
                  Standardized pickup hubs shared with Customer Exports, Experiences, and Invoice Studio.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {brandForm.transit_hubs.map((hub) => (
                  <span
                    key={hub}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-xs font-bold text-[#1D3B2C]"
                  >
                    <span>{hub}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHub(hub)}
                      className="w-5 h-5 rounded-full inline-flex items-center justify-center hover:bg-[#FFEBE5] transition-colors cursor-pointer shrink-0"
                      aria-label={`Remove ${hub}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={newHubInput}
                  onChange={(e) => setNewHubInput(e.target.value)}
                  placeholder="e.g. KARCHAM / SANGLA"
                  className="flex-1 h-11 sm:h-10 px-3.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />
                <button
                  type="button"
                  onClick={handleAddHub}
                  className="icon-btn-secondary w-full sm:w-auto justify-center shrink-0"
                >
                  <Plus size={15} />
                  <span>Add Transit Port</span>
                </button>
              </div>
            </div>

            {/* Sticky Mobile / Inline Desktop Save Button */}
            <div className="sticky bottom-20 lg:static z-10">
              <button
                type="submit"
                disabled={isSavingBrand}
                className="icon-btn-primary w-full sm:w-auto justify-center shadow-md sm:shadow-none"
              >
                <Save size={15} />
                <span>{isSavingBrand ? 'Saving Brand...' : 'Save Brand Settings'}</span>
              </button>
            </div>
          </div>

          {/* Right Column (5 cols): Direct Upload Vault + Live Invoice Header Preview */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
              <div>
                <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                  Visual Asset Vault
                </h3>
                <p className="text-xs text-[#4E5D55] mt-0.5">
                  Upload logo and authorized signatory directly to Supabase Storage or paste hosted URLs.
                </p>
              </div>

              {/* Logo Upload + URL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#4E5D55]">Official Brand Logo</label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E9E4DA] hover:bg-[#FFEBE5] border border-[#D4CEC2] text-[11px] font-bold text-[#1D3B2C] cursor-pointer transition-colors">
                    <Upload size={12} />
                    <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadingAsset === 'logo'}
                      onChange={(e) => handleAssetFileUpload(e.target.files?.[0], 'logo')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={brandForm.logo_url}
                  onChange={(e) => setBrandForm({ ...brandForm, logo_url: e.target.value })}
                  placeholder="https://.../logo.png"
                  className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />

                {brandForm.logo_url && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-1.5 text-[11px]">
                      <span className="text-[#7A857E] font-semibold">Contrast check:</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setLogoPreviewBg('light')}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                            logoPreviewBg === 'light' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'bg-[#E9E4DA] text-[#4E5D55]'
                          }`}
                        >
                          Light
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoPreviewBg('dark')}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                            logoPreviewBg === 'dark' ? 'bg-[#1D3B2C] text-[#F7F4EE]' : 'bg-[#E9E4DA] text-[#4E5D55]'
                          }`}
                        >
                          Dark
                        </button>
                      </div>
                    </div>
                    <div
                      className={`p-4 rounded-xl border border-[#D4CEC2] flex items-center justify-center transition-colors ${
                        logoPreviewBg === 'dark' ? 'bg-[#1D3B2C]' : 'bg-[#E9E4DA]'
                      }`}
                    >
                      <img src={brandForm.logo_url} alt="Logo Preview" className="h-10 object-contain max-w-[200px]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Signature Upload + URL */}
              <div className="space-y-2 pt-2 border-t border-[#D4CEC2]/70">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#4E5D55]">Authorized Signatory</label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E9E4DA] hover:bg-[#FFEBE5] border border-[#D4CEC2] text-[11px] font-bold text-[#1D3B2C] cursor-pointer transition-colors">
                    <Upload size={12} />
                    <span>{uploadingAsset === 'signature' ? 'Uploading...' : 'Upload Signature'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploadingAsset === 'signature'}
                      onChange={(e) => handleAssetFileUpload(e.target.files?.[0], 'signature')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={brandForm.signature_url}
                  onChange={(e) => setBrandForm({ ...brandForm, signature_url: e.target.value })}
                  placeholder="https://.../signature.png"
                  className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />
                {brandForm.signature_url && (
                  <div className="p-3 bg-[#E9E4DA] rounded-xl border border-[#D4CEC2] flex items-center justify-center">
                    <img src={brandForm.signature_url} alt="Signature Preview" className="h-12 object-contain" />
                  </div>
                )}
              </div>
            </div>

            {/* Live Invoice & Voucher Letterhead Strip */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#E9E4DA] border border-[#D4CEC2] space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A857E] block">
                Live Invoice Letterhead Preview
              </span>
              <div className="rounded-xl bg-[#FFFFFF] border border-[#D4CEC2] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-serif font-bold text-[#1D3B2C] truncate">
                    {brandForm.company_name || 'Company Name'}
                  </div>
                  <div className="text-[11px] text-[#4E5D55] truncate">
                    {brandForm.company_tagline || 'Tagline'}
                  </div>
                  <div className="text-[10px] text-[#7A857E] truncate mt-0.5">
                    {brandForm.company_address || 'Address pending'}
                  </div>
                </div>
                {brandForm.logo_url ? (
                  <img src={brandForm.logo_url} alt="Brand mark" className="h-9 max-w-[84px] object-contain shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-[#FFEBE5] border border-[#FF4A1C]/30 flex items-center justify-center shrink-0 text-[10px] font-bold text-[#1D3B2C]">
                    Logo
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ── PILLAR 4: REMITTANCE, INVOICING & PROTOCOLS ── */}
      {activeTab === 'finance' && (
        <form key="finance" onSubmit={handleSaveFinance} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 animate-tab-enter">

          {/* Left Column (7 cols): Bank Remittance & Legal Terms */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                    Remittance &amp; Banking Ledger
                  </h3>
                  <p className="text-xs text-[#4E5D55] mt-0.5">
                    Rendered onto A4 GST invoices and customer payment confirmations.
                  </p>
                </div>
                {sampleAudit.hasSampleFinance && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#1D3B2C]">
                    Contains Sample Placeholders
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Bank institution name</label>
                  <input
                    type="text"
                    value={financeForm.bank_name}
                    onChange={(e) => setFinanceForm({ ...financeForm, bank_name: e.target.value })}
                    placeholder="Enter your bank name"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Beneficiary account name</label>
                  <input
                    type="text"
                    value={financeForm.account_name}
                    onChange={(e) => setFinanceForm({ ...financeForm, account_name: e.target.value })}
                    placeholder="Registered business name"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Account number {sampleAudit.sampleAccount && <span className="text-[#FF4A1C]">(Sample!)</span>}
                  </label>
                  <input
                    type="text"
                    value={financeForm.account_number}
                    onChange={(e) => setFinanceForm({ ...financeForm, account_number: e.target.value })}
                    placeholder="Enter real bank account #"
                    className={`w-full h-11 sm:h-10 px-3 rounded-xl border bg-[#E9E4DA] font-mono font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C] ${
                      sampleAudit.sampleAccount ? 'border-[#FF4A1C]/60' : 'border-[#D4CEC2]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    IFSC routing code {sampleAudit.sampleIfsc && <span className="text-[#FF4A1C]">(Sample!)</span>}
                  </label>
                  <input
                    type="text"
                    value={financeForm.ifsc_code}
                    onChange={(e) => setFinanceForm({ ...financeForm, ifsc_code: e.target.value.toUpperCase() })}
                    placeholder="e.g. HDFC000XXXX"
                    className={`w-full h-11 sm:h-10 px-3 rounded-xl border bg-[#E9E4DA] font-mono font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C] ${
                      sampleAudit.sampleIfsc ? 'border-[#FF4A1C]/60' : 'border-[#D4CEC2]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Official UPI ID (VPA) {sampleAudit.sampleUpi && <span className="text-[#FF4A1C]">(Sample!)</span>}
                  </label>
                  <input
                    type="text"
                    value={financeForm.upi_id}
                    onChange={(e) => setFinanceForm({ ...financeForm, upi_id: e.target.value })}
                    placeholder="yourbusiness@bank"
                    className={`w-full h-11 sm:h-10 px-3 rounded-xl border bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C] ${
                      sampleAudit.sampleUpi ? 'border-[#FF4A1C]/60' : 'border-[#D4CEC2]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    GSTIN / Tax ID {sampleAudit.sampleGstin && <span className="text-[#FF4A1C]">(Sample!)</span>}
                  </label>
                  <input
                    type="text"
                    value={financeForm.gstin}
                    onChange={(e) => setFinanceForm({ ...financeForm, gstin: e.target.value.toUpperCase() })}
                    placeholder="15-char GSTIN (optional)"
                    className={`w-full h-11 sm:h-10 px-3 rounded-xl border bg-[#E9E4DA] font-mono text-[#1D3B2C] outline-none focus:border-[#1D3B2C] ${
                      sampleAudit.sampleGstin ? 'border-[#FF4A1C]/60' : 'border-[#D4CEC2]'
                    }`}
                  />
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-3">
              <div>
                <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">
                  Operational Protocols &amp; Legal Terms
                </h3>
                <p className="text-xs text-[#4E5D55] mt-0.5">
                  Default weather, forest clearance, and settlement clauses printed on customer invoices.
                </p>
              </div>

              <textarea
                rows={4}
                value={financeForm.terms_text}
                onChange={(e) => setFinanceForm({ ...financeForm, terms_text: e.target.value })}
                className="w-full p-3.5 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] leading-relaxed outline-none focus:border-[#1D3B2C]"
              />
            </div>

            <div className="sticky bottom-20 lg:static z-10">
              <button
                type="submit"
                disabled={isSavingFinance}
                className="icon-btn-primary w-full sm:w-auto justify-center shadow-md sm:shadow-none"
              >
                <Save size={15} />
                <span>{isSavingFinance ? 'Saving Standards...' : 'Save Remittance Standards'}</span>
              </button>
            </div>
          </div>

          {/* Right Column (5 cols): Harmonized Crema Ivory UPI QR Card & Defaults */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs text-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#D4CEC2]">
                <div className="flex items-center gap-2">
                  <QrCode size={16} />
                  <span className="font-serif font-bold text-sm sm:text-base text-[#1D3B2C]">
                    Live Dynamic UPI QR
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/30">
                    NPCI standard
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQrOnMobile((prev) => !prev)}
                    className="lg:hidden h-7 px-2.5 rounded-lg bg-[#E9E4DA] border border-[#D4CEC2] text-[10px] font-bold text-[#1D3B2C] cursor-pointer"
                  >
                    {showQrOnMobile ? 'Hide QR' : 'Show QR'}
                  </button>
                </div>
              </div>

              <div className={`${showQrOnMobile ? 'block' : 'hidden lg:block'} space-y-3`}>
                {sampleAudit.sampleUpi && (
                  <div className="p-2.5 rounded-xl bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[11px] text-[#1D3B2C] flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>Sample VPA active (`olixora@okaxis`). Replace with your real business UPI ID before sharing.</span>
                  </div>
                )}

                {financeForm.upi_id ? (
                  <>
                    <div className="bg-[#E9E4DA] p-3.5 rounded-2xl mx-auto w-fit border border-[#D4CEC2]">
                      <img
                        src={upiDetails.qrImageUrl}
                        alt="UPI QR Code"
                        className="w-40 h-40 sm:w-44 sm:h-44 object-contain block mx-auto rounded-lg"
                      />
                    </div>

                    <div className="space-y-1 text-center">
                      <div className="text-[#1D3B2C] font-bold text-xs">{upiDetails.cleanName}</div>
                      <div className="font-mono text-[#FF4A1C] font-bold">{upiDetails.cleanUpi}</div>
                      <p className="text-[11px] text-[#7A857E]">
                        Scannable via PhonePe, Google Pay, Paytm, or BHIM.
                      </p>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(upiDetails.cleanUpi);
                          setCopiedUpi(true);
                          setTimeout(() => setCopiedUpi(false), 2400);
                        }}
                        className="icon-btn-secondary h-9 flex-1 text-xs rounded-xl"
                      >
                        {copiedUpi ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedUpi ? 'Copied VPA!' : 'Copy UPI ID'}</span>
                      </button>

                      <a href={upiDetails.upiUrl} className="icon-btn-primary h-9 px-3.5 text-xs rounded-xl">
                        <Smartphone size={13} />
                        <span>Launch App</span>
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="p-6 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2] text-center text-xs text-[#4E5D55]">
                    Enter your Official UPI ID on the left to generate a live NPCI QR code.
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-3.5 text-xs">
              <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C]">Settlement Standards</h3>

              <div>
                <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                  Default advance booking deposit (₹ INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-[#7A857E]">₹</span>
                  <input
                    type="number"
                    value={financeForm.advance_amount_default}
                    onChange={(e) =>
                      setFinanceForm({ ...financeForm, advance_amount_default: Number(e.target.value) || 0 })
                    }
                    className="w-full h-11 sm:h-10 pl-7 pr-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                  Rendezvous settlement due time
                </label>
                <input
                  type="text"
                  value={financeForm.settlement_timing}
                  onChange={(e) => setFinanceForm({ ...financeForm, settlement_timing: e.target.value })}
                  placeholder="e.g. Day 01 Rendezvous arrival via UPI / Cash"
                  className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ── PILLAR 5: CONNECTED SYSTEMS & COMMUNICATIONS ── */}
      {activeTab === 'integrations' && (
        <div key="integrations" className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 animate-tab-enter">

          {/* Left Column (7 cols): Meta Graph API Integration */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#FF4A1C] flex items-center justify-center shrink-0">
                    <InstagramIcon size={17} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-base font-serif font-bold text-[#1D3B2C] truncate">
                      Meta Graph API (Instagram Tracker)
                    </h3>
                    <p className="text-xs text-[#4E5D55] truncate">
                      Automated likes, comments, and reel analytics polling.
                    </p>
                  </div>
                </div>
                {metaForm.ig_handle && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E9E4DA] text-[#1D3B2C] border border-[#D4CEC2]">
                    @{metaForm.ig_handle}
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveMeta} className="space-y-3.5 text-xs pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Instagram account handle</label>
                  <input
                    type="text"
                    value={metaForm.ig_handle}
                    onChange={(e) => setMetaForm({ ...metaForm, ig_handle: e.target.value })}
                    placeholder="your_handle"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-[#4E5D55]">
                      Meta Graph access token *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowMetaToken(!showMetaToken)}
                      className="text-[11px] font-bold text-[#1D3B2C] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {showMetaToken ? <EyeOff size={12} /> : <Eye size={12} />}
                      <span>{showMetaToken ? 'Hide' : 'Reveal'}</span>
                    </button>
                  </div>
                  <input
                    type={showMetaToken ? 'text' : 'password'}
                    value={metaForm.meta_token}
                    onChange={(e) => setMetaForm({ ...metaForm, meta_token: e.target.value })}
                    placeholder="EAABwz..."
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-mono text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Instagram business account ID (optional)
                  </label>
                  <input
                    type="text"
                    value={metaForm.ig_business_id}
                    onChange={(e) => setMetaForm({ ...metaForm, ig_business_id: e.target.value })}
                    placeholder="178414..."
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-mono text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#E9E4DA] border border-[#D4CEC2]">
                  <div>
                    <span className="text-xs font-bold text-[#1D3B2C] block">Daily 24-Hour Automated Refresh</span>
                    <span className="text-[11px] text-[#4E5D55]">
                      Polls published reels for reach and engagement.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={metaForm.auto_sync_24h}
                    onChange={(e) => setMetaForm({ ...metaForm, auto_sync_24h: e.target.checked })}
                    className="rounded border-[#D4CEC2] text-[#1D3B2C] focus:ring-[#1D3B2C] w-4 h-4 cursor-pointer shrink-0"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleTestMetaConnection}
                    disabled={isTestingMeta || !metaForm.meta_token}
                    className="icon-btn-secondary w-full sm:w-auto justify-center"
                  >
                    <RefreshCw size={14} className={isTestingMeta ? 'animate-spin' : ''} />
                    <span>{isTestingMeta ? 'Testing Token...' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingMeta}
                    className="icon-btn-primary w-full sm:w-auto justify-center"
                  >
                    <Save size={14} />
                    <span>{isSavingMeta ? 'Saving...' : 'Save Meta Config'}</span>
                  </button>
                </div>
              </form>

              {metaTestResult && (
                <div className="p-3.5 rounded-xl border bg-[#FFEBE5] border-[#FF4A1C]/35 text-[#1D3B2C] text-xs leading-relaxed">
                  {metaTestResult.success ? (
                    <div>
                      <strong>Verified:</strong> Connected to {metaTestResult.accountName} (ID: {metaTestResult.accountId})
                    </div>
                  ) : (
                    <div>
                      <strong>Connection Error:</strong> {metaTestResult.error}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-[#E9E4DA] border border-[#D4CEC2] text-xs space-y-2">
              <div className="flex items-center gap-2">
                <FileCode2 size={16} />
                <h4 className="font-serif font-bold text-sm text-[#1D3B2C]">
                  Cloud Database Migration Status
                </h4>
              </div>
              <p className="text-[#4E5D55] text-[11.5px] leading-relaxed">
                Ensure <code className="bg-[#FFFFFF] px-1.5 py-0.5 rounded border border-[#D4CEC2] font-mono text-[11px] text-[#1D3B2C]">supabase/organization_schema.sql</code> is applied in Supabase SQL Editor so <code className="font-mono font-bold text-[#1D3B2C]">mountain_guides</code>, <code className="font-mono font-bold text-[#1D3B2C]">bank_details</code>, and <code className="font-mono font-bold text-[#1D3B2C]">transit_hubs</code> sync across every mobile and desktop session.
              </p>
            </div>
          </div>

          {/* Right Column (5 cols): Dynamic Hostinger SMTP Diagnostics & Cloud Backend */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#D4CEC2]">
                <div className="flex items-center gap-1.5">
                  <Mail size={15} />
                  <span className="text-xs font-bold text-[#1D3B2C]">Hostinger Mailbox Relay</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E9E4DA] text-[#1D3B2C] border border-[#D4CEC2]">
                  Port 465 (SSL)
                </span>
              </div>

              <div>
                <span className="font-bold text-sm text-[#1D3B2C] block">smtp.hostinger.com</span>
                <span className="text-[11px] text-[#4E5D55] block truncate">Sender: {activeSenderEmail}</span>
              </div>

              <div className="space-y-1.5 pt-1 text-[11px] text-[#4E5D55]">
                <div className="flex justify-between gap-2">
                  <span>Auto-BCC Archive:</span>
                  <span className="font-bold text-[#1D3B2C] truncate">{activeArchiveEmail}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Delivery Security:</span>
                  <span className="font-bold text-[#1D3B2C]">SSL / TLS Enforced</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#D4CEC2] space-y-2.5">
                <label className="text-[11px] font-semibold text-[#4E5D55] block">
                  Test live SMTP connection
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testRecipientEmail}
                    onChange={(e) => setTestRecipientEmail(e.target.value)}
                    placeholder="operator@example.com"
                    className="flex-1 h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                  <button
                    type="button"
                    disabled={isSendingTestEmail}
                    onClick={handleSendTestSmtpPing}
                    className="icon-btn-primary w-full sm:w-auto justify-center shrink-0"
                  >
                    {isSendingTestEmail ? <RefreshCw size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>{isSendingTestEmail ? 'Sending...' : 'Send Ping'}</span>
                  </button>
                </div>

                {smtpTestResult && (
                  <div className="p-2.5 rounded-xl text-[11px] leading-relaxed bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/35">
                    {smtpTestResult.success ? (
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="shrink-0" />
                        <span>{smtpTestResult.message}</span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-1.5">
                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                        <span>{smtpTestResult.error}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xs space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#D4CEC2]">
                <span className="text-[11px] font-semibold text-[#4E5D55]">Cloud Backend Relays</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEBE5] text-[#1D3B2C] border border-[#FF4A1C]/30">
                  {dbSyncStatus}
                </span>
              </div>

              <div>
                <span className="font-bold text-sm text-[#1D3B2C] block">Supabase Managed Postgres</span>
                <span className="text-[11px] font-mono text-[#7A857E]">Edge &amp; Storage Infrastructure</span>
              </div>

              <div className="space-y-1.5 pt-1 text-[11px] text-[#4E5D55]">
                <div className="flex justify-between">
                  <span>Edge Relay (Invoice):</span>
                  <span className="font-bold text-[#1D3B2C]">send-booking-invoice</span>
                </div>
                <div className="flex justify-between">
                  <span>Edge Relay (Social):</span>
                  <span className="font-bold text-[#1D3B2C]">sync-instagram-metrics</span>
                </div>
                <div className="flex justify-between">
                  <span>Storage Buckets:</span>
                  <span className="font-bold text-[#1D3B2C]">avatars, invoices</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── REGISTER / EDIT MOUNTAIN GUIDE BOTTOM SHEET / MODAL ── */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="fixed inset-0 bg-[#1D3B2C]/55 backdrop-blur-sm animate-backdrop-fade"
            onClick={() => setIsGuideModalOpen(false)}
          />
          <div className="relative bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden border border-[#D4CEC2] animate-modal-sheet sm:animate-modal-desktop z-10">
            <div className="px-5 sm:px-6 py-4 border-b border-[#D4CEC2] flex items-center justify-between bg-[#E9E4DA] shrink-0">
              <div className="flex items-center gap-2">
                <Award size={16} />
                <h3 className="text-base font-serif font-bold text-[#1D3B2C]">
                  {editingGuideId ? 'Edit Mountain Leader' : 'Register Field Guide'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="icon-btn-row shrink-0"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveGuideSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 sm:p-6 space-y-3.5 text-xs overflow-y-auto custom-scrollbar flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Full name *</label>
                    <input
                      type="text"
                      required
                      value={guideFormData.name}
                      onChange={(e) => setGuideFormData({ ...guideFormData, name: e.target.value })}
                      placeholder="Leader full name"
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-bold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={guideFormData.phone}
                      onChange={(e) => setGuideFormData({ ...guideFormData, phone: e.target.value })}
                      placeholder="+91 ..."
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Field operational role</label>
                    <OlixoraSelect
                      label="Field operational role"
                      value={guideFormData.role}
                      onChange={(val) => setGuideFormData({ ...guideFormData, role: val })}
                      options={GUIDE_ROLE_OPTIONS}
                      controlClassName="!bg-[#E9E4DA] !h-11 sm:!h-10 !font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Base transit hub</label>
                    <input
                      type="text"
                      value={guideFormData.base_hub}
                      onChange={(e) => setGuideFormData({ ...guideFormData, base_hub: e.target.value })}
                      placeholder="e.g. DEHRADUN"
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] font-semibold text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Certifications &amp; mountaineering institutes
                  </label>
                  <input
                    type="text"
                    value={guideFormData.certifications}
                    onChange={(e) => setGuideFormData({ ...guideFormData, certifications: e.target.value })}
                    placeholder="e.g. NIM Advance, Wilderness First Responder"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Emergency contact</label>
                    <input
                      type="tel"
                      value={guideFormData.emergency_contact}
                      onChange={(e) => setGuideFormData({ ...guideFormData, emergency_contact: e.target.value })}
                      placeholder="+91 ..."
                      className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Operational status</label>
                    <OlixoraSelect
                      label="Operational status"
                      value={guideFormData.status}
                      onChange={(val) => setGuideFormData({ ...guideFormData, status: val })}
                      options={['Active', 'On-Expedition', 'Off-Duty']}
                      controlClassName="!bg-[#E9E4DA] !h-11 sm:!h-10 !font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
                    Assigned routes / specialties
                  </label>
                  <input
                    type="text"
                    value={guideFormData.assigned_routes}
                    onChange={(e) => setGuideFormData({ ...guideFormData, assigned_routes: e.target.value })}
                    placeholder="Comma-separated expedition routes"
                    className="w-full h-11 sm:h-10 px-3 rounded-xl border border-[#D4CEC2] bg-[#E9E4DA] text-xs text-[#1D3B2C] outline-none focus:border-[#1D3B2C]"
                  />
                </div>
              </div>

              <div className="px-5 sm:px-6 py-3.5 border-t border-[#D4CEC2] bg-[#E9E4DA] safe-bottom flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsGuideModalOpen(false)}
                  className="icon-btn-secondary h-10 px-4 flex-1 sm:flex-initial justify-center"
                >
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  className="icon-btn-primary h-10 px-5 flex-1 sm:flex-initial justify-center"
                >
                  <Check size={15} />
                  <span>{editingGuideId ? 'Update Guide' : 'Register Guide'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
