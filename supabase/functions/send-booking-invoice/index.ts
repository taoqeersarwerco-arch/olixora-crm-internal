import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import nodemailer from "npm:nodemailer@6.9.13";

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
    const { 
      to, 
      cc = "info@olixoratravels.com",
      bcc,
      subject, 
      htmlBody, 
      plainText = "", 
      invoicePdfBase64, 
      invoicePdfName 
    } = await req.json();

    if (!to || !subject || !htmlBody) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: "Missing required fields: to, subject, or htmlBody." 
      }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Hostinger SMTP Configuration from Supabase Vault / Environment Variables
    const smtpHost = Deno.env.get("HOSTINGER_SMTP_HOST") || "smtp.hostinger.com";
    const smtpPort = Number(Deno.env.get("HOSTINGER_SMTP_PORT") || 465);
    const smtpUser = Deno.env.get("HOSTINGER_SMTP_USER") || "bookings@olixoratravels.com";
    const smtpPass = Deno.env.get("HOSTINGER_SMTP_PASSWORD") || "";

    if (!smtpPass) {
      console.warn("HOSTINGER_SMTP_PASSWORD secret is not set in Supabase.");
      return new Response(JSON.stringify({ 
        success: false, 
        error: "HOSTINGER_SMTP_PASSWORD is not configured in Supabase Secrets." 
      }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Create secure transporter connecting to Hostinger SMTP
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // SSL for port 465
      auth: {
        user: smtpUser,
        pass: smtpPass
      },
      tls: {
        rejectUnauthorized: true
      }
    });

    // Prepare BCC list: Always include smtpUser so Hostinger mailbox archives a copy of every dispatched invoice
    const bccList: string[] = [];
    if (smtpUser) bccList.push(smtpUser);
    if (bcc && !bccList.includes(bcc)) bccList.push(bcc);

    // Prepare message options
    const mailOptions: any = {
      from: `"Team Olixora" <${smtpUser}>`,
      to: to,
      cc: cc || undefined,
      bcc: bccList.length > 0 ? bccList.join(', ') : undefined,
      subject: subject,
      text: plainText,
      html: htmlBody,
      replyTo: smtpUser
    };

    // Attach PDF if base64 data was supplied
    if (invoicePdfBase64) {
      mailOptions.attachments = [
        {
          filename: invoicePdfName || "Olixora_Invoice.pdf",
          content: invoicePdfBase64,
          encoding: "base64",
          contentType: "application/pdf"
        }
      ];
    }

    // Send email via Hostinger
    const info = await transporter.sendMail(mailOptions);
    console.log("Email successfully sent via Hostinger SMTP:", info.messageId);

    return new Response(JSON.stringify({ 
      success: true, 
      messageId: info.messageId,
      accepted: info.accepted 
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (error: any) {
    console.error("Error in send-booking-invoice function:", error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message || "Failed to dispatch email via Hostinger SMTP." 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});

