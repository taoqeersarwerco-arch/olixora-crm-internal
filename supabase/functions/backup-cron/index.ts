import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"

serve(async (req) => {
  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Ensure backups bucket exists (you must create this manually in dashboard)
    const tables = ['customers', 'trips', 'trip_bookings', 'content_calendar', 'social_moments', 'team_members']
    
    const backupData = {}
    for (const table of tables) {
      const { data, error } = await supabaseClient.from(table).select('*')
      if (error) throw error
      backupData[table] = data
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const fileName = `backup-${timestamp}.json`
    
    const fileContent = JSON.stringify(backupData, null, 2)
    const file = new File([fileContent], fileName, { type: 'application/json' })

    const { data: uploadData, error: uploadError } = await supabaseClient
      .storage
      .from('backups')
      .upload(fileName, file)

    if (uploadError) throw uploadError

    return new Response(JSON.stringify({ message: "Backup created", file: fileName }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    })
  }
})
