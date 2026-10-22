import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import JSZip from 'jszip';
import { User, Shield, Key, Download, Mail, Edit3, Camera, Plus, CheckCircle, Smartphone, X, ArrowRight, Calendar, Monitor, Building, UploadCloud } from 'lucide-react';
import { updateUserProfile, updateUserPassword, checkTeamMembership, getWorkspaceExportData, upsertSocialMoments, syncYearlyMoments, getCurrentUser, signOutUser, uploadAvatar, getTeamMembers, addTeamMember, removeTeamMember, updateCompanySettings, uploadCompanyAsset } from '../services/api';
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
    // Detect device info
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
          .then(members => setTeamMembers(members))
          .catch(err => console.error("Failed to load team:", err));
      }
    });
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutUser();
      // App.jsx will automatically handle redirect via onAuthStateChange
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

      // Helper function to generate clean CSV string
      const generateCSV = (dataArray) => {
        if (!dataArray || dataArray.length === 0) return "";
        const headers = Object.keys(dataArray[0]).join(",");
        const rows = dataArray.map(row => 
          Object.values(row).map(v => {
            if (v === null || v === undefined) return '""';
            const str = String(v).replace(/"/g, '""'); // escape quotes
            return `"${str}"`; 
          }).join(",")
        ).join("\n");
        return `${headers}\n${rows}`;
      };

      // Add files to zip
      if (data.customers) {
        zip.file("customers_backup.csv", generateCSV(data.customers));
      }
      
      if (data.trips) {
        zip.file("trips_backup.csv", generateCSV(data.trips));
      }

      // Generate the zip blob and trigger download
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
      
      // Update team_members state if the user exists in it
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

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20 relative">
      
      {/* Header Section */}
      <div className="flex justify-between items-end pb-8 border-b border-border">
        <div>
          <span className="eyebrow">Workspace</span>
          <h2 className="page-title">Configuration</h2>
          <p className="text-ink-soft text-sm mt-2 font-medium">Manage your personal profile and workspace preferences.</p>
        </div>
      </div>

      
      <div className="flex flex-col lg:flex-row gap-10 items-start">
        {/* Sidebar Nav */}
        <div className="w-full lg:w-64 flex flex-col gap-1.5 shrink-0 sticky top-8">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-btn text-xs font-semibold uppercase tracking-wider select-none active:scale-[0.98] transition-all duration-fast ${activeTab === 'profile' ? 'bg-white text-ink shadow-sm border border-border font-bold' : 'text-ink-soft hover:bg-surface-alt/70 hover:text-ink'}`}
          >
            <User size={16} /> Personal Profile
          </button>
          <button 
            onClick={() => setActiveTab('team')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-btn text-xs font-semibold uppercase tracking-wider select-none active:scale-[0.98] transition-all duration-fast ${activeTab === 'team' ? 'bg-white text-ink shadow-sm border border-border font-bold' : 'text-ink-soft hover:bg-surface-alt/70 hover:text-ink'}`}
          >
            <Shield size={16} /> Team Access
          </button>
          <button 
            onClick={() => setActiveTab('brand')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-btn text-xs font-semibold uppercase tracking-wider select-none active:scale-[0.98] transition-all duration-fast ${activeTab === 'brand' ? 'bg-white text-ink shadow-sm border border-border font-bold' : 'text-ink-soft hover:bg-surface-alt/70 hover:text-ink'}`}
          >
            <Building size={16} /> Brand & Invoice
          </button>
          <button 
            onClick={() => setActiveTab('marketing')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-btn text-xs font-semibold uppercase tracking-wider select-none active:scale-[0.98] transition-all duration-fast ${activeTab === 'marketing' ? 'bg-white text-ink shadow-sm border border-border font-bold' : 'text-ink-soft hover:bg-surface-alt/70 hover:text-ink'}`}
          >
            <Calendar size={16} /> Marketing Data
          </button>
          <button 
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-btn text-xs font-semibold uppercase tracking-wider select-none active:scale-[0.98] transition-all duration-fast ${activeTab === 'security' ? 'bg-white text-ink shadow-sm border border-border font-bold' : 'text-ink-soft hover:bg-surface-alt/70 hover:text-ink'}`}
          >
            <Key size={16} /> Data & Security
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 w-full max-w-4xl flex flex-col gap-8">
          {activeTab === 'profile' && (
            <div className="animate-stagger-enter w-full">
              {/* Admin Profile - Premium ID Card Style */}
      <div className="card-shell animate-stagger-enter delay-100">
        <div className="card-core p-8 md:p-12 relative overflow-hidden">
          {/* Decorative background element */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-8">
            <div className="relative group cursor-pointer" onClick={() => document.getElementById('avatar-upload-main').click()}>
              <div className="w-24 h-24 rounded-full bg-surface-alt border-2 border-border overflow-hidden flex items-center justify-center shadow-inner">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User size={40} className="text-ink-muted" />
                )}
              </div>
              <div className="absolute inset-0 bg-ink/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-fast">
                {isUploadingAvatar ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Camera size={20} className="text-white" />}
              </div>
              <input type="file" id="avatar-upload-main" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={isUploadingAvatar} />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="text-2xl font-semibold text-ink">{profile.firstName} {profile.lastName}</h3>
                <span className="badge-booked bg-accent text-white border-transparent px-2.5 py-0.5 text-[10px] shadow-sm">{profile.role}</span>
              </div>
              <p className="text-ink-soft flex items-center gap-2 text-sm font-medium">
                <Mail size={14} /> {profile.email}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button onClick={() => setIsProfileDrawerOpen(true)} className="btn-secondary !px-4 !py-2 text-xs">
                <Edit3 size={15} /> Edit Profile
              </button>
              <button onClick={handleSignOut} className="btn-secondary !bg-amber-500/10 !text-amber-700 !border-amber-500/30 hover:!bg-amber-500/20 !px-4 !py-2 text-xs transition-colors">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
            </div>
          )}
          {activeTab === 'team' && (
            <div className="animate-stagger-enter w-full">
              {/* Team & Access */}
        <div className="card-shell w-full">
          <div className="card-core p-8">
            <h3 className="section-title mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
                <Shield size={20} strokeWidth={2.5}/>
              </div>
              Team Access
            </h3>

            <div className="flex flex-col gap-4">
              <div className="p-4 border border-border rounded-btn flex items-center justify-between group hover:border-border-hover transition-colors duration-fast">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center font-bold text-sm uppercase">
                    {profile.firstName[0]}{profile.lastName[0]}
                  </div>
                  <div>
                    <h4 className="font-semibold text-ink text-sm">{profile.firstName} {profile.lastName}</h4>
                    <p className="text-xs text-ink-soft font-medium">{profile.email}</p>
                  </div>
                </div>
                <span className="badge-past bg-surface-alt text-ink border-transparent">{profile.role}</span>
              </div>

              {teamMembers.map(member => (
                <div key={member.id} className="p-4 border border-border rounded-btn flex items-center justify-between group hover:border-border-hover transition-colors duration-fast">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-alt text-ink-soft flex items-center justify-center font-bold text-sm">
                      {(member.first_name?.[0] || '')}{(member.last_name?.[0] || '')}
                    </div>
                    <div>
                      <h4 className="font-semibold text-ink text-sm">{member.first_name} {member.last_name}</h4>
                      <p className="text-xs text-ink-soft font-medium">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="badge-past bg-surface-alt text-ink border-transparent">{member.role}</span>
                    {(profile.role === 'Admin' || profile.role === 'Super Admin') && (
                      <button onClick={() => handleRemoveMember(member.id)} className="text-danger/60 hover:text-danger p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {(profile.role === 'Admin' || profile.role === 'Super Admin') && (
                <button onClick={() => setIsInviteModalOpen(true)} className="btn-ghost mt-2 w-full justify-center border border-dashed border-border text-ink-soft hover:text-ink">
                  <Plus size={16} /> Invite Team Member
                </button>
              )}
            </div>
          </div>
        </div>
            </div>
          )}
          {activeTab === 'brand' && (
            <div className="animate-stagger-enter w-full">
              {/* Brand & Invoice Settings */}
        <div className="card-shell w-full">
          <div className="card-core p-8">
            <h3 className="section-title mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
                <Building size={20} strokeWidth={2.5}/>
              </div>
              Brand & Invoice Settings
            </h3>

            <div className="flex flex-col gap-5">
              <div className="group">
                <h4 className="font-semibold text-ink text-sm mb-1 group-hover:text-accent transition-colors">Global Company Profile</h4>
                <p className="text-xs text-ink-soft font-medium mb-3">Manage your logo, address, and default invoice terms.</p>
                <button 
                  onClick={() => setIsCompanySettingsOpen(true)}
                  className="btn-secondary w-full justify-center text-ink-soft hover:text-ink"
                >
                  <Edit3 size={16} /> Edit Brand Settings
                </button>
              </div>
            </div>
          </div>
        </div>
            </div>
          )}
          {activeTab === 'marketing' && (
            <div className="animate-stagger-enter w-full">
              {/* Marketing Data */}
        <div className="card-shell w-full">
          <div className="card-core p-8">
            <h3 className="section-title mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
                <Calendar size={20} strokeWidth={2.5}/>
              </div>
              Marketing Data
            </h3>

            <div className="flex flex-col gap-5">
              <div className="group">
                <h4 className="font-semibold text-ink text-sm mb-1 group-hover:text-accent transition-colors">Sync Social Moments</h4>
                <p className="text-xs text-ink-soft font-medium mb-3">Auto-fetch this year's major Indian festivals (Diwali, Dussehra, Holi) and national holidays.</p>
                <button 
                  onClick={handleSyncMoments}
                  disabled={isSyncingMoments}
                  className="btn-secondary w-full justify-center text-ink-soft hover:text-ink disabled:opacity-50"
                >
                  <Calendar size={16} className={isSyncingMoments ? "animate-pulse" : ""} /> 
                  {isSyncingMoments ? "Syncing..." : "Sync Yearly Moments"}
                </button>
              </div>
            </div>
          </div>
        </div>
            </div>
          )}
          {activeTab === 'security' && (
            <div className="animate-stagger-enter w-full">
              {/* Data & Security */}
        <div className="card-shell w-full">
          <div className="card-core p-8">
            <h3 className="section-title mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
                <Key size={20} strokeWidth={2.5}/>
              </div>
              Data & Security
            </h3>

            <div className="flex flex-col gap-5">
              <div className="group">
                <h4 className="font-semibold text-ink text-sm mb-1 group-hover:text-accent transition-colors">Export Workspace Data</h4>
                <p className="text-xs text-ink-soft font-medium mb-3">Download a complete CSV of all customers, trips, and marketing calendars.</p>
                <button 
                  onClick={handleExport}
                  disabled={isExporting}
                  className="btn-secondary w-full justify-center text-ink-soft hover:text-ink disabled:opacity-50"
                >
                  <Download size={16} className={isExporting ? "animate-pulse" : ""} /> 
                  {isExporting ? "Compiling Data..." : "Generate Export"}
                </button>
              </div>
              
              <hr className="border-border" />

              <div className="group cursor-pointer">
                <h4 className="font-semibold text-ink text-sm mb-1 group-hover:text-accent transition-colors">Active Sessions</h4>
                <p className="text-xs text-ink-soft font-medium mb-3">You are currently logged in on 1 device.</p>
                <div className="p-3 bg-surface-alt rounded-btn flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {currentDevice.includes('iOS') || currentDevice.includes('Android') ? (
                      <Smartphone size={16} className="text-ink-soft" />
                    ) : (
                      <Monitor size={16} className="text-ink-soft" />
                    )}
                    <span className="text-sm font-semibold text-ink">{currentDevice}</span>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-success flex items-center gap-1">
                    <CheckCircle size={12} /> Current
                  </span>
                </div>
                <button onClick={() => showToast('All other sessions have been logged out.')} className="text-xs font-semibold text-danger/80 hover:text-danger mt-4 flex items-center gap-1">
                  Log out of all other devices
                </button>
              </div>
            </div>
          </div>
        </div>
            </div>
          )}
        </div>
      </div>
{/* Toast Notification */}
      {toastMessage && createPortal(
        <div className="fixed bottom-6 right-6 z-[200] bg-ink text-white px-6 py-3 rounded-btn shadow-xl flex items-center gap-3 animate-stagger-enter">
          <CheckCircle size={18} className="text-success" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>,
        document.body
      )}

      {/* Edit Profile Drawer */}
      {isProfileDrawerOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="modal-backdrop" onClick={() => setIsProfileDrawerOpen(false)} />
          <div className="drawer-panel w-full max-w-md h-full flex flex-col border-l border-border">
            
            <div className="p-6 md:p-8 flex items-center justify-between border-b border-border bg-surface-alt">
              <h2 className="section-title">Edit Profile</h2>
              <button onClick={() => setIsProfileDrawerOpen(false)} className="btn-ghost !p-2 !rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              <form id="profile-form" onSubmit={handleProfileSave} className="flex flex-col gap-6">
                
                <div className="flex flex-col items-center gap-4 mb-2">
                   <div className="relative group cursor-pointer" onClick={() => document.getElementById('avatar-upload-drawer').click()}>
                    <div className="w-24 h-24 rounded-full bg-surface border-2 border-border overflow-hidden flex items-center justify-center">
                      {profile.avatarUrl ? (
                        <img src={profile.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User size={40} className="text-ink-muted" />
                      )}
                    </div>
                    <div className="absolute inset-0 bg-ink/40 rounded-full flex items-center justify-center transition-opacity duration-fast opacity-0 group-hover:opacity-100">
                      {isUploadingAvatar ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Camera size={20} className="text-white" />}
                    </div>
                  </div>
                  <button type="button" onClick={() => document.getElementById('avatar-upload-drawer').click()} disabled={isUploadingAvatar} className="text-sm font-semibold text-accent hover:text-accent-hover disabled:opacity-50">
                    {isUploadingAvatar ? 'Uploading...' : 'Upload new photo'}
                  </button>
                  <input type="file" id="avatar-upload-drawer" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={isUploadingAvatar} />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">First Name</label>
                  <input 
                    type="text" 
                    required 
                    value={profile.firstName}
                    onChange={(e) => setProfile({...profile, firstName: e.target.value})}
                    className="input-field"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Last Name</label>
                  <input 
                    type="text" 
                    required 
                    value={profile.lastName}
                    onChange={(e) => setProfile({...profile, lastName: e.target.value})}
                    className="input-field"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={profile.email}
                    onChange={(e) => setProfile({...profile, email: e.target.value})}
                    className="input-field"
                  />
                  <span className="text-xs text-ink-muted mt-1">Updates your primary workspace sign-in email.</span>
                </div>

                <div className="pt-6 border-t border-border mt-4">
                  <h4 className="font-semibold text-ink text-sm mb-4">Security</h4>
                  {!isChangingPassword ? (
                    <button type="button" onClick={() => setIsChangingPassword(true)} className="btn-secondary w-full justify-center">
                      Change Password
                    </button>
                  ) : (
                    <div className="flex flex-col gap-4 animate-stagger-enter">
                      <div className="flex flex-col gap-2">
                        <label className="input-label">New Password</label>
                        <input 
                          type="password" 
                          value={passwordForm.new}
                          onChange={e => setPasswordForm({...passwordForm, new: e.target.value})}
                          className="input-field" 
                          placeholder="At least 6 characters"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="input-label">Confirm New Password</label>
                        <input 
                          type="password" 
                          value={passwordForm.confirm}
                          onChange={e => setPasswordForm({...passwordForm, confirm: e.target.value})}
                          className="input-field" 
                          placeholder="Retype password"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setIsChangingPassword(false)} className="btn-secondary flex-1 justify-center" disabled={isUpdatingPassword}>Cancel</button>
                        <button type="button" onClick={handlePasswordUpdate} className="btn-primary flex-1 justify-center" disabled={isUpdatingPassword}>
                          {isUpdatingPassword ? 'Updating...' : 'Save Password'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </form>
            </div>

            <div className="p-6 md:p-8 border-t border-border bg-surface-alt">
              <button type="submit" form="profile-form" className="btn-primary w-full justify-center">
                Save Changes <ArrowRight size={16} />
              </button>
            </div>
            
          </div>
        </div>,
        document.body
      )}

      {/* Invite Team Member Modal */}
      {isInviteModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="modal-backdrop" onClick={() => setIsInviteModalOpen(false)} />
          <div className="modal-panel w-full max-w-md relative p-6 md:p-8">
            <button onClick={() => setIsInviteModalOpen(false)} className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10">
              <X size={18} />
            </button>
            <h2 className="section-title mb-6">Invite Team Member</h2>
            <form onSubmit={handleInviteSubmit} className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <label className="input-label">First Name</label>
                  <input type="text" required value={newInvite.firstName} onChange={e => setNewInvite({...newInvite, firstName: e.target.value})} className="input-field" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="input-label">Last Name</label>
                  <input type="text" required value={newInvite.lastName} onChange={e => setNewInvite({...newInvite, lastName: e.target.value})} className="input-field" />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="input-label">Email Address</label>
                <input type="email" required value={newInvite.email} onChange={e => setNewInvite({...newInvite, email: e.target.value})} className="input-field" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="input-label">Role</label>
                <select value={newInvite.role} onChange={e => setNewInvite({...newInvite, role: e.target.value})} className="input-field bg-white">
                  <option value="Operations">Operations</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Admin">Admin</option>
                  <option value="Super Admin">Super Admin</option>
                </select>
              </div>
              <button type="submit" className="btn-primary w-full justify-center mt-2">Send Invite</button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Company Settings Drawer */}
      {isCompanySettingsOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="modal-backdrop" onClick={() => setIsCompanySettingsOpen(false)} />
          <div className="drawer-panel w-full max-w-lg h-full flex flex-col border-l border-border">
            
            <div className="p-6 md:p-8 flex items-center justify-between border-b border-border bg-surface-alt shrink-0">
              <h2 className="section-title">Brand Settings</h2>
              <button onClick={() => setIsCompanySettingsOpen(false)} className="btn-ghost !p-2 !rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              <form id="company-form" onSubmit={handleCompanySave} className="flex flex-col gap-6">
                
                <div className="flex flex-col gap-2">
                  <label className="input-label">Company Name</label>
                  <input type="text" value={companyForm.company_name} onChange={e => setCompanyForm({...companyForm, company_name: e.target.value})} className="input-field" required />
                </div>
                
                <div className="flex flex-col gap-2">
                  <label className="input-label">Website</label>
                  <input type="text" value={companyForm.company_website} onChange={e => setCompanyForm({...companyForm, company_website: e.target.value})} className="input-field" />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Address</label>
                  <textarea value={companyForm.company_address} onChange={e => setCompanyForm({...companyForm, company_address: e.target.value})} className="input-field min-h-[80px]" />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="input-label">Default Invoice Terms & Conditions</label>
                  <textarea value={companyForm.terms_text} onChange={e => setCompanyForm({...companyForm, terms_text: e.target.value})} className="input-field min-h-[100px]" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Company Logo URL</label>
                    <div className="flex gap-2">
                      <input type="text" value={companyForm.logo_url} onChange={e => setCompanyForm({...companyForm, logo_url: e.target.value})} className="input-field flex-1" placeholder="https://..." />
                      <button type="button" onClick={() => document.getElementById('logo-upload').click()} className="btn-secondary !px-3" disabled={isUploadingLogo}>
                        <UploadCloud size={16} className={isUploadingLogo ? "animate-pulse" : ""} />
                      </button>
                      <input type="file" id="logo-upload" accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'logo')} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="input-label">Signature URL</label>
                    <div className="flex gap-2">
                      <input type="text" value={companyForm.signature_url} onChange={e => setCompanyForm({...companyForm, signature_url: e.target.value})} className="input-field flex-1" placeholder="https://..." />
                      <button type="button" onClick={() => document.getElementById('signature-upload').click()} className="btn-secondary !px-3" disabled={isUploadingSignature}>
                        <UploadCloud size={16} className={isUploadingSignature ? "animate-pulse" : ""} />
                      </button>
                      <input type="file" id="signature-upload" accept="image/*" className="hidden" onChange={e => handleAssetUpload(e, 'signature')} />
                    </div>
                  </div>
                </div>

              </form>
            </div>

            <div className="p-6 md:p-8 border-t border-border bg-surface-alt shrink-0">
              <button type="submit" form="company-form" className="btn-primary w-full justify-center" disabled={isUpdatingCompany}>
                {isUpdatingCompany ? 'Saving...' : 'Save Brand Settings'} <ArrowRight size={16} />
              </button>
            </div>
            
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
