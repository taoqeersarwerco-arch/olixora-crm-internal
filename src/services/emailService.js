/**
 * Olixora CRM - Email Dispatch Service
 * 
 * Handles automated dispatch of booking invoices and confirmation emails.
 * Connects via Supabase Edge Function to Hostinger SMTP (smtp.hostinger.com:465)
 * with graceful fallback to webmail/desktop mail client.
 */

import { supabase } from './supabase';
import { 
  generateBookingEmailHtml, 
  generateBookingEmailPlainText, 
  getPresetEmailSubject 
} from './emailTemplates';

/**
 * Dispatches an official booking confirmation email with invoice details.
 * 
 * @param {Object} params
 * @param {string} params.to - Recipient traveler email
 * @param {string} params.cc - CC email (default: info@olixoratravels.com)
 * @param {string} params.subject - Custom or auto-generated subject line
 * @param {Object} params.invoiceData - Complete invoice & trip details
 * @param {string} [params.customHtml] - Optional overridden HTML body
 * @param {string} [params.pdfBase64] - Optional base64-encoded PDF data
 * @param {string} [params.pdfFileName] - Optional attachment filename
 */
export async function sendBookingConfirmationEmail({
  to,
  cc = 'info@olixoratravels.com',
  subject = '',
  invoiceData,
  customHtml = null,
  pdfBase64 = null,
  pdfFileName = null
}) {
  if (!to || !to.includes('@')) {
    return {
      success: false,
      error: 'Invalid recipient email address.'
    };
  }

  const finalSubject = subject || getPresetEmailSubject(invoiceData?.tripName, invoiceData?.invoiceId);
  const htmlBody = customHtml || generateBookingEmailHtml(invoiceData);
  const plainText = generateBookingEmailPlainText(invoiceData);

  // 1. Try sending via Supabase Edge Function connected to Hostinger SMTP
  try {
    const { data, error } = await supabase.functions.invoke('send-booking-invoice', {
      body: {
        to: to.trim(),
        cc: cc ? cc.trim() : 'info@olixoratravels.com',
        subject: finalSubject,
        htmlBody: htmlBody,
        plainText: plainText,
        invoicePdfBase64: pdfBase64,
        invoicePdfName: pdfFileName || `Olixora_Invoice_${invoiceData?.invoiceId || 'INV'}.pdf`
      }
    });

    if (error) {
      throw error;
    }

    if (data && data.success) {
      return {
        success: true,
        method: 'hostinger-smtp',
        message: 'Confirmation email successfully dispatched via Hostinger SMTP!',
        data
      };
    } else if (data && data.error) {
      throw new Error(data.error);
    }
  } catch (err) {
    console.warn('Supabase Edge Function SMTP relay encountered an error or is pending deployment:', err.message);

    // Fallback: Generate pre-filled Mailto link so operator can send directly from Hostinger webmail or desktop client
    const mailtoUrl = createMailtoUrl({
      to: to.trim(),
      cc: cc ? cc.trim() : 'info@olixoratravels.com',
      subject: finalSubject,
      body: plainText
    });

    return {
      success: false,
      isPendingEdgeDeployment: true,
      error: err.message || 'Edge relay not deployed or SMTP credentials missing',
      fallbackMailtoUrl: mailtoUrl,
      plainText: plainText
    };
  }

  return {
    success: true,
    method: 'hostinger-smtp',
    message: 'Dispatched successfully.'
  };
}

/**
 * Creates a pre-filled mailto URL for immediate opening in the user's default email client.
 */
export function createMailtoUrl({ to, cc = 'info@olixoratravels.com', subject, body }) {
  const params = new URLSearchParams();
  if (cc) params.append('cc', cc);
  if (subject) params.append('subject', subject);
  if (body) params.append('body', body);

  return `mailto:${encodeURIComponent(to)}?${params.toString().replace(/\+/g, '%20')}`;
}

/**
 * Creates a WhatsApp web direct chat link with pre-filled confirmation text.
 */
export function createWhatsAppConfirmationUrl(phone, text) {
  if (!phone) return null;
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Helper to copy text to clipboard with modern navigator.clipboard and fallback.
 */
export async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      textArea.remove();
      return successful;
    }
  } catch (e) {
    console.error('Clipboard copy failed:', e);
    return false;
  }
}
