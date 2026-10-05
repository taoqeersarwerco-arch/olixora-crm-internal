import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const supabaseUrl = 'https://zhtflsdzawpmgsyastqa.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpodGZsc2R6YXdwbWdzeWFzdHFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwNzA1MTMsImV4cCI6MjEwNTY0NjUxM30.qDsw_AnV0Ebra3bQlAETBaLMkqeAZacWnJ59bkAmIVM';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  const { data: trips } = await supabase.from('trips').select('*');
  const { data: bookings } = await supabase.from('bookings').select('*, customers(name, status), trips(name)');
  const { data: customers } = await supabase.from('customers').select('*');

  // Let's simulate the frontend logic exactly to see where it crashes.
  const formatSafeDate = (dateString) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    if (isNaN(d)) return 'Invalid Date';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  try {
    const aggregatedGear = bookings.reduce((acc, booking) => {
      if (booking && booking.gear_requirements && booking.gear_requirements.notes) {
        const tripName = booking.trips?.name || 'Unknown Trip';
        if (!acc[tripName]) acc[tripName] = [];
        acc[tripName].push({
          customer: booking.customers?.name || 'Unknown',
          notes: booking.gear_requirements.notes
        });
      }
      return acc;
    }, {});

    const filteredTrips = trips.filter(trip => {
      return (
        String(trip?.name || '').toLowerCase().includes("") ||
        String(trip?.product_category || '').toLowerCase().includes("")
      );
    });

    filteredTrips.map((trip, i) => {
      const isActiveCampaign = trip?.campaign_start_date && new Date(trip.campaign_end_date) >= new Date();
      const assignedCustomersList = customers.filter(c => c && c.interested_trip_id === trip?.id);
      const totalPax = assignedCustomersList.reduce((sum, c) => sum + (parseInt(c?.group_size) || 1), 0);
      const totalRevenue = assignedCustomersList.reduce((sum, c) => sum + (Number(c?.amount_paid) || 0), 0);
      
      const img = String(trip?.name || '').toLowerCase();
      const img2 = String(trip?.product_category || '').toLowerCase();
      
      formatSafeDate(trip?.campaign_start_date);
      formatSafeDate(trip?.campaign_end_date);
    });

    console.log("SUCCESS! No crash in simulation.");
  } catch (err) {
    console.error("CRASH IN SIMULATION:", err);
  }
}

checkData();
