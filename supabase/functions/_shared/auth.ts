import { createClient } from "npm:@supabase/supabase-js@2";

export type AppRole = "super_admin" | "sales_manager" | "salesperson";

export interface StaffMember {
  id: string;
  auth_user_id: string | null;
  email: string;
  first_name: string | null;
  last_name: string | null;
  app_role: AppRole;
  display_title: string | null;
  is_active: boolean;
}

const DEFAULT_ORIGINS = [
  "https://olixora-crm-internal.vercel.app",
  "http://localhost:5173",
  "http://localhost:4173",
];

function parseFirstKey(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr) && typeof arr[0] === "string") return arr[0];
    } catch {
      // fall through
    }
  }
  return trimmed.split(",")[0].trim();
}

export function getSupabaseUrl(): string {
  return Deno.env.get("SUPABASE_URL") || "";
}

export function getPublishableKey(): string {
  return (
    parseFirstKey(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")) ||
    Deno.env.get("SUPABASE_ANON_KEY") ||
    ""
  );
}

export function getServiceKey(): string {
  return (
    parseFirstKey(Deno.env.get("SUPABASE_SECRET_KEYS")) ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    ""
  );
}

export function buildCorsHeaders(req: Request, methods = "POST, OPTIONS"): HeadersInit {
  const origin = req.headers.get("Origin") || "";
  const envOrigins = (Deno.env.get("ALLOWED_ORIGINS") || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedList = [...DEFAULT_ORIGINS, ...envOrigins];

  const isVercelPreview = /^https:\/\/olixora-crm-internal-[a-z0-9-]+\.vercel\.app$/i.test(origin);
  const allowOrigin =
    origin && (allowedList.includes(origin) || isVercelPreview)
      ? origin
      : DEFAULT_ORIGINS[0];

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": methods,
    "Vary": "Origin",
  };
}

export function jsonResponse(body: unknown, status: number, corsHeaders: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function createServiceClient() {
  const url = getSupabaseUrl();
  const serviceKey = getServiceKey();
  if (!url || !serviceKey) {
    throw new Error("Supabase server credentials are not configured.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Verifies the caller's Supabase Auth JWT and confirms they are an active
 * `team_members` row matching `allowedRoles`. Rejects anonymous/inactive callers.
 */
export async function requireStaffAuth(
  req: Request,
  allowedRoles: AppRole[],
  corsHeaders: HeadersInit
): Promise<{ ok: true; userId: string; email: string; member: StaffMember } | { ok: false; response: Response }> {
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!token) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Authentication required." }, 401, corsHeaders),
    };
  }

  const url = getSupabaseUrl();
  const pubKey = getPublishableKey();
  if (!url || !pubKey) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Server auth configuration missing." }, 500, corsHeaders),
    };
  }

  const userClient = createClient(url, pubKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser(token);
  if (userErr || !userData?.user) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Invalid or expired session." }, 401, corsHeaders),
    };
  }

  const user = userData.user;
  const email = (user.email || "").toLowerCase();
  const serviceClient = createServiceClient();

  const { data: byUid } = await serviceClient
    .from("team_members")
    .select("id, auth_user_id, email, first_name, last_name, app_role, display_title, is_active")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  let member = byUid as StaffMember | null;

  if (!member && email) {
    const { data: byEmail } = await serviceClient
      .from("team_members")
      .select("id, auth_user_id, email, first_name, last_name, app_role, display_title, is_active")
      .ilike("email", email)
      .maybeSingle();
    member = byEmail as StaffMember | null;
  }

  if (!member || member.is_active === false) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Not an active workspace member." }, 403, corsHeaders),
    };
  }

  if (!allowedRoles.includes(member.app_role)) {
    return {
      ok: false,
      response: jsonResponse({ success: false, error: "Insufficient role permissions." }, 403, corsHeaders),
    };
  }

  return { ok: true, userId: user.id, email, member };
}
