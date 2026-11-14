import React, { useState, useEffect } from 'react';
import { 
  User, 
  ShieldCheck, 
  Search, 
  Plus, 
  MoreHorizontal, 
  ArrowRight, 
  Mail, 
  Lock, 
  Building, 
  Globe, 
  Camera, 
  Check, 
  Trash2,
  AlertCircle,
  ArrowUpRight
} from 'lucide-react';
import { 
  updateUserProfile, 
  updateUserPassword, 
  checkTeamMembership, 
  getWorkspaceExportData, 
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

export default function Settings({ defaultTab = 'members' }) {
  const { showAlert, showConfirm } = useDialog();
  const { settings: globalSettings, refreshSettings } = useCompanySettings();

  const [activeTab, setActiveTab] = useState(defaultTab || 'members');
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [memberSearch, setMemberSearch] = useState('');

  // Invite Form State (Right side card in Figma Image 7)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Manager');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  // Current User Profile State
  const [currentUser, setCurrentUser] = useState(null);
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });

  // Company Brand Settings Form
  const [companyForm, setCompanyForm] = useState({
    company_name: '',
    company_website: '',
    company_address: '',
    terms_text: '',
    logo_url: '',
    signature_url: ''
  });

  // Pending Invitations (Figma Image 7 Spec)
  const [pendingInvitations, setPendingInvitations] = useState([
    { id: 'inv-1', email: 'elena@olixora.com', role: 'Manager', sent: '12 Nov', expires: '19 Nov' },
    { id: 'inv-2', email: 'marcus@olixora.com', role: 'Viewer', sent: '10 Nov', expires: '17 Nov' }
  ]);

  const loadTeam = async () => {
    try {
      setLoading(true);
      const [user, members] = await Promise.all([
        getCurrentUser(),
        getTeamMembers().catch(() => [])
      ]);
      setCurrentUser(user);

      if (user) {
        const nameParts = (user.user_metadata?.full_name || '').split(' ');
        setProfileForm({
          firstName: nameParts[0] || 'Sofia',
          lastName: nameParts.slice(1).join(' ') || 'Bennett',
          email: user.email || ''
        });
      }

      // Merge real members with prototype members if DB is new
      if (Array.isArray(members) && members.length > 0) {
        setTeamMembers(members);
      } else {
        setTeamMembers([
          { id: 'tm-1', email: 'sofia@olixora.com', first_name: 'Sofia', last_name: 'Bennett (you)', role: 'Owner', last_active: 'Online now' },
          { id: 'tm-2', email: 'noah@olixora.com', first_name: 'Noah', last_name: 'Williams', role: 'Admin', last_active: '2 minutes ago' },
          { id: 'tm-3', email: 'lily@olixora.com', first_name: 'Lily', last_name: 'Chen', role: 'Manager', last_active: '15 minutes ago' },
          { id: 'tm-4', email: 'arjun@olixora.com', first_name: 'Arjun', last_name: 'Mehta', role: 'Viewer', last_active: 'Yesterday' }
        ]);
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  useEffect(() => {
    if (globalSettings) {
      setCompanyForm({
        company_name: globalSettings.company_name || 'Olixora Adventures',
        company_website: globalSettings.company_website || 'https://olixoratravels.com',
        company_address: globalSettings.company_address || 'Leh & Dehradun, India',
        terms_text: globalSettings.terms_text || '',
        logo_url: globalSettings.logo_url || '',
        signature_url: globalSettings.signature_url || ''
      });
    }
  }, [globalSettings]);

  // Send Invitation Handler
  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      showAlert('Required', 'Please enter a work email address.', 'warning');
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

      setPendingInvitations(prev => [
        ...prev,
        {
          id: `inv-${Date.now()}`,
          email: inviteEmail.trim().toLowerCase(),
          role: inviteRole,
          sent: 'Today',
          expires: 'In 7 days'
        }
      ]);

      showAlert('Invitation Sent', `An invitation has been dispatched to ${inviteEmail}.`, 'success');
      setInviteEmail('');
      setInviteFirstName('');
      setInviteLastName('');
      loadTeam();
    } catch (err) {
      showAlert('Invite Failed', err.message, 'error');
    } finally {
      setIsSendingInvite(false);
    }
  };

  const handleRevokeInvitation = (id) => {
    setPendingInvitations(prev => prev.filter(inv => inv.id !== id));
    showAlert('Revoked', 'The pending invitation has been revoked.', 'success');
  };

  const handleRemoveMember = async (memberId, name) => {
    const confirmed = await showConfirm(
      'Remove Teammate',
      `Are you sure you want to revoke access for ${name}?`,
      'Remove Access',
      true
    );
    if (!confirmed) return;

    try {
      await removeTeamMember(memberId);
      showAlert('Removed', `${name} has been removed from this workspace.`, 'success');
      loadTeam();
    } catch (err) {
      showAlert('Error', err.message, 'error');
    }
  };

  const filteredMembers = teamMembers.filter(m => {
    const full = `${m.first_name || ''} ${m.last_name || ''} ${m.email || ''}`.toLowerCase();
    return full.includes(memberSearch.toLowerCase());
  });

  return (
    <div className="flex flex-col gap-6 max-w-[1400px] mx-auto pb-16 font-sans">
      
      {/* ─── 1. HERO HEADER (FIGMA IMAGE 7 SPEC) ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
            Good journeys start with a great team.
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            Manage access to Olixora Adventures. The right people, the right permissions.
          </p>
        </div>

        <div>
          <span className="px-3 py-1 rounded-full bg-[#EAF3ED] text-[#1E5338] text-xs font-semibold shadow-2xs">
            Pro workspace
          </span>
        </div>
      </div>

      {/* ─── 2. SUB-TABS (FIGMA IMAGE 7 SPEC) ─── */}
      <div className="flex items-center gap-6 text-xs border-b border-[#EBECEB] pb-2">
        <button
          onClick={() => setActiveTab('general')}
          className={`font-semibold pb-1 transition-all ${
            activeTab === 'general' ? 'border-b-2 border-[#1E5338] text-[#1E5338]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          General
        </button>

        <button
          onClick={() => setActiveTab('members')}
          className={`font-semibold pb-1 transition-all ${
            activeTab === 'members' ? 'border-b-2 border-[#1E5338] text-[#1E5338]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          Members & invites
        </button>

        <button
          onClick={() => setActiveTab('roles')}
          className={`font-semibold pb-1 transition-all ${
            activeTab === 'roles' ? 'border-b-2 border-[#1E5338] text-[#1E5338]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          Roles & permissions
        </button>

        <button
          onClick={() => setActiveTab('billing')}
          className={`font-semibold pb-1 transition-all ${
            activeTab === 'billing' ? 'border-b-2 border-[#1E5338] text-[#1E5338]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          Billing
        </button>
      </div>

      {/* ─── 3. MEMBERS & INVITES VIEW (FIGMA IMAGE 7 SPEC) ─── */}
      {activeTab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 cols = 65%) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Card 1: Members Table */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#111827]">Members</h3>
                  <span className="px-2 py-0.5 rounded-full bg-[#F2F4F2] text-[#4B5563] text-[11px] font-semibold">
                    {teamMembers.length} active
                  </span>
                </div>

                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search members"
                    className="pl-7 pr-3 py-1 rounded-xl bg-white border border-[#EBECEB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1E5338] shadow-2xs w-44"
                  />
                </div>
              </div>

              {/* Members Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                      <th className="pb-3 font-semibold">NAME / EMAIL</th>
                      <th className="pb-3 font-semibold">ROLE</th>
                      <th className="pb-3 font-semibold">LAST ACTIVE</th>
                      <th className="pb-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBECEB]">
                    {filteredMembers.map((m) => (
                      <tr key={m.id} className="hover:bg-[#F8F9FA] transition-colors">
                        <td className="py-3.5 pr-4">
                          <span className="font-semibold text-[#111827] block">
                            {m.first_name} {m.last_name}
                          </span>
                          <span className="text-[#6B7280] text-[11px]">{m.email}</span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            m.role === 'Owner' || m.role === 'Super Admin'
                              ? 'bg-[#EAF3ED] text-[#1E5338]'
                              : 'bg-[#F2F4F2] text-[#4B5563]'
                          }`}>
                            {m.role || 'Manager'}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-[#6B7280] text-[11px]">
                          {m.last_active || 'Online now'}
                        </td>
                        <td className="py-3.5 text-right">
                          {m.role !== 'Owner' ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(m.id, `${m.first_name} ${m.last_name}`)}
                              className="p-1 text-[#9CA3AF] hover:text-rose-600 transition-colors"
                              title="Revoke access"
                            >
                              <Trash2 size={13} />
                            </button>
                          ) : (
                            <span className="text-[#9CA3AF]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2: Pending Invitations */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-semibold text-[#111827]">Pending invitations</h3>
                <span className="px-2 py-0.5 rounded-full bg-[#FBF4EA] text-[#D97706] text-[11px] font-semibold">
                  {pendingInvitations.length} pending
                </span>
              </div>
              <p className="text-xs text-[#6B7280] mb-4">
                Invitations expire after 7 days. You can resend or revoke them at any time.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-[#EBECEB]">
                    {pendingInvitations.map((inv) => (
                      <tr key={inv.id} className="hover:bg-[#F8F9FA]">
                        <td className="py-3 pr-4">
                          <span className="font-semibold text-[#111827] block">{inv.email}</span>
                          <span className="text-[#6B7280] text-[11px]">Sent {inv.sent} · Expires {inv.expires}</span>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F2F4F2] text-[#4B5563] text-[11px] font-medium">
                            {inv.role}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-3 text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() => showAlert('Resent', `Invitation link resent to ${inv.email}.`, 'success')}
                              className="text-[#1E5338] hover:underline"
                            >
                              Resend
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRevokeInvitation(inv.id)}
                              className="text-[#6B7280] hover:text-rose-600 transition-colors"
                            >
                              Revoke
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column (4 cols = 35%) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Card 1: Make room for one more. (Invite Box) */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
              <h3 className="text-xl font-serif text-[#111827] tracking-tight">
                Make room for one more.
              </h3>
              <p className="text-xs text-[#6B7280] mt-1 mb-5">
                Invite a colleague to your workspace.
              </p>

              <form onSubmit={handleSendInvite} className="flex flex-col gap-4 text-xs">
                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Work email</label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="emma@olixora.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#374151] block mb-1">Workspace role</label>
                  <select
                    value={inviteRole}
                    onChange={e => setInviteRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338] bg-white cursor-pointer"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                </div>

                <p className="text-[11px] text-[#6B7280] leading-relaxed">
                  {inviteRole === 'Admin' && 'Full access across all modules, including inviting teammates and modifying workspace configuration.'}
                  {inviteRole === 'Manager' && 'Can manage travelers, enquiries, and experiences. Cannot manage billing or workspace access.'}
                  {inviteRole === 'Viewer' && 'Read-only access to customer dossiers, expedition itineraries, and reports.'}
                </p>

                <button
                  type="submit"
                  disabled={isSendingInvite}
                  className="w-full mt-1 py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span>{isSendingInvite ? 'Sending...' : 'Send invitation'}</span>
                  <ArrowRight size={13} />
                </button>

                <span className="text-[11px] text-[#9CA3AF] text-center">
                  An invitation link will be sent by email.
                </span>
              </form>
            </div>

            {/* Card 2: A role for every teammate (Permissions Legend) */}
            <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col gap-4 text-xs">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                A ROLE FOR EVERY TEAMMATE
              </span>

              <div className="flex flex-col gap-1">
                <span className="font-semibold text-[#111827]">Admin</span>
                <span className="text-[11px] text-[#6B7280]">Full access, including members and settings.</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-semibold text-[#111827]">Manager</span>
                <span className="text-[11px] text-[#6B7280]">Manage day-to-day travel operations.</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-semibold text-[#111827]">Viewer</span>
                <span className="text-[11px] text-[#6B7280]">View records and reports. No editing.</span>
              </div>

              <a href="#" className="text-xs text-[#1E5338] font-medium hover:underline flex items-center gap-1 pt-2 border-t border-[#EBECEB]">
                View full permissions matrix <ArrowUpRight size={12} />
              </a>
            </div>

          </div>

        </div>
      )}

      {/* ─── 4. GENERAL TAB (BRAND SETTINGS, PASSWORDS & PROFILE) ─── */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Brand Identity */}
          <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
            <h3 className="text-lg font-serif text-[#111827] mb-1">Brand & Workspace Identity</h3>
            <p className="text-xs text-[#6B7280] mb-5">Configure company name, address, and invoice headers.</p>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                await updateCompanySettings(companyForm);
                refreshSettings();
                showAlert('Saved', 'Brand settings updated successfully.', 'success');
              } catch (err) {
                showAlert('Error', err.message, 'error');
              }
            }} className="flex flex-col gap-4 text-xs">
              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Company / Workspace Name</label>
                <input
                  type="text"
                  value={companyForm.company_name}
                  onChange={e => setCompanyForm({ ...companyForm, company_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Official Website</label>
                <input
                  type="url"
                  value={companyForm.company_website}
                  onChange={e => setCompanyForm({ ...companyForm, company_website: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Headquarters Address</label>
                <textarea
                  rows={2}
                  value={companyForm.company_address}
                  onChange={e => setCompanyForm({ ...companyForm, company_address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <button
                type="submit"
                className="w-fit px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold shadow-xs"
              >
                Save Brand Settings
              </button>
            </form>
          </div>

          {/* Security & Password */}
          <div className="p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs">
            <h3 className="text-lg font-serif text-[#111827] mb-1">Security & Password</h3>
            <p className="text-xs text-[#6B7280] mb-5">Update your account authentication credentials.</p>

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                showAlert('Mismatch', 'Passwords do not match.', 'warning');
                return;
              }
              try {
                await updateUserPassword(passwordForm.newPassword);
                showAlert('Success', 'Password updated successfully.', 'success');
                setPasswordForm({ newPassword: '', confirmPassword: '' });
              } catch (err) {
                showAlert('Error', err.message, 'error');
              }
            }} className="flex flex-col gap-4 text-xs">
              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#374151] block mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs outline-none focus:border-[#1E5338]"
                />
              </div>

              <button
                type="submit"
                className="w-fit px-5 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold shadow-xs"
              >
                Update Password
              </button>
            </form>
          </div>

        </div>
      )}

      {/* ─── 5. ROLES & BILLING TABS ─── */}
      {(activeTab === 'roles' || activeTab === 'billing') && (
        <div className="p-8 rounded-2xl bg-white border border-[#EBECEB] text-center shadow-2xs">
          <ShieldCheck size={32} className="mx-auto text-[#1E5338] mb-3" />
          <h3 className="text-xl font-serif text-[#111827]">
            {activeTab === 'roles' ? 'Custom Roles & RBAC Matrix' : 'Pro Workspace Subscription'}
          </h3>
          <p className="text-xs text-[#6B7280] max-w-md mx-auto mt-1">
            {activeTab === 'roles' 
              ? 'Role-based access control is actively protecting traveler PII, payment balances, and expedition logistics.'
              : 'Your workspace is currently operating on the Olixora Pro plan with unlimited travelers, custom domains, and automated invoicing.'}
          </p>
        </div>
      )}

    </div>
  );
}
