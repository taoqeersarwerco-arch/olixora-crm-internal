import React, { useEffect, useState, useRef, useMemo } from 'react';
import { 
  CheckCircle, 
  Clock, 
  Image as ImageIcon, 
  AlertCircle, 
  Calendar, 
  UploadCloud, 
  X, 
  Trash2, 
  Sparkles, 
  Layers, 
  ArrowRight,
  RefreshCw,
  Eye,
  ThumbsUp,
  MessageCircle,
  Share2,
  ExternalLink,
  Plus,
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Grid,
  List,
  Compass,
  Check,
  ChevronDown,
  Mail,
  Send
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  getContentCalendar, 
  getSocialMoments, 
  getActiveCampaigns, 
  updateContentStatus, 
  upsertContentCalendar, 
  deleteContentPost, 
  syncYearlyMoments,
  createContentPost,
  updateContentPost,
  getTrips,
  getCustomers
} from '../services/api';
import CampaignComposerModal from '../components/CampaignComposerModal';
import { 
  enrichContentWithMetrics, 
  fetchLiveInstagramMetrics, 
  syncAllInstagramPosts,
  saveSocialMetrics, 
  isValidInstagramUrl, 
  extractInstagramMediaId, 
  calculateEngagementRate 
} from '../services/socialTrackerService';
import { createPortal } from 'react-dom';
import { useDialog } from '../Store';

