import React, { useEffect, useState, useRef } from 'react';
import { CheckCircle, Clock, Image as ImageIcon, AlertCircle, Calendar, UploadCloud, X, LayoutTemplate, MoreHorizontal, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getContentCalendar, getActiveCampaigns, getTrips, updateContentStatus, upsertContentCalendar, getSocialMoments, upsertSocialMoments, deleteContentPost, syncYearlyMoments } from '../services/api';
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
      setContent(contentData);
      setMoments(momentsData);
      setActiveCampaigns(activeCamps);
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
      // Use cellDates: true so Excel dates are parsed as JS Date objects instead of numbers
      const workbook = XLSX.read(data, { type: 'array', cellDates: true });
      
      let parsedCalendarCount = 0;
      let parsedMomentsCount = 0;

      // Parse Content Calendar
      if (workbook.SheetNames.includes('Content Calendar')) {
        const calendarSheet = workbook.Sheets['Content Calendar'];
        const rows = XLSX.utils.sheet_to_json(calendarSheet, { defval: '' });
        
        const calendarPayload = rows.map(row => {
          // Robust date handling
          let dateStr = null;
          if (row['Date']) {
            const d = new Date(row['Date']);
            // Add 1 day to correct for JS date offset when parsing raw cell dates
            if (!isNaN(d)) {
               // Sometimes JS dates from Excel are exactly at midnight UTC, which can shift when converted
               // Let's grab the local string or ISO string safely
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
        }).filter(item => item.post_id && item.post_id !== 'Post ID'); // Filter valid rows
        
        if (calendarPayload.length > 0) {
          await upsertContentCalendar(calendarPayload);
          parsedCalendarCount = calendarPayload.length;
        }
      }

      showAlert('Import Successful', `Successfully imported ${parsedCalendarCount} posts! Social Moments are managed autonomously.`, 'success');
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
    if (selectedPosts.length === content.length) {
      setSelectedPosts([]);
    } else {
      setSelectedPosts(content.map(c => c.id));
    }
  };

  // Helper to compute actual days away instead of relying on excel static value
  const getDaysAway = (dateString) => {
    if (!dateString) return 'N/A';
    const target = new Date(dateString);
    const now = new Date();
    const diffTime = target - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="flex flex-col gap-10 animate-stagger-enter delay-50 pb-20">
      
      {/* Header Section */}
      <div className="flex justify-between items-end pb-8 border-b border-border">
        <div>
          <span className="eyebrow">Marketing</span>
          <h2 className="page-title">Content Command Centre</h2>
          <p className="text-ink-soft text-sm mt-2 font-medium">Synced exactly to your Master Excel Sheet.</p>
        </div>
        <div className="flex gap-4">
          <input 
            type="file" 
            accept=".xlsx" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />
          <button 
            className="btn-primary"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <UploadCloud size={16} /> Import Master .XLSX
          </button>
        </div>
      </div>

      {activeCampaigns.length > 0 && (
        <div className="p-6 bg-surface-alt border border-border rounded-card flex items-start gap-4 animate-stagger-enter" style={{ boxShadow: 'var(--shadow-sm)' }}>
          <AlertCircle className="text-warning shrink-0 mt-1" size={24} strokeWidth={2.5} />
          <div>
            <h4 className="font-semibold text-lg text-ink mb-1">Active Marketing Campaigns</h4>
            <div className="flex flex-wrap gap-2 mt-3">
              {activeCampaigns.map(t => (
                <span key={t.id} className="badge bg-warning/10 text-warning border border-warning/20 px-3 py-1.5 uppercase tracking-wider">
                  {t.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 p-1 bg-surface-alt border border-border rounded-full w-fit mb-4 shadow-sm">
        <button 
          onClick={() => setActiveTab('calendar')}
          className={`px-5 py-2 rounded-full text-xs font-bold tracking-wide active:scale-95 transition-all duration-normal ${activeTab === 'calendar' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}
        >
          Content Calendar
        </button>
        <button 
          onClick={() => setActiveTab('moments')}
          className={`px-5 py-2 rounded-full text-xs font-bold tracking-wide active:scale-95 transition-all duration-normal ${activeTab === 'moments' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}
        >
          Social Moments
        </button>
      </div>

      {/* Tab Content */}
      <div className="grid grid-cols-1 animate-stagger-enter delay-100">
        
        {activeTab === 'calendar' ? (
          <div className="card-shell">
            <div className="card-core p-0 overflow-hidden">
              <div className="p-4 border-b border-border bg-surface-alt/70 flex justify-between items-center min-h-[64px]">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-2xl bg-white border border-border flex items-center justify-center text-ink shadow-sm">
                    <Calendar size={18} strokeWidth={2.2}/>
                  </div>
                  <h3 className="section-title">Master Content Schedule</h3>
                 </div>
                 {selectedPosts.length > 0 && (
                   <button onClick={handleBulkDelete} className="btn-secondary !text-red-700 !border-red-500/30 hover:!bg-red-500/10 !px-3.5 !py-1.5 text-xs">
                     <Trash2 size={14} /> Delete {selectedPosts.length} Selected
                   </button>
                 )}
              </div>
              
              {loading ? (
                <div className="p-12 text-center text-ink-muted text-sm font-medium">Syncing data...</div>
              ) : content.length === 0 ? (
                <div className="p-12 text-center text-ink-muted text-sm font-medium">No content scheduled. Upload the Excel file.</div>
              ) : (
                <div className="overflow-x-auto pb-4">
                  
                  <>
              <div className="hidden md:block">
                    <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="table-header">
                        <th className="w-10">
                          <input 
                            type="checkbox" 
                            checked={content.length > 0 && selectedPosts.length === content.length}
                            onChange={toggleSelectAll}
                            className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                          />
                        </th>
                        <th>Post ID / Date</th>
                        <th>Product & Pillar</th>
                        <th>Format & Hook</th>
                        <th>Status</th>
                        <th className="w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {content.map((item) => (
                        <tr 
                          key={item.post_id || item.id} 
                          className="table-row group cursor-pointer hover:bg-surface-alt/50"
                          onClick={() => setViewingPost(item)}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input 
                              type="checkbox"
                              checked={selectedPosts.includes(item.id)}
                              onChange={(e) => toggleSelectPost(e, item.id)}
                              className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                            />
                          </td>
                          <td className="whitespace-nowrap">
                            <div className="font-bold text-ink mb-0.5">{item.post_id}</div>
                            <div className="text-xs text-ink-soft">{item.date ? new Date(item.date).toLocaleDateString() : 'No date'}</div>
                          </td>
                          <td>
                            <div className="font-semibold text-ink mb-1">{item.product || 'General'}</div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-accent bg-accent/10 px-2 py-0.5 rounded-full">{item.content_pillar}</span>
                          </td>
                          <td>
                            <div className="text-xs font-bold text-ink-soft mb-1 uppercase">{item.post_type}</div>
                            <div className="text-sm font-medium text-ink line-clamp-1 max-w-xs">
                              {item.content_theme || 'No theme provided'}
                            </div>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <select
                              className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border outline-none cursor-pointer transition-colors appearance-none ${
                                item.status === 'Posted' || item.status === 'Published'
                                  ? 'bg-success/10 text-success border-success/30'
                                  : 'bg-surface-alt text-ink-soft border-border hover:bg-border/50'
                              }`}
                              value={item.status}
                              onChange={async (e) => {
                                const newStatus = e.target.value;
                                try {
                                  await updateContentStatus(item.id, newStatus);
                                  setContent(content.map(c => c.id === item.id ? { ...c, status: newStatus } : c));
                                } catch (err) {
                                  console.error("Failed to update status");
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
                          <td className="relative">
                            <button 
                              className="p-2 hover:bg-surface-alt rounded-full transition-colors text-ink-muted hover:text-ink"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenDropdownId(openDropdownId === item.id ? null : item.id);
                              }}
                            >
                              <MoreHorizontal size={20} />
                            </button>
                            {openDropdownId === item.id && (
                              <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-border z-50 overflow-hidden">
                                <button 
                                  className="w-full text-left px-4 py-3 text-sm text-warning hover:bg-warning/5 flex items-center gap-2 transition-colors font-medium"
                                  onClick={(e) => handleDeletePost(e, item.id)}
                                >
                                  <Trash2 size={16} /> Delete Post
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>

                  <div className="md:hidden flex flex-col gap-4 p-4">
                    {content.map((item) => (
                      <div 
                        key={item.post_id || item.id} 
                        onClick={() => setViewingPost(item)}
                        className="card-shell p-4 flex flex-col gap-3 relative cursor-pointer"
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-ink text-base">{item.post_id}</span>
                            <span className="text-xs text-ink-soft">{item.date ? new Date(item.date).toLocaleDateString() : 'No date'}</span>
                          </div>
                          <div onClick={(e) => e.stopPropagation()}>
                            <select
                              className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border outline-none cursor-pointer transition-colors appearance-none ${
                                item.status === 'Posted' || item.status === 'Published'
                                  ? 'bg-success/10 text-success border-success/30'
                                  : 'bg-surface-alt text-ink-soft border-border hover:bg-border/50'
                              }`}
                              value={item.status}
                              onChange={async (e) => {
                                const newStatus = e.target.value;
                                try {
                                  await updateContentStatus(item.id, newStatus);
                                  setContent(content.map(c => c.id === item.id ? { ...c, status: newStatus } : c));
                                } catch (err) {
                                  console.error("Failed to update status");
                                  showAlert('Update Failed', 'Failed to update post status', 'error');
                                }
                              }}
                            >
                              <option value="Idea">Idea</option>
                              <option value="Drafted">Drafted</option>
                              <option value="Scheduled">Scheduled</option>
                              <option value="Posted">Posted</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 mt-1">
                           <span className="text-sm font-medium text-ink line-clamp-2">
                             {item.content_theme || 'No theme provided'}
                           </span>
                        </div>
                        
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                            {item.content_pillar}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-soft bg-surface-alt border border-border px-2 py-0.5 rounded-full">
                            {item.post_type}
                          </span>
                        </div>

                        <div className="flex items-center justify-end mt-2 pt-3 border-t border-border/50" onClick={e => e.stopPropagation()}>
                          <div className="relative">
                            <button 
                              onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === item.id ? null : item.id); }}
                              className="p-2 text-ink-soft hover:bg-surface-alt rounded-full"
                            >
                              <MoreHorizontal size={18} />
                            </button>
                            {openDropdownId === item.id && (
                              <div className="dropdown-menu right-0 bottom-full mb-2">
                                <button className="dropdown-item-danger" onClick={(e) => { handleDeletePost(e, item.id); setOpenDropdownId(null); }}>
                                  <Trash2 size={16} /> Delete Post
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  </>

                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card-shell">
            <div className="card-core p-8">
              <div className="flex justify-between items-center mb-8 pb-6 border-b border-border">
                <h3 className="section-title flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-alt border border-border flex items-center justify-center text-ink">
                    <Clock size={20} strokeWidth={2.5}/>
                  </div>
                  The Moments That Matter
                </h3>
                <button 
                  onClick={handleSyncMoments}
                  disabled={isSyncingMoments}
                  className="btn-secondary"
                >
                  <Calendar size={16} className={isSyncingMoments ? "animate-pulse" : ""} />
                  {isSyncingMoments ? "Syncing..." : "Sync Yearly Moments"}
                </button>
              </div>
              
              {loading ? (
                <div className="p-12 text-center text-ink-muted text-sm font-medium">Syncing data...</div>
              ) : moments.length === 0 ? (
                <div className="p-12 text-center text-ink-muted text-sm font-medium">No moments tracked. Click 'Sync Yearly Moments' to fetch the calendar.</div>
              ) : (
                <div className="space-y-12">
                  {/* Category: National & Cultural */}
                  <div>
                    <h4 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-accent"></span>
                      National & Cultural Holidays
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {moments.filter(m => ['Republic Day', 'Holi', 'Independence Day', 'Gandhi Jayanti', 'Dussehra', 'Diwali'].includes(m.moment)).map(m => {
                        const daysAway = getDaysAway(m.date);
                        const isPassed = daysAway < 0;
                        
                        const getBgStyle = (momentName) => {
                          const name = momentName.toLowerCase();
                          if (name.includes('dussehra')) return { background: '#f59e0b' }; // Amber
                          if (name.includes('diwali')) return { background: '#eab308' }; // Yellow
                          if (name.includes('republic') || name.includes('independence')) return { background: '#ea580c' }; // Orange
                          if (name.includes('holi')) return { background: '#ec4899' }; // Pink
                          if (name.includes('gandhi')) return { background: '#78716c' }; // Stone
                          return { background: '#3b82f6' }; // Blue
                        };
                        
                        return (
                          <div key={m.moment} className="bg-white border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between min-h-[160px]">
                            {/* Color Strip */}
                            <div className="absolute left-0 top-0 bottom-0 w-1.5" style={getBgStyle(m.moment)} />
                            
                            <div className="pl-3 flex-1 flex flex-col">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h5 className="font-bold text-lg text-ink leading-tight mb-1">{m.moment}</h5>
                                  <div className="text-xs font-semibold text-ink-muted">{m.date ? new Date(m.date).toLocaleDateString() : ''}</div>
                                </div>
                                <div className="text-right flex flex-col items-end">
                                  <div className="text-xl font-black text-ink">
                                    {isPassed ? <span className="text-ink-muted text-sm uppercase">Passed</span> : daysAway}
                                    {!isPassed && <span className="text-[10px] font-bold text-ink-soft ml-1 uppercase tracking-wide">Days</span>}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="mt-auto space-y-3">
                                <div className="text-sm text-ink-soft bg-surface-alt/50 p-2.5 rounded-lg border border-border/50">
                                  <span className="font-bold text-ink mr-2">Angle:</span> 
                                  {m.creative_angle}
                                </div>
                                
                                {m.lead_product && (
                                  <div className="flex items-center">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted border border-border px-2.5 py-1 rounded-full bg-white">
                                      {m.lead_product}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Category: Global Travel */}
                  <div>
                    <h4 className="text-xl font-bold text-ink mb-6 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-warning"></span>
                      Global Travel Observances
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {moments.filter(m => ['World Heritage Day', 'Earth Day', 'World Environment Day', 'International Yoga Day', 'World Tourism Day', 'International Mountain Day'].includes(m.moment)).map(m => {
                        const daysAway = getDaysAway(m.date);
                        const isPassed = daysAway < 0;
                        
                        const getBgStyle = (momentName) => {
                          const name = momentName.toLowerCase();
                          if (name.includes('environment') || name.includes('earth')) return { background: '#10b981' }; // Emerald
                          if (name.includes('heritage')) return { background: '#b45309' }; // Amber Dark
                          if (name.includes('yoga')) return { background: '#8b5cf6' }; // Violet
                          if (name.includes('tourism')) return { background: '#0ea5e9' }; // Sky
                          if (name.includes('mountain')) return { background: '#64748b' }; // Slate
                          return { background: '#3b82f6' }; // Blue
                        };
                        
                        return (
                          <div key={m.moment} className="bg-white border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between min-h-[160px]">
                            {/* Color Strip */}
                            <div className="absolute left-0 top-0 bottom-0 w-1.5" style={getBgStyle(m.moment)} />
                            
                            <div className="pl-3 flex-1 flex flex-col">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h5 className="font-bold text-lg text-ink leading-tight mb-1">{m.moment}</h5>
                                  <div className="text-xs font-semibold text-ink-muted">{m.date ? new Date(m.date).toLocaleDateString() : ''}</div>
                                </div>
                                <div className="text-right flex flex-col items-end">
                                  <div className="text-xl font-black text-ink">
                                    {isPassed ? <span className="text-ink-muted text-sm uppercase">Passed</span> : daysAway}
                                    {!isPassed && <span className="text-[10px] font-bold text-ink-soft ml-1 uppercase tracking-wide">Days</span>}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="mt-auto space-y-3">
                                <div className="text-sm text-ink-soft bg-surface-alt/50 p-2.5 rounded-lg border border-border/50">
                                  <span className="font-bold text-ink mr-2">Angle:</span> 
                                  {m.creative_angle}
                                </div>
                                
                                {m.lead_product && (
                                  <div className="flex items-center">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted border border-border px-2.5 py-1 rounded-full bg-white">
                                      {m.lead_product}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ─── View Post Drawer ──────────────────────── */}
      {viewingPost && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-end">
          <div className="modal-backdrop" onClick={() => setViewingPost(null)} />
          <div className="drawer-panel w-full max-w-lg h-full flex flex-col bg-white">
            
            {/* Header */}
            <div className="relative pt-12 pb-6 px-8 border-b border-border bg-surface-alt overflow-hidden">
              <button 
                onClick={() => setViewingPost(null)}
                className="absolute top-4 right-4 btn-ghost !p-2 !rounded-full z-10 bg-white/50 backdrop-blur"
              >
                <X size={18} />
              </button>
              
              <div className="relative z-10 flex flex-col items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-border flex items-center justify-center shadow-sm">
                  <LayoutTemplate size={28} className="text-accent" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-ink tracking-tight mb-2">
                    {viewingPost.post_id}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge-booked px-3 py-1 uppercase">{viewingPost.status}</span>
                    <span className="text-xs font-semibold text-ink-soft bg-white border border-border px-3 py-1 rounded-full shadow-sm">
                      {viewingPost.date ? new Date(viewingPost.date).toLocaleDateString() : 'TBD'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-8 flex-1 overflow-y-auto space-y-8 custom-scrollbar">
              
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider">The Concept</h4>
                <div className="bg-surface-alt rounded-2xl p-5 border border-border/60 space-y-4">
                  <div>
                    <div className="text-[11px] font-bold text-ink-muted uppercase mb-1">Product</div>
                    <div className="text-sm font-semibold text-ink">{viewingPost.product || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-ink-muted uppercase mb-1">Theme / Hook</div>
                    <div className="text-sm font-medium text-ink">{viewingPost.content_theme || 'N/A'}</div>
                  </div>
                  {(viewingPost.social_moment && viewingPost.social_moment !== '-') && (
                     <div>
                       <div className="text-[11px] font-bold text-ink-muted uppercase mb-1">Social Moment</div>
                       <div className="text-sm font-semibold text-accent">{viewingPost.social_moment}</div>
                     </div>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink-soft uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon size={14}/> Visual Ideation Brief
                </h4>
                <div className="bg-white rounded-2xl p-5 border border-border shadow-sm text-sm text-ink leading-relaxed whitespace-pre-wrap font-medium">
                  {viewingPost.visual_brief || 'No visual brief provided.'}
                </div>
              </div>
              
            </div>
            
            {/* Footer Action */}
            <div className="p-6 border-t border-border bg-surface-alt">
              {viewingPost.status !== 'Posted' && viewingPost.status !== 'Published' ? (
                 <button 
                  onClick={() => {
                    handleMarkPublished(viewingPost.id || viewingPost.post_id);
                    setViewingPost(null);
                  }}
                  className="btn-primary w-full justify-center"
                 >
                   Mark as Published
                 </button>
              ) : (
                <button disabled className="btn-secondary w-full justify-center opacity-50">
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
