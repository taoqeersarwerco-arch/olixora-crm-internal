import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import JSZip from 'jszip';
import { 
  User, 
  Shield, 
  Key, 
  Download, 
  Mail, 
  Edit3, 
  Camera, 
  Plus, 
  CheckCircle, 
  Smartphone, 
  X, 
  ArrowRight, 
  Calendar, 
  Monitor, 
  Building, 
  UploadCloud,
  LogOut,
  Sparkles,
  Lock,
  Globe
} from 'lucide-react';
import { 
  updateUserProfile, 
  updateUserPassword, 
  checkTeamMembership, 
  getWorkspaceExportData, 
  upsertSocialMoments, 
  syncYearlyMoments, 
  getCurrentUser, 
  signOutUser, 
  uploadAvatar, 
  getTeamMembers, 
  addTeamMember, 
  removeTeamMember, 
  updateCompanySettings, 
  uploadCompanyAsset 
} from '../services/api';
import { useDialog } from '../Store';
import { useCompanySettings } from '../CompanyContext';

export default function Settings() {
  const { showAlert } = useDialog();
  const [isExporting, setIsExporting] = useState(false);
  const [isSyncingMoments, setIsSyncingMoments] = useState(false);
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [activeTab, setActiveTab] = useState('profile');

  const { settings: globalSettings, refreshSettings } = useCompanySettings();
  const [isCompanySettingsOpen, setIsCompanySettingsOpen] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    company_name: '',
    company_website: '',
    company_address: '',
    terms_text: '',
    logo_url: '',
    signature_url: ''
  });
  const [isUpdatingCompany, setIsUpdatingCompany] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);

  const handleAssetUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (type === 'logo') setIsUploadingLogo(true);
      if (type === 'signature') setIsUploadingSignature(true);
      
      const publicURL = await uploadCompanyAsset(file, type);
      setCompanyForm(prev => ({
        ...prev,
        [type === 'logo' ? 'logo_url' : 'signature_url']: publicURL
      }));
      showToast(`${type === 'logo' ? 'Logo' : 'Signature'} uploaded successfully!`);
    } catch (error) {
      console.error("Asset upload error:", error);
      showAlert('Upload Failed', error.message, 'error');
    } finally {
      if (type === 'logo') setIsUploadingLogo(false);
      if (type === 'signature') setIsUploadingSignature(false);
    }
  };

  useEffect(() => {
    if (globalSettings) {
      setCompanyForm({
        company_name: globalSettings.company_name || '',
        company_website: globalSettings.company_website || '',
        company_address: globalSettings.company_address || '',
        terms_text: globalSettings.terms_text || '',
        logo_url: globalSettings.logo_url || '',
        signature_url: globalSettings.signature_url || ''
      });
    }
  }, [globalSettings]);

  const handleCompanySave = async (e) => {
    e.preventDefault();
    try {
      setIsUpdatingCompany(true);
      await updateCompanySettings(companyForm);
      refreshSettings();
      setIsCompanySettingsOpen(false);
      showToast('Brand settings updated successfully.');
    } catch (err) {
      showAlert('Update Failed', err.message, 'error');
    } finally {
      setIsUpdatingCompany(false);
    }
  };

  const [profile, setProfile] = useState({
    id: '',
    firstName: 'Loading...',
    lastName: '',
    email: '',
    avatarUrl: '',
    role: 'Loading...'
  });
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [currentDevice, setCurrentDevice] = useState('Loading Device...');

  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ new: '', confirm: '' });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    let browser = "Browser";
    let os = "Device";

    if (ua.includes("Firefox")) browser = "Firefox";
    else if (ua.includes("Edg")) browser = "Edge";
    else if (ua.includes("Chrome")) browser = "Chrome";
    else if (ua.includes("Safari")) browser = "Safari";

    if (ua.includes("Win")) os = "Windows";
    else if (ua.includes("Mac")) os = "Mac";
    else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
    else if (ua.includes("Android")) os = "Android";
    else if (ua.includes("Linux")) os = "Linux";

    setCurrentDevice(`${os} (${browser})`);

    getCurrentUser().then(user => {
      if (user) {
        checkTeamMembership(user.email).then(membership => {
          const fullName = user.user_metadata?.full_name || '';
          const parts = fullName.split(' ');
          setProfile({
            id: user.id,
            firstName: parts[0] || 'Admin',
            lastName: parts.slice(1).join(' ') || '',
            email: user.email,
            avatarUrl: user.user_metadata?.avatar_url || '',
            role: membership?.role || 'Operations'
          });
        });

        getTeamMembers()
          .then(members => setTeamMembers(members || []))
          .catch(err => console.error("Failed to load team:", err));
      }
    });
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      showAlert('Sign Out Failed', err.message, 'error');
    }
  };

  const handleAvatarUpload = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;
      if (!profile.id) return showAlert('Error', 'User ID not found', 'error');

      setIsUploadingAvatar(true);
      const publicURL = await uploadAvatar(file, profile.id);
      
      setProfile(prev => ({ ...prev, avatarUrl: publicURL }));
      showToast('Profile picture updated!');
    } catch (error) {
      console.error("Avatar upload error:", error);
      showAlert('Upload Failed', error.message, 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const [teamMembers, setTeamMembers] = useState([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [newInvite, setNewInvite] = useState({ email: '', role: 'Operations', firstName: '', lastName: '' });

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const data = await getWorkspaceExportData();
      const zip = new JSZip();

      const generateCSV = (dataArray) => {
        if (!dataArray || dataArray.length === 0) return "";
        const headers = Object.keys(dataArray[0]).join(",");
        const rows = dataArray.map(row => 
          Object.values(row).map(v => {
            if (v === null || v === undefined) return '""';
            const str = String(v).replace(/"/g, '""');
            return `"${str}"`; 
          }).join(",")
        ).join("\n");
        return `${headers}\n${rows}`;
      };

      if (data.customers) zip.file("customers_backup.csv", generateCSV(data.customers));
      if (data.trips) zip.file("trips_backup.csv", generateCSV(data.trips));

      const content = await zip.generateAsync({ type: "blob" });
      const url = window.URL.createObjectURL(content);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Olixora_Workspace_Backup_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      showToast('Export generated successfully.');
    } catch (error) {
      console.error("Export failed:", error);
      showAlert('Export Failed', 'Failed to generate export.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSyncMoments = async () => {
    try {
      setIsSyncingMoments(true);
      await syncYearlyMoments();
      showToast('Social moments synced successfully!');
    } catch (error) {
      console.error("Failed to sync moments:", error);
      showAlert('Sync Failed', 'Failed to sync moments.', 'error');
    } finally {
      setIsSyncingMoments(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      await updateUserProfile(profile.firstName, profile.lastName);
      localStorage.setItem('olixora_profile', JSON.stringify(profile));
      
      setTeamMembers(prev => prev.map(m => 
        m.email === profile.email ? { ...m, first_name: profile.firstName, last_name: profile.lastName } : m
      ));
      
      setIsProfileDrawerOpen(false);
      showToast('Profile updated successfully.');
    } catch (error) {
      console.error("Profile save error:", error);
      showAlert('Update Failed', 'Could not save profile changes.', 'error');
    }
  };

  const handlePasswordUpdate = async () => {
    if (passwordForm.new !== passwordForm.confirm) {
      return showAlert('Validation Error', 'Passwords do not match.', 'error');
    }
    if (passwordForm.new.length < 6) {
      return showAlert('Validation Error', 'Password must be at least 6 characters long.', 'error');
    }

    try {
      setIsUpdatingPassword(true);
      await updateUserPassword(passwordForm.new);
      showToast('Password updated successfully!');
      setIsChangingPassword(false);
      setPasswordForm({ new: '', confirm: '' });
    } catch (err) {
      console.error("Password update error:", err);
      showAlert('Update Failed', err.message || 'Could not update password.', 'error');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    try {
      const added = await addTeamMember({
        email: newInvite.email,
        first_name: newInvite.firstName,
        last_name: newInvite.lastName,
        role: newInvite.role
      });
      setTeamMembers([...teamMembers, added]);
      setIsInviteModalOpen(false);
      setNewInvite({ email: '', role: 'Operations', firstName: '', lastName: '' });
      showToast(`Access granted to ${newInvite.email}`);
      showAlert('Invite Successful', `Success! Now tell ${newInvite.firstName} to go to the CRM and sign up with that email.`, 'success');
    } catch (err) {
      showAlert('Invite Failed', err.message, 'error');
    }
  };

  const handleRemoveMember = async (id) => {
    try {
      await removeTeamMember(id);
      setTeamMembers(teamMembers.filter(m => m.id !== id));
      showToast('Team member removed.');
    } catch (err) {
      showAlert('Remove Failed', err.message, 'error');
    }
  };

  const navTabs = [
    { id: 'profile', label: 'Personal Profile', icon: User },
    { id: 'team', label: 'Team Access', icon: Shield },
    { id: 'brand', label: 'Brand & Invoice', icon: Building },
    { id: 'marketing', label: 'Marketing Data', icon: Calendar },
    { id: 'security', label: 'Data & Security', icon: Key },
  ];

  return (
    <div className="flex flex-col gap-8 pb-20 animate-fadeIn relative">
      
      {/* ── Top Header Section (Vertix Aesthetic) ───────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Workspace Center</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-obsidian tracking-tight">Configuration & Preferences</h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
            Manage your credentials, team authorizations, and company brand settings.
          </p>
        </div>

        {/* Sign Out Pill */}
        <button
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700 text-xs font-bold transition-all border border-slate-200"
        >
          <LogOut size={13} />
          <span>Sign Out</span>
        </button>
      </div>

      {/* ── Continuous Segmented Navigation Capsule ─────────────── */}
      <div className="inline-flex items-center p-1 bg-white rounded-full border border-slate-200/80 shadow-xs overflow-x-auto w-full sm:w-fit">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                isActive 
                  ? 'bg-obsidian text-white shadow-xs' 
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Tab Content Areas ───────────────────────────────────── */}
      <div className="w-full">
        
        {/* Personal Profile Tab */}
        {activeTab === 'profile' && (
          <div className="vertix-card rounded-squircle p-8 md:p-10 relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-8">
              <div 
                className="relative group cursor-pointer" 
                onClick={() => document.getElementById('avatar-upload-main').click()}
              >
                <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-slate-200 overflow-hidden flex items-center justify-center shadow-inner">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={38} className="text-slate-400" />
                  )}
                </div>
                <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {isUploadingAvatar ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera size={20} className="text-white" />
                  )}
                </div>
                <input type="file" id="avatar-upload-main" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={isUploadingAvatar} />
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-2xl font-black text-obsidian tracking-tight">
                    {profile.firstName} {profile.lastName}
                  </h3>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider bg-coral text-white px-2.5 py-0.5 rounded-full shadow-xs">
                    {profile.role}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
                  <Mail size={13} className="text-slate-400" /> {profile.email}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button 
                  onClick={() => setIsProfileDrawerOpen(true)} 
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-sm"
                >
                  <Edit3 size={13} />
                  <span>Edit Profile</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Team Access Tab */}
        {activeTab === 'team' && (
          <div className="vertix-card rounded-squircle p-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-obsidian">Team Members & Access Levels</h3>
                <p className="text-xs text-slate-400">Authenticated personnel who can access this CRM instance</p>
              </div>

              {(profile.role === 'Admin' || profile.role === 'Super Admin') && (
                <button
                  onClick={() => setIsInviteModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-coral hover:bg-coral-dark text-white text-xs font-bold transition-all shadow-xs"
                >
                  <Plus size={13} />
                  <span>Invite Member</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {/* Primary User Row */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-50 border border-orange-200 text-coral flex items-center justify-center font-bold text-xs">
                    {profile.firstName[0]}{profile.lastName[0]}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-obsidian">{profile.firstName} {profile.lastName}</h4>
                    <p className="text-[11px] text-slate-400 font-medium">{profile.email}</p>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-coral/10 text-coral border border-coral/20 px-2.5 py-0.5 rounded-full">
                  {profile.role} (You)
                </span>
              </div>

              {/* Other Members */}
              {teamMembers.map(member => (
                <div key={member.id} className="p-4 rounded-2xl bg-white border border-slate-100 flex items-center justify-between hover:border-slate-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                      {(member.first_name?.[0] || '')}{(member.last_name?.[0] || '')}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-obsidian">{member.first_name} {member.last_name}</h4>
                      <p className="text-[11px] text-slate-400 font-medium">{member.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                      {member.role}
                    </span>
                    {(profile.role === 'Admin' || profile.role === 'Super Admin') && (
                      <button 
                        onClick={() => handleRemoveMember(member.id)} 
                        className="text-slate-400 hover:text-red-600 p-1 rounded-full transition-colors"
                        title="Remove member"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Brand & Invoice Tab */}
        {activeTab === 'brand' && (
          <div className="vertix-card rounded-squircle p-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-obsidian">Global Brand & Invoice Configuration</h3>
                <p className="text-xs text-slate-400">Settings applied across all PDF expedition invoices</p>
              </div>

              <button
                onClick={() => setIsCompanySettingsOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-obsidian text-white text-xs font-bold transition-all shadow-xs"
              >
                <Edit3 size={13} />
                <span>Edit Brand</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Company Legal Name</span>
                <span className="text-sm font-bold text-obsidian">{companyForm.company_name || 'Olixora Travels Private Limited'}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Official Website</span>
                <span className="text-sm font-bold text-coral">{companyForm.company_website || 'https://olixoratravels.com'}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 md:col-span-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Operating Headquarters</span>
                <span className="text-xs font-semibold text-slate-700 leading-relaxed">{companyForm.company_address || 'Srinagar, Jammu & Kashmir, India'}</span>
              </div>
            </div>
          </div>
        )}

        {/* Marketing Data Tab */}
        {activeTab === 'marketing' && (
          <div className="vertix-card rounded-squircle p-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-obsidian">Annual Cultural Calendar Sync</h3>
                <p className="text-xs text-slate-400">Auto-populates social moments for Indian holidays & international summits</p>
              </div>

              <button
                onClick={handleSyncMoments}
                disabled={isSyncingMoments}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-coral hover:bg-coral-dark text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
              >
                <Calendar size={13} className={isSyncingMoments ? "animate-spin" : ""} />
                <span>{isSyncingMoments ? "Syncing..." : "Sync Yearly Moments"}</span>
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Updates your CRM database with accurate dates for Dussehra, Diwali, Independence Day, Earth Day, and Mountain Day, recalculating editorial lead time countdowns.
            </p>
          </div>
        )}

        {/* Data & Security Tab */}
        {activeTab === 'security' && (
          <div className="vertix-card rounded-squircle p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-obsidian">Data Export & Backup</h3>
                <p className="text-xs text-slate-400">Export complete CRM state into a compressed ZIP file</p>
              </div>

              <button
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
              >
                <Download size={13} className={isExporting ? "animate-pulse" : ""} />
                <span>{isExporting ? "Compiling..." : "Generate ZIP Backup"}</span>
              </button>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Active Session</span>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs font-bold text-obsidian">
                  {currentDevice.includes('iOS') || currentDevice.includes('Android') ? <Smartphone size={16} /> : <Monitor size={16} />}
                  <span>{currentDevice}</span>
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                  Current Session
                </span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ── Toast Notification ──────────────────────────────────── */}
      {toastMessage && createPortal(
        <div className="fixed bottom-6 right-6 z-[200] bg-obsidian text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-fadeIn border border-white/10">
          <CheckCircle size={15} className="text-coral" />
          <span>{toastMessage}</span>
        </div>,
        document.body
      )}

      {/* ── Edit Profile Drawer ─────────────────────────────────── */}
      {isProfileDrawerOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex justify-end animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setIsProfileDrawerOpen(false)} />
          <div className="drawer-panel w-full max-w-md h-full flex flex-col bg-white shadow-2xl overflow-hidden">
            
            <div className="p-6 md:p-8 flex items-center justify-between border-b border-slate-100 bg-slate-50/70">
              <h2 className="text-lg font-black text-obsidian">Edit Profile Credentials</h2>
              <button onClick={() => setIsProfileDrawerOpen(false)} className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
              <form id="profile-form" onSubmit={handleProfileSave} className="flex flex-col gap-5">
                
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">First Name</label>
                  <input 
                    type="text" 
                    required 
                    value={profile.firstName}
                    onChange={(e) => setProfile({...profile, firstName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Last Name</label>
                  <input 
                    type="text" 
                    required 
                    value={profile.lastName}
                    onChange={(e) => setProfile({...profile, lastName: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={profile.email}
                    onChange={(e) => setProfile({...profile, email: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none"
                  />
                </div>

                {/* Password Change */}
                <div className="pt-4 border-t border-slate-100">
                  <span className="text-xs font-bold text-obsidian block mb-2">Password Update</span>
                  {!isChangingPassword ? (
                    <button 
                      type="button" 
                      onClick={() => setIsChangingPassword(true)} 
                      className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 w-full"
                    >
                      Change Password
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <input 
                        type="password" 
                        value={passwordForm.new}
                        onChange={e => setPasswordForm({...passwordForm, new: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" 
                        placeholder="New password (min 6 chars)"
                      />
                      <input 
                        type="password" 
                        value={passwordForm.confirm}
                        onChange={e => setPasswordForm({...passwordForm, confirm: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" 
                        placeholder="Confirm password"
                      />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setIsChangingPassword(false)} className="flex-1 py-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600">Cancel</button>
                        <button type="button" onClick={handlePasswordUpdate} className="flex-1 py-1.5 rounded-full bg-coral text-white text-xs font-bold">Update</button>
                      </div>
                    </div>
                  )}
                </div>

              </form>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/80">
              <button type="submit" form="profile-form" className="w-full py-2.5 rounded-full bg-obsidian text-white text-xs font-bold shadow-sm">
                Save Credentials
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Invite Team Member Modal ────────────────────────────── */}
      {isInviteModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setIsInviteModalOpen(false)} />
          <div className="modal-panel w-full max-w-md p-6 bg-white rounded-squircle shadow-2xl relative">
            <button onClick={() => setIsInviteModalOpen(false)} className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700">
              <X size={18} />
            </button>
            <h2 className="text-lg font-black text-obsidian mb-4">Invite Team Member</h2>
            <form onSubmit={handleInviteSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="First Name" required value={newInvite.firstName} onChange={e => setNewInvite({...newInvite, firstName: e.target.value})} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" />
                <input type="text" placeholder="Last Name" required value={newInvite.lastName} onChange={e => setNewInvite({...newInvite, lastName: e.target.value})} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" />
              </div>
              <input type="email" placeholder="Email Address" required value={newInvite.email} onChange={e => setNewInvite({...newInvite, email: e.target.value})} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" />
              <select value={newInvite.role} onChange={e => setNewInvite({...newInvite, role: e.target.value})} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold">
                <option value="Operations">Operations</option>
                <option value="Marketing">Marketing</option>
                <option value="Admin">Admin</option>
                <option value="Super Admin">Super Admin</option>
              </select>
              <button type="submit" className="w-full py-2.5 rounded-full bg-obsidian text-white text-xs font-bold mt-2">Grant Access</button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── Brand Settings Drawer ───────────────────────────────── */}
      {isCompanySettingsOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex justify-end animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setIsCompanySettingsOpen(false)} />
          <div className="drawer-panel w-full max-w-lg h-full flex flex-col bg-white shadow-2xl overflow-hidden">
            
            <div className="p-6 md:p-8 flex items-center justify-between border-b border-slate-100 bg-slate-50/70">
              <h2 className="text-lg font-black text-obsidian">Brand & Invoicing Configuration</h2>
              <button onClick={() => setIsCompanySettingsOpen(false)} className="p-2 rounded-full text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
              <form id="company-form" onSubmit={handleCompanySave} className="flex flex-col gap-4">
                
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Company Legal Name</label>
                  <input type="text" value={companyForm.company_name} onChange={e => setCompanyForm({...companyForm, company_name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" required />
                </div>
                
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Website URL</label>
                  <input type="text" value={companyForm.company_website} onChange={e => setCompanyForm({...companyForm, company_website: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold" />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Official Postal Address</label>
                  <textarea rows="2" value={companyForm.company_address} onChange={e => setCompanyForm({...companyForm, company_address: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold resize-none" />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-700">Default Terms & Conditions</label>
                  <textarea rows="3" value={companyForm.terms_text} onChange={e => setCompanyForm({...companyForm, terms_text: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold resize-none" />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Logo Upload</label>
                    <div className="flex gap-1.5">
                      <input type="text" value={companyForm.logo_url} onChange={e => setCompanyForm({...companyForm, logo_url: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold" placeholder="https://..." />
                      <button type="button" onClick={() => document.getElementById('logo-upload').click()} className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200" disabled={isUploadingLogo}>
                        <UploadCloud size={14} />
                      </button>
                      <input type="file" id="logo-upload" accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'logo')} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold text-slate-700">Signature Upload</label>
                    <div className="flex gap-1.5">
                      <input type="text" value={companyForm.signature_url} onChange={e => setCompanyForm({...companyForm, signature_url: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold" placeholder="https://..." />
                      <button type="button" onClick={() => document.getElementById('signature-upload').click()} className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200" disabled={isUploadingSignature}>
                        <UploadCloud size={14} />
                      </button>
                      <input type="file" id="signature-upload" accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'signature')} />
                    </div>
                  </div>
                </div>

              </form>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/80">
              <button type="submit" form="company-form" className="w-full py-2.5 rounded-full bg-obsidian text-white text-xs font-bold shadow-sm" disabled={isUpdatingCompany}>
                {isUpdatingCompany ? 'Saving...' : 'Save Brand Settings'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
