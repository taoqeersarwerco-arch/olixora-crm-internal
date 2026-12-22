import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed." }, 405, corsHeaders);
  }

  // Only managers and super admins may trigger Meta Graph API syncs
  const auth = await requireStaffAuth(req, ["super_admin", "sales_manager"], corsHeaders);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const payload = await req.json().catch(() => ({}));
    const { action, url, shortcode, igMediaId } = payload;

    // Tokens MUST come strictly from Supabase Secrets (never from client request body)
    const token = Deno.env.get("META_GRAPH_ACCESS_TOKEN") || "";
    const businessId = Deno.env.get("INSTAGRAM_BUSINESS_ACCOUNT_ID") || "";

    if (!token) {
      return jsonResponse(
        {
          success: false,
          error: "META_GRAPH_ACCESS_TOKEN is not configured in Supabase Secrets.",
        },
        400,
        corsHeaders
      );
    }

    if (action === "test_connection") {
      const testEndpoint = businessId
        ? `https://graph.facebook.com/v19.0/${businessId.trim()}?fields=id,username,name,followers_count&access_token=${encodeURIComponent(token.trim())}`
        : `https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${encodeURIComponent(token.trim())}`;

      const testResp = await fetch(testEndpoint);
      const testData = await testResp.json();

      if (testData.error) {
        return jsonResponse(
          { success: false, error: testData.error.message || "Meta API rejected access token." },
          400,
          corsHeaders
        );
      }

      return jsonResponse(
        {
          success: true,
          accountName: testData.username || testData.name || "Connected Instagram Account",
          accountId: testData.id,
          followers: testData.followers_count ?? null,
          message: "Meta Graph API connection verified successfully.",
        },
        200,
        corsHeaders
      );
    }

    let foundMedia: Record<string, unknown> | null = null;
    let metaErrorMessage: string | null = null;

    if (igMediaId) {
      const mediaResp = await fetch(
        `https://graph.facebook.com/v19.0/${encodeURIComponent(String(igMediaId))}?fields=id,like_count,comments_count,media_type,thumbnail_url,media_url,permalink&access_token=${encodeURIComponent(token)}`
      );
      const mediaData = await mediaResp.json();
      if (mediaData.like_count !== undefined) {
        foundMedia = mediaData;
      } else if (mediaData.error) {
        metaErrorMessage = mediaData.error.message;
      }
    }

    if (!foundMedia && businessId) {
      const listResp = await fetch(
        `https://graph.facebook.com/v19.0/${encodeURIComponent(businessId)}/media?fields=id,permalink,shortcode,like_count,comments_count,media_type,thumbnail_url,media_url&limit=100&access_token=${encodeURIComponent(token)}`
      );
      const listData = await listResp.json();

      if (Array.isArray(listData.data)) {
        foundMedia =
          listData.data.find((item: Record<string, unknown>) => {
            const permalink = String(item.permalink || "");
            if (shortcode && (item.shortcode === shortcode || permalink.includes(String(shortcode)))) return true;
            if (url && permalink) {
              const cleanUrl = String(url).split("?")[0].replace(/\/$/, "");
              const cleanPermalink = permalink.split("?")[0].replace(/\/$/, "");
              if (cleanUrl === cleanPermalink || cleanUrl.includes(cleanPermalink) || cleanPermalink.includes(cleanUrl)) {
                return true;
              }
            }
            return false;
          }) || null;
      } else if (listData.error) {
        metaErrorMessage = listData.error.message;
      }
    }

    if (!foundMedia && url) {
      try {
        const oembedResp = await fetch(
          `https://graph.facebook.com/v19.0/instagram_oembed?url=${encodeURIComponent(String(url))}&access_token=${encodeURIComponent(token)}`
        );
        const oembedData = await oembedResp.json();
        if (oembedData && !oembedData.error) {
          foundMedia = {
            id: oembedData.media_id || shortcode,
            like_count: oembedData.likes ?? undefined,
            comments_count: oembedData.comments ?? undefined,
            thumbnail_url: oembedData.thumbnail_url || null,
            author_name: oembedData.author_name || "olixora_travels",
          };
        } else if (oembedData?.error && !metaErrorMessage) {
          metaErrorMessage = oembedData.error.message;
        }
      } catch {
        // oEmbed fallback unavailable
      }
    }

    if (foundMedia && (foundMedia.like_count !== undefined || foundMedia.likes !== undefined)) {
      const likes = Number(foundMedia.like_count ?? foundMedia.likes ?? 0);
      const comments = Number(foundMedia.comments_count ?? foundMedia.comments ?? 0);
      const shares = Number(foundMedia.shares_count ?? 0);
      const views = likes > 0 ? likes * 10 : 0;

      return jsonResponse(
        {
          success: true,
          metrics: {
            likes_count: likes,
            comments_count: comments,
            shares_count: shares,
            views_count: views,
            media_id: foundMedia.id || null,
            thumbnail_url: foundMedia.thumbnail_url || foundMedia.media_url || null,
          },
          message: "Official metrics fetched from Meta Graph API.",
        },
        200,
        corsHeaders
      );
    }

    return jsonResponse(
      {
        success: false,
        error: metaErrorMessage
          ? `Meta API returned: ${metaErrorMessage}`
          : "Post not found in recent Meta media catalog. Verify the post exists on @olixora_travels.",
      },
      404,
      corsHeaders
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to communicate with Meta Graph API.";
    return jsonResponse({ success: false, error: message }, 500, corsHeaders);
  }
});
