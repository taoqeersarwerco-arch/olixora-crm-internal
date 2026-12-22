import { supabase } from './supabase.js';

// --- AUTHENTICATION ---
export async function signUpUser(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }
    }
  });
  if (error) throw error;
  return data;
}

export async function signInUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  if (error) throw error;
  return data;
}

export async function updateUserPassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  });
  if (error) throw error;
  return data;
}

export async function updateUserProfile(firstName, lastName) {
  const { data, error } = await supabase.auth.updateUser({
    data: { full_name: `${firstName} ${lastName}`.trim() }
  });
  
  // Also try to update team_members table if they exist there
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData?.session?.user?.email) {
    await supabase.from('team_members')
      .update({ first_name: firstName, last_name: lastName })
      .eq('email', sessionData.session.user.email);
  }

  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  return true;
}

export async function getCurrentUser() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session?.user || null;
}

export async function uploadAvatar(file, userId) {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}_${Date.now()}.${fileExt}`;
  
  // 1. Upload the image to the 'avatars' bucket
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  // 2. Get the public URL for the uploaded image
  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(fileName);
    
  const publicURL = data.publicUrl;

  // 3. Update the user's auth metadata with the new avatar URL
  const { error: updateError } = await supabase.auth.updateUser({
    data: { avatar_url: publicURL }
  });

  if (updateError) throw updateError;

  return publicURL;
}

export async function uploadCompanyAsset(file, type) {
  const fileExt = file.name.split('.').pop();
  const fileName = `company_${type}_${Date.now()}.${fileExt}`;
  
  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('avatars')
    .getPublicUrl(fileName);
    
  return data.publicUrl;
}

export async function uploadInvoice(file, customerId) {
  // Ensure the filename is unique so it doesn't overwrite other customers' invoices
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const prefix = customerId ? `${customerId}_` : '';
  const fileName = `${prefix}${Date.now()}_${safeName}`;
  
  const { error: uploadError } = await supabase.storage
    .from('invoices')
    .upload(fileName, file, { upsert: true });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('invoices')
    .getPublicUrl(fileName);
    
  return data.publicUrl;
}

export async function deleteInvoiceByUrl(publicUrl) {
  if (!publicUrl) return;
  try {
    const parts = publicUrl.split('/');
    const fileName = parts[parts.length - 1];
    if (fileName) {
      const { error } = await supabase.storage.from('invoices').remove([fileName]);
      if (error) console.error("Error deleting old invoice:", error);
    }
  } catch (err) {
    console.error("Failed to delete invoice from storage:", err);
  }
}

// --- PAGINATION HELPER (STABLE RANGE QUERIES) ---

export async function fetchAllPaginated(buildPageQuery, { pageSize = 500, maxPages = 100 } = {}) {
  const rows = [];
  let page = 0;
  let isComplete = true;

  while (page < maxPages) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await buildPageQuery(from, to);
    if (error) throw error;

    const batch = Array.isArray(data) ? data : [];
    rows.push(...batch);

    if (batch.length < pageSize) {
      break;
    }
    page += 1;
  }

  if (page >= maxPages) {
    isComplete = false;
  }

  return { rows, isComplete, pagesFetched: page + 1 };
}

// --- CUSTOMERS ---

export async function getCustomersPaginated(options = {}) {
  return fetchAllPaginated(
    (from, to) =>
      supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(from, to),
    options
  );
}

export async function getCustomers() {
  const { rows } = await getCustomersPaginated();
  return rows;
}

export async function createCustomer(customerData) {
  const { data, error } = await supabase
    .from('customers')
    .insert([customerData])
    .select();
  if (error) throw error;
  return data[0];
}

export async function updateCustomer(id, customerData) {
  const { data, error } = await supabase
    .from('customers')
    .update(customerData)
    .eq('id', id)
    .select();
  if (error) throw error;
  return data[0];
}

export async function deleteCustomer(id) {
  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

// --- TRIPS ---

export async function getTripsPaginated(options = {}) {
  return fetchAllPaginated(
    (from, to) =>
      supabase
        .from('trips')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(from, to),
    options
  );
}

export async function getTrips() {
  const { rows } = await getTripsPaginated();
  return rows;
}

export async function createTrip(tripData) {
  const { data, error } = await supabase
    .from('trips')
    .insert([tripData])
    .select();
  if (error) throw error;
  return data[0];
}

export async function updateTrip(id, tripData) {
  const { data, error } = await supabase
    .from('trips')
    .update(tripData)
    .eq('id', id)
    .select();
  if (error) throw error;
  return data[0];
}

export async function deleteTrips(ids) {
  const { error } = await supabase
    .from('trips')
    .delete()
    .in('id', ids);
  if (error) throw error;
  return true;
}

// --- BOOKINGS (The Integration Engine) ---

export async function getBookingsWithDetails() {
  const { rows } = await fetchAllPaginated((from, to) =>
    supabase
      .from('bookings')
      .select(`
        *,
        customers (name, status),
        trips (name)
      `)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to)
  );
  return rows;
}

export async function createBooking(bookingData) {
  const { data, error } = await supabase
    .from('bookings')
    .insert([bookingData])
    .select();
  if (error) throw error;
  return data[0];
}

// --- MARKETING (Content Calendar) ---

export async function getContentCalendar() {
  const { rows } = await fetchAllPaginated((from, to) =>
    supabase
      .from('content_calendar')
      .select('*')
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  );
  return rows;
}

export async function upsertContentCalendar(rows) {
  const { error } = await supabase
    .from('content_calendar')
    .upsert(rows, { onConflict: 'post_id' });
  if (error) throw error;
  return true;
}

export async function getSocialMoments() {
  const { rows } = await fetchAllPaginated((from, to) =>
    supabase
      .from('social_moments')
      .select('*')
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to)
  );
  return rows;
}

export async function upsertSocialMoments(rows) {
  const { error } = await supabase
    .from('social_moments')
    .upsert(rows, { onConflict: 'moment' });
  if (error) throw error;
  return true;
}

export async function syncYearlyMoments() {
  const year = new Date().getFullYear();
  const momentsToSync = [
    { date: `${year}-01-26`, moment: 'Republic Day', creative_angle: 'Patriotism & Travel', lead_product: 'Domestic Tours' },
    { date: `${year}-03-03`, moment: 'Holi', creative_angle: 'Colors of India', lead_product: 'Cultural Immersions' },
    { date: `${year}-04-18`, moment: 'World Heritage Day', creative_angle: 'Ancient Wonders', lead_product: 'Heritage Tours' },
    { date: `${year}-04-22`, moment: 'Earth Day', creative_angle: 'Responsible Travel', lead_product: 'Eco-Tours' },
    { date: `${year}-06-05`, moment: 'World Environment Day', creative_angle: 'Protect Our Trails', lead_product: 'Sustainable Treks' },
    { date: `${year}-06-21`, moment: 'International Yoga Day', creative_angle: 'Find Your Zenith', lead_product: 'Wellness Retreats' },
    { date: `${year}-08-15`, moment: 'Independence Day', creative_angle: 'Freedom to Travel', lead_product: 'Long Weekend Getaways' },
    { date: `${year}-09-27`, moment: 'World Tourism Day', creative_angle: 'Celebrate Exploration', lead_product: 'All Packages' },
    { date: `${year}-10-02`, moment: 'Gandhi Jayanti', creative_angle: 'Peace & Exploration', lead_product: 'Heritage Tours' },
    { date: `${year}-10-18`, moment: 'Dussehra', creative_angle: 'Triumph & Celebration', lead_product: 'Festive Bookings' },
    { date: `${year}-11-08`, moment: 'Diwali', creative_angle: 'Festival of Lights', lead_product: 'Luxury Stays' },
    { date: `${year}-12-11`, moment: 'International Mountain Day', creative_angle: 'Conquer the Peaks', lead_product: 'High Altitude Treks' }
  ];
  return upsertSocialMoments(momentsToSync);
}

export async function createContentPost(postData) {
  const payload = {
    post_id: postData.post_id || `OLX-${Math.floor(Math.random() * 900) + 100}`,
    date: postData.date || new Date().toISOString().split('T')[0],
    product: postData.product || 'General',
    content_pillar: postData.content_pillar || 'Educational',
    post_type: postData.post_type || 'Reel',
    social_moment: postData.social_moment || '-',
    content_theme: postData.content_theme || '',
    visual_brief: postData.visual_brief || '',
    status: postData.status || 'Idea',
    instagram_url: postData.instagram_url || null,
    instagram_media_id: postData.instagram_media_id || null,
    likes_count: Number(postData.likes_count) || 0,
    comments_count: Number(postData.comments_count) || 0,
    shares_count: Number(postData.shares_count) || 0,
    views_count: Number(postData.views_count) || 0,
    engagement_rate: Number(postData.engagement_rate) || 0.00,
    last_synced_at: postData.last_synced_at || null
  };

  const { data, error } = await supabase
    .from('content_calendar')
    .insert([payload])
    .select();
  if (error) throw error;
  return data[0];
}

export async function updateContentPost(id, postData) {
  const payload = {};
  if (postData.post_id !== undefined) payload.post_id = postData.post_id;
  if (postData.date !== undefined) payload.date = postData.date;
  if (postData.product !== undefined) payload.product = postData.product;
  if (postData.content_pillar !== undefined) payload.content_pillar = postData.content_pillar;
  if (postData.post_type !== undefined) payload.post_type = postData.post_type;
  if (postData.social_moment !== undefined) payload.social_moment = postData.social_moment;
  if (postData.content_theme !== undefined) payload.content_theme = postData.content_theme;
  if (postData.visual_brief !== undefined) payload.visual_brief = postData.visual_brief;
  if (postData.status !== undefined) payload.status = postData.status;
  if (postData.instagram_url !== undefined) payload.instagram_url = postData.instagram_url;
  if (postData.instagram_media_id !== undefined) payload.instagram_media_id = postData.instagram_media_id;
  if (postData.likes_count !== undefined) payload.likes_count = Number(postData.likes_count) || 0;
  if (postData.comments_count !== undefined) payload.comments_count = Number(postData.comments_count) || 0;
  if (postData.shares_count !== undefined) payload.shares_count = Number(postData.shares_count) || 0;
  if (postData.views_count !== undefined) payload.views_count = Number(postData.views_count) || 0;
  if (postData.engagement_rate !== undefined) payload.engagement_rate = Number(postData.engagement_rate) || 0.00;
  if (postData.last_synced_at !== undefined) payload.last_synced_at = postData.last_synced_at;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id));
  const query = supabase.from('content_calendar').update(payload);
  const { data, error } = isUuid 
    ? await query.eq('id', id).select()
    : await query.eq('post_id', id).select();

  if (error) throw error;
  return data?.[0] || null;
}

export async function updateContentStatus(id, newStatus) {
  const { data, error } = await supabase
    .from('content_calendar')
    .update({ status: newStatus })
    .eq('id', id)
    .select();
  if (error) throw error;
  return data[0];
}

export async function deleteContentPost(id) {
  const { error } = await supabase
    .from('content_calendar')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

export async function getActiveCampaigns() {
  // Finds trips with active marketing campaigns
  const today = new Date().toISOString().split('T')[0];
  
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .lte('campaign_start_date', today)
    .gte('campaign_end_date', today);
    
  if (error) throw error;
  return data;
}

// --- EXPORT ---

export async function getWorkspaceExportDataWithMeta() {
  const results = await Promise.allSettled([
    getCustomersPaginated(),
    getTripsPaginated(),
    getBookingsWithDetails(),
    getContentCalendar()
  ]);

  const errors = [];
  const customersRes = results[0].status === 'fulfilled'
    ? results[0].value
    : (errors.push(`customers: ${results[0].reason?.message || 'load failed'}`), { rows: [], isComplete: false });
  const tripsRes = results[1].status === 'fulfilled'
    ? results[1].value
    : (errors.push(`trips: ${results[1].reason?.message || 'load failed'}`), { rows: [], isComplete: false });
  const bookings = results[2].status === 'fulfilled'
    ? results[2].value
    : (errors.push(`bookings: ${results[2].reason?.message || 'load failed'}`), []);
  const content = results[3].status === 'fulfilled'
    ? results[3].value
    : (errors.push(`content: ${results[3].reason?.message || 'load failed'}`), []);

  const isPartial = errors.length > 0 || !customersRes.isComplete || !tripsRes.isComplete;

  return {
    customers: customersRes.rows,
    trips: tripsRes.rows,
    bookings,
    content,
    isPartial,
    errors,
  };
}

export async function getWorkspaceExportData() {
  const [customers, trips, bookings, content] = await Promise.all([
    getCustomers(),
    getTrips(),
    getBookingsWithDetails(),
    getContentCalendar()
  ]);
  
  return { customers, trips, bookings, content };
}

// --- TEAM MEMBERS ---

export async function getTeamMembers() {
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function addTeamMember(memberData) {
  const { data, error } = await supabase
    .from('team_members')
    .insert([memberData])
    .select();
  if (error) throw error;
  return data[0];
}

export async function removeTeamMember(id) {
  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

export async function checkTeamMembership(email) {
  // Primary path: Phase 0 server-verified RPC keyed on auth.uid()
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_my_membership');
    if (!rpcError) {
      return rpcData || null;
    }
    // Fall back only when the RPC has not yet been deployed on this DB
    if (rpcError.code !== 'PGRST202' && rpcError.code !== '42883') {
      console.error('Error checking membership via RPC:', rpcError);
      return null;
    }
  } catch (err) {
    console.warn('get_my_membership RPC unavailable; falling back to team_members table lookup:', err);
  }

  // Compatibility fallback strictly from DB `team_members` row (NO hardcoded founder bypass)
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return null;

  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (error) {
    console.error('Error checking team membership:', error);
    return null;
  }
  if (!data || data.is_active === false) {
    return null;
  }
  return data;
}

// --- COMPANY SETTINGS ---

export async function getCompanySettings() {
  const { data, error } = await supabase
    .from('company_settings')
    .select('*')
    .eq('id', 1)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function updateCompanySettings(settingsData) {
  const { data, error } = await supabase
    .from('company_settings')
    .upsert([{ id: 1, ...settingsData }])
    .select();
    
  if (error) throw error;
  return data[0];
}

// --- INVOICES ---

export async function generateNextInvoiceNumber() {
  const { data, error } = await supabase.rpc('generate_next_invoice_number');
  if (error) throw error;
  return data;
}

export async function createInvoiceRecord(invoiceData) {
  const { data, error } = await supabase
    .from('invoices')
    .insert([invoiceData])
    .select();
  if (error) throw error;
  return data[0];
}
