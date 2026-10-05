import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://zhtflsdzawpmgsyastqa.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpodGZsc2R6YXdwbWdzeWFzdHFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAwNzA1MTMsImV4cCI6MjEwNTY0NjUxM30.qDsw_AnV0Ebra3bQlAETBaLMkqeAZacWnJ59bkAmIVM';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  const { data: trips } = await supabase.from('trips').select('*').limit(1);
  console.log(trips);
}
checkSchema();
