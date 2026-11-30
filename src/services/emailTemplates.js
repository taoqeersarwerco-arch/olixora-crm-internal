/**
 * Olixora CRM - Executive Landing-Page Email Engine
 * 
 * Generates ultra-modern, high-prestige booking confirmation emails
 * structured as an executive Bento-grid landing page (inspired by Linear, Apple Pro, Arc'teryx).
 * 
 * CORE ARCHITECTURAL PRINCIPLES:
 * 1. 100% INLINED STYLES: Universal compatibility across Outlook, Gmail, Apple Mail, and Hostinger Webmail.
 * 2. TABLE-BASED BENTO GRID: Bulletproof tabular layout with fixed vertical alignment to eliminate layout drift.
 * 3. TOTAL GEAR CHECKLIST REMOVAL: Replaced with non-factual, legally-safe "Alpine Ethos & Mountain Advisory".
 * 4. BESPOKE INCLUSIONS CARD: Dynamic card for custom add-ons (crampons, private porter, luggage hold). Collapses to 0px if empty.
 * 5. BULLETPROOF ATTACHMENT CAPSULE: Table-based card with centered icon, metadata, and attachment pill (0 alignment flaws).
 * 6. BRAND PURITY: Official Canva logo + centered uppercase tagline: "Plan Less, Explore More".
 */

import { CANVA_LOGO_B64 } from '../assets/embedded_assets.js';

export const EXPERIENCE_PRESETS = {
  WINTER_TREK: {
    id: 'WINTER_TREK',
    label: '🏔️ Winter Summit Trek (Kedarkantha / Pangarchulla)',
    tag: 'WINTER SUMMIT EXPEDITION',
    accentColor: '#34D399',
    badgeBg: 'rgba(5, 78, 43, 0.45)',
    borderTone: 'rgba(52, 211, 153, 0.25)'
  },
  SKI: {
    id: 'SKI',
    label: '⛷️ Alpine Ski Program (Gulmarg)',
    tag: 'ALPINE SKI & FREERIDE',
    accentColor: '#60A5FA',
    badgeBg: 'rgba(30, 58, 138, 0.45)',
    borderTone: 'rgba(96, 165, 250, 0.25)'
  },
  PASS_CROSSING: {
    id: 'PASS_CROSSING',
    label: '🌄 Alpine Pass Crossing (Hampta / Kuari / Pin Bhaba)',
    tag: 'ALPINE PASS CROSSING',
    accentColor: '#F59E0B',
    badgeBg: 'rgba(120, 53, 15, 0.45)',
    borderTone: 'rgba(245, 158, 11, 0.25)'
  },
  SIGNATURE: {
    id: 'SIGNATURE',
    label: '🌲 Signature Himalayan Expedition',
    tag: 'SIGNATURE HIMALAYAN EXPEDITION',
    accentColor: '#34D399',
    badgeBg: 'rgba(5, 78, 43, 0.45)',
    borderTone: 'rgba(52, 211, 153, 0.25)'
  }
};

/**
 * Detects the appropriate preset key based on trip name or title.
 */
export function detectExperiencePreset(tripName = '') {
  const name = (tripName || '').toLowerCase();
  if (name.includes('ski') || name.includes('gulmarg') || name.includes('snowboard') || name.includes('alpine ski')) {
    return 'SKI';
  }
  if (name.includes('kedarkantha') || name.includes('pangarchulla') || name.includes('pangarchula') || name.includes('winter') || name.includes('summit') || name.includes('chadar')) {
    return 'WINTER_TREK';
  }
  if (name.includes('pass') || name.includes('hampta') || name.includes('kuari') || name.includes('pin bhaba') || name.includes('roopkund')) {
    return 'PASS_CROSSING';
  }
  return 'SIGNATURE';
}

/**
 * Formats a number in Indian Rupee format (e.g. 6,000)
 */
function formatINR(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('en-IN');
}

/**
 * Returns formatted default subject line.
 */
export function getPresetEmailSubject(tripName, invoiceId) {
  const cleanId = invoiceId || 'INV-PENDING';
  const cleanTrip = tripName || 'Kedarkantha Trek';
  return `Booking Confirmed: ${cleanTrip} | Invoice #${cleanId} - Team Olixora`;
}

