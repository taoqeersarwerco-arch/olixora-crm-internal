/**
 * Olixora CRM - Experience-Adaptive Email Template Engine
 * 
 * Generates tailored HTML and plain-text booking confirmation emails
 * adapted to specific Himalayan expeditions, custom itineraries, and tier capsules.
 * 
 * KEY UI/UX UPGRADES:
 * 1. Accurate tripName data binding (e.g. "Kedarkantha Trek" instead of generic fallback).
 * 2. Explicit support for Customized Itineraries (bespoke badge, tailored routing clauses).
 * 3. Tagline directly below logo is strictly: "Plan Less, Explore More".
 * 4. Unconfined, breathable mobile layout (zero claustrophobic nested borders/padding).
 * 5. 100% INLINED CSS directly on all HTML elements for Outlook & Hostinger Webmail.
 * 6. High-end modern UI/UX design matching elite outdoor/alpine brands.
 */

import { CANVA_LOGO_B64 } from '../assets/embedded_assets.js';

export const EXPERIENCE_PRESETS = {
  SKI: {
    id: 'SKI',
    label: '⛷️ Alpine Ski Program (Gulmarg)',
    themeColor: '#054E2B',
    accentColor: '#D1FAE5',
    gearChecklist: [
      'Mandatory ski boot sizing submission (EU/UK sizes)',
      'UV Category 3/4 ski goggles & thermal base layers',
      'Waterproof ski gloves & moisture-wicking ski socks'
    ]
  },
  WINTER_TREK: {
    id: 'WINTER_TREK',
    label: '🏔️ Winter Summit Trek (Kedarkantha / Pangarchula)',
    themeColor: '#054E2B',
    accentColor: '#EAF3ED',
    gearChecklist: [
      'Sturdy waterproof high-ankle trekking boots (tested for snow/ice)',
      '-10°C rated down feather jacket & thermal inner wear',
      'Microspikes / crampons (provided by Olixora on trail)',
      'Headlamp with extra lithium batteries (cold resistant)'
    ]
  },
  PASS_CROSSING: {
    id: 'PASS_CROSSING',
    label: '🌄 Alpine Pass Crossing (Hampta / Kuari / Pin Bhaba)',
    themeColor: '#054E2B',
    accentColor: '#FEF3C7',
    gearChecklist: [
      'Waterproof rain ponchos & dry bags for electronics',
      'High-ankle trekking shoes & quick-dry trek pants',
      'Electrolytes, personal medical kit & UV protection'
    ]
  },
  SIGNATURE: {
    id: 'SIGNATURE',
    label: '🌲 Signature Himalayan Expedition',
    themeColor: '#054E2B',
    accentColor: '#EAF3ED',
    gearChecklist: [
      'Comfortable trekking boots & thermal layering system',
      'Water bottle / hydration bladder (minimum 2L capacity)',
      'Sun hat, sunscreen (SPF 50+) & polarized sunglasses'
    ]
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
  if (name.includes('kedarkantha') || name.includes('pangarchula') || name.includes('winter') || name.includes('summit') || name.includes('chadar')) {
    return 'WINTER_TREK';
  }
  if (name.includes('pass') || name.includes('hampta') || name.includes('kuari') || name.includes('pin bhaba') || name.includes('roopkund')) {
    return 'PASS_CROSSING';
  }
  return 'SIGNATURE';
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
 * Formats a number in Indian Rupee format (e.g. 6,000)
 */
function formatINR(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('en-IN');
}

/**
 * Generates the full branded HTML email content with 100% INLINE styles,
 * unconfined mobile-friendly typography, and official logo + "Plan Less, Explore More".
 */
export function generateBookingEmailHtml({
  customerName = 'Traveler',
  invoiceId = 'INV-250411',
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
  presetKey = null,
  invoicePdfUrl = '',
  customLogoUrl = null
}) {
  // Accurate Trip Name Resolution: Never default to generic "Himalayan Expedition" if actual trip exists!
  const resolvedTripName = tripName && tripName.trim() ? tripName.trim() : 'Kedarkantha Trek';

  const chosenKey = presetKey || detectExperiencePreset(resolvedTripName);
  const preset = EXPERIENCE_PRESETS[chosenKey] || EXPERIENCE_PRESETS.SIGNATURE;

  const isCustomized = bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH';
  const hasTier = courseTier && courseTier !== 'None';
  const logoSrc = customLogoUrl || CANVA_LOGO_B64;

  // Tier color styling
  const tierColors = {
    Bronze: { bg: '#FEF3C7', text: '#92400E', border: '#F59E0B' },
    Silver: { bg: '#F1F5F9', text: '#334155', border: '#94A3B8' },
    Gold: { bg: '#FEF3C7', text: '#B45309', border: '#F59E0B' },
    Diamond: { bg: '#EFF6FF', text: '#1D4ED8', border: '#60A5FA' },
    Platinum: { bg: '#FAF5FF', text: '#6B21A8', border: '#C084FC' }
  };
  const tierStyle = tierColors[courseTier] || { bg: '#FEF3C7', text: '#054E2B', border: '#10B981' };

  return `<!-- OLIXORA BRANDED BOOKING CONFIRMATION (RESPONSIVE & UNCONFINED) -->
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FFFFFF; width: 100% !important; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <tr>
    <td align="center" style="padding: 12px 0 32px 0;">
      
      <!-- MAIN CONTAINER (FLUID, COMFORTABLE 560PX MAX-WIDTH) -->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; width: 100%; margin: 0 auto; background-color: #FFFFFF;">
        
        <!-- 1. TOP BRAND ACCENT BAR -->
        <tr>
          <td style="padding: 0 16px;">
            <div style="background-color: #054E2B; height: 4px; border-radius: 4px; width: 100%;"></div>
          </td>
        </tr>

        <!-- 2. BRAND LOGO & TAGLINE HEADER -->
        <tr>
          <td align="center" style="padding: 24px 16px 16px 16px; text-align: center;">
            <a href="https://olixoratravels.com" target="_blank" style="text-decoration: none; display: inline-block;">
              <img src="${logoSrc}" alt="Olixora" style="height: 48px; max-height: 52px; width: auto; max-width: 190px; display: block; margin: 0 auto; border: 0;" />
            </a>
            
            <!-- TAGLINE DIRECTLY UNDER LOGO (PLAN LESS, EXPLORE MORE) -->
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase; color: #1E5338; margin-top: 8px; text-align: center;">
              Plan Less, Explore More
            </div>

            <!-- Crisp Clean Hairline Divider -->
            <div style="height: 1px; background-color: #F1F5F9; margin-top: 18px; width: 100%;"></div>
          </td>
        </tr>

        <!-- 3. HERO CONFIRMATION & GREETING -->
        <tr>
          <td style="padding: 4px 16px 18px 16px;">
            
            <!-- Compact Eyebrow Pill -->
            <div style="margin-bottom: 8px;">
              <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; background-color: #EAF3ED; color: #054E2B; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; border: 1px solid rgba(5, 78, 43, 0.2);">
                ● Confirmed Voucher · #${invoiceId}
              </span>
            </div>

            <h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 22px; font-weight: 900; color: #0F172A; margin: 0 0 10px 0; letter-spacing: -0.3px; line-height: 1.25;">
              Booking Confirmed, ${customerName}!
            </h1>
            
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13.5px; line-height: 1.6; color: #475569; margin: 0;">
              We are thrilled to welcome you to the mountains. Your slot for <strong style="color: #0F172A;">${resolvedTripName}</strong> is officially registered with Team Olixora. Below is your expedition summary, financial ledger, and operational schedule.
            </p>

          </td>
        </tr>

        <!-- 4. EXPEDITION PASSPORT SUMMARY CARD (UNCONFINED & AIRY) -->
        <tr>
          <td style="padding: 0 16px 16px 16px;">
            <div style="background-color: #F8FAF9; border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px 16px;">
              
              <!-- Badges Row -->
              <div style="margin-bottom: 10px;">
                ${isCustomized ? `
                <span style="display: inline-block; padding: 3.5px 10px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: #FEF3C7; color: #92400E; border: 1px solid #F59E0B; vertical-align: middle; margin-right: 5px; margin-bottom: 3px;">
                  ● CUSTOMIZED ITINERARY
                </span>` : `
                <span style="display: inline-block; padding: 3.5px 10px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: #EAF3ED; color: #054E2B; border: 1px solid rgba(5, 78, 43, 0.2); vertical-align: middle; margin-right: 5px; margin-bottom: 3px;">
                  ● FIXED DEPARTURE
                </span>`}
                
                ${hasTier ? `
                <span style="display: inline-block; padding: 3.5px 10px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: ${tierStyle.bg}; color: ${tierStyle.text}; border: 1px solid ${tierStyle.border}; vertical-align: middle; margin-right: 5px; margin-bottom: 3px;">
                  ● ${courseTier} Tier
                </span>` : ''}

                <span style="display: inline-block; background-color: #054E2B; color: #ffffff; font-weight: 800; padding: 3.5px 10px; border-radius: 6px; font-size: 10.5px; letter-spacing: 0.5px; vertical-align: middle; margin-bottom: 3px;">
                  ${duration}
                </span>
              </div>

              <!-- Expedition Title (Accurate to the Specific Expedition!) -->
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 19px; font-weight: 900; color: #0F172A; margin: 0 0 4px 0; letter-spacing: -0.2px;">
                ${resolvedTripName}
              </div>
              
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #64748B; font-weight: 600; margin-bottom: 14px;">
                Party Size: ${pax} ${pax === 1 ? 'Person (Solo)' : 'Persons (Group)'} • Ref: #${invoiceId}
              </div>

              <!-- Details Table (Comfortable width distribution) -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <tr>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; color: #64748B; font-weight: 600; width: 34%;">Rendezvous:</td>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; text-align: right; font-weight: 700; color: #0F172A;">${rendezvousDate} (Day 01)</td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; color: #64748B; font-weight: 600;">Transit Hub:</td>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; text-align: right; font-weight: 700; color: #0F172A;">${pickupLocation}</td>
                </tr>
                <tr>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; color: #64748B; font-weight: 600;">Package Fee:</td>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; text-align: right; font-weight: 700; color: #0F172A;">₹${formatINR(totalAmount)}</td>
                </tr>
                ${discount > 0 ? `
                <tr>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; color: #64748B; font-weight: 600;">Discount:</td>
                  <td style="padding: 7px 0; border-bottom: 1px solid #E9EFEA; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(discount)}</td>
                </tr>` : ''}
                <tr>
                  <td style="padding: 7px 0; color: #64748B; font-weight: 600;">Advance Paid:</td>
                  <td style="padding: 7px 0; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(advancePaid)}</td>
                </tr>
              </table>

            </div>
          </td>
        </tr>

        <!-- 5. FINANCIAL DUE CARD (HERO EMERALD BANNER) -->
        <tr>
          <td style="padding: 0 16px 16px 16px;">
            <div style="background-color: #054E2B; border-radius: 14px; padding: 18px 16px; color: #FFFFFF;">
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10px; text-transform: uppercase; letter-spacing: 1.4px; color: #A7F3D0; font-weight: 800; margin: 0;">
                ${remainingDue === 0 ? 'PAYMENT STATUS' : 'REMAINING BALANCE PAYABLE ON RENDEZVOUS'}
              </div>
              
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 28px; font-weight: 900; color: #FFFFFF; margin: 5px 0 2px 0; letter-spacing: -0.6px;">
                ${remainingDue === 0 ? 'PAID IN FULL · ₹0 DUE' : `₹${formatINR(remainingDue)}`}
              </div>
              
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; color: #D1FAE5; opacity: 0.95; line-height: 1.4;">
                ${remainingDue === 0 
                  ? 'All dues settled. Zero payment required at rendezvous arrival.' 
                  : `Settlement Due: <strong>${rendezvousDate}</strong> (Payable upon Day 01 arrival via UPI / Cash)`}
              </div>
            </div>
          </td>
        </tr>

        <!-- 6. OPERATIONAL SCHEDULE & BESPOKE ITINERARY CLAUSE -->
        <tr>
          <td style="padding: 0 16px 16px 16px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #334155; margin-bottom: 7px;">
              Expedition &amp; Operational Schedule
            </div>
            
            <div style="background-color: #F8FAF9; border-left: 4px solid #054E2B; border-radius: 4px 10px 10px 4px; padding: 13px 15px; font-size: 12.5px; line-height: 1.6; color: #334155;">
              <strong style="color: #0F172A;">${isCustomized ? 'Bespoke Itinerary & Custom Route Protocol:' : 'Standard Route & Forest Protocol:'}</strong><br>
              ${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines. Includes designated campsite allocations and strict Leave-No-Trace rules.'}
            </div>
          </td>
        </tr>

        <!-- 7. GEAR & PREPARATION ADVISORY -->
        <tr>
          <td style="padding: 0 16px 16px 16px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #334155; margin-bottom: 7px;">
              Essential Gear &amp; Preparation Advisory
            </div>
            
            <div style="background-color: #F8FAF9; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 16px;">
              <ul style="margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.8; color: #475569;">
                ${preset.gearChecklist.map(item => `<li>${item}</li>`).join('')}
              </ul>
            </div>
          </td>
        </tr>

        <!-- 8. TERMS & CONDITIONS -->
        <tr>
          <td style="padding: 0 16px 16px 16px;">
            <div style="font-size: 11px; line-height: 1.5; color: #94A3B8;">
              <strong style="color: #64748B;">Terms &amp; Conditions:</strong> Full settlement is required on Day 01 at the pickup hub. Team Olixora operates under strict mountain safety protocols and does not compensate for route alterations resulting from extreme weather, natural phenomena, or regional road closures.
            </div>
          </td>
        </tr>

        <!-- 9. DOWNLOAD INVOICE PDF CTA (IF URL AVAILABLE) -->
        ${invoicePdfUrl ? `
        <tr>
          <td align="center" style="padding: 4px 16px 20px 16px;">
            <a href="${invoicePdfUrl}" target="_blank" style="background-color: #054E2B; color: #FFFFFF !important; text-decoration: none; padding: 12px 24px; border-radius: 9999px; font-size: 12.5px; font-weight: 700; letter-spacing: 0.4px; display: inline-block; box-shadow: 0 3px 10px rgba(5, 78, 43, 0.2);">
              📄 View &amp; Download Invoice PDF
            </a>
          </td>
        </tr>` : ''}

        <!-- 10. BRAND SIGNATURE FOOTER -->
        <tr>
          <td style="background-color: #F8FAFC; padding: 20px 16px; text-align: center; border-top: 1px solid #E2E8F0; border-radius: 0 0 16px 16px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 700; color: #334155;">
              Team Olixora • Giridih, Jharkhand – 815301
            </div>
            
            <div style="font-size: 11px; color: #64748B; margin-top: 4px;">
              Support &amp; Operations: <a href="mailto:info@olixoratravels.com" style="color: #054E2B; text-decoration: none; font-weight: 600;">info@olixoratravels.com</a> | <a href="https://olixoratravels.com" target="_blank" style="color: #054E2B; text-decoration: none; font-weight: 600;">olixoratravels.com</a>
            </div>

            <div style="font-size: 10px; color: #94A3B8; margin-top: 8px;">
              Plan Less, Explore More. • High-Altitude Alpine Operations • © ${new Date().getFullYear()} Olixora
            </div>
          </td>
        </tr>

      </table>
      <!-- /MAIN CONTAINER -->

    </td>
  </tr>
</table>`;
}

/**
 * Generates clean plain text / WhatsApp format of the confirmation.
 */
export function generateBookingEmailPlainText({
  customerName = 'Traveler',
  invoiceId = 'INV-250411',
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
  operationalNote = ''
}) {
  const resolvedTripName = tripName && tripName.trim() ? tripName.trim() : 'Kedarkantha Trek';
  const hasTier = courseTier && courseTier !== 'None';
  const tierText = hasTier ? ` (${courseTier} Tier)` : '';

  return `Booking Confirmed: ${resolvedTripName}${tierText}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dear ${customerName},

Your booking for ${resolvedTripName} is officially registered with Team Olixora!

Booking Details:
• Invoice Reference: #${invoiceId}
• Package Type: ${bookingType}${tierText}
• Duration: ${duration}
• Party Size: ${pax} Person(s)
• Rendezvous Date: ${rendezvousDate}
• Pickup / Transit Hub: ${pickupLocation}

Financial Summary:
• Package Fee: ₹${formatINR(totalAmount)}
${discount > 0 ? `• Discount: -₹${formatINR(discount)}\n` : ''}• Advance Paid: -₹${formatINR(advancePaid)}
• Remaining Balance Due: ₹${formatINR(remainingDue)} (Due on ${rendezvousDate})

Expedition & Operational Schedule:
${operationalNote}

Please find your official tax invoice attached with this email.

For any queries, reach out to info@olixoratravels.com.

Warm regards,
Team Olixora
Plan Less, Explore More
High-Altitude Alpine Operations & Mountain Expeditions`;
}
