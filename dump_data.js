import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zhtflsdzawpmgsyastqa.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpodGZsc2R6YXdwbWdzeWFzdHFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwNzA1MTMsImV4cCI6MjEwNTY0NjUxM30.qDsw_AnV0Ebra3bQlAETBaLMkqeAZacWnJ59bkAmIVM';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkData() {
  const { data: trips, error: tripsError } = await supabase.from('trips').select('*');
  const { data: bookings, error: bookingsError } = await supabase.from('bookings').select('*, customers(name, status), trips(name)');
  const { data: customers, error: customersError } = await supabase.from('customers').select('*');

  console.log('--- TRIPS ---');
  console.log(JSON.stringify(trips, null, 2));
  console.log('--- BOOKINGS ---');
  console.log(JSON.stringify(bookings, null, 2));
  console.log('--- CUSTOMERS ---');
  console.log(JSON.stringify(customers, null, 2));
}

checkData();