// Standalone Vector Instagram Icon (feathers/lucide-compatible)
function InstagramIcon({ size = 14, className = "" }) {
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

// Pillar Theme Colors
const PILLAR_STYLES = {
  'Educational': { bg: 'bg-[#FFEBE7]', text: 'text-[#FF6F59]', border: 'border-[#FF6F59]/35', dot: 'bg-[#FF6F59]' },
  'Branding': { bg: 'bg-[#E8F0EC]', text: 'text-[#163E2B]', border: 'border-[#163E2B]/20', dot: 'bg-[#163E2B]' },
  'High-Altitude Footage': { bg: 'bg-[#FFEBE7]', text: 'text-[#163E2B]', border: 'border-[#FF6F59]/35', dot: 'bg-[#FF6F59]' },
  'Social Proof': { bg: 'bg-[#FFEBE7]', text: 'text-[#163E2B]', border: 'border-[#FF6F59]/35', dot: 'bg-[#FF6F59]' },
  'Urgency': { bg: 'bg-[#FFEBE7]', text: 'text-[#FF6F59]', border: 'border-[#FF6F59]/35', dot: 'bg-[#FF6F59]' },
  'Default': { bg: 'bg-[#F7F3EA]', text: 'text-[#163E2B]', border: 'border-[#E6DFD1]', dot: 'bg-[#6B8074]' }
};

export default function ContentCommandCentre() {
  const { showAlert, showConfirm } = useDialog();
  
  // Navigation & View Modes
  const [activeTab, setActiveTab] = useState('calendar'); // 'calendar' | 'campaigns' | 'moments'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' (visual month) | 'table' (performance list)
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 10, 1)); // Default to Nov 2026 where posts exist
  
  // Core Data
  const [content, setContent] = useState([]);
  const [moments, setMoments] = useState([]);
  const [activeCampaigns, setActiveCampaigns] = useState([]);
  const [tripsList, setTripsList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSyncingMoments, setIsSyncingMoments] = useState(false);
  const [isSyncingAllIg, setIsSyncingAllIg] = useState(false);
  const [syncingPostId, setSyncingPostId] = useState(null);

  // Email Campaigns Audience State
  const [campaignSegment, setCampaignSegment] = useState('ALL'); // 'ALL' | 'Enquiry' | 'Confirmed' | 'Past Traveler'
  const [campaignSearch, setCampaignSearch] = useState('');
  const [selectedAudienceIds, setSelectedAudienceIds] = useState([]);
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [pillarFilter, setPillarFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPosts, setSelectedPosts] = useState([]);
  const fileInputRef = useRef(null);

  // Modal State (Create / Edit Post)
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [postFormData, setPostFormData] = useState({
    post_id: '',
    date: '',
    product: 'Kedarkantha Trek',
    content_pillar: 'Educational',
    post_type: 'Reel',
    social_moment: '-',
    content_theme: '',
    visual_brief: '',
    status: 'Idea',
    instagram_url: '',
    likes_count: 0,
    comments_count: 0,
    shares_count: 0,
    views_count: 0,
    engagement_rate: 0
  });
  const [isSavingPost, setIsSavingPost] = useState(false);
  const [isSyncingModalIg, setIsSyncingModalIg] = useState(false);

  // Channel Automation Toggles (Persistent)
  const [channelToggles, setChannelToggles] = useState(() => {
    try {
      const saved = localStorage.getItem('olixora_channel_toggles');
      return saved ? JSON.parse(saved) : {
        instagramDispatch: true,
        whatsappNewsletter: true,
        seoBlogSync: true,
        briefingAlerts: false
      };
    } catch {
      return { instagramDispatch: true, whatsappNewsletter: true, seoBlogSync: true, briefingAlerts: false };
    }
  });

  const toggleChannel = (key) => {
    setChannelToggles(prev => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem('olixora_channel_toggles', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  useEffect(() => {
    fetchMarketingData();
  }, []);

  async function fetchMarketingData() {
    try {
      setLoading(true);
      const [contentData, momentsData, activeCamps, trips, customersData] = await Promise.all([
        getContentCalendar().catch(() => []),
        getSocialMoments().catch(() => []),
        getActiveCampaigns().catch(() => []),
        getTrips().catch(() => []),
        getCustomers().catch(() => [])
      ]);

      const rawList = Array.isArray(contentData) ? contentData : [];
      const enriched = enrichContentWithMetrics(rawList);

      setContent(enriched);
      setMoments(Array.isArray(momentsData) ? momentsData : []);
      setActiveCampaigns(Array.isArray(activeCamps) ? activeCamps : []);
      setTripsList(Array.isArray(trips) ? trips : []);
      setCustomers(Array.isArray(customersData) ? customersData : []);

      // If there are posts in a specific month, center calendar around the most recent post
      if (enriched.length > 0) {
        const sortedDates = enriched.filter(p => p.date).map(p => new Date(p.date)).sort((a,b) => b - a);
        if (sortedDates.length > 0) {
          const latest = sortedDates[0];
          setCurrentMonth(new Date(latest.getFullYear(), latest.getMonth(), 1));
        }
      }

    } catch (error) {
      console.error("Error fetching marketing data:", error);
    } finally {
      setLoading(false);
    }
  }

  // --- EMAIL CAMPAIGN AUDIENCE SEGMENTATION ---
  const filteredCampaignAudience = useMemo(() => {
    const q = campaignSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (campaignSegment !== 'ALL') {
        const statusNorm = String(c.status || 'Enquiry').toLowerCase();
        if (campaignSegment === 'Confirmed' && statusNorm !== 'confirmed') return false;
        if (campaignSegment === 'Enquiry' && (statusNorm === 'confirmed' || statusNorm === 'past traveler' || statusNorm === 'completed')) return false;
        if (campaignSegment === 'Past Traveler' && statusNorm !== 'past traveler' && statusNorm !== 'completed') return false;
      }
      if (q) {
        const tripName = tripsList.find(t => t.id === c.interested_trip_id)?.name || '';
        const matchName = String(c.name || '').toLowerCase().includes(q);
        const matchEmail = String(c.email || '').toLowerCase().includes(q);
        const matchTrip = tripName.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchTrip) return false;
      }
      return true;
    });
  }, [customers, campaignSegment, campaignSearch, tripsList]);

  const emailableAudience = useMemo(
    () => filteredCampaignAudience.filter(c => Boolean(c.email && c.email.trim())),
    [filteredCampaignAudience]
  );

  const selectedAudienceTravelers = useMemo(() => {
    if (selectedAudienceIds.length > 0) {
      return customers.filter(c => selectedAudienceIds.includes(c.id));
    }
    return emailableAudience;
  }, [customers, selectedAudienceIds, emailableAudience]);

  const toggleAudienceSelect = (id) => {
    setSelectedAudienceIds(prev => (
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    ));
  };

  const toggleSelectAllEmailable = () => {
    const emailableIds = emailableAudience.map(c => c.id);
    const allSelected = emailableIds.length > 0 && emailableIds.every(id => selectedAudienceIds.includes(id));
    if (allSelected) {
      setSelectedAudienceIds(prev => prev.filter(id => !emailableIds.includes(id)));
    } else {
      setSelectedAudienceIds(Array.from(new Set([...selectedAudienceIds, ...emailableIds])));
    }
  };

  // --- FILTERED CONTENT ---
  const filteredContent = useMemo(() => {
    return content.filter(item => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = (item.post_id || '').toLowerCase().includes(q);
        const matchTheme = (item.content_theme || '').toLowerCase().includes(q);
        const matchProduct = (item.product || '').toLowerCase().includes(q);
        const matchPillar = (item.content_pillar || '').toLowerCase().includes(q);
        if (!matchId && !matchTheme && !matchProduct && !matchPillar) return false;
      }
      // Pillar Filter
      if (pillarFilter !== 'ALL') {
        if ((item.content_pillar || '').toLowerCase() !== pillarFilter.toLowerCase()) return false;
      }
      // Status Filter
      if (statusFilter !== 'ALL') {
        if ((item.status || '').toLowerCase() !== statusFilter.toLowerCase()) return false;
      }
      return true;
    });
  }, [content, searchQuery, pillarFilter, statusFilter]);

  // Aggregate Metrics
  const publishedCount = content.filter(c => c.status === 'Posted' || c.status === 'Published').length;
  const scheduledCount = content.filter(c => c.status === 'Scheduled').length;
  const draftCount = content.filter(c => c.status === 'Idea' || c.status === 'Drafted').length;
  
  const totalLikes = content.reduce((acc, c) => acc + (Number(c.likes_count) || 0), 0);
  const totalComments = content.reduce((acc, c) => acc + (Number(c.comments_count) || 0), 0);
  const totalShares = content.reduce((acc, c) => acc + (Number(c.shares_count) || 0), 0);
  const avgEngagementRate = publishedCount > 0 
    ? (content.filter(c => c.status === 'Posted' || c.status === 'Published').reduce((acc, c) => acc + (Number(c.engagement_rate) || 0), 0) / publishedCount).toFixed(1)
    : '0.0';

  // --- OPEN POST MODAL (CREATE OR EDIT) ---
  const handleOpenCreateModal = (prefilledDate = null) => {
    setEditingPost(null);
    const nextNum = content.length + 1;
    setPostFormData({
      post_id: `OLX-${String(nextNum).padStart(3, '0')}`,
      date: prefilledDate || new Date().toISOString().split('T')[0],
      product: tripsList[0]?.name || 'Kedarkantha Trek',
      content_pillar: 'Educational',
      post_type: 'Reel',
      social_moment: '-',
      content_theme: '',
      visual_brief: '',
      status: 'Idea',
      instagram_url: '',
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      views_count: 0,
      engagement_rate: 0
    });
    setIsPostModalOpen(true);
  };

  const handleOpenEditModal = (post) => {
    setEditingPost(post);
    setPostFormData({
      post_id: post.post_id || '',
      date: post.date ? post.date.split('T')[0] : '',
      product: post.product || 'Kedarkantha Trek',
      content_pillar: post.content_pillar || 'Educational',
      post_type: post.post_type || 'Reel',
      social_moment: post.social_moment || '-',
      content_theme: post.content_theme || '',
      visual_brief: post.visual_brief || '',
      status: post.status || 'Idea',
      instagram_url: post.instagram_url || '',
      likes_count: post.likes_count || 0,
      comments_count: post.comments_count || 0,
      shares_count: post.shares_count || 0,
      views_count: post.views_count || 0,
      engagement_rate: post.engagement_rate || 0,
      last_synced_at: post.last_synced_at || null
    });
    setIsPostModalOpen(true);
  };

  // --- SAVE POST HANDLER ---
  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!postFormData.post_id.trim()) {
      showAlert('Required', 'Please provide a valid Post ID.', 'warning');
      return;
    }

    try {
      setIsSavingPost(true);

      const calculatedRate = calculateEngagementRate(
        postFormData.likes_count,
        postFormData.comments_count,
        postFormData.shares_count,
        postFormData.views_count
      );

      const postPayload = {
        post_id: postFormData.post_id.trim(),
        date: postFormData.date || null,
        product: postFormData.product,
        content_pillar: postFormData.content_pillar,
        post_type: postFormData.post_type,
        social_moment: postFormData.social_moment || '-',
        content_theme: postFormData.content_theme,
        visual_brief: postFormData.visual_brief,
        status: postFormData.status,
        instagram_url: postFormData.instagram_url ? postFormData.instagram_url.trim() : null,
        likes_count: Number(postFormData.likes_count) || 0,
        comments_count: Number(postFormData.comments_count) || 0,
        shares_count: Number(postFormData.shares_count) || 0,
        views_count: Number(postFormData.views_count) || 0,
        engagement_rate: calculatedRate,
        last_synced_at: postFormData.last_synced_at || new Date().toISOString()
      };

      let savedRecord = null;
      if (editingPost && editingPost.id) {
        savedRecord = await updateContentPost(editingPost.id, postPayload);
      } else {
        savedRecord = await createContentPost(postPayload);
      }

      // Persist social metrics in local cache and Supabase
      const targetId = savedRecord?.id || editingPost?.id || postFormData.post_id;
      const metricsPayload = {
        ...postPayload,
        id: savedRecord?.id || editingPost?.id,
        post_id: postFormData.post_id
      };

      await saveSocialMetrics(targetId, metricsPayload);
      if (postFormData.post_id && postFormData.post_id !== targetId) {
        await saveSocialMetrics(postFormData.post_id, metricsPayload);
      }

      // Optimistically update content state immediately
      setContent(prev => {
        const targetPostId = postFormData.post_id.trim();
        const targetDbId = savedRecord?.id || editingPost?.id;
        const index = prev.findIndex(p => (targetDbId && p.id === targetDbId) || p.post_id === targetPostId);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...postPayload, id: targetDbId || updated[index].id };
          return updated;
        }
        return [...prev, { ...postPayload, id: targetDbId || targetPostId }];
      });

      showAlert('Post Saved', `${postFormData.post_id} was successfully saved.`, 'success');
      setIsPostModalOpen(false);
      await fetchMarketingData();

    } catch (err) {
      console.error('Save error:', err);
      showAlert('Save Failed', err.message || 'Error saving post record.', 'error');
    } finally {
      setIsSavingPost(false);
    }
  };

  // --- SYNC LIVE METRICS FOR A SINGLE POST ---
  const handleSyncSinglePost = async (post) => {
    const igUrl = post.instagram_url;
    if (!igUrl || !isValidInstagramUrl(igUrl)) {
      handleOpenEditModal(post);
      showAlert('Instagram Link Required', 'Please paste the official Instagram Post or Reel URL first.', 'info');
      return;
    }

    try {
      setSyncingPostId(post.id || post.post_id);
      const res = await fetchLiveInstagramMetrics(igUrl, post);

      if (res.success && res.metrics) {
        if (post.id) {
          await updateContentPost(post.id, res.metrics).catch(() => {});
        } else if (post.post_id) {
          await updateContentPost(post.post_id, res.metrics).catch(() => {});
        }
        const syncPayload = {
          ...res.metrics,
          id: post.id,
          post_id: post.post_id
        };
        await saveSocialMetrics(post.id || post.post_id, syncPayload);
        if (post.post_id) {
          await saveSocialMetrics(post.post_id, syncPayload);
        }
        setContent(prev => prev.map(p => (p.id === post.id || p.post_id === post.post_id) ? { ...p, ...res.metrics } : p));
        showAlert('Metrics Synchronized', `Updated likes (${res.metrics.likes_count}) and engagement for ${post.post_id}.`, 'success');
      } else {
        showAlert('Instagram Sync Note', res.error || 'Cached metrics retained.', 'info');
      }
    } catch (err) {
      console.warn('Sync failed:', err);
      showAlert('Sync Delayed', 'Could not reach Instagram. Previous metrics kept.', 'warning');
    } finally {
      setSyncingPostId(null);
    }
  };

  // --- BATCH SYNC ALL INSTAGRAM POSTS (1-CLICK HIGH EFFICIENCY) ---
  const handleSyncAllInstagramPosts = async () => {
    try {
      setIsSyncingAllIg(true);
      const res = await syncAllInstagramPosts(content);
      if (res.success) {
        if (res.updatedList) {
          setContent(res.updatedList);
        }
        showAlert('Meta Graph API', res.message, 'success');
      } else {
        showAlert('Sync Notice', res.error, 'warning');
      }
    } catch (err) {
      console.error('Batch sync error:', err);
      showAlert('Sync Error', err.message || 'Failed to sync all posts.', 'error');
    } finally {
      setIsSyncingAllIg(false);
    }
  };

  // --- SYNC METRICS INSIDE MODAL ---
  const handleModalSyncIg = async () => {
    if (!isValidInstagramUrl(postFormData.instagram_url)) {
      showAlert('Invalid URL', 'Please enter a valid Instagram URL (e.g. https://www.instagram.com/reel/C8...)', 'warning');
      return;
    }

    try {
      setIsSyncingModalIg(true);
      const res = await fetchLiveInstagramMetrics(postFormData.instagram_url, postFormData);

      if (res.success && res.metrics) {
        setPostFormData(prev => ({
          ...prev,
          likes_count: res.metrics.likes_count,
          comments_count: res.metrics.comments_count,
          shares_count: res.metrics.shares_count,
          views_count: res.metrics.views_count,
          engagement_rate: res.metrics.engagement_rate,
          last_synced_at: res.metrics.last_synced_at
        }));
        showAlert('Metrics Synchronized', `Pulled ${res.metrics.likes_count} likes from Meta API.`, 'success');
      } else {
        showAlert('Instagram Live Sync', res.error || 'Direct browser sync is restricted by Instagram. Please enter the counts manually below.', 'info');
      }
    } catch (err) {
      showAlert('Error', err.message, 'error');
    } finally {
      setIsSyncingModalIg(false);
    }
  };

  // --- DELETE POST HANDLER ---
  const handleDeletePost = async (e, id) => {
    e.stopPropagation();
    const confirmed = await showConfirm('Delete Post', 'Are you sure you want to remove this post from the calendar?', 'Delete', true);
    if (confirmed) {
      try {
        await deleteContentPost(id);
        setContent(content.filter(c => c.id !== id));
        setSelectedPosts(selectedPosts.filter(p => p !== id));
        if (isPostModalOpen) setIsPostModalOpen(false);
        showAlert('Deleted', 'Post removed from schedule.', 'success');
      } catch (error) {
        console.error("Error deleting post:", error);
        showAlert('Delete Failed', `Failed to delete: ${error.message}`, 'error');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPosts.length === 0) return;
    const confirmed = await showConfirm('Delete Selected Posts', `Permanently delete ${selectedPosts.length} selected assets?`, 'Delete', true);
    if (confirmed) {
      try {
        for (const id of selectedPosts) {
          await deleteContentPost(id);
        }
        setContent(content.filter(c => !selectedPosts.includes(c.id)));
        setSelectedPosts([]);
        showAlert('Deleted', 'Selected posts deleted successfully.', 'success');
      } catch (error) {
        showAlert('Delete Failed', error.message, 'error');
      }
    }
  };

  const toggleSelectPost = (e, id) => {
    e.stopPropagation();
    if (selectedPosts.includes(id)) {
      setSelectedPosts(selectedPosts.filter(p => p !== id));
    } else {
      setSelectedPosts([...selectedPosts, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedPosts.length === filteredContent.length && filteredContent.length > 0) {
      setSelectedPosts([]);
    } else {
      setSelectedPosts(filteredContent.map(c => c.id));
    }
  };

  // --- EXCEL PARSING LOGIC (Preserved 100%) ---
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

  const handleSyncMoments = async () => {
    try {
      setIsSyncingMoments(true);
      await syncYearlyMoments();
      await fetchMarketingData();
      showAlert('Moments Synced', 'Successfully updated cultural calendar!', 'success');
    } catch (error) {
      showAlert('Sync Failed', 'Failed to sync moments.', 'error');
    } finally {
      setIsSyncingMoments(false);
    }
  };

  const getDaysAway = (dateString) => {
    if (!dateString) return 'N/A';
    const target = new Date(dateString);
    const now = new Date();
    const diffTime = target - now;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // --- CALENDAR GRID GENERATION (Month View) ---
  const calendarGrid = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];

    // 1. Previous month padding cells
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      cells.push({
        dayNumber: prevMonthDays - i,
        isCurrentMonth: false,
        dateStr: null
      });
    }

    // 2. Current month cells
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayPosts = filteredContent.filter(item => item.date === dateStr);

      cells.push({
        dayNumber: d,
        isCurrentMonth: true,
        dateStr,
        posts: dayPosts
      });
    }

    // 3. Next month padding cells (fill up to 35 or 42)
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let n = 1; n <= remaining; n++) {
      cells.push({
        dayNumber: n,
        isCurrentMonth: false,
        dateStr: null
      });
    }

    return cells;
  }, [currentMonth, filteredContent]);

  const monthLabel = currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-6 max-w-[1440px] mx-auto pb-16 font-sans animate-fadeIn">
      
      {/* ── 1. PAGE HEADER ROW ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#163E2B] tracking-tight">
              Marketing &amp; Email Studio
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFEBE7] text-[#FF6F59] border border-[#FF6F59]/30">
              Live pipeline
            </span>
          </div>
          <p className="text-xs text-[#5C584F] mt-1 font-normal">
            Editorial calendar, targeted Hostinger SMTP email campaigns, and expedition engagement attribution.
          </p>
        </div>

        {/* Top Actions (Clear Tier-1 Primary + Max 2 Tier-2 Secondary CTAs) */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input 
            type="file" 
            accept=".xlsx" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
          />

          {activeTab === 'campaigns' ? (
            <>
              <button
                type="button"
                onClick={fetchMarketingData}
                disabled={loading}
                className="icon-btn-secondary group disabled:opacity-50"
                title="Refresh traveler audience list"
                aria-label="Refresh audience"
              >
                <RefreshCw size={18} className={`transition-transform duration-300 ease-spring group-hover:rotate-90 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <a
                href="https://mail.hostinger.com"
                target="_blank"
                rel="noopener noreferrer"
                className="icon-btn-secondary group"
                title="Monitor campaign replies in Hostinger Webmail"
              >
                <ExternalLink size={18} className="transition-transform duration-200 ease-spring group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <span className="hidden md:inline">Hostinger Inbox</span>
              </a>

              <button
                type="button"
                onClick={() => setIsCampaignModalOpen(true)}
                className="icon-btn-primary group"
                title="Open Branded HTML/CSS Campaign Composer"
              >
                <Send size={18} className="transition-transform duration-200 ease-spring group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <span>Compose Campaign ({selectedAudienceTravelers.length})</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="icon-btn-secondary group disabled:opacity-50"
                title="Upload master XLSX content calendar"
                aria-label="Import XLSX"
              >
                <UploadCloud size={19} className="transition-transform duration-200 ease-spring group-hover:-translate-y-0.5" />
                <span className="hidden md:inline">Import XLSX</span>
              </button>

              {activeTab === 'moments' ? (
                <button
                  type="button"
                  onClick={handleSyncMoments}
                  disabled={isSyncingMoments}
                  className="icon-btn-secondary group disabled:opacity-50"
                  title="Sync yearly cultural moments"
                  aria-label="Sync cultural moments"
                >
                  <Calendar size={18} className={`transition-transform duration-200 ease-spring group-hover:scale-110 ${isSyncingMoments ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Sync Moments</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSyncAllInstagramPosts}
                  disabled={isSyncingAllIg || loading}
                  className="icon-btn-secondary group disabled:opacity-50"
                  title="Batch sync real metrics for all Instagram posts via Meta Graph API"
                  aria-label="Sync Meta live metrics"
                >
                  <InstagramIcon size={18} className={`transition-transform duration-300 ease-spring group-hover:rotate-12 group-hover:scale-110 ${isSyncingAllIg ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Sync Meta</span>
                </button>
              )}

              {/* Tier-1 Primary Create Post Button */}
              <button
                type="button"
                onClick={() => handleOpenCreateModal()}
                className="icon-btn-primary group"
                title="Create new content post"
                aria-label="New post"
              >
                <Plus size={19} strokeWidth={2.4} className="transition-transform duration-200 ease-spring group-hover:rotate-90" />
                <span>New post</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── 2. ACTIVE CAMPAIGNS ALERT ── */}
      {activeCampaigns.length > 0 && (
        <div className="p-4 bg-[#F5EFE4] border border-[#E2D9C8] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#163E2B] flex items-center justify-center shrink-0">
              <Sparkles size={17} />
            </div>
            <div>
              <span className="text-xs font-bold text-[#163E2B] block">Active season expedition pushes</span>
              <p className="text-[11px] text-[#5C584F]">Campaign engagement tracks directly against incoming customer inquiries.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeCampaigns.map(t => (
              <span key={t.id} className="text-[10px] font-semibold bg-[#FFFFFF] text-[#163E2B] border border-[#E2D9C8] px-2.5 py-0.5 rounded-full">
                {t.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. FOUR KPI CARDS (ANALYTICS & ENGAGEMENT DASHBOARD) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Assets */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
          <div className="flex items-center justify-between text-[#5C584F] text-[11px] font-medium mb-2">
            <span>Editorial pipeline</span>
            <Layers size={16} />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-[#163E2B] tracking-tight font-bold tabular-nums">
            {content.length} <span className="text-xs font-sans text-[#8C857B] font-normal">assets</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#5C584F] tabular-nums">
            <span className="text-[#163E2B] font-semibold">{publishedCount} published</span>
            <span>·</span>
            <span>{scheduledCount} scheduled</span>
          </div>
        </div>

        {/* Card 2: Tracked Likes */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
          <div className="flex items-center justify-between text-[#5C584F] text-[11px] font-medium mb-2">
            <span>Total likes</span>
            <div className="w-6 h-6 rounded-lg bg-[#FFEBE7] flex items-center justify-center">
              <ThumbsUp size={14} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-[#163E2B] tracking-tight font-bold tabular-nums">
            {totalLikes.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#8C857B] mt-2">
            Across active Instagram reels &amp; carousels
          </p>
        </div>

        {/* Card 3: Comments & Interactions */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
          <div className="flex items-center justify-between text-[#5C584F] text-[11px] font-medium mb-2">
            <span>Interactions</span>
            <MessageCircle size={16} />
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-[#163E2B] tracking-tight font-bold tabular-nums">
            {(totalComments + totalShares).toLocaleString('en-IN')}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#5C584F] tabular-nums">
            <span>{totalComments} comments</span>
            <span>·</span>
            <span>{totalShares} shares</span>
          </div>
        </div>

        {/* Card 4: Reachable Email Subscribers / Engagement */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs">
          <div className="flex items-center justify-between text-[#5C584F] text-[11px] font-medium mb-2">
            <span>{activeTab === 'campaigns' ? 'Reachable audience' : 'Engagement rate'}</span>
            {activeTab === 'campaigns' ? <Mail size={16} /> : <BarChart3 size={16} />}
          </div>
          <div className="text-2xl sm:text-3xl font-serif text-[#163E2B] tracking-tight font-bold tabular-nums">
            {activeTab === 'campaigns'
              ? customers.filter(c => Boolean(c.email && c.email.trim())).length
              : `${avgEngagementRate}%`}
          </div>
          <p className="text-[11px] text-[#8C857B] mt-2">
            {activeTab === 'campaigns'
              ? `of ${customers.length} CRM travelers ready for SMTP`
              : 'Weighted interaction ratio'}
          </p>
        </div>
      </div>

      {/* ── 4. SUB-TABS & VIEW SWITCHER ROW ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2D9C8] pb-3">
        
        {/* Left: Tab Switcher (Calendar vs Email Campaigns vs Social Moments) */}
        <div className="flex items-center gap-5 sm:gap-6 text-xs overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`font-bold pb-1.5 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'calendar'
                ? 'border-b-2 border-[#163E2B] text-[#163E2B]'
                : 'text-[#5C584F] hover:text-[#163E2B]'
            }`}
          >
            <Calendar size={15} />
            <span>Content Calendar</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'calendar' ? 'bg-[#163E2B] text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
            }`}>
              {content.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('campaigns')}
            className={`font-bold pb-1.5 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'campaigns'
                ? 'border-b-2 border-[#163E2B] text-[#163E2B]'
                : 'text-[#5C584F] hover:text-[#163E2B]'
            }`}
          >
            <Mail size={15} />
            <span>Email Campaigns</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'campaigns' ? 'bg-[#163E2B] text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
            }`}>
              {customers.filter(c => Boolean(c.email && c.email.trim())).length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('moments')}
            className={`font-bold pb-1.5 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'moments'
                ? 'border-b-2 border-[#163E2B] text-[#163E2B]'
                : 'text-[#5C584F] hover:text-[#163E2B]'
            }`}
          >
            <Sparkles size={15} />
            <span>Cultural &amp; Travel Moments</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'moments' ? 'bg-[#163E2B] text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#5C584F]'
            }`}>
              {moments.length}
            </span>
          </button>
        </div>

        {/* Right: Grid vs Table View Mode Controls (when in Calendar tab) */}
        {activeTab === 'calendar' && (
          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 bg-[#F5EFE4] rounded-xl border border-[#E2D9C8]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#FFFFFF] text-[#163E2B] shadow-2xs'
                    : 'text-[#5C584F] hover:text-[#163E2B]'
                }`}
                title="Visual Month Grid View"
              >
                <Grid size={14} />
                <span>Calendar</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#FFFFFF] text-[#163E2B] shadow-2xs'
                    : 'text-[#5C584F] hover:text-[#163E2B]'
                }`}
                title="Performance Analytics Table"
              >
                <List size={14} />
                <span>List / Analytics</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. MAIN TAB CONTENT ── */}
      {activeTab === 'calendar' ? (
        <div className="space-y-4">
          
          {/* Filter & Search Bar */}
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[180px] max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by hook, post ID, or expedition..."
                  className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] placeholder:text-[#8C857B] focus:border-[#163E2B] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded-lg hover:bg-[#F5EFE4] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Pillar Filter */}
              <select
                value={pillarFilter}
                onChange={e => setPillarFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] bg-[#FFFFFF] outline-none cursor-pointer focus:border-[#163E2B]"
              >
                <option value="ALL">All Pillars</option>
                <option value="Educational">Educational</option>
                <option value="Branding">Branding</option>
                <option value="High-Altitude Footage">High-Altitude</option>
                <option value="Social Proof">Social Proof</option>
                <option value="Urgency">Urgency</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] bg-[#FFFFFF] outline-none cursor-pointer focus:border-[#163E2B]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Published">Published / Posted</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Drafted">Drafted</option>
                <option value="Idea">Idea</option>
              </select>
            </div>

            {/* View-Specific Navigation / Controls */}
            {viewMode === 'grid' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] transition-colors cursor-pointer"
                  title="Previous Month"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="text-xs font-bold text-[#163E2B] min-w-[116px] text-center">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#E2D9C8] bg-[#FFFFFF] hover:bg-[#F5EFE4] transition-colors cursor-pointer"
                  title="Next Month"
                  aria-label="Next month"
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date())}
                  className="h-8 px-3 inline-flex items-center justify-center text-[11px] font-bold text-[#163E2B] bg-[#F5EFE4] hover:bg-[#E2D9C8]/60 border border-[#E2D9C8] rounded-lg transition-colors cursor-pointer"
                >
                  Today
                </button>
              </div>
            )}
          </div>

          {/* ── VIEW MODE 1: INTERACTIVE CALENDAR GRID (DESKTOP GRID + MOBILE AGENDA) ── */}
          {viewMode === 'grid' && (
            <div className="bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-2xs overflow-hidden">
              {/* Mobile Chronological Agenda (<768px) */}
              <div className="md:hidden divide-y divide-[#E2D9C8]">
                {(() => {
                  const monthCells = calendarGrid.filter(c => c.isCurrentMonth && c.posts && c.posts.length > 0);
                  if (monthCells.length === 0) {
                    return (
                      <div className="p-8 text-center flex flex-col items-center gap-3">
                        <p className="text-xs text-[#5C584F]">No editorial posts scheduled in {monthLabel}.</p>
                        <button
                          type="button"
                          onClick={() => handleOpenCreateModal()}
                          className="icon-btn-primary"
                        >
                          <Plus size={17} />
                          <span>Schedule Post</span>
                        </button>
                      </div>
                    );
                  }
                  return monthCells.map((cell) => {
                    const isToday = cell.dateStr === new Date().toISOString().split('T')[0];
                    return (
                      <div key={cell.dateStr} className="p-3.5 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-lg tabular-nums ${
                              isToday ? 'bg-[#163E2B] text-[#FDFBF7]' : 'bg-[#F5EFE4] text-[#163E2B]'
                            }`}>
                              {cell.dayNumber} {monthLabel.split(' ')[0]}
                            </span>
                            {isToday && <span className="text-[10px] font-semibold text-[#FF6F59]">Today</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenCreateModal(cell.dateStr)}
                            className="text-[11px] font-semibold text-[#163E2B] flex items-center gap-1 cursor-pointer"
                          >
                            <Plus size={13} /> Add
                          </button>
                        </div>

                        <div className="flex flex-col gap-2">
                          {cell.posts.map((post) => {
                            const pillarStyle = PILLAR_STYLES[post.content_pillar] || PILLAR_STYLES['Default'];
                            const hasIg = !!post.instagram_url;
                            const isPublished = post.status === 'Posted' || post.status === 'Published';

                            return (
                              <div
                                key={post.id || post.post_id}
                                onClick={() => handleOpenEditModal(post)}
                                className={`p-3 rounded-xl border cursor-pointer active:scale-[0.985] transition-transform ${pillarStyle.bg} ${pillarStyle.border}`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="text-[10px] font-mono font-bold text-[#163E2B]">{post.post_id}</span>
                                  <span className="text-[10px] font-medium text-[#5C584F]">{post.post_type} · {post.content_pillar}</span>
                                </div>
                                <p className="text-xs font-bold text-[#163E2B] leading-snug">{post.content_theme || post.product}</p>
                                <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#E2D9C8]/80 text-[10px]">
                                  <span className={`inline-flex items-center gap-1.5 font-semibold ${isPublished ? 'text-[#163E2B]' : 'text-[#FF6F59]'}`}>
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59] shrink-0" />
                                    <span>{post.status}</span>
                                  </span>
                                  {hasIg && (
                                    <span className="inline-flex items-center gap-1 font-semibold text-[#163E2B] tabular-nums">
                                      <InstagramIcon size={11} />
                                      <span>{post.likes_count || 0} likes</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Desktop/Tablet 7-Col Month Grid (768px+) */}
              <div className="hidden md:block">
                {/* Day of Week Headers */}
                <div className="grid grid-cols-7 border-b border-[#E2D9C8] bg-[#FDFBF7] text-[11px] font-semibold text-[#5C584F] text-center py-2.5">
                  <div>Mon</div>
                  <div>Tue</div>
                  <div>Wed</div>
                  <div>Thu</div>
                  <div>Fri</div>
                  <div>Sat</div>
                  <div>Sun</div>
                </div>

                {/* Month Days Grid */}
                <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#E2D9C8]">
                  {calendarGrid.map((cell, idx) => {
                    const isToday = cell.dateStr === new Date().toISOString().split('T')[0];
                    
                    return (
                      <div 
                        key={idx}
                        onClick={() => cell.isCurrentMonth && handleOpenCreateModal(cell.dateStr)}
                        className={`min-h-[125px] p-2 flex flex-col justify-between transition-colors relative group ${
                          cell.isCurrentMonth 
                             ? 'bg-[#FFFFFF] hover:bg-[#FDFBF7] cursor-pointer' 
                             : 'bg-[#F5EFE4]/60 text-[#8C857B]'
                        }`}
                      >
                        {/* Date Header */}
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center tabular-nums ${
                            isToday 
                              ? 'bg-[#163E2B] text-[#FDFBF7]' 
                              : cell.isCurrentMonth ? 'text-[#163E2B]' : 'text-[#8C857B]'
                          }`}>
                            {cell.dayNumber}
                          </span>

                          {cell.isCurrentMonth && (
                            <span className="opacity-0 group-hover:opacity-100 text-[10px] text-[#163E2B] font-semibold transition-opacity">
                              + Add
                            </span>
                          )}
                        </div>

                        {/* Scheduled Posts in Cell */}
                        <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[110px]">
                          {cell.posts && cell.posts.map(post => {
                            const pillarStyle = PILLAR_STYLES[post.content_pillar] || PILLAR_STYLES['Default'];
                            const hasIg = !!post.instagram_url;
                            const isPublished = post.status === 'Posted' || post.status === 'Published';

                            return (
                              <div
                                key={post.id || post.post_id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(post);
                                }}
                                className={`p-1.5 rounded-lg border text-left transition-all hover:shadow-xs cursor-pointer ${pillarStyle.bg} ${pillarStyle.border}`}
                              >
                                <div className="flex items-center justify-between gap-1 mb-0.5">
                                  <span className="text-[9px] font-mono font-bold text-[#163E2B]">
                                    {post.post_id}
                                  </span>
                                  <span className="text-[9px] font-medium text-[#5C584F]">
                                    {post.post_type}
                                  </span>
                                </div>

                                <p className="text-[11px] font-semibold text-[#163E2B] line-clamp-1 leading-tight">
                                  {post.content_theme || post.product}
                                </p>

                                {/* Instagram Live Indicator */}
                                <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#E2D9C8] text-[9px]">
                                  <span className={`inline-flex items-center gap-1 font-semibold ${isPublished ? 'text-[#163E2B]' : 'text-[#FF6F59]'}`}>
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6F59] shrink-0" />
                                    <span>{post.status}</span>
                                  </span>
                                  {hasIg && (
                                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#163E2B] tabular-nums">
                                      <InstagramIcon size={10} />
                                      <span>{post.likes_count || 0}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── VIEW MODE 2: PERFORMANCE TABLE VIEW ── */}
          {viewMode === 'table' && (
            <div className="bg-[#FFFDF9] border border-[#E6DFD1] rounded-2xl shadow-2xs overflow-hidden">
              {loading ? (
                <div className="p-16 text-center text-[#6B8074] text-xs font-medium flex flex-col items-center gap-3">
                  <div className="w-8 h-8 rounded-full border-2 border-[#163E2B]/20 border-t-[#163E2B] animate-spin" />
                  <span>Connecting to content database...</span>
                </div>
              ) : filteredContent.length === 0 ? (
                <div className="p-16 text-center text-[#6B8074] text-xs">
                  No matching posts found. Click <strong>New Post</strong> or adjust filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E6DFD1] text-[11px] font-semibold text-[#6B8074] bg-[#FDFBF7]">
                        <th className="w-10 text-center pl-4 py-3">
                          <input 
                            type="checkbox" 
                            checked={filteredContent.length > 0 && selectedPosts.length === filteredContent.length}
                            onChange={toggleSelectAll}
                            className="rounded border-[#D4CBB8] text-[#163E2B] focus:ring-[#163E2B] cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-4">Post / Date</th>
                        <th className="py-3 px-4">Expedition &amp; Pillar</th>
                        <th className="py-3 px-4">Creative hook</th>
                        <th className="py-3 px-4">Instagram engagement</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD1]">
                      {filteredContent.map(item => {
                        const hasIg = !!item.instagram_url;
                        const isSyncing = syncingPostId === (item.id || item.post_id);

                        return (
                          <tr 
                            key={item.id || item.post_id} 
                            onClick={() => handleOpenEditModal(item)}
                            className="hover:bg-[#FDFBF7] transition-colors cursor-pointer group"
                          >
                            <td className="w-10 text-center pl-4 py-3.5" onClick={e => e.stopPropagation()}>
                              <input 
                                type="checkbox" 
                                checked={selectedPosts.includes(item.id)}
                                onChange={(e) => toggleSelectPost(e, item.id)}
                                className="rounded border-[#D4CBB8] text-[#163E2B] focus:ring-[#163E2B] cursor-pointer"
                              />
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-bold text-[#163E2B] block text-xs group-hover:text-[#163E2B] transition-colors">
                                {item.post_id}
                              </span>
                              <span className="text-[11px] text-[#6B8074]">
                                {item.date ? new Date(item.date).toLocaleDateString('en-IN') : 'Unscheduled'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-[#163E2B] text-xs block mb-0.5">
                                {item.product || 'General'}
                              </span>
                              <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E8F0EC] text-[#163E2B]">
                                {item.content_pillar}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 max-w-xs">
                              <span className="text-[10px] font-semibold text-[#6B8074] block">
                                {item.post_type}
                              </span>
                              <span className="text-xs text-[#2F4C3D] line-clamp-1 font-medium">
                                {item.content_theme || 'No theme specified'}
                              </span>
                            </td>

                            {/* Instagram Metrics Column */}
                            <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                              {hasIg ? (
                                <div className="flex items-center gap-3">
                                  <a 
                                    href={item.instagram_url} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg bg-[#FFEBE7] text-[#FF6F59] hover:bg-[#FFEBE7] transition-colors"
                                    title="Open Instagram Post"
                                  >
                                    <InstagramIcon size={13} />
                                  </a>

                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="inline-flex items-center gap-1 font-bold text-[#163E2B]">
                                      <ThumbsUp size={11} className="text-[#FF6F59]" />
                                      {item.likes_count || 0}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[#6B8074]">
                                      <MessageCircle size={11} />
                                      {item.comments_count || 0}
                                    </span>
                                    {item.engagement_rate > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFEBE7] text-[#163E2B]">
                                        {item.engagement_rate}%
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleSyncSinglePost(item)}
                                    disabled={isSyncing}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-[#F5EFE4] transition-colors cursor-pointer"
                                    title="Sync live metrics now"
                                    aria-label="Sync live metrics"
                                  >
                                    <RefreshCw size={13} className={isSyncing ? "animate-spin" : ""} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(item)}
                                  className="text-[11px] font-bold text-[#163E2B] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Plus size={12} className="shrink-0" />
                                  <span>Link Instagram</span>
                                </button>
                              )}
                            </td>

                            {/* Status Selector */}
                            <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                              <select
                                className={`text-[11px] font-bold rounded-full px-3 py-1 border transition-all cursor-pointer outline-none ${
                                  item.status === 'Posted' || item.status === 'Published'
                                    ? 'bg-[#E8F0EC] text-[#163E2B] border-[#163E2B]/20'
                                    : item.status === 'Scheduled'
                                    ? 'bg-[#FFEBE7] text-[#FF6F59] border-[#FF6F59]/35'
                                    : 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
                                }`}
                                value={item.status}
                                onChange={async (e) => {
                                  const newStatus = e.target.value;
                                  try {
                                    await updateContentStatus(item.id, newStatus);
                                    setContent(content.map(c => c.id === item.id ? { ...c, status: newStatus } : c));
                                  } catch (err) {
                                    showAlert('Update Failed', 'Failed to update status', 'error');
                                  }
                                }}
                              >
                                <option value="Idea">Idea</option>
                                <option value="Drafted">Drafted</option>
                                <option value="Scheduled">Scheduled</option>
                                <option value="Published">Published</option>
                              </select>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditModal(item)}
                                  className="h-7 px-2.5 inline-flex items-center justify-center rounded-lg text-xs font-bold text-[#163E2B] hover:bg-[#F5EFE4] transition-colors cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeletePost(e, item.id)}
                                  className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-[#FFEBE7] transition-colors cursor-pointer"
                                  title="Delete Post"
                                  aria-label="Delete post"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Table Footer */}
              <div className="p-3.5 border-t border-[#E6DFD1] flex flex-wrap items-center justify-between text-xs text-[#6B8074]">
                <span>Showing {filteredContent.length} of {content.length} scheduled assets</span>
                {selectedPosts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-3 py-1 rounded-lg bg-[#FFEBE7] text-[#FF6F59] font-bold text-xs hover:bg-[#FFEBE7] transition-colors"
                  >
                    Delete {selectedPosts.length} selected
                  </button>
                )}
              </div>
            </div>
          )}

        </div>
      ) : activeTab === 'moments' ? (
        /* ── VIEW 3: CULTURAL & TRAVEL MOMENTS (Preserved 100%) ── */
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2 h-2 rounded-full bg-[#FF6F59]" />
              <h3 className="text-base font-serif text-[#163E2B]">National &amp; Cultural Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['Republic Day', 'Holi', 'Independence Day', 'Gandhi Jayanti', 'Dussehra', 'Diwali'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between hover:border-[#D4CBB8] transition-all">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-serif font-bold text-sm text-[#163E2B] mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-[#6B8074] font-normal">{m.date ? new Date(m.date).toLocaleDateString('en-IN') : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isPassed ? 'bg-[#F7F3EA] text-[#6B8074]' : 'bg-[#E8F0EC] text-[#163E2B]'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d away`}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#FDFBF7] border border-[#E6DFD1] text-xs text-[#2F4C3D] leading-relaxed italic mb-3">
                        <strong className="text-[#163E2B] font-semibold not-italic">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-medium text-[#163E2B] bg-[#E8F0EC] px-2.5 py-0.5 rounded-full w-fit">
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
              <span className="w-2 h-2 rounded-full bg-[#FF6F59]" />
              <h3 className="text-base font-serif text-[#163E2B]">Global Travel &amp; Mountain Observances</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {moments.filter(m => ['World Heritage Day', 'Earth Day', 'World Environment Day', 'International Yoga Day', 'World Tourism Day', 'International Mountain Day'].includes(m.moment)).map(m => {
                const daysAway = getDaysAway(m.date);
                const isPassed = daysAway < 0;

                return (
                  <div key={m.moment} className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#E6DFD1] shadow-2xs flex flex-col justify-between hover:border-[#D4CBB8] transition-all">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-serif font-bold text-sm text-[#163E2B] mb-0.5">{m.moment}</h4>
                          <span className="text-xs text-[#6B8074] font-normal">{m.date ? new Date(m.date).toLocaleDateString('en-IN') : ''}</span>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isPassed ? 'bg-[#F7F3EA] text-[#6B8074]' : 'bg-[#E8F0EC] text-[#163E2B]'}`}>
                            {isPassed ? 'Passed' : `${daysAway}d away`}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#FDFBF7] border border-[#E6DFD1] text-xs text-[#2F4C3D] leading-relaxed italic mb-3">
                        <strong className="text-[#163E2B] font-semibold not-italic">Creative Angle:</strong> {m.creative_angle}
                      </div>
                    </div>

                    {m.lead_product && (
                      <span className="text-[10px] font-medium text-[#163E2B] bg-[#E8F0EC] px-2.5 py-0.5 rounded-full w-fit">
                        {m.lead_product}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* ── VIEW 4: EMAIL CAMPAIGNS & AUDIENCE STUDIO ── */
        <div className="space-y-4">
          {/* Segmentation, Search & Launch Bar */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E2D9C8] rounded-2xl shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'ALL', label: 'All Travelers', count: customers.length },
                { key: 'Enquiry', label: 'Leads / Enquiries', count: customers.filter(c => !['confirmed', 'past traveler', 'completed'].includes(String(c.status || '').toLowerCase())).length },
                { key: 'Confirmed', label: 'Confirmed', count: customers.filter(c => String(c.status || '').toLowerCase() === 'confirmed').length },
                { key: 'Past Traveler', label: 'Past Travelers', count: customers.filter(c => ['past traveler', 'completed'].includes(String(c.status || '').toLowerCase())).length }
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setCampaignSegment(seg.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    campaignSegment === seg.key
                      ? 'bg-[#163E2B] text-[#FDFBF7] shadow-xs'
                      : 'bg-[#F5EFE4] text-[#5C584F] hover:text-[#163E2B]'
                  }`}
                >
                  <span>{seg.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    campaignSegment === seg.key ? 'bg-[#FFFFFF]/20 text-[#FDFBF7]' : 'bg-[#FFFFFF] text-[#5C584F]'
                  }`}>
                    {seg.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={campaignSearch}
                  onChange={e => setCampaignSearch(e.target.value)}
                  placeholder="Search audience, email, route..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-[#E2D9C8] bg-[#FDFBF7] text-xs text-[#163E2B] placeholder:text-[#8C857B] outline-none focus:border-[#163E2B] w-full sm:w-56"
                />
              </div>

              <button
                type="button"
                onClick={toggleSelectAllEmailable}
                className="px-3 py-2 rounded-xl bg-[#F5EFE4] hover:bg-[#E2D9C8]/50 border border-[#E2D9C8] text-xs font-semibold text-[#163E2B] transition-colors cursor-pointer"
              >
                {emailableAudience.length > 0 && emailableAudience.every(c => selectedAudienceIds.includes(c.id))
                  ? 'Deselect visible'
                  : `Select all (${emailableAudience.length})`}
              </button>

              {selectedAudienceIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedAudienceIds([])}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-[#FF6F59] bg-[#FFEBE7] border border-[#FF6F59]/30 cursor-pointer"
                >
                  Clear ({selectedAudienceIds.length})
                </button>
              )}
            </div>
          </div>

          {/* Hostinger Reply Monitoring & Dispatch Status Banner */}
          <div className="p-4 rounded-2xl bg-[#F5EFE4] border border-[#E2D9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFFFFF] border border-[#E2D9C8] flex items-center justify-center shrink-0">
                <Mail size={17} />
              </div>
              <div>
                <h3 className="text-sm font-serif font-bold text-[#163E2B]">
                  Hostinger SMTP Custom HTML Campaign Engine
                </h3>
                <p className="text-xs text-[#5C584F] mt-0.5">
                  {selectedAudienceIds.length > 0
                    ? `${selectedAudienceIds.length} traveler${selectedAudienceIds.length === 1 ? '' : 's'} manually targeted for this campaign batch.`
                    : `No individual rows checked — launching the studio targets all ${emailableAudience.length} emailable travelers in the active filter.`}
                  {' '}Customer replies deliver directly to your Hostinger SMTP inbox.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCampaignModalOpen(true)}
              className="icon-btn-primary shrink-0 group"
            >
              <Send size={17} className="transition-transform duration-200 ease-spring group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span>Open Studio ({selectedAudienceTravelers.length})</span>
            </button>
          </div>

          {/* Clean Audience Directory (Mobile Cards + Desktop Table) */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2D9C8] shadow-2xs overflow-hidden">
            {/* Mobile Selectable Audience Cards (<640px) */}
            <div className="sm:hidden divide-y divide-[#E2D9C8]/70">
              {filteredCampaignAudience.length > 0 ? (
                filteredCampaignAudience.map((c) => {
                  const hasEmail = Boolean(c.email && c.email.trim());
                  const isSelected = selectedAudienceIds.includes(c.id);
                  const tripName = tripsList.find(t => t.id === c.interested_trip_id)?.name || 'General enquiry';
                  const statusLower = String(c.status || 'Enquiry').toLowerCase();
                  const isConfirmed = statusLower === 'confirmed';

                  return (
                    <div
                      key={c.id}
                      onClick={() => hasEmail && toggleAudienceSelect(c.id)}
                      className={`p-3.5 flex items-start gap-3 transition-colors ${hasEmail ? 'cursor-pointer active:bg-[#F5EFE4]/70' : 'opacity-60'} ${isSelected ? 'bg-[#F5EFE4]/70' : ''}`}
                    >
                      <div className="pt-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          disabled={!hasEmail}
                          checked={isSelected}
                          onChange={() => toggleAudienceSelect(c.id)}
                          aria-label={`Select ${c.name}`}
                          className="w-5 h-5 accent-[#163E2B] rounded cursor-pointer disabled:cursor-not-allowed"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-xs text-[#163E2B] truncate">{c.name || 'Unnamed Traveler'}</span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                            isConfirmed
                              ? 'bg-[#FFEBE7] text-[#FF6F59] border-[#FF6F59]/30'
                              : 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isConfirmed ? 'bg-[#FF6F59]' : 'bg-[#8C857B]'}`} />
                            {c.status || 'Enquiry'}
                          </span>
                        </div>
                        <div className="mt-1 truncate">
                          {hasEmail ? (
                            <span className="font-mono text-[11px] text-[#5C584F]">{c.email}</span>
                          ) : (
                            <span className="text-[11px] italic text-[#8C857B]">No email on file</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#8C857B] mt-1 truncate">
                          {tripName}{c.travel_date ? ` · ${c.travel_date}` : ''}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-10 px-4 text-center text-xs text-[#8C857B]">
                  No travelers match the current campaign segment or search filter.
                </div>
              )}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2D9C8] bg-[#FDFBF7] text-[11px] font-semibold text-[#5C584F]">
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={emailableAudience.length > 0 && emailableAudience.every(c => selectedAudienceIds.includes(c.id))}
                        onChange={toggleSelectAllEmailable}
                        aria-label="Select all emailable travelers"
                        className="w-4 h-4 accent-[#163E2B] rounded cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3">Traveler</th>
                    <th className="py-3 px-3">Email address</th>
                    <th className="py-3 px-3 hidden md:table-cell">Last booked expedition</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2D9C8]/70">
                  {filteredCampaignAudience.length > 0 ? (
                    filteredCampaignAudience.map((c) => {
                      const hasEmail = Boolean(c.email && c.email.trim());
                      const isSelected = selectedAudienceIds.includes(c.id);
                      const tripName = tripsList.find(t => t.id === c.interested_trip_id)?.name || 'General enquiry';
                      const statusLower = String(c.status || 'Enquiry').toLowerCase();
                      const isConfirmed = statusLower === 'confirmed';

                      return (
                        <tr
                          key={c.id}
                          onClick={() => hasEmail && toggleAudienceSelect(c.id)}
                          className={`transition-colors ${hasEmail ? 'cursor-pointer hover:bg-[#FDFBF7]' : 'opacity-60'} ${isSelected ? 'bg-[#F5EFE4]/70' : ''}`}
                        >
                          <td className="py-3 pl-4 pr-2" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              disabled={!hasEmail}
                              checked={isSelected}
                              onChange={() => toggleAudienceSelect(c.id)}
                              aria-label={`Select ${c.name}`}
                              className="w-4 h-4 accent-[#163E2B] rounded cursor-pointer disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#163E2B]">{c.name || 'Unnamed Traveler'}</div>
                            {c.phone && <div className="text-[11px] text-[#8C857B] font-mono">{c.phone}</div>}
                          </td>
                          <td className="py-3 px-3">
                            {hasEmail ? (
                              <span className="font-mono text-[11px] text-[#5C584F]">{c.email}</span>
                            ) : (
                              <span className="text-[11px] italic text-[#8C857B]">No email on file</span>
                            )}
                          </td>
                          <td className="py-3 px-3 hidden md:table-cell text-[#5C584F]">
                            <div>{tripName}</div>
                            {c.travel_date && (
                              <div className="text-[10px] text-[#8C857B] font-mono">{c.travel_date}</div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              isConfirmed
                                ? 'bg-[#FFEBE7] text-[#FF6F59] border-[#FF6F59]/30'
                                : 'bg-[#F5EFE4] text-[#5C584F] border-[#E2D9C8]'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isConfirmed ? 'bg-[#FF6F59]' : 'bg-[#8C857B]'}`} />
                              {c.status || 'Enquiry'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-[#8C857B]">
                        No travelers match the current campaign segment or search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. INTERACTIVE POST CREATOR / EDITOR MODAL ── */}
      {isPostModalOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#163E2B]/40 backdrop-blur-xs animate-backdrop-fade">
          <div className="bg-[#FFFDF9] rounded-t-2xl sm:rounded-2xl max-w-xl w-full max-h-[92vh] sm:max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-[#E6DFD1] animate-modal-sheet sm:animate-modal-desktop">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#E6DFD1] flex items-center justify-between bg-[#FDFBF7]">
              <div>
                <h3 className="text-lg font-serif font-semibold text-[#163E2B]">
                  {editingPost ? `Edit post · ${postFormData.post_id}` : 'Create editorial post'}
                </h3>
                <p className="text-xs text-[#6B8074]">
                  Configure content strategy, creative brief, and live Instagram engagement tracking.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPostModalOpen(false)}
                className="icon-btn-row shrink-0"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSavePost} className="p-6 overflow-y-auto space-y-4 text-xs">
              
              {/* Row 1: Post ID & Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Post ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={postFormData.post_id}
                    onChange={e => setPostFormData({ ...postFormData, post_id: e.target.value })}
                    placeholder="OLX-045"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold font-mono text-[#163E2B] outline-none focus:border-[#163E2B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Scheduled date
                  </label>
                  <input
                    type="date"
                    value={postFormData.date}
                    onChange={e => setPostFormData({ ...postFormData, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold text-[#163E2B] outline-none focus:border-[#163E2B]"
                  />
                </div>
              </div>

              {/* Row 2: Linked Expedition & Content Pillar */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Linked expedition
                  </label>
                  <select
                    value={postFormData.product}
                    onChange={e => setPostFormData({ ...postFormData, product: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold text-[#163E2B] bg-[#FFFDF9] outline-none focus:border-[#163E2B] cursor-pointer"
                  >
                    <option value="All Products">All Products (General)</option>
                    {tripsList.map(t => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Content pillar
                  </label>
                  <select
                    value={postFormData.content_pillar}
                    onChange={e => setPostFormData({ ...postFormData, content_pillar: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold text-[#163E2B] bg-[#FFFDF9] outline-none focus:border-[#163E2B] cursor-pointer"
                  >
                    <option value="Educational">Educational / Prep</option>
                    <option value="Branding">Branding / Identity</option>
                    <option value="High-Altitude Footage">High-Altitude Footage</option>
                    <option value="Social Proof">Social Proof / Reviews</option>
                    <option value="Urgency">Departure Urgency</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Format & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Post type / format
                  </label>
                  <select
                    value={postFormData.post_type}
                    onChange={e => setPostFormData({ ...postFormData, post_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold text-[#163E2B] bg-[#FFFDF9] outline-none focus:border-[#163E2B] cursor-pointer"
                  >
                    <option value="Reel">Reel (9:16 Vertical)</option>
                    <option value="Carousel">Carousel (4:5 Gallery)</option>
                    <option value="Still">Still Photo (Single)</option>
                    <option value="Story">Instagram Story</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                    Editorial status
                  </label>
                  <select
                    value={postFormData.status}
                    onChange={e => setPostFormData({ ...postFormData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] font-semibold text-[#163E2B] bg-[#FFFDF9] outline-none focus:border-[#163E2B] cursor-pointer"
                  >
                    <option value="Idea">Idea</option>
                    <option value="Drafted">Drafted</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Published">Published / Posted</option>
                  </select>
                </div>
              </div>

              {/* Theme & Hook */}
              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                  Creative theme / hook
                </label>
                <input
                  type="text"
                  value={postFormData.content_theme}
                  onChange={e => setPostFormData({ ...postFormData, content_theme: e.target.value })}
                  placeholder="e.g. Kedarkantha Summit Ridge: What the first sunrise actually feels like"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] text-xs text-[#163E2B] outline-none focus:border-[#163E2B]"
                />
              </div>

              {/* Visual Ideation Brief */}
              <div>
                <label className="block text-[11px] font-semibold text-[#2F4C3D] mb-1">
                  Visual brief &amp; execution notes
                </label>
                <textarea
                  rows={2}
                  value={postFormData.visual_brief}
                  onChange={e => setPostFormData({ ...postFormData, visual_brief: e.target.value })}
                  placeholder="Cinematic drone push-in from base camp towards summit ridge. Natural audio cut with snow crunch..."
                  className="w-full px-3 py-2 rounded-xl border border-[#D4CBB8] text-xs text-[#163E2B] outline-none focus:border-[#163E2B]"
                />
              </div>

              {/* ── INSTAGRAM SOCIAL TRACKER SECTION ── */}
              <div className="p-4 rounded-xl bg-[#F7F3EA] border border-[#163E2B]/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#163E2B]">
                    <InstagramIcon size={14} className="text-[#FF6F59]" />
                    <span>Instagram Live Tracker</span>
                  </div>
                  {postFormData.last_synced_at && (
                    <span className="text-[10px] text-[#6B8074]">
                      Synced: {new Date(postFormData.last_synced_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>

                {/* Instagram URL Input + Live Sync Button */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={postFormData.instagram_url}
                    onChange={e => setPostFormData({ ...postFormData, instagram_url: e.target.value })}
                    placeholder="https://www.instagram.com/reel/C8xyz123..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#D4CBB8] text-xs bg-[#FFFDF9] outline-none focus:border-[#163E2B]"
                  />
                  <button
                    type="button"
                    onClick={handleModalSyncIg}
                    disabled={isSyncingModalIg || !postFormData.instagram_url}
                    className="px-3 py-1.5 rounded-lg bg-[#FFFDF9] border border-[#163E2B]/30 hover:bg-[#E8F0EC] text-[#163E2B] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw size={12} className={isSyncingModalIg ? "animate-spin" : ""} />
                    <span>{isSyncingModalIg ? "Polling..." : "Sync Live"}</span>
                  </button>
                </div>

                {/* Metrics Breakdown Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#6B8074] mb-0.5">Likes</label>
                    <input
                      type="number"
                      min="0"
                      value={postFormData.likes_count}
                      onChange={e => setPostFormData({ ...postFormData, likes_count: Number(e.target.value) || 0 })}
                      className="w-full px-2 py-1 rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] text-xs font-semibold tabular-nums text-[#163E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#6B8074] mb-0.5">Comments</label>
                    <input
                      type="number"
                      min="0"
                      value={postFormData.comments_count}
                      onChange={e => setPostFormData({ ...postFormData, comments_count: Number(e.target.value) || 0 })}
                      className="w-full px-2 py-1 rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] text-xs font-semibold tabular-nums text-[#163E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#6B8074] mb-0.5">Shares</label>
                    <input
                      type="number"
                      min="0"
                      value={postFormData.shares_count}
                      onChange={e => setPostFormData({ ...postFormData, shares_count: Number(e.target.value) || 0 })}
                      className="w-full px-2 py-1 rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] text-xs font-semibold tabular-nums text-[#163E2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#6B8074] mb-0.5">Views</label>
                    <input
                      type="number"
                      min="0"
                      value={postFormData.views_count}
                      onChange={e => setPostFormData({ ...postFormData, views_count: Number(e.target.value) || 0 })}
                      className="w-full px-2 py-1 rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] text-xs font-semibold tabular-nums text-[#163E2B]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-[#6B8074]">
                  <span>Calculated Engagement:</span>
                  <span className="font-extrabold text-[#163E2B]">
                    {calculateEngagementRate(postFormData.likes_count, postFormData.comments_count, postFormData.shares_count, postFormData.views_count)}%
                  </span>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-[#E6DFD1]">
                {editingPost ? (
                  <button
                    type="button"
                    onClick={(e) => handleDeletePost(e, editingPost.id)}
                    className="text-xs text-[#FF6F59] hover:text-[#FF6F59] font-bold"
                  >
                    Delete Post
                  </button>
                ) : <span />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPostModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#D4CBB8] text-xs font-semibold text-[#2F4C3D] hover:bg-[#FDFBF7] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingPost}
                    className="px-5 py-2 rounded-xl bg-[#163E2B] hover:bg-[#163E2B] text-[#FDFBF7] text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Check size={14} />
                    <span>{isSavingPost ? "Saving..." : (editingPost ? "Update Post" : "Create Post")}</span>
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>,
        document.body
      )}

      {/* ── 7. DEDICATED EMAIL CAMPAIGN COMPOSER STUDIO MODAL ── */}
      <CampaignComposerModal
        isOpen={isCampaignModalOpen}
        onClose={() => setIsCampaignModalOpen(false)}
        selectedTravelers={selectedAudienceTravelers}
        trips={tripsList}
      />

    </div>
  );
}
