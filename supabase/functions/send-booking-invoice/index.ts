import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import nodemailer from "npm:nodemailer@6.9.13";
import { buildCorsHeaders, jsonResponse, requireStaffAuth } from "../_shared/auth.ts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PDF_BASE64_BYTES = 8 * 1024 * 1024; // ~6 MB binary PDF

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed." }, 405, corsHeaders);
  }

  // Enforce authenticated active staff membership before sending any email
  const auth = await requireStaffAuth(req, ["super_admin", "sales_manager", "salesperson"], corsHeaders);
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const {
      to,
      cc = "info@olixoratravels.com",
      bcc,
      subject,
      htmlBody,
      plainText = "",
      invoicePdfBase64,
      invoicePdfName,
    } = await req.json();

    if (!to || !subject || !htmlBody) {
      return jsonResponse(
        { success: false, error: "Missing required fields: to, subject, or htmlBody." },
        400,
        corsHeaders
      );
    }

    if (typeof to !== "string" || !EMAIL_RE.test(to.trim())) {
      return jsonResponse({ success: false, error: "Invalid recipient email address." }, 400, corsHeaders);
    }

    if (invoicePdfBase64 && typeof invoicePdfBase64 === "string" && invoicePdfBase64.length > MAX_PDF_BASE64_BYTES) {
      return jsonResponse(
        { success: false, error: "Invoice attachment exceeds maximum allowed size (6 MB)." },
        413,
        corsHeaders
      );
    }

    const smtpHost = Deno.env.get("HOSTINGER_SMTP_HOST") || "smtp.hostinger.com";
    const smtpPort = Number(Deno.env.get("HOSTINGER_SMTP_PORT") || 465);
    const smtpUser = Deno.env.get("HOSTINGER_SMTP_USER") || "bookings@olixoratravels.com";
    const smtpPass = Deno.env.get("HOSTINGER_SMTP_PASSWORD") || "";

    if (!smtpPass) {
      return jsonResponse(
        { success: false, error: "HOSTINGER_SMTP_PASSWORD is not configured in Supabase Secrets." },
        500,
        corsHeaders
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      tls: {
        rejectUnauthorized: true,
      },
    });

    const bccList: string[] = [];
    if (smtpUser) bccList.push(smtpUser);
    if (bcc && typeof bcc === "string" && EMAIL_RE.test(bcc.trim()) && !bccList.includes(bcc.trim())) {
      bccList.push(bcc.trim());
    }

    const safeCc = cc && typeof cc === "string" && EMAIL_RE.test(cc.trim()) ? cc.trim() : undefined;

    const mailOptions: Record<string, unknown> = {
      from: `"Team Olixora" <${smtpUser}>`,
      to: to.trim(),
      cc: safeCc,
      bcc: bccList.length > 0 ? bccList.join(", ") : undefined,
      subject: String(subject).slice(0, 240),
      text: String(plainText || ""),
      html: String(htmlBody),
      replyTo: smtpUser,
    };

    if (invoicePdfBase64 && typeof invoicePdfBase64 === "string") {
      const safeName = String(invoicePdfName || "INV.pdf").replace(/[^a-zA-Z0-9._-]/g, "_");
      mailOptions.attachments = [
        {
          filename: safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`,
          content: invoicePdfBase64,
          encoding: "base64",
          contentType: "application/pdf",
        },
      ];
    }

    const info = await transporter.sendMail(mailOptions);

    return jsonResponse(
      {
        success: true,
        messageId: info.messageId,
        accepted: info.accepted,
      },
      200,
      corsHeaders
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to dispatch email via Hostinger SMTP.";
    console.error("Error in send-booking-invoice function:", message);
    return jsonResponse({ success: false, error: message }, 500, corsHeaders);
  }
});
