/**
 * Olixora CRM - Experience-Adaptive Email Template Engine
 * 
 * Generates tailored HTML and plain-text booking confirmation emails
 * adapted to specific Himalayan expeditions, custom itineraries, and tier capsules.
 * 
 * CRITICAL FOR WEBMAIL & MOBILE CLIENTS:
 * 1. 100% INLINED CSS directly on all HTML elements.
 * 2. Mobile-responsive fluid table container (auto-scales cleanly on smartphones).
 * 3. Official Olixora brand logo and refined "Plan Less. Explore More." tagline.
 * 4. High-end modern UI/UX design matching elite outdoor/alpine brands.
 */

import { CANVA_LOGO_B64 } from '../assets/embedded_assets.js';

export const EXPERIENCE_PRESETS = {
  SKI: {
    id: 'SKI',
    label: '⛷️ Alpine Ski Program (Gulmarg)',
    themeColor: '#054E2B',
    accentColor: '#D1FAE5',
    tagline: 'PLAN LESS. EXPLORE MORE.',
    subTagline: 'Gulmarg Alpine Ski Academy & Backcountry Operations',
    highlights: [
      'Phase 1 & 2 Backcountry Ski clearance under J&K Tourism & Cable Car guidelines',
      'Daily certified ski coaching & avalanche transceiver/probe protocol',
      'Designated slope training terrain with tailored pacing progression'
    ],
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
    tagline: 'PLAN LESS. EXPLORE MORE.',
    subTagline: 'High-Altitude Winter Himalayan Expeditions',
    highlights: [
      'Govind Pashu Vihar & Regional Forest Department permits clearance',
      'Designated alpine campsite allocations & strict Leave-No-Trace (LNT) protocol',
      'Morning transit hub coordination & high-altitude acclimatization pacing'
    ],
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
    tagline: 'PLAN LESS. EXPLORE MORE.',
    subTagline: 'High-Altitude Pass Crossings & Glacial Valleys',
    highlights: [
      'Cross-valley transit logistics & mountain pass crossing clearance',
      'River crossing safety lines and technical guide oversight',
      'Acclimatization buffers & dynamic weather contingency days'
    ],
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
    tagline: 'PLAN LESS. EXPLORE MORE.',
    subTagline: 'Curated Himalayan Expeditions & Wilderness Journeys',
    highlights: [
      'Comprehensive ground operations & certified mountain guide leadership',
      'All local clearances, permits, and designated campsite logistics',
      'Strict safety protocols and emergency communication readiness'
    ],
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
  const cleanTrip = tripName || 'Himalayan Expedition';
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
 * Generates the full branded HTML email content with 100% INLINE styles
 * and mobile-responsive layout for maximum fidelity across Hostinger Webmail,
 * Outlook, Gmail, Apple Mail, and mobile devices.
 */
export function generateBookingEmailHtml({
  customerName = 'Traveler',
  invoiceId = 'INV-250411',
  tripName = 'Himalayan Expedition',
  duration = '6D|5N',
  bookingType = 'GENERAL',
  courseTier = 'None',
  pickupLocation = 'Transit Hub',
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
  const chosenKey = presetKey || detectExperiencePreset(tripName);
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

  return `<!-- OLIXORA HIGH-END BRANDED BOOKING VOUCHER (MOBILE OPTIMIZED) -->
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F4F5F4; width: 100% !important; margin: 0; padding: 24px 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <tr>
    <td align="center" style="padding: 0;">
      
      <!-- MAIN CONTAINER CARD (DOUBLE-BEZEL / AESTHETIC ARCHITECTURE) -->
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; width: 100%; background-color: #FFFFFF; border-radius: 20px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 4px 25px rgba(15, 62, 41, 0.07);">
        
        <!-- 1. TOP EMERALD BRAND ACCENT BAR -->
        <tr>
          <td style="background-color: #054E2B; height: 5px; line-height: 5px; font-size: 1px;">&nbsp;</td>
        </tr>

        <!-- 2. BRAND LOGO & TAGLINE HEADER (CLEAN LUMINOUS WHITE WITH EMBEDDED LOGO) -->
        <tr>
          <td align="center" style="padding: 30px 24px 20px 24px; background-color: #FFFFFF; text-align: center;">
            <a href="https://olixoratravels.com" target="_blank" style="text-decoration: none; display: inline-block;">
              <img src="${logoSrc}" alt="Olixora" style="height: 44px; max-height: 48px; width: auto; max-width: 175px; display: block; margin: 0 auto; border: 0;" />
            </a>
            
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10px; font-weight: 800; letter-spacing: 2.2px; text-transform: uppercase; color: #054E2B; margin-top: 10px;">
              ${preset.tagline}
            </div>
            
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; color: #64748B; margin-top: 3px; letter-spacing: 0.3px;">
              ${preset.subTagline}
            </div>

            <!-- Subtle Hairline Separator -->
            <div style="height: 1px; background-color: #F1F5F9; margin-top: 22px; width: 100%;"></div>
          </td>
        </tr>

        <!-- 3. HERO CONFIRMATION & GREETING -->
        <tr>
          <td style="padding: 4px 28px 20px 28px;">
            
            <!-- Eyebrow Pill -->
            <div style="margin-bottom: 10px;">
              <span style="display: inline-block; padding: 4px 11px; border-radius: 9999px; background-color: #EAF3ED; color: #054E2B; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; border: 1px solid rgba(5, 78, 43, 0.18);">
                ● Confirmed Booking Voucher · #${invoiceId}
              </span>
            </div>

            <h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 22px; font-weight: 900; color: #0F172A; margin: 0 0 10px 0; letter-spacing: -0.4px; line-height: 1.25;">
              Booking Confirmed, ${customerName}!
            </h1>
            
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13.5px; line-height: 1.6; color: #475569; margin: 0;">
              We are thrilled to welcome you to the mountains. Your slot for <strong style="color: #0F172A;">${tripName}</strong> is officially registered with Team Olixora. Below is your expedition summary, financial ledger, and operational schedule.
            </p>

          </td>
        </tr>

        <!-- 4. EXPEDITION PASSPORT SUMMARY CARD -->
        <tr>
          <td style="padding: 0 24px 20px 24px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FAFAF9; border: 1px solid #E2E8F0; border-radius: 16px; padding: 20px;">
              <tr>
                <td>
                  
                  <!-- Tag & Pill Row (Auto wraps seamlessly on mobile) -->
                  <div style="margin-bottom: 12px;">
                    <span style="display: inline-block; padding: 3.5px 10px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: #EAF3ED; color: #054E2B; border: 1px solid rgba(5, 78, 43, 0.25); vertical-align: middle; margin-right: 4px; margin-bottom: 4px;">
                      ${bookingType}
                    </span>
                    
                    ${hasTier ? `
                    <span style="display: inline-block; padding: 3.5px 10px; border-radius: 9999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; background-color: ${tierStyle.bg}; color: ${tierStyle.text}; border: 1px solid ${tierStyle.border}; vertical-align: middle; margin-right: 4px; margin-bottom: 4px;">
                      ● ${courseTier} Tier
                    </span>` : ''}

                    <span style="display: inline-block; background-color: #054E2B; color: #ffffff; font-weight: 800; padding: 3.5px 10px; border-radius: 6px; font-size: 10.5px; letter-spacing: 0.5px; vertical-align: middle; margin-bottom: 4px;">
                      ${duration}
                    </span>
                  </div>

                  <!-- Expedition Title -->
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 18px; font-weight: 900; color: #0F172A; margin: 0 0 4px 0; letter-spacing: -0.2px;">
                    ${tripName}
                  </div>
                  
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #64748B; font-weight: 600; margin-bottom: 16px;">
                    Party Size: ${pax} ${pax === 1 ? 'Person (Solo)' : 'Persons (Group)'} • Ref: #${invoiceId}
                  </div>

                  <!-- Details Table (Table-layout fixed prevents mobile stretching) -->
                  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse; font-size: 13px;">
                    <tr>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; color: #64748B; font-weight: 600;">Rendezvous Date:</td>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: 700; color: #0F172A;">${rendezvousDate} (Day 01)</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; color: #64748B; font-weight: 600;">Transit / Pickup Hub:</td>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: 700; color: #0F172A;">${pickupLocation}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; color: #64748B; font-weight: 600;">Package Subtotal:</td>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: 700; color: #0F172A;">₹${formatINR(totalAmount)}</td>
                    </tr>
                    ${discount > 0 ? `
                    <tr>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; color: #64748B; font-weight: 600;">Discount Applied:</td>
                      <td style="padding: 8px 0; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(discount)}</td>
                    </tr>` : ''}
                    <tr>
                      <td style="padding: 8px 0; color: #64748B; font-weight: 600;">Advance Deposit Paid:</td>
                      <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(advancePaid)}</td>
                    </tr>
                  </table>

                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- 5. FINANCIAL DUE CARD (DEEP FOREST GREEN / HIGH VISUAL IMPACT) -->
        <tr>
          <td style="padding: 0 24px 20px 24px;">
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #054E2B; border-radius: 14px; padding: 20px;">
              <tr>
                <td>
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10.5px; text-transform: uppercase; letter-spacing: 1.5px; color: #A7F3D0; font-weight: 800; margin: 0;">
                    REMAINING BALANCE PAYABLE ON RENDEZVOUS
                  </div>
                  
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 28px; font-weight: 900; color: #FFFFFF; margin: 6px 0 3px 0; letter-spacing: -0.6px;">
                    ₹${formatINR(remainingDue)}
                  </div>
                  
                  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; color: #D1FAE5; opacity: 0.95; line-height: 1.4;">
                    Settlement Due: <strong>${rendezvousDate}</strong> (Payable upon Day 01 arrival via UPI / Cash)
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- 6. OPERATIONAL SCHEDULE & BESPOKE ITINERARY CLAUSE -->
        <tr>
          <td style="padding: 0 24px 20px 24px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #334155; margin-bottom: 8px;">
              Expedition &amp; Operational Schedule
            </div>
            
            <div style="background-color: #F8FAF9; border-left: 4px solid #054E2B; border-radius: 4px 12px 12px 4px; padding: 14px 16px; font-size: 12.5px; line-height: 1.6; color: #334155;">
              <strong style="color: #0F172A;">${isCustomized ? 'Bespoke Itinerary & Custom Pacing Clause:' : 'Standard Route & Forest Protocol:'}</strong><br>
              ${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines. Includes designated campsite allocations and strict Leave-No-Trace rules.'}
            </div>
          </td>
        </tr>

        <!-- 7. GEAR & PREPARATION ADVISORY -->
        <tr>
          <td style="padding: 0 24px 20px 24px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #334155; margin-bottom: 8px;">
              Essential Gear &amp; Preparation Advisory
            </div>
            
            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #FAFAF9; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 18px;">
              <tr>
                <td>
                  <ul style="margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.8; color: #475569;">
                    ${preset.gearChecklist.map(item => `<li>${item}</li>`).join('')}
                  </ul>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- 8. TERMS & CONDITIONS -->
        <tr>
          <td style="padding: 0 28px 16px 28px;">
            <div style="font-size: 11px; line-height: 1.5; color: #94A3B8;">
              <strong style="color: #64748B;">Terms &amp; Conditions:</strong> Full settlement is required on Day 01 at the pickup hub. Team Olixora operates under strict mountain safety protocols and does not compensate for route alterations resulting from extreme weather, natural phenomena, or regional road closures.
            </div>
          </td>
        </tr>

        <!-- 9. DOWNLOAD INVOICE PDF CTA (IF URL AVAILABLE) -->
        ${invoicePdfUrl ? `
        <tr>
          <td align="center" style="padding: 4px 24px 24px 24px;">
            <a href="${invoicePdfUrl}" target="_blank" style="background-color: #054E2B; color: #FFFFFF !important; text-decoration: none; padding: 13px 26px; border-radius: 9999px; font-size: 12.5px; font-weight: 700; letter-spacing: 0.4px; display: inline-block; box-shadow: 0 3px 10px rgba(5, 78, 43, 0.2);">
              📄 View &amp; Download Invoice PDF
            </a>
          </td>
        </tr>` : ''}

        <!-- 10. BRAND SIGNATURE FOOTER -->
        <tr>
          <td style="background-color: #F8FAFC; padding: 22px 24px; text-align: center; border-top: 1px solid #E2E8F0; border-radius: 0 0 20px 20px;">
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11.5px; font-weight: 700; color: #334155;">
              Team Olixora • Giridih, Jharkhand – 815301
            </div>
            
            <div style="font-size: 11px; color: #64748B; margin-top: 4px;">
              Support &amp; Operations: <a href="mailto:info@olixoratravels.com" style="color: #054E2B; text-decoration: none; font-weight: 600;">info@olixoratravels.com</a> | <a href="https://olixoratravels.com" target="_blank" style="color: #054E2B; text-decoration: none; font-weight: 600;">olixoratravels.com</a>
            </div>

            <div style="font-size: 10px; color: #94A3B8; margin-top: 8px;">
              High-Altitude Alpine Operations &amp; Winter Ski Expeditions • © ${new Date().getFullYear()} Olixora
            </div>
          </td>
        </tr>

      </table>
      <!-- /MAIN CONTAINER CARD -->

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
  tripName = 'Himalayan Expedition',
  duration = '6D|5N',
  bookingType = 'GENERAL',
  courseTier = 'None',
  pickupLocation = 'Transit Hub',
  rendezvousDate = 'Day 01',
  pax = 1,
  totalAmount = 0,
  discount = 0,
  advancePaid = 0,
  remainingDue = 0,
  operationalNote = ''
}) {
  const hasTier = courseTier && courseTier !== 'None';
  const tierText = hasTier ? ` (${courseTier} Tier)` : '';

  return `Booking Confirmed: ${tripName}${tierText}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Dear ${customerName},

Your booking for ${tripName} is officially registered with Team Olixora!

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
Plan Less. Explore More.
High-Altitude Alpine Operations & Mountain Expeditions`;
}