/**
 * Generates the full landing-page Bento email HTML.
 * Supports both 'dark' (Obsidian Summit) and 'light' (Alabaster Atelier) themes.
 */
export function generateBookingEmailHtml({
  customerName = 'Traveler',
  invoiceId = 'INV-250417',
  tripName = '',
  duration = '5D|4N',
  bookingType = 'GENERAL',
  courseTier = 'None',
  pickupLocation = 'DEHRADUN / DEHRADUN',
  rendezvousDate = 'Day 01',
  pax = 1,
  totalAmount = 0,
  discount = 0,
  advancePaid = 0,
  remainingDue = 0,
  operationalNote = '',
  customInclusions = '',
  presetKey = null,
  invoicePdfUrl = '',
  customLogoUrl = null,
  theme = 'dark' // 'dark' | 'light'
}) {
  const resolvedTripName = tripName && tripName.trim() ? tripName.trim() : 'Kedarkantha Trek';
  const chosenKey = presetKey || detectExperiencePreset(resolvedTripName);
  const preset = EXPERIENCE_PRESETS[chosenKey] || EXPERIENCE_PRESETS.SIGNATURE;

  const isCustomized = bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH';
  const hasTier = courseTier && courseTier !== 'None';
  const logoSrc = customLogoUrl || CANVA_LOGO_B64;
  const cleanInclusions = (customInclusions || '').trim();

  // Tier color styling
  const tierColorsDark = {
    Bronze: { bg: '#2A1E0E', text: '#FCD34D', border: '#78350F' },
    Silver: { bg: '#1E293B', text: '#E2E8F0', border: '#475569' },
    Gold: { bg: '#2D2006', text: '#FBBF24', border: '#B45309' },
    Diamond: { bg: '#0B213F', text: '#93C5FD', border: '#1D4ED8' },
    Platinum: { bg: '#251338', text: '#E9D5FF', border: '#7E22CE' }
  };

  const tierColorsLight = {
    Bronze: { bg: '#FEF3C7', text: '#92400E', border: '#F59E0B' },
    Silver: { bg: '#F1F5F9', text: '#334155', border: '#94A3B8' },
    Gold: { bg: '#FEF3C7', text: '#B45309', border: '#F59E0B' },
    Diamond: { bg: '#EFF6FF', text: '#1D4ED8', border: '#60A5FA' },
    Platinum: { bg: '#FAF5FF', text: '#6B21A8', border: '#C084FC' }
  };

  const isDark = theme !== 'light';
  const FONT_STACK = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const MONO_STACK = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  // Theme palettes (colorless outer backdrop + 60-30-10 card system)
  const t = isDark ? {
    bodyBg: 'transparent',
    cardBg: '#0E1512',
    cardBorder: '#1E2D23',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    accentEmerald: '#34D399',
    accentEmeraldDark: '#1D3B2C',
    accentEmeraldDeep: '#062617',
    accentVolt: '#FF4A1C',
    taglineColor: '#94A3B8',
    heroSubtitle: '#CBD5E1',
    innerBoxBg: '#131D18',
    innerBoxBorder: '#1F3328',
    tableBorder: '#1A2821',
    tableLabel: '#94A3B8',
    tableValue: '#F8FAFC',
    dueCardBg: '#1D3B2C',
    dueCardText: '#FFFFFF',
    dueCardSub: '#D1FAE5',
    advisoryBg: '#0B130F',
    advisoryBorder: '#182B21',
    advisoryText: '#94A3B8',
    attachmentBg: '#131D18',
    attachmentBorder: '#1F3328',
    footerBg: '#0B120F',
    footerText: '#94A3B8',
    footerSubText: '#64748B',
    dividerColor: '#1A2821',
    tierStyle: tierColorsDark[courseTier] || { bg: '#131D18', text: '#34D399', border: '#1F3328' }
  } : {
    bodyBg: 'transparent',
    cardBg: '#FFFFFF',
    cardBorder: '#E2DDD3',
    textPrimary: '#1D3B2C',
    textSecondary: '#4E5D55',
    textMuted: '#7A857E',
    accentEmerald: '#1D3B2C',
    accentEmeraldDark: '#142B1F',
    accentEmeraldDeep: '#E6EFEA',
    accentVolt: '#FF4A1C',
    taglineColor: '#7A857E',
    heroSubtitle: '#4E5D55',
    innerBoxBg: '#FAF8F4',
    innerBoxBorder: '#E6E1D7',
    tableBorder: '#EAE5DC',
    tableLabel: '#5C6B63',
    tableValue: '#1D3B2C',
    dueCardBg: '#1D3B2C',
    dueCardText: '#FFFFFF',
    dueCardSub: '#D8E6DD',
    advisoryBg: '#FAF8F4',
    advisoryBorder: '#E6E1D7',
    advisoryText: '#4E5D55',
    attachmentBg: '#FAF8F4',
    attachmentBorder: '#E6E1D7',
    footerBg: '#FAF8F4',
    footerText: '#4E5D55',
    footerSubText: '#7A857E',
    dividerColor: '#EFECE5',
    tierStyle: tierColorsLight[courseTier] || { bg: '#E6EFEA', text: '#1D3B2C', border: '#A9C3B5' }
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>Booking Confirmed: ${resolvedTripName} (#${invoiceId})</title>
  <style type="text/css">
    * { box-sizing: border-box; }
    body, table, td, div, p, span, a {
      font-family: ${FONT_STACK} !important;
      -webkit-text-size-adjust: 100% !important;
      -ms-text-size-adjust: 100% !important;
    }
    a[x-apple-data-detectors], u + #body a, #MessageViewBody a {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
    @media only screen and (max-width: 600px) {
      .ox-outer-pad { padding: 8px 4px 14px 4px !important; }
      .ox-card { width: 100% !important; max-width: 100% !important; border-radius: 16px !important; }
      .ox-sec-pad { padding-left: 14px !important; padding-right: 14px !important; }
      .ox-box-pad { padding: 14px 12px !important; }
      .ox-h1 { font-size: 20px !important; line-height: 1.25 !important; }
      .ox-due-amt { font-size: 24px !important; }
      .ox-ledger { font-size: 12px !important; }
    }
  </style>
</head>
<body id="body" style="margin: 0; padding: 0; width: 100% !important; background-color: transparent; font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; -webkit-text-size-adjust: 100%;">
  
  <!-- OUTER WRAPPER TABLE (COLORLESS — BLENDS WITH ANY EMAIL CLIENT) -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: transparent; width: 100% !important; margin: 0; padding: 0; border-collapse: collapse;">
    <tr>
      <td align="center" class="ox-outer-pad" style="padding: 12px 8px 16px 8px; background-color: transparent; font-family: ${FONT_STACK};">
        
        <!-- STANDALONE VOUCHER CARD (MAX 580PX) -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="ox-card" style="max-width: 580px; width: 100%; margin: 0 auto; background-color: ${t.cardBg}; border: 1px solid ${t.cardBorder}; border-radius: 18px; overflow: hidden; box-shadow: 0 8px 28px rgba(${isDark ? '0,0,0,0.45' : '29,59,44,0.06'});">
          
          <!-- TOP HUNTER VELVET & VERMILION ACCENT BEAM -->
          <tr>
            <td style="height: 3px; background: linear-gradient(90deg, #1D3B2C 0%, #FF4A1C 55%, #1D3B2C 100%); line-height: 3px; font-size: 1px;">
              &nbsp;
            </td>
          </tr>

          <!-- 1. COMPACT SPLIT-ROW BRAND HEADER & INVOICE PILL -->
          <tr>
            <td class="ox-sec-pad" style="padding: 22px 24px 16px 24px; font-family: ${FONT_STACK};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="left" valign="middle" style="text-align: left; vertical-align: middle; font-family: ${FONT_STACK};">
                    <a href="https://olixoratravels.com" target="_blank" style="text-decoration: none; display: inline-block;">
                      <img src="${logoSrc}" alt="Olixora" style="height: 38px; max-height: 42px; width: auto; max-width: 160px; display: block; border: 0;" />
                    </a>
                    <div style="font-family: ${FONT_STACK}; font-size: 9.5px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: ${t.taglineColor}; margin-top: 5px; line-height: 1.3;">
                      Plan Less, Explore More
                    </div>
                  </td>
                  <td align="right" valign="middle" style="text-align: right; vertical-align: middle; font-family: ${FONT_STACK};">
                    <span style="display: inline-block; padding: 5px 10px; border-radius: 9999px; background-color: ${isDark ? 'rgba(52, 211, 153, 0.12)' : '#F7F4EE'}; border: 1px solid ${isDark ? 'rgba(52, 211, 153, 0.3)' : '#E2DDD3'}; font-family: ${MONO_STACK}; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; color: ${t.accentEmerald}; line-height: 1.3; white-space: nowrap;">
                      <span style="color: ${t.accentVolt};">●</span> #${invoiceId}
                    </span>
                  </td>
                </tr>
              </table>

              <!-- Hairline Divider -->
              <div style="height: 1px; background-color: ${t.dividerColor}; margin-top: 16px; width: 100%;"></div>
            </td>
          </tr>

          <!-- 2. HERO GREETING & CONFIRMATION -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 18px 24px; text-align: left; font-family: ${FONT_STACK};">
              <div style="font-family: ${FONT_STACK}; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.1px; color: ${t.accentVolt}; margin-bottom: 6px; line-height: 1.3;">
                Confirmed Expedition Voucher
              </div>

              <h1 class="ox-h1" style="font-family: ${FONT_STACK}; font-size: 23px; font-weight: 800; color: ${t.textPrimary}; margin: 0 0 8px 0; letter-spacing: -0.5px; line-height: 1.24; text-align: left;">
                Booking Confirmed, ${customerName}!
              </h1>
              
              <p style="font-family: ${FONT_STACK}; font-size: 13.5px; line-height: 1.58; color: ${t.heroSubtitle}; margin: 0; text-align: left;">
                We are thrilled to welcome you to the mountains. Your slot for <strong style="font-family: ${FONT_STACK}; color: ${t.textPrimary}; font-weight: 700;">${resolvedTripName}</strong> is officially registered with Team Olixora. Below is your expedition pass, financial ledger, and operational schedule.
              </p>
            </td>
          </tr>

          <!-- 3. EXPEDITION SUMMARY CARD (BENTO BLOCK) -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; background-color: ${t.innerBoxBg}; border: 1px solid ${t.innerBoxBorder}; border-radius: 14px; overflow: hidden;">
                <tr>
                  <td class="ox-box-pad" style="padding: 18px 20px; text-align: left; font-family: ${FONT_STACK};">
                    
                    <!-- Badges Row -->
                    <div style="margin-bottom: 12px; line-height: 1.5;">
                      ${isCustomized ? `
                      <span style="display: inline-block; font-family: ${FONT_STACK}; padding: 3px 9px; border-radius: 9999px; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: ${isDark ? '#2A1E0E' : '#FEF3C7'}; color: ${isDark ? '#FCD34D' : '#92400E'}; border: 1px solid ${isDark ? '#78350F' : '#F59E0B'}; vertical-align: middle; margin-right: 6px; margin-bottom: 4px; white-space: nowrap;">
                        ● CUSTOMIZED ITINERARY
                      </span>` : `
                      <span style="display: inline-block; font-family: ${FONT_STACK}; padding: 3px 9px; border-radius: 9999px; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: ${isDark ? 'rgba(52, 211, 153, 0.12)' : '#FFFFFF'}; color: ${t.accentEmerald}; border: 1px solid ${isDark ? 'rgba(52, 211, 153, 0.3)' : '#D4CEC2'}; vertical-align: middle; margin-right: 6px; margin-bottom: 4px; white-space: nowrap;">
                        <span style="color: ${t.accentVolt};">●</span> FIXED DEPARTURE
                      </span>`}
                      
                      ${hasTier ? `
                      <span style="display: inline-block; font-family: ${FONT_STACK}; padding: 3px 9px; border-radius: 9999px; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: ${t.tierStyle.bg}; color: ${t.tierStyle.text}; border: 1px solid ${t.tierStyle.border}; vertical-align: middle; margin-right: 6px; margin-bottom: 4px; white-space: nowrap;">
                        ● ${courseTier} Tier
                      </span>` : ''}

                      <span style="display: inline-block; font-family: ${FONT_STACK}; background-color: ${t.accentEmeraldDark}; color: #FFFFFF; font-weight: 800; padding: 3px 9px; border-radius: 6px; font-size: 10px; letter-spacing: 0.6px; vertical-align: middle; margin-bottom: 4px; white-space: nowrap;">
                        ${duration}
                      </span>
                    </div>

                    <!-- Expedition Name -->
                    <div style="font-family: ${FONT_STACK}; font-size: 19px; font-weight: 800; color: ${t.textPrimary}; margin: 0 0 4px 0; letter-spacing: -0.35px; line-height: 1.28;">
                      ${resolvedTripName}
                    </div>
                    
                    <div style="font-family: ${FONT_STACK}; font-size: 11.5px; color: ${t.textSecondary}; font-weight: 600; margin-bottom: 14px; line-height: 1.45;">
                      Party Size: ${pax} ${pax === 1 ? 'Person (Solo)' : 'Persons (Group)'} • <span style="white-space: nowrap; font-family: ${MONO_STACK}; font-size: 11px;">Ref: #${invoiceId}</span>
                    </div>

                    <!-- Structured Ledger Table (No-Wrap Labels for Clean Mobile Alignment) -->
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" class="ox-ledger" style="width: 100%; border-collapse: collapse; font-family: ${FONT_STACK}; font-size: 13px; font-variant-numeric: tabular-nums;">
                      <tr>
                        <td style="padding: 8px 12px 8px 0; border-bottom: 1px solid ${t.tableBorder}; color: ${t.tableLabel}; font-family: ${FONT_STACK}; font-weight: 600; white-space: nowrap; width: 1%; vertical-align: top;">Rendezvous:</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid ${t.tableBorder}; text-align: right; font-family: ${FONT_STACK}; font-weight: 700; color: ${t.tableValue}; vertical-align: top;">${rendezvousDate} (Day 01)</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 12px 8px 0; border-bottom: 1px solid ${t.tableBorder}; color: ${t.tableLabel}; font-family: ${FONT_STACK}; font-weight: 600; white-space: nowrap; width: 1%; vertical-align: top;">Transit Hub:</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid ${t.tableBorder}; text-align: right; font-family: ${FONT_STACK}; font-weight: 700; color: ${t.tableValue}; vertical-align: top;">${pickupLocation}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 12px 8px 0; border-bottom: 1px solid ${t.tableBorder}; color: ${t.tableLabel}; font-family: ${FONT_STACK}; font-weight: 600; white-space: nowrap; width: 1%; vertical-align: top;">Package Fee:</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid ${t.tableBorder}; text-align: right; font-family: ${FONT_STACK}; font-weight: 700; color: ${t.tableValue}; white-space: nowrap; vertical-align: top;">₹${formatINR(totalAmount)}</td>
                      </tr>
                      ${discount > 0 ? `
                      <tr>
                        <td style="padding: 8px 12px 8px 0; border-bottom: 1px solid ${t.tableBorder}; color: ${t.tableLabel}; font-family: ${FONT_STACK}; font-weight: 600; white-space: nowrap; width: 1%; vertical-align: top;">Discount:</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid ${t.tableBorder}; text-align: right; font-family: ${FONT_STACK}; font-weight: 700; color: ${t.accentEmerald}; white-space: nowrap; vertical-align: top;">- ₹${formatINR(discount)}</td>
                      </tr>` : ''}
                      <tr>
                        <td style="padding: 8px 12px 4px 0; color: ${t.tableLabel}; font-family: ${FONT_STACK}; font-weight: 600; white-space: nowrap; width: 1%; vertical-align: top;">Advance Paid:</td>
                        <td style="padding: 8px 0 4px 0; text-align: right; font-family: ${FONT_STACK}; font-weight: 700; color: ${t.accentEmerald}; white-space: nowrap; vertical-align: top;">- ₹${formatINR(advancePaid)}</td>
                      </tr>
                    </table>

                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 4. HERO FINANCIAL DUE CARD -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; background-color: ${t.dueCardBg}; border-radius: 14px; overflow: hidden;">
                <tr>
                  <td class="ox-box-pad" style="padding: 18px 20px; color: ${t.dueCardText}; text-align: left; font-family: ${FONT_STACK};">
                    <div style="font-family: ${FONT_STACK}; font-size: 10px; text-transform: uppercase; letter-spacing: 1.3px; color: #D5E3D8; font-weight: 800; margin: 0; line-height: 1.4;">
                      ${remainingDue === 0 ? 'PAYMENT STATUS' : 'REMAINING BALANCE PAYABLE ON RENDEZVOUS'}
                    </div>
                    
                    <div class="ox-due-amt" style="font-family: ${FONT_STACK}; font-size: 28px; font-weight: 800; color: #FFFFFF; margin: 4px 0 4px 0; letter-spacing: -0.6px; line-height: 1.18; font-variant-numeric: tabular-nums;">
                      ${remainingDue === 0 ? 'PAID IN FULL · ₹0 DUE' : `₹${formatINR(remainingDue)}`}
                    </div>
                    
                    <div style="font-family: ${FONT_STACK}; font-size: 12px; color: ${t.dueCardSub}; line-height: 1.48;">
                      ${remainingDue === 0 
                        ? 'All dues settled. Zero payment required at rendezvous arrival.' 
                        : `Settlement Due: <strong style="font-family: ${FONT_STACK}; color: #FFFFFF;">${rendezvousDate}</strong> (Payable upon Day 01 arrival via UPI / Cash)`}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 5. BESPOKE INCLUSIONS CARD (DYNAMIC: RENDERS ONLY IF PRESENT; COLLAPSES TO 0PX IF EMPTY) -->
          ${cleanInclusions ? `
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK};">
              <div style="font-family: ${FONT_STACK}; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: ${t.accentEmerald}; margin-bottom: 8px; text-align: left;">
                ✦ BESPOKE PACKAGE INCLUSIONS &amp; ADD-ONS
              </div>
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; background-color: ${isDark ? '#0C1C14' : '#F7F4EE'}; border: 1px solid ${isDark ? '#1C402E' : '#D4CEC2'}; border-left: 4px solid ${t.accentVolt}; border-radius: 4px 12px 12px 4px;">
                <tr>
                  <td class="ox-box-pad" style="padding: 14px 18px; text-align: left; font-family: ${FONT_STACK};">
                    <div style="font-family: ${FONT_STACK}; font-size: 13px; line-height: 1.6; color: ${isDark ? '#E2E8F0' : '#1D3B2C'}; font-weight: 500;">
                      ${cleanInclusions}
                    </div>
                    <div style="font-family: ${FONT_STACK}; font-size: 10.5px; color: ${isDark ? '#94A3B8' : '#4E5D55'}; margin-top: 6px; font-style: italic;">
                      Confirmed bespoke add-on items itemized in your expedition file.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>` : ''}

          <!-- 6. OPERATIONAL SCHEDULE & ROUTE PROTOCOL -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK};">
              <div style="font-family: ${FONT_STACK}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: ${t.textSecondary}; margin-bottom: 8px; text-align: left;">
                Expedition &amp; Operational Schedule
              </div>
              
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; background-color: ${t.innerBoxBg}; border: 1px solid ${t.innerBoxBorder}; border-left: 4px solid ${t.accentEmeraldDark}; border-radius: 4px 12px 12px 4px;">
                <tr>
                  <td class="ox-box-pad" style="padding: 14px 16px; font-family: ${FONT_STACK}; font-size: 12.5px; line-height: 1.6; color: ${t.textSecondary}; text-align: left;">
                    <strong style="font-family: ${FONT_STACK}; color: ${t.textPrimary}; font-weight: 700;">${isCustomized ? 'Bespoke Itinerary & Custom Route Protocol:' : 'Standard Route & Forest Protocol:'}</strong><br>
                    ${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines. Includes designated campsite allocations and strict Leave-No-Trace rules.'}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 7. ALPINE ETHOS & MOUNTAIN ADVISORY (DISPUTE-PROOF; NO GEAR CHECKLIST CONFUSION) -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK};">
              <div style="font-family: ${FONT_STACK}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: ${t.textSecondary}; margin-bottom: 8px; text-align: left;">
                Alpine Ethos &amp; Mountain Advisory
              </div>
              
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; background-color: ${t.advisoryBg}; border: 1px solid ${t.advisoryBorder}; border-radius: 12px;">
                <tr>
                  <td class="ox-box-pad" style="padding: 16px 18px; text-align: left; font-family: ${FONT_STACK};">
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding: 4px 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 1.6; color: ${t.advisoryText}; text-align: left;">
                          <strong style="font-family: ${FONT_STACK}; color: ${t.textPrimary}; font-weight: 700;">✦ Respect Mountain Pacing:</strong> High-altitude trekking demands acclimatization, conscious pacing, and collective trail discipline. Follow expedition leader guidance at all times.
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 1.6; color: ${t.advisoryText}; text-align: left;">
                          <strong style="font-family: ${FONT_STACK}; color: ${t.textPrimary}; font-weight: 700;">✦ Alpine Flexibility:</strong> Himalayan weather is inherently dynamic. Routes, staging camps, and daily summits prioritize life safety above all strict timetables.
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; font-family: ${FONT_STACK}; font-size: 12px; line-height: 1.6; color: ${t.advisoryText}; text-align: left;">
                          <strong style="font-family: ${FONT_STACK}; color: ${t.textPrimary}; font-weight: 700;">✦ Leave-No-Trace Heritage:</strong> We operate strictly under pristine sanctuary conservation guidelines. All non-biodegradable material is carried back to transit base.
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 4px 0; font-family: ${FONT_STACK}; font-size: 11px; line-height: 1.5; color: ${t.textMuted}; font-style: italic; text-align: left;">
                          Note: All personal clothing, mountain footwear, and individual trekking items remain traveler responsibility unless explicitly confirmed in your bespoke package inclusions above.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 8. TERMS & CONDITIONS (COMPACT & CLEAR) -->
          <tr>
            <td class="ox-sec-pad" style="padding: 0 24px 16px 24px; font-family: ${FONT_STACK}; text-align: left;">
              <div style="font-family: ${FONT_STACK}; font-size: 11px; line-height: 1.55; color: ${t.textMuted}; text-align: left;">
                <strong style="font-family: ${FONT_STACK}; color: ${t.textSecondary}; font-weight: 700;">Terms &amp; Conditions:</strong> Full settlement is required on Day 01 at the pickup hub. Team Olixora operates under strict mountain safety protocols and does not compensate for route alterations resulting from extreme weather, natural phenomena, or regional road closures.
              </div>
            </td>
          </tr>

          <!-- 9. OFFICIAL ATTACHMENT CAPSULE (BULLETPROOF TABLE ARCHITECTURE · ZERO LAYOUT DRIFT) -->
          <tr>
            <td class="ox-sec-pad" style="padding: 4px 24px 22px 24px; font-family: ${FONT_STACK};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: separate; background-color: ${t.attachmentBg}; border: 1px solid ${t.attachmentBorder}; border-radius: 12px;">
                <tr>
                  <!-- Left: Icon Box (Fixed 44px Width) -->
                  <td width="44" align="center" valign="middle" style="padding: 12px 0 12px 14px; width: 44px; vertical-align: middle; font-family: ${FONT_STACK};">
                    <div style="width: 34px; height: 34px; line-height: 34px; background-color: ${isDark ? '#1D3B2C' : '#E6EFEA'}; border-radius: 8px; text-align: center; color: ${isDark ? '#34D399' : '#1D3B2C'}; font-size: 16px;">
                      📎
                    </div>
                  </td>
                  
                  <!-- Right: Document Details & Non-breaking File Label (Full Width) -->
                  <td valign="middle" style="padding: 12px 14px 12px 12px; vertical-align: middle; text-align: left; font-family: ${FONT_STACK};">
                    <div style="font-family: ${FONT_STACK}; font-size: 12.5px; font-weight: 700; color: ${t.textPrimary}; line-height: 1.4;">
                      Official A4 Tax Invoice (<span style="font-family: ${MONO_STACK}; color: ${t.accentEmerald}; font-weight: 700; white-space: nowrap;">${invoiceId}.pdf</span>) is attached to this email.
                    </div>
                    <div style="font-family: ${FONT_STACK}; font-size: 11px; color: ${t.textMuted}; margin-top: 2px; line-height: 1.4;">
                      Single-Page A4 PDF · Verified Himalayan Expedition Voucher
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${invoicePdfUrl ? `
          <!-- OPTIONAL CLOUD MIRROR LINK -->
          <tr>
            <td align="center" class="ox-sec-pad" style="padding: 0 24px 20px 24px; font-family: ${FONT_STACK};">
              <a href="${invoicePdfUrl}" target="_blank" style="font-family: ${FONT_STACK}; background-color: ${t.accentEmeraldDark}; color: #FFFFFF !important; text-decoration: none; padding: 11px 22px; border-radius: 9999px; font-size: 12px; font-weight: 700; letter-spacing: 0.4px; display: inline-block;">
                ☁️ View Cloud Invoice Backup
              </a>
            </td>
          </tr>` : ''}

          <!-- 10. BRAND SIGNATURE FOOTER -->
          <tr>
            <td class="ox-sec-pad" style="background-color: ${t.footerBg}; padding: 22px 24px; text-align: center; border-top: 1px solid ${t.cardBorder}; border-radius: 0 0 19px 19px; font-family: ${FONT_STACK};">
              <div style="font-family: ${FONT_STACK}; font-size: 11.5px; font-weight: 700; color: ${t.footerText}; line-height: 1.4;">
                Team Olixora • Giridih, Jharkhand – 815301
              </div>
              
              <div style="font-family: ${FONT_STACK}; font-size: 11px; color: ${t.footerSubText}; margin-top: 5px; line-height: 1.5;">
                Support &amp; Operations: <a href="mailto:info@olixoratravels.com" style="font-family: ${FONT_STACK}; color: ${t.accentEmerald}; text-decoration: none; font-weight: 600;">info@olixoratravels.com</a> | <a href="https://olixoratravels.com" target="_blank" style="font-family: ${FONT_STACK}; color: ${t.accentEmerald}; text-decoration: none; font-weight: 600;">olixoratravels.com</a>
              </div>

              <div style="font-family: ${FONT_STACK}; font-size: 10px; color: ${t.footerSubText}; margin-top: 9px; letter-spacing: 0.3px; line-height: 1.4;">
                Plan Less, Explore More. • High-Altitude Alpine Operations • &copy; ${new Date().getFullYear()} Olixora
              </div>
            </td>
          </tr>

        </table>
        <!-- /BENTO CONTAINER -->

      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Generates clean plain text / WhatsApp format of the confirmation.
 */
export function generateBookingEmailPlainText({
  customerName = 'Traveler',
  invoiceId = 'INV-250417',
  tripName = 'Kedarkantha Trek',
  duration = '5D|4N',
  bookingType = 'GENERAL',
  courseTier = 'None',
  pickupLocation = 'DEHRADUN / DEHRADUN',
  rendezvousDate = 'Day 01',
  pax = 1,
  totalAmount = 0,
  discount = 0,
  advancePaid = 0,
  remainingDue = 0,
  operationalNote = '',
  customInclusions = ''
}) {
  const resolvedTripName = tripName && tripName.trim() ? tripName.trim() : 'Kedarkantha Trek';
  const hasTier = courseTier && courseTier !== 'None';
  const tierText = hasTier ? ` (${courseTier} Tier)` : '';
  const cleanInclusions = (customInclusions || '').trim();

  return `Booking Confirmed: ${resolvedTripName}${tierText}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dear ${customerName},

Your booking for ${resolvedTripName} is officially registered with Team Olixora!

EXPEDITION DETAILS:
• Invoice Reference: #${invoiceId}
• Package Type: ${bookingType}${tierText}
• Duration: ${duration}
• Party Size: ${pax} Person(s)
• Rendezvous Date: ${rendezvousDate} (Day 01)
• Pickup / Transit Hub: ${pickupLocation}

FINANCIAL LEDGER:
• Package Fee: ₹${formatINR(totalAmount)}
${discount > 0 ? `• Discount Applied: -₹${formatINR(discount)}\n` : ''}• Advance Paid: -₹${formatINR(advancePaid)}
• Remaining Balance Due: ₹${formatINR(remainingDue)} (Payable on ${rendezvousDate})
${cleanInclusions ? `\nBESPOKE INCLUSIONS & ADD-ONS:\n• ${cleanInclusions}\n` : ''}
EXPEDITION & OPERATIONAL PROTOCOL:
${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines.'}

ALPINE ETHOS ADVISORY:
• Respect Mountain Pacing: Acclimatization and trail discipline guide our rhythm.
• Alpine Flexibility: Himalayan weather is dynamic; safety takes priority over schedules.
• Leave-No-Trace Heritage: We tread lightly and preserve mountain sanctuaries.
• Note: Personal apparel/trekking gear remains traveler responsibility unless itemized above.

OFFICIAL ATTACHMENT:
Your official single-page A4 Tax Invoice (${invoiceId}.pdf) is attached with this email.

For operations or queries: info@olixoratravels.com | olixoratravels.com

Plan Less, Explore More.
Team Olixora • High-Altitude Alpine Operations`;
}
