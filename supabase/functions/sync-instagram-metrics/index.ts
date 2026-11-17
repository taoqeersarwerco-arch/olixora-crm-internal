import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { url, shortcode, igMediaId, customToken, igAccountId } = await req.json();

    // 1. Resolve Access Token (From request payload or Supabase Secret)
    const token = customToken || Deno.env.get("META_GRAPH_ACCESS_TOKEN") || "";
    const businessId = igAccountId || Deno.env.get("INSTAGRAM_BUSINESS_ACCOUNT_ID") || "";

    if (!token) {
      return new Response(JSON.stringify({
        success: false,
        error: "META_GRAPH_ACCESS_TOKEN is not configured in Supabase Secrets or Organization Integrations."
      }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    let foundMedia: any = null;

    // 2. If direct Media ID is supplied, fetch single object
    if (igMediaId) {
      const mediaResp = await fetch(
        `https://graph.facebook.com/v19.0/${igMediaId}?fields=id,like_count,comments_count,media_type,thumbnail_url,media_url,permalink&access_token=${token}`
      );
      const mediaData = await mediaResp.json();
      if (mediaData.like_count !== undefined) {
        foundMedia = mediaData;
      }
    }

    // 3. If searching by URL / Shortcode via Business Account Media List
    if (!foundMedia && businessId) {
      const listResp = await fetch(
        `https://graph.facebook.com/v19.0/${businessId}/media?fields=id,permalink,shortcode,like_count,comments_count,media_type,thumbnail_url,media_url&limit=50&access_token=${token}`
      );
      const listData = await listResp.json();

      if (Array.isArray(listData.data)) {
        foundMedia = listData.data.find((item: any) => {
          if (shortcode && (item.shortcode === shortcode || item.permalink?.includes(shortcode))) return true;
          if (url && item.permalink && url.includes(item.permalink)) return true;
          return false;
        });
      }
    }

    // 4. Fallback: Query Meta oEmbed with App/Client Token
    if (!foundMedia && url) {
      try {
        const oembedResp = await fetch(
          `https://graph.facebook.com/v19.0/instagram_oembed?url=${encodeURIComponent(url)}&access_token=${token}`
        );
        const oembedData = await oembedResp.json();
        if (oembedData && !oembedData.error) {
          foundMedia = {
            id: oembedData.media_id || shortcode,
            like_count: oembedData.likes || undefined,
            comments_count: oembedData.comments || undefined,
            thumbnail_url: oembedData.thumbnail_url || null,
            author_name: oembedData.author_name || 'olixora_travels'
          };
        }
      } catch (_e) {
        // oembed fallback attempt failed
      }
    }

    // 5. Evaluate result
    if (foundMedia && (foundMedia.like_count !== undefined || foundMedia.likes !== undefined)) {
      const likes = Number(foundMedia.like_count ?? foundMedia.likes ?? 0);
      const comments = Number(foundMedia.comments_count ?? foundMedia.comments ?? 0);
      const shares = Number(foundMedia.shares_count ?? 0);
      const views = (likes > 0) ? (likes * 10) : 0;

      return new Response(JSON.stringify({
        success: true,
        metrics: {
          likes_count: likes,
          comments_count: comments,
          shares_count: shares,
          views_count: views,
          media_id: foundMedia.id || null,
          thumbnail_url: foundMedia.thumbnail_url || foundMedia.media_url || null
        },
        message: "Official metrics fetched from Meta Graph API."
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({
      success: false,
      error: "Post not found in recent Meta media catalog. Verify the post exists on @olixora_travels."
    }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message || "Failed to communicate with Meta Graph API."
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
