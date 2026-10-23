import React, { useEffect, useState, useRef } from 'react';
import { 
  CheckCircle, 
  Clock, 
  Image as ImageIcon, 
  AlertCircle, 
  Calendar, 
  UploadCloud, 
  X, 
  LayoutTemplate, 
  MoreHorizontal, 
  Trash2,
  Sparkles,
  TrendingUp,
  Sliders,
  Send,
  Eye,
  Check,
  Compass,
  Layers,
  ArrowRight
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  getContentCalendar, 
  getActiveCampaigns, 
  getTrips, 
  updateContentStatus, 
  upsertContentCalendar, 
  getSocialMoments, 
  upsertSocialMoments, 
  deleteContentPost, 
  syncYearlyMoments 
} from '../services/api';
import { createPortal } from 'react-dom';
import { useDialog } from '../Store';

export default function ContentCommandCentre() {
  const { showAlert, showConfirm } = useDialog();
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' or 'moments'
  const [content, setContent] = useState([]);
  const [moments, setMoments] = useState([]);
  const [activeCampaigns, setActiveCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSyncingMoments, setIsSyncingMoments] = useState(false);
  
  const [viewingPost, setViewingPost] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [selectedPosts, setSelectedPosts] = useState([]);
  const fileInputRef = useRef(null);

  // Vertix Reference 4 Automation Channel Switches State
  const [channelToggles, setChannelToggles] = useState({
    instagramDispatch: true,
    whatsappNewsletter: true,
    seoBlogSync: true,
    briefingAlerts: false
  });

  const toggleChannel = (key) => {
    setChannelToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    fetchMarketingData();
  }, []);

  async function fetchMarketingData() {
    try {
      setLoading(true);
      const [contentData, momentsData, activeCamps] = await Promise.all([
        getContentCalendar().catch(() => []),
        getSocialMoments().catch(() => []),
        getActiveCampaigns().catch(() => [])
      ]);
      setContent(contentData || []);
      setMoments(momentsData || []);
      setActiveCampaigns(activeCamps || []);
    } catch (error) {
      console.error("Error fetching marketing data:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSyncMoments = async () => {
    try {
      setIsSyncingMoments(true);
      await syncYearlyMoments();
      await fetchMarketingData();
      showAlert('Moments Synced', 'Successfully updated cultural calendar!', 'success');
    } catch (error) {
      console.error("Failed to sync moments:", error);
      showAlert('Sync Failed', 'Failed to sync moments.', 'error');
    } finally {
      setIsSyncingMoments(false);
    }
  };

  // --- EXCEL PARSING LOGIC ---
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array', cellDates: true });
      
      let parsedCalendarCount = 0;

      if (workbook.SheetNames.includes('Content Calendar')) {
        const calendarSheet = workbook.Sheets['Content Calendar'];
        const rows = XLSX.utils.sheet_to_json(calendarSheet, { defval: '' });
        
        const calendarPayload = rows.map(row => {
          let dateStr = null;
          if (row['Date']) {
            const d = new Date(row['Date']);
            if (!isNaN(d)) {
               dateStr = d.toISOString().split('T')[0];
            }
          }
          
          return {
            post_id: String(row['Post ID'] || '').trim(),
            date: dateStr,
            product: String(row['Product'] || ''),
            content_pillar: String(row['Content Pillar'] || ''),
            post_type: String(row['Post Type'] || ''),
            social_moment: String(row['Social Moment'] || ''),
            content_theme: String(row['Content Theme / Hook'] || ''),
            visual_brief: String(row['Visual Ideation Brief'] || ''),
            status: String(row['Status'] || 'Idea')
          };
        }).filter(item => item.post_id && item.post_id !== 'Post ID');
        
        if (calendarPayload.length > 0) {
          await upsertContentCalendar(calendarPayload);
          parsedCalendarCount = calendarPayload.length;
        }
      }

      showAlert('Import Successful', `Successfully imported ${parsedCalendarCount} posts!`, 'success');
      await fetchMarketingData();

    } catch (error) {
      console.error("Parse error:", error);
      showAlert('Import Failed', `Error parsing Excel file: ${error.message}`, 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setLoading(false);
    }
  };

  async function handleMarkPublished(id) {
    try {
      const updated = await updateContentStatus(id, 'Published');
      setContent(content.map(c => c.id === id ? updated : c));
      showAlert('Published', 'Post marked as published!', 'success');
    } catch (error) {
      console.error("Error updating content:", error);
      showAlert('Update Failed', `Failed to update status: ${error.message}`, 'error');
    }
  }

  async function handleDeletePost(e, id) {
    e.stopPropagation();
    const confirmed = await showConfirm('Delete Post', 'Are you sure you want to delete this post?', 'Delete', true);
    if (confirmed) {
      try {
        await deleteContentPost(id);
        setContent(content.filter(c => c.id !== id));
        setOpenDropdownId(null);
        setSelectedPosts(selectedPosts.filter(p => p !== id));
        showAlert('Deleted', 'Post removed from schedule.', 'success');
      } catch (error) {
        console.error("Error deleting post:", error);
        showAlert('Delete Failed', `Failed to delete: ${error.message}`, 'error');
      }
    }
  }

  async function handleBulkDelete() {
    if (selectedPosts.length === 0) return;
    const confirmed = await showConfirm('Delete Posts', `Are you sure you want to delete ${selectedPosts.length} selected posts?`, 'Delete', true);
    if (confirmed) {
      try {
        for (const id of selectedPosts) {
          await deleteContentPost(id);
        }
        setContent(content.filter(c => !selectedPosts.includes(c.id)));
        setSelectedPosts([]);
        showAlert('Deleted', 'Selected posts deleted successfully.', 'success');
      } catch (error) {
        console.error("Bulk delete error:", error);
        showAlert('Delete Failed', `Failed to delete some posts: ${error.message}`, 'error');
      }
    }
  }

  const toggleSelectPost = (e, id) => {
    e.stopPropagation();
    if (selectedPosts.includes(id)) {
      setSelectedPosts(selectedPosts.filter(p => p !== id));
    } else {
      setSelectedPosts([...selectedPosts, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedPosts.length === content.length && content.length > 0) {
      setSelectedPosts([]);
    } else {
      setSelectedPosts(content.map(c => c.id));
    }
  };

  const getDaysAway = (dateString) => {
    if (!dateString) return 'N/A';
    const target = new Date(dateString);
    const now = new Date();
    const diffTime = target - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const publishedCount = content.filter(c => c.status === 'Posted' || c.status === 'Published').length;
  const scheduledCount = content.filter(c => c.status === 'Scheduled').length;
  const draftCount = content.filter(c => c.status === 'Idea' || c.status === 'Drafted').length;

  return (
    <div className="flex flex-col gap-8 pb-20 animate-fadeIn">
      
      {/* ── Top Header Section (Vertix Aesthetic) ───────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-coral animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Marketing Studio</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-obsidian tracking-tight">Content Command Centre</h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
            Coordinate editorial pillars, sync annual moments, and dispatch campaign assets.
          </p>
        </div>

        {/* Top Action Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input 
            type="file" 
            accept=".xlsx" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-obsidian hover:bg-black text-white text-xs font-bold transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            <UploadCloud size={14} />
            <span>Import Master .XLSX</span>
          </button>

          <button
            onClick={handleSyncMoments}
            disabled={isSyncingMoments}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-slate-700 border border-slate-200/80 text-xs font-semibold hover:bg-slate-50 transition-all shadow-xs"
          >
            <Calendar size={13} className={isSyncingMoments ? "animate-spin text-coral" : "text-coral"} />
            <span>{isSyncingMoments ? "Syncing..." : "Sync Moments"}</span>
          </button>
        </div>
      </div>

      {/* ── Active Campaigns Notice (If Any) ────────────────────── */}
      {activeCampaigns.length > 0 && (
        <div className="p-4 bg-orange-50/70 border border-orange-200/80 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-coral text-white flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </div>
            <div>
              <span className="text-xs font-extrabold text-obsidian block">Active Season Campaigns Detected</span>
              <p className="text-[11px] text-slate-600">Syncing with live departures in the inventory.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeCampaigns.map(t => (
              <span key={t.id} className="text-[10px] font-extrabold bg-white text-coral border border-coral/30 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── Vertix Reference 4: 2-Column Top Section ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Deep Obsidian Matte Card (Cloning Reference 4 Card) */}
        <div className="lg:col-span-7 bg-[#111318] text-white rounded-squircle p-7 flex flex-col justify-between relative overflow-hidden shadow-xl min-h-[310px]">
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-coral/10 rounded-full blur-3xl pointer-events-none" />
          
          {/* Card Top Row */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-coral animate-ping" />
              <span className="text-xs font-bold text-white/90 uppercase tracking-wider">Master Content Pipeline</span>
            </div>
            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white/10 text-white border border-white/15">
              Live Production
            </span>
          </div>

          {/* Card Middle: Key Counts */}
          <div className="relative z-10 my-6">
            <span className="text-xs font-bold text-white/50 uppercase tracking-widest block mb-1">Total Scheduled Content</span>
            <div className="text-4xl md:text-5xl font-black text-white tracking-tight">
              {content.length} Assets
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 px-3 py-1 rounded-full border border-white/10 text-emerald-400">
                <CheckCircle size={12} /> {publishedCount} Published
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 px-3 py-1 rounded-full border border-white/10 text-coral">
                <Clock size={12} /> {scheduledCount} Scheduled
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 px-3 py-1 rounded-full border border-white/10 text-white/80">
                <Layers size={12} /> {draftCount} Drafts
              </span>
            </div>
          </div>

          {/* Card Bottom: 4 Action Pills (Cloning Ref 4 action row) */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-obsidian text-xs font-bold hover:bg-slate-100 transition-all shadow-xs active:scale-95"
            >
              <UploadCloud size={13} className="text-coral" />
              <span>Import XLSX</span>
            </button>

            <button
              onClick={handleSyncMoments}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/15"
            >
              <Calendar size={13} />
              <span>Sync Moments</span>
            </button>

            {selectedPosts.length > 0 && (
              <button
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/30 text-xs font-bold transition-all border border-red-500/30"
              >
                <Trash2 size={13} />
                <span>Delete {selectedPosts.length} Selected</span>
              </button>
            )}

            <button
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/15"
            >
              <span>{selectedPosts.length === content.length && content.length > 0 ? 'Deselect All' : 'Select All'}</span>
            </button>
          </div>
        </div>

        {/* Right Column (5 cols): Vertix Channel Controls & Distribution Switches (Cloning Ref 4 Controls) */}
        <div className="lg:col-span-5 vertix-card rounded-squircle p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Channel Controls</span>
              <span className="text-xs font-bold text-coral bg-coral/10 px-2.5 py-0.5 rounded-full">
                Auto-Dispatch
              </span>
            </div>
            <h3 className="text-xl font-black text-obsidian tracking-tight mb-1">
              Distribution & Triggers
            </h3>
            <p className="text-xs text-slate-500 font-medium mb-5">
              Automated multi-channel broadcast limits and social triggers.
            </p>

            {/* Coral Switch Toggles */}
            <div className="space-y-4">
              
              {/* Switch 1 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Instagram Dispatch Engine</span>
                  <span className="text-[11px] text-slate-400">High-res 4:5 vertical framing for alpine reels</span>
                </div>
                <div 
                  onClick={() => toggleChannel('instagramDispatch')}
                  className={`vertix-switch shrink-0 ${channelToggles.instagramDispatch ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${channelToggles.instagramDispatch ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 2 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Weekly WhatsApp Newsletter</span>
                  <span className="text-[11px] text-slate-400">Spotlight featured treks every Friday at 11am</span>
                </div>
                <div 
                  onClick={() => toggleChannel('whatsappNewsletter')}
                  className={`vertix-switch shrink-0 ${channelToggles.whatsappNewsletter ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${channelToggles.whatsappNewsletter ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 3 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">SEO Blog Engine Sync</span>
                  <span className="text-[11px] text-slate-400">Cross-posts destination guides to olixoratravels.com</span>
                </div>
                <div 
                  onClick={() => toggleChannel('seoBlogSync')}
                  className={`vertix-switch shrink-0 ${channelToggles.seoBlogSync ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${channelToggles.seoBlogSync ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

              {/* Switch 4 */}
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-obsidian">Pre-departure Briefings</span>
                  <span className="text-[11px] text-slate-400">Automated safety checklists to booked travelers</span>
                </div>
                <div 
                  onClick={() => toggleChannel('briefingAlerts')}
                  className={`vertix-switch shrink-0 ${channelToggles.briefingAlerts ? 'vertix-switch-active' : ''}`}
                >
                  <div className={`vertix-switch-thumb ${channelToggles.briefingAlerts ? 'vertix-switch-thumb-active' : ''}`} />
                </div>
              </div>

            </div>
          </div>

          {/* Monthly Target Progress Slider */}
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Monthly Publishing Target</span>
              <span className="text-coral">
                {publishedCount + scheduledCount} / 30 Posts
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-coral to-orange-400 rounded-full transition-all duration-700" 
                style={{ width: `${Math.min(100, Math.round(((publishedCount + scheduledCount) / 30) * 100))}%` }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* ── Segmented Continuous Pill Tabs ───────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-white rounded-full border border-slate-200/80 shadow-xs">
          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'calendar' ? 'bg-obsidian text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Calendar size={13} />
            <span>Content Calendar</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'calendar' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {content.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('moments')}
            className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'moments' ? 'bg-obsidian text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sparkles size={13} />
            <span>Social Moments</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'moments' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {moments.length}
            </span>
          </button>
        </div>

        <span className="text-xs font-bold text-slate-400">
          {activeTab === 'calendar' ? 'Excel Master Sync' : 'Annual Travel Milestones'}
        </span>
      </div>

      {/* ── Tab Content Area ─────────────────────────────────────── */}
      {activeTab === 'calendar' ? (
        <div className="vertix-card rounded-squircle overflow-hidden">
          {loading ? (
            <div className="p-16 text-center text-slate-400 text-xs font-bold flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-coral border-t-transparent animate-spin" />
              <span>Syncing content calendar...</span>
            </div>
          ) : content.length === 0 ? (
            <div className="p-16 text-center text-slate-500 text-sm">
              No content scheduled yet. Click <strong>Import Master .XLSX</strong> above to populate the calendar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-left border-collapse">
                <thead className="bg-slate-50/80 border-b border-slate-200/80">
                  <tr className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="w-12 text-center pl-5 py-3.5">
                      <input 
                        type="checkbox" 
                        checked={content.length > 0 && selectedPosts.length === content.length}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-coral focus:ring-coral cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4">Post ID / Date</th>
                    <th className="py-3.5 px-4">Product & Pillar</th>
                    <th className="py-3.5 px-4">Format & Creative Hook</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {content.map((item) => (
                    <tr 
                      key={item.post_id || item.id} 
                      onClick={() => setViewingPost(item)}
                      className="hover:bg-slate-50/60 transition-colors cursor-pointer group"
                    >
                      <td className="w-12 text-center pl-5 py-4" onClick={e => e.stopPropagation()}>
                        <input 
                          type="checkbox"
                          checked={selectedPosts.includes(item.id)}
                          onChange={(e) => toggleSelectPost(e, item.id)}
                          className="rounded border-slate-300 text-coral focus:ring-coral cursor-pointer"
                        />
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-extrabold text-obsidian text-sm">{item.post_id}</div>
                        <div className="text-xs text-slate-400 font-medium">
                          {item.date ? new Date(item.date).toLocaleDateString() : 'Unscheduled'}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800 text-xs mb-1">{item.product || 'General'}</div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-coral bg-coral/10 px-2 py-0.5 rounded-full">
                          {item.content_pillar}
                        </span>
                      </td>
                      <td className="py-4 px-4 max-w-sm">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                          {item.post_type}
                        </span>
                        <div className="text-xs font-semibold text-slate-800 line-clamp-1">
                          {item.content_theme || 'No theme provided'}
                        </div>
                      </td>
                      <td className="py-4 px-4" onClick={e => e.stopPropagation()}>
                        <select
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-full border outline-none cursor-pointer transition-colors appearance-none ${
                            item.status === 'Posted' || item.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : item.status === 'Scheduled'
                              ? 'bg-coral/10 text-coral border-coral/30'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                          value={item.status}
                          onChange={async (e) => {
                            const newStatus = e.target.value;
                            try {
                              await updateContentStatus(item.id, newStatus);
                              setContent(content.map(c => c.id === item.id ? { ...c, status: newStatus } : c));
                            } catch (err) {
                              showAlert('Update Failed', 'Failed to update post status', 'error');
                            }
                          }}
                        >
                          <option value="Idea">Idea</option>
                          <option value="Drafted">Drafted</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Posted">Posted</option>
                        </select>
                      </td>
                      <td className="py-4 pr-6 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setViewingPost(item)}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                          >
                            Preview
                          </button>
                          <button
                            onClick={(e) => handleDeletePost(e, item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                            title="Delete Post"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* ── Social Moments Tab ───────────────────────────────── */
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-coral" />
              <h3 className="text-base font-extrabold text-obsidian">National & Cultural Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['Republic Day', 'Holi', 'Independence Day', 'Gandhi Jayanti', 'Dussehra', 'Diwali'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="vertix-card vertix-card-hover rounded-squircle p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-extrabold text-sm text-obsidian mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-slate-400 font-semibold">{m.date ? new Date(m.date).toLocaleDateString() : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-black ${isPassed ? 'text-slate-400' : 'text-coral'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d`}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 font-medium leading-relaxed mb-3">
                        <strong className="text-obsidian">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full w-fit">
                        {m.lead_product}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <h3 className="text-base font-extrabold text-obsidian">Global Travel & Mountain Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['World Heritage Day', 'Earth Day', 'World Environment Day', 'International Yoga Day', 'World Tourism Day', 'International Mountain Day'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="vertix-card vertix-card-hover rounded-squircle p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-extrabold text-sm text-obsidian mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-slate-400 font-semibold">{m.date ? new Date(m.date).toLocaleDateString() : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-black ${isPassed ? 'text-slate-400' : 'text-emerald-600'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d`}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 font-medium leading-relaxed mb-3">
                        <strong className="text-obsidian">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full w-fit">
                        {m.lead_product}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── View Post Drawer ───────────────────────────────────── */}
      {viewingPost && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-end animate-fadeIn">
          <div className="modal-backdrop" onClick={() => setViewingPost(null)} />
          <div className="drawer-panel w-full max-w-lg h-full flex flex-col bg-white shadow-2xl overflow-hidden">
            
            {/* Header */}
            <div className="relative pt-10 pb-6 px-8 border-b border-slate-100 bg-slate-50/70">
              <button 
                onClick={() => setViewingPost(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white text-slate-400 hover:text-slate-700 shadow-xs"
              >
                <X size={18} />
              </button>
              
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 text-coral flex items-center justify-center shadow-xs">
                  <LayoutTemplate size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-obsidian tracking-tight">
                    {viewingPost.post_id}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-coral/10 text-coral uppercase tracking-wider">
                      {viewingPost.status}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      {viewingPost.date ? new Date(viewingPost.date).toLocaleDateString() : 'No date'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 flex-1 overflow-y-auto space-y-6 custom-scrollbar">
              
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Content Strategy</span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Featured Product</span>
                    <span className="font-bold text-obsidian">{viewingPost.product || 'General'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Theme / Hook</span>
                    <span className="font-semibold text-slate-800 leading-relaxed">{viewingPost.content_theme || 'N/A'}</span>
                  </div>
                  {viewingPost.social_moment && viewingPost.social_moment !== '-' && (
                    <div>
                      <span className="text-[10px] text-slate-400 block font-bold">Social Moment</span>
                      <span className="font-bold text-coral">{viewingPost.social_moment}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon size={13} className="text-coral" />
                  <span>Visual Ideation Brief</span>
                </span>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">
                  {viewingPost.visual_brief || 'No visual brief provided in sheet.'}
                </div>
              </div>

            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/80">
              {viewingPost.status !== 'Posted' && viewingPost.status !== 'Published' ? (
                <button 
                  onClick={() => {
                    handleMarkPublished(viewingPost.id || viewingPost.post_id);
                    setViewingPost(null);
                  }}
                  className="w-full py-2.5 rounded-full bg-coral hover:bg-coral-dark text-white text-xs font-bold transition-all shadow-sm"
                >
                  Mark as Published
                </button>
              ) : (
                <button disabled className="w-full py-2.5 rounded-full bg-slate-200 text-slate-400 text-xs font-bold cursor-not-allowed">
                  Already Published
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
