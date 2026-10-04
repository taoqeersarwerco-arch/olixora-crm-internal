-- Disable RLS for local testing / internal CRM usage
-- WARNING: If this CRM is public facing, you should configure RLS properly.
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE content_calendar DISABLE ROW LEVEL SECURITY;
