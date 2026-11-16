/**
 * Olixora CRM - Experience-Adaptive Email Template Engine
 * 
 * Generates tailored HTML and plain-text booking confirmation emails
 * adapted to specific Himalayan expeditions, custom itineraries, and tier capsules.
 * 
 * CRITICAL FOR WEBMAIL & OUTLOOK:
 * All CSS is 100% INLINED directly on HTML elements. This ensures that when
 * copied and pasted into Hostinger Webmail, Outlook, Gmail, or Apple Mail,
 * the rich branded design, cards, colors, and layout are preserved with zero degradation.
 */

export const EXPERIENCE_PRESETS = {
  SKI: {
    id: 'SKI',
    label: '⛷️ Alpine Ski Program (Gulmarg)',
    themeColor: '#054E2B',
    accentColor: '#D1FAE5',
    tagline: 'Jammu & Kashmir Alpine Skiing & Backcountry Operations',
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
    tagline: 'High-Altitude Winter Himalayan Expeditions',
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
    tagline: 'High-Altitude Pass Crossings & Glacial Valleys',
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
    tagline: 'Curated Himalayan Wilderness Journeys',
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
 * for maximum fidelity across Hostinger Webmail, Outlook, Gmail, and Apple Mail.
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
  invoicePdfUrl = ''
}) {
  const chosenKey = presetKey || detectExperiencePreset(tripName);
  const preset = EXPERIENCE_PRESETS[chosenKey] || EXPERIENCE_PRESETS.SIGNATURE;

  const isCustomized = bookingType === 'CUSTOMIZED' || bookingType === 'PRIVATE BATCH';
  const hasTier = courseTier && courseTier !== 'None';

  // Tier color styling
  const tierColors = {
    Bronze: '#B45309',
    Silver: '#4B5563',
    Gold: '#D97706',
    Diamond: '#2563EB',
    Platinum: '#7C3AED'
  };
  const tierColor = tierColors[courseTier] || '#054E2B';

  return `<!-- OLIXORA BRANDED BOOKING VOUCHER (INLINE CSS STYLED) -->
<div style="background-color: #F3F4F6; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #E5E7EB; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);">
    
    <!-- BRAND HEADER (FOREST GREEN) -->
    <div style="background-color: #054E2B; padding: 32px 28px; text-align: left;">
      <div style="font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; line-height: 1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        Olixora
      </div>
      <div style="color: #A7F3D0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 6px;">
        ${preset.tagline}
      </div>
    </div>

    <!-- MAIN BODY -->
    <div style="padding: 28px 26px;">
      
      <!-- GREETING -->
      <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 10px 0; letter-spacing: -0.3px;">
        Booking Confirmed, ${customerName}!
      </h2>
      <p style="font-size: 14px; line-height: 1.6; color: #4B5563; margin: 0 0 22px 0;">
        We are thrilled to welcome you. Your slot for <strong>${tripName}</strong> is officially registered with Team Olixora. Attached with this confirmation is your official Tax Invoice and Booking Voucher (<strong>#${invoiceId}</strong>).
      </p>

      <!-- EXPEDITION SUMMARY CARD -->
      <div style="background-color: #FAFBFA; border: 1px solid #E5E7EB; border-radius: 14px; padding: 20px; margin-bottom: 22px;">
        
        <!-- PILLS -->
        <div style="margin-bottom: 12px;">
          <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background-color: #EAF3ED; color: #054E2B; border: 1px solid rgba(5, 78, 43, 0.25);">
            ${bookingType}
          </span>
          ${hasTier ? `
          <span style="display: inline-block; padding: 4px 10px; border-radius: 9999px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; background-color: #FEF3C7; color: ${tierColor}; border: 1px solid rgba(217, 119, 6, 0.35); margin-left: 6px;">
            ${courseTier} Tier
          </span>` : ''}
          <span style="display: inline-block; float: right; background-color: #054E2B; color: #ffffff; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-size: 11px;">
            ${duration}
          </span>
        </div>

        <div style="font-size: 18px; font-weight: 800; color: #111827; margin: 0 0 4px 0;">
          ${tripName}
        </div>
        <div style="font-size: 12px; color: #6B7280; font-weight: 600; margin-bottom: 16px;">
          Party Size: ${pax} ${pax === 1 ? 'Person (Solo)' : 'Persons (Group)'} • Invoice ID: ${invoiceId}
        </div>

        <!-- DETAILS TABLE -->
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; color: #6B7280; font-weight: 600;">Rendezvous Date:</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; text-align: right; font-weight: 700; color: #111827;">${rendezvousDate} (Day 01)</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; color: #6B7280; font-weight: 600;">Transit / Pickup Hub:</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; text-align: right; font-weight: 700; color: #111827;">${pickupLocation}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; color: #6B7280; font-weight: 600;">Package Sub-Total:</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; text-align: right; font-weight: 700; color: #111827;">₹${formatINR(totalAmount)}</td>
          </tr>
          ${discount > 0 ? `
          <tr>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; color: #6B7280; font-weight: 600;">Discount Applied:</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #F3F4F6; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(discount)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding: 8px 0; color: #6B7280; font-weight: 600;">Advance Deposit Received:</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #059669;">- ₹${formatINR(advancePaid)}</td>
          </tr>
        </table>
      </div>

      <!-- BALANCE PAYABLE CARD -->
      <div style="background-color: #054E2B; color: #ffffff; border-radius: 12px; padding: 18px 22px; margin-bottom: 22px;">
        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px; color: #A7F3D0; font-weight: 700; margin: 0;">
          Remaining Balance Payable on Rendezvous
        </p>
        <div style="font-size: 26px; font-weight: 900; color: #ffffff; margin: 6px 0 2px 0; letter-spacing: -0.5px;">
          ₹${formatINR(remainingDue)}
        </div>
        <p style="font-size: 11px; color: #D1FAE5; opacity: 0.95; margin: 0;">
          Settlement Due Date: ${rendezvousDate} (Payable on Day 01 arrival via UPI / Cash)
        </p>
      </div>

      <!-- OPERATIONAL SCHEDULE & ITINERARY CLAUSE -->
      <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #374151; margin: 20px 0 8px 0;">
        Expedition &amp; Operational Schedule
      </div>
      <div style="background-color: #F9FAFB; border-left: 4px solid #054E2B; border-radius: 4px 10px 10px 4px; padding: 14px 18px; font-size: 12px; line-height: 1.6; color: #374151; margin-bottom: 22px;">
        <strong style="color: #111827;">${isCustomized ? 'Bespoke Itinerary & Custom Pacing Clause:' : 'Standard Route & Forest Protocol:'}</strong><br>
        ${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines. Includes designated campsite allocations and strict Leave-No-Trace rules.'}
      </div>

      <!-- GEAR & PREPARATION CHECKLIST -->
      <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #374151; margin: 20px 0 8px 0;">
        Essential Gear &amp; Preparation Advisory
      </div>
      <div style="background-color: #FAFBFA; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px;">
        <ul style="margin: 0; padding-left: 20px; font-size: 12px; line-height: 1.8; color: #4B5563;">
          ${preset.gearChecklist.map(item => `<li>${item}</li>`).join('')}
        </ul>
      </div>

      <!-- TERMS & CONDITIONS NOTE -->
      <div style="font-size: 11px; line-height: 1.5; color: #6B7280; padding: 0 4px 16px 4px;">
        <strong>Terms &amp; Conditions:</strong> Full settlement is mandatory on Day 01 at the pickup hub. Team Olixora operates under dynamic mountain safety standards and does not compensate for route alterations resulting from extreme weather, natural phenomena, or regional road closures.
      </div>

      <!-- INVOICE DOWNLOAD BUTTON -->
      ${invoicePdfUrl ? `
      <div style="text-align: center; padding: 20px 0 6px 0;">
        <a href="${invoicePdfUrl}" target="_blank" style="background-color: #054E2B; color: #ffffff; text-decoration: none; padding: 13px 26px; border-radius: 10px; font-size: 13px; font-weight: 700; display: inline-block;">
          View &amp; Download Invoice PDF
        </a>
      </div>` : ''}

    </div>

    <!-- BRAND FOOTER -->
    <div style="background-color: #FAFBFA; padding: 22px 28px; text-align: center; font-size: 11px; line-height: 1.6; color: #9CA3AF; border-top: 1px solid #EBECEB;">
      <strong style="color: #6B7280;">Team Olixora</strong> • Giridih, Jharkhand – 815301<br>
      Official Support: <strong style="color: #054E2B;">info@olixoratravels.com</strong> | High-Altitude Alpine Operations &amp; Ski Expeditions<br>
      © ${new Date().getFullYear()} Olixora. All rights reserved.
    </div>

  </div>
</div>`;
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
High-Altitude Alpine Operations & Mountain Expeditions`;
}
