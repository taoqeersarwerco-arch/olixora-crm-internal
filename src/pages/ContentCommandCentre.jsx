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
  Trash2,
  Sparkles,
  Layers,
  ArrowRight
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  getContentCalendar, 
  getActiveCampaigns, 
  updateContentStatus, 
  upsertContentCalendar, 
  getSocialMoments, 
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
  const [selectedPosts, setSelectedPosts] = useState([]);
  const fileInputRef = useRef(null);

  // Automation Channel Switches State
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
    <div className="flex flex-col gap-8 max-w-[1400px] mx-auto pb-16 font-sans animate-fadeIn">
      
      {/* ── 1. PAGE HEADER ROW ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif text-[#111827] tracking-tight">
            Content Command Centre
          </h1>
          <p className="text-xs text-[#6B7280] mt-1 font-normal">
            Coordinate editorial pillars, sync annual cultural moments, and dispatch campaign assets.
          </p>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-3">
          <input 
            type="file" 
            accept=".xlsx" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />

          <button
            type="button"
            onClick={handleSyncMoments}
            disabled={isSyncingMoments}
            className="px-4 py-2 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#111827] flex items-center gap-1.5 shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Calendar size={13} className={isSyncingMoments ? "animate-spin text-[#1E5338]" : "text-[#1E5338]"} />
            <span>{isSyncingMoments ? "Syncing..." : "Sync Moments"}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <UploadCloud size={14} />
            <span>Import Master .XLSX</span>
          </button>
        </div>
      </div>

      {/* ── 2. ACTIVE CAMPAIGNS NOTICE (IF ANY) ── */}
      {activeCampaigns.length > 0 && (
        <div className="p-4 bg-[#EAF3ED]/60 border border-[#1E5338]/20 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#1E5338] text-white flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </div>
            <div>
              <span className="text-xs font-semibold text-[#111827] block">Active Season Campaigns Detected</span>
              <p className="text-[11px] text-[#6B7280]">Synchronizing with live expedition departures.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeCampaigns.map(t => (
              <span key={t.id} className="text-[10px] font-semibold bg-white text-[#1E5338] border border-[#1E5338]/30 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. HERO 2-COLUMN SECTION (EDITORIAL METRICS & CHANNEL CONTROLS) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (7 cols): Editorial Summary Card */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between min-h-[300px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E5338]" />
                EDITORIAL & CAMPAIGN PIPELINE
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338]">
                Live Production
              </span>
            </div>

            <div className="my-5">
              <span className="text-xs text-[#6B7280] block">Total Scheduled Content</span>
              <h2 className="text-4xl sm:text-5xl font-serif text-[#111827] tracking-tight mt-1">
                {content.length} Assets
              </h2>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#EAF3ED] text-[#1E5338] border border-[#1E5338]/20">
                  <CheckCircle size={12} /> {publishedCount} Published
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/60">
                  <Clock size={12} /> {scheduledCount} Scheduled
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#F2F4F2] text-[#4B5563] border border-[#E5E7EB]">
                  <Layers size={12} /> {draftCount} Drafts
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Toolbar */}
          <div className="pt-4 border-t border-[#EBECEB] flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer"
            >
              <UploadCloud size={13} className="text-[#1E5338]" />
              <span>Import XLSX</span>
            </button>

            <button
              type="button"
              onClick={handleSyncMoments}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer"
            >
              <Calendar size={13} className="text-[#1E5338]" />
              <span>Sync Moments</span>
            </button>

            {selectedPosts.length > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-medium transition-colors cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete {selectedPosts.length} Selected</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#EBECEB] hover:border-[#D1D5DB] text-xs font-medium text-[#4B5563] shadow-2xs hover:bg-[#F8F9FA] transition-colors cursor-pointer sm:ml-auto"
            >
              <span>{selectedPosts.length === content.length && content.length > 0 ? 'Deselect All' : 'Select All'}</span>
            </button>
          </div>
        </div>

        {/* Right Column (5 cols): Distribution & Channel Controls Card */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
              <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                CHANNEL CONTROLS
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338]">
                Auto-Dispatch
              </span>
            </div>

            <div className="mt-3 mb-4">
              <h3 className="text-xl font-serif text-[#111827]">Distribution & Triggers</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">Automated multi-channel broadcast limits and social triggers.</p>
            </div>

            {/* Alpine Green Switches */}
            <div className="space-y-3">
              {[
                { key: 'instagramDispatch', label: 'Instagram Dispatch Engine', desc: 'High-res 4:5 vertical framing for alpine reels' },
                { key: 'whatsappNewsletter', label: 'Weekly WhatsApp Newsletter', desc: 'Spotlight featured treks every Friday at 11am' },
                { key: 'seoBlogSync', label: 'SEO Blog Engine Sync', desc: 'Cross-posts destination guides to olixoratravels.com' },
                { key: 'briefingAlerts', label: 'Pre-departure Briefings', desc: 'Automated safety checklists to booked travelers' },
              ].map(sw => (
                <div key={sw.key} className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F8F9FA] transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-[#111827]">{sw.label}</span>
                    <span className="text-[11px] text-[#6B7280]">{sw.desc}</span>
                  </div>
                  <div 
                    onClick={() => toggleChannel(sw.key)}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                      channelToggles[sw.key] ? 'bg-[#1E5338]' : 'bg-[#E5E7EB]'
                    }`}
                  >
                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow-2xs ${
                      channelToggles[sw.key] ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Publishing Target */}
          <div className="mt-4 pt-4 border-t border-[#EBECEB]">
            <div className="flex items-center justify-between text-xs text-[#6B7280] mb-1.5">
              <span>Monthly Publishing Target</span>
              <span className="font-semibold text-[#1E5338]">
                {publishedCount + scheduledCount} / 30 Posts
              </span>
            </div>
            <div className="w-full h-2 bg-[#EAF3ED] rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#1E5338] rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, Math.round(((publishedCount + scheduledCount) / 30) * 100))}%` }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* ── 4. SUB-TABS ROW ── */}
      <div className="flex items-center justify-between gap-4 border-b border-[#EBECEB] pb-2">
        <div className="flex items-center gap-6 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`font-semibold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'calendar'
                ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Calendar size={14} />
            <span>Content Calendar</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
              activeTab === 'calendar' ? 'bg-[#EAF3ED] text-[#1E5338]' : 'bg-[#F2F4F2] text-[#4B5563]'
            }`}>
              {content.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('moments')}
            className={`font-semibold pb-1 transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'moments'
                ? 'border-b-2 border-[#1E5338] text-[#1E5338]'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Sparkles size={14} />
            <span>Social Moments</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
              activeTab === 'moments' ? 'bg-[#EAF3ED] text-[#1E5338]' : 'bg-[#F2F4F2] text-[#4B5563]'
            }`}>
              {moments.length}
            </span>
          </button>
        </div>

        <span className="text-xs text-[#6B7280]">
          {activeTab === 'calendar' ? 'Excel Master Sync' : 'Annual Travel Milestones'}
        </span>
      </div>

      {/* ── 5. TAB CONTENT AREA ── */}
      {activeTab === 'calendar' ? (
        <div className="bg-white border border-[#EBECEB] rounded-2xl shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-16 text-center text-[#6B7280] text-xs font-medium flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#1E5338]/20 border-t-[#1E5338] animate-spin" />
              <span>Connecting to content database...</span>
            </div>
          ) : content.length === 0 ? (
            <div className="p-16 text-center text-[#6B7280] text-xs">
              No content scheduled yet. Click <strong>Import Master .XLSX</strong> above to populate the calendar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EBECEB] text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider bg-[#F8F9FA]">
                    <th className="w-10 text-center pl-4 py-3">
                      <input 
                        type="checkbox" 
                        checked={content.length > 0 && selectedPosts.length === content.length}
                        onChange={toggleSelectAll}
                        className="rounded border-[#D1D5DB] text-[#1E5338] focus:ring-[#1E5338] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 font-semibold">POST ID / DATE</th>
                    <th className="py-3 px-4 font-semibold">PRODUCT & PILLAR</th>
                    <th className="py-3 px-4 font-semibold">FORMAT & CREATIVE HOOK</th>
                    <th className="py-3 px-4 font-semibold">STATUS</th>
                    <th className="py-3 px-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBECEB]">
                  {content.map((item) => (
                    <tr 
                      key={item.post_id || item.id} 
                      onClick={() => setViewingPost(item)}
                      className="hover:bg-[#F8F9FA] transition-colors cursor-pointer group"
                    >
                      <td className="w-10 text-center pl-4 py-3.5" onClick={e => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={selectedPosts.includes(item.id)}
                          onChange={(e) => toggleSelectPost(e, item.id)}
                          className="rounded border-[#D1D5DB] text-[#1E5338] focus:ring-[#1E5338] cursor-pointer"
                        />
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-[#111827] block text-xs group-hover:text-[#1E5338] transition-colors">
                          {item.post_id}
                        </span>
                        <span className="text-[11px] text-[#6B7280]">
                          {item.date ? new Date(item.date).toLocaleDateString('en-IN') : 'Unscheduled'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-medium text-[#111827] text-xs block mb-0.5">
                          {item.product || 'General'}
                        </span>
                        <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF3ED] text-[#1E5338]">
                          {item.content_pillar}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-sm">
                        <span className="text-[10px] font-semibold uppercase text-[#8B98A5] block">
                          {item.post_type}
                        </span>
                        <span className="text-xs text-[#4B5563] line-clamp-1">
                          {item.content_theme || 'No theme provided'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                        <select
                          className={`text-[11px] font-semibold rounded-full px-2.5 py-1 border transition-all cursor-pointer outline-none ${
                            item.status === 'Posted' || item.status === 'Published'
                              ? 'bg-[#EAF3ED] text-[#1E5338] border-[#1E5338]/20 hover:border-[#1E5338]'
                              : item.status === 'Scheduled'
                              ? 'bg-blue-50 text-blue-700 border-blue-200/60'
                              : 'bg-[#F2F4F2] text-[#4B5563] border-[#E5E7EB]'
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

                      <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingPost(item)}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#1E5338] hover:bg-[#EAF3ED] transition-colors"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeletePost(e, item.id)}
                            className="p-1 text-[#9CA3AF] hover:text-rose-600 transition-colors"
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

          {/* Table Footer */}
          <div className="p-4 border-t border-[#EBECEB] flex items-center justify-between text-xs text-[#6B7280]">
            <span>Showing {content.length} scheduled editorial assets</span>
          </div>
        </div>
      ) : (
        /* ── 6. SOCIAL MOMENTS TAB ── */
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#1E5338]" />
              <h3 className="text-base font-serif text-[#111827]">National & Cultural Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['Republic Day', 'Holi', 'Independence Day', 'Gandhi Jayanti', 'Dussehra', 'Diwali'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between hover:border-[#D1D5DB] transition-all">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-serif font-bold text-sm text-[#111827] mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-[#6B7280] font-normal">{m.date ? new Date(m.date).toLocaleDateString('en-IN') : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isPassed ? 'bg-[#F2F4F2] text-[#9CA3AF]' : 'bg-[#EAF3ED] text-[#1E5338]'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d away`}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] text-xs text-[#4B5563] leading-relaxed italic mb-3">
                        <strong className="text-[#111827] font-semibold not-italic">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-medium text-[#1E5338] bg-[#EAF3ED] px-2.5 py-0.5 rounded-full w-fit">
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
              <span className="w-2 h-2 rounded-full bg-[#1E5338]" />
              <h3 className="text-base font-serif text-[#111827]">Global Travel & Mountain Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['World Heritage Day', 'Earth Day', 'World Environment Day', 'International Yoga Day', 'World Tourism Day', 'International Mountain Day'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="p-5 rounded-2xl bg-white border border-[#EBECEB] shadow-2xs flex flex-col justify-between hover:border-[#D1D5DB] transition-all">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-serif font-bold text-sm text-[#111827] mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-[#6B7280] font-normal">{m.date ? new Date(m.date).toLocaleDateString('en-IN') : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isPassed ? 'bg-[#F2F4F2] text-[#9CA3AF]' : 'bg-[#EAF3ED] text-[#1E5338]'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d away`}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] text-xs text-[#4B5563] leading-relaxed italic mb-3">
                        <strong className="text-[#111827] font-semibold not-italic">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-medium text-[#1E5338] bg-[#EAF3ED] px-2.5 py-0.5 rounded-full w-fit">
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

      {/* ── 7. VIEW POST SLIDE-OVER DETAIL DRAWER ── */}
      {viewingPost && createPortal(
        <div className="fixed inset-0 z-50 flex justify-end animate-fadeIn">
          <div className="fixed inset-0 bg-black/30 backdrop-blur-xs" onClick={() => setViewingPost(null)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto animate-fadeIn z-10">
            
            <div className="flex flex-col gap-5">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">
                  EDITORIAL ASSET DOSSIER
                </span>
                <button 
                  onClick={() => setViewingPost(null)}
                  className="p-1 rounded-lg text-[#9CA3AF] hover:text-[#111827]"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <h3 className="text-2xl font-serif text-[#111827] tracking-tight">{viewingPost.post_id}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3ED] text-[#1E5338]">
                    {viewingPost.status}
                  </span>
                  <span className="text-xs text-[#6B7280]">
                    {viewingPost.date ? new Date(viewingPost.date).toLocaleDateString('en-IN') : 'Unscheduled'}
                  </span>
                </div>
              </div>

              {/* Content Strategy */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider">CONTENT STRATEGY</span>
                <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] space-y-2.5 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-[#8B98A5] uppercase tracking-wider block">Featured Product</span>
                    <span className="font-semibold text-[#111827]">{viewingPost.product || 'General'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#8B98A5] uppercase tracking-wider block">Theme / Hook</span>
                    <span className="text-[#4B5563] leading-relaxed block">{viewingPost.content_theme || 'N/A'}</span>
                  </div>
                  {viewingPost.social_moment && viewingPost.social_moment !== '-' && (
                    <div>
                      <span className="text-[10px] font-semibold text-[#8B98A5] uppercase tracking-wider block">Social Moment</span>
                      <span className="font-semibold text-[#1E5338]">{viewingPost.social_moment}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Visual Ideation Brief */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EBECEB]">
                <span className="text-[11px] font-semibold text-[#8B98A5] uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon size={12} className="text-[#1E5338]" />
                  <span>VISUAL IDEATION BRIEF</span>
                </span>
                <div className="p-3.5 rounded-xl bg-[#F8F9FA] border border-[#EBECEB] text-xs text-[#4B5563] leading-relaxed whitespace-pre-wrap">
                  {viewingPost.visual_brief || 'No visual brief provided in sheet.'}
                </div>
              </div>

            </div>

            {/* Drawer Footer Actions */}
            <div className="pt-4 border-t border-[#EBECEB]">
              {viewingPost.status !== 'Posted' && viewingPost.status !== 'Published' ? (
                <button 
                  type="button"
                  onClick={() => {
                    handleMarkPublished(viewingPost.id || viewingPost.post_id);
                    setViewingPost(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1E5338] hover:bg-[#163E2B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <CheckCircle size={14} />
                  <span>Mark as Published</span>
                </button>
              ) : (
                <button 
                  type="button" 
                  disabled 
                  className="w-full py-2.5 rounded-xl bg-[#F2F4F2] text-[#9CA3AF] text-xs font-semibold cursor-not-allowed text-center"
                >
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
