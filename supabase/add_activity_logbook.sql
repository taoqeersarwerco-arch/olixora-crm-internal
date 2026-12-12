-- Append-only immutable CRM Activity Logbook table (run in Supabase SQL Editor if you want cross-device cloud sync)
CREATE TABLE IF NOT EXISTS public.crm_activity_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  category TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  entity_name TEXT,
  invoice_number TEXT,
  recipient_email TEXT,
  actor_email TEXT,
  summary TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_activity_logs_created_at
  ON public.crm_activity_logs (created_at DESC);

ALTER TABLE public.crm_activity_logs ENABLE ROW LEVEL SECURITY;

-- Read-only & append-only policies (no UPDATE or DELETE allowed)
CREATE POLICY "Allow authenticated read on crm_activity_logs"
  ON public.crm_activity_logs
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated append on crm_activity_logs"
  ON public.crm_activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
