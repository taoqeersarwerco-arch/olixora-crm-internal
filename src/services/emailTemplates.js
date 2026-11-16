/**
 * Olixora CRM - Experience-Adaptive Email Template Engine
 * 
 * Generates tailored HTML and plain-text booking confirmation emails
 * adapted to specific Himalayan expeditions, custom itineraries, and tier capsules.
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
 * Generates the full branded HTML email content.
 */
export function generateBookingEmailHtml({
  customerName = 'Traveler',
  invoiceId = 'INV-250411',
  invoiceDate = 'Today',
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

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Confirmed - ${tripName}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #F3F4F6;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      color: #111827;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      max-width: 620px;
      margin: 24px auto;
      background-color: #ffffff;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid #E5E7EB;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
    }
    .header {
      background-color: #054E2B;
      padding: 36px 32px 28px 32px;
      text-align: left;
    }
    .header-logo {
      font-size: 26px;
      font-weight: 900;
      color: #ffffff;
      letter-spacing: -0.5px;
      margin: 0;
      line-height: 1;
    }
    .header-sub {
      color: #A7F3D0;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-top: 6px;
    }
    .content {
      padding: 32px;
    }
    .greeting-h1 {
      font-size: 20px;
      font-weight: 800;
      color: #111827;
      margin: 0 0 10px 0;
      letter-spacing: -0.3px;
    }
    .intro-p {
      font-size: 14px;
      line-height: 1.6;
      color: #4B5563;
      margin: 0 0 24px 0;
    }
    .booking-card {
      background: #FAFBFA;
      border: 1px solid #EBECEB;
      border-radius: 14px;
      padding: 22px;
      margin-bottom: 24px;
    }
    .pill-group {
      margin-bottom: 12px;
    }
    .pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 9999px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .pill-type {
      background: #EAF3ED;
      color: #054E2B;
      border: 1px solid rgba(5, 78, 43, 0.2);
    }
    .pill-tier {
      background: #FEF3C7;
      color: ${tierColor};
      border: 1px solid rgba(217, 119, 6, 0.3);
      margin-left: 6px;
    }
    .pill-duration {
      background: #054E2B;
      color: #ffffff;
      float: right;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 8px;
    }
    .expedition-title {
      font-size: 18px;
      font-weight: 800;
      color: #111827;
      margin: 0 0 4px 0;
    }
    .expedition-sub {
      font-size: 12px;
      color: #6B7280;
      font-weight: 600;
      margin-bottom: 16px;
    }
    .details-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    .details-table td {
      padding: 9px 0;
      border-bottom: 1px solid #F3F4F6;
    }
    .details-table tr:last-child td {
      border-bottom: none;
    }
    .label-cell {
      color: #6B7280;
      font-weight: 600;
    }
    .value-cell {
      text-align: right;
      font-weight: 700;
      color: #111827;
    }
    .balance-card {
      background: #054E2B;
      color: #ffffff;
      border-radius: 12px;
      padding: 18px 22px;
      margin-bottom: 24px;
    }
    .balance-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: #A7F3D0;
      font-weight: 700;
      margin: 0;
    }
    .balance-amount {
      font-size: 26px;
      font-weight: 900;
      color: #ffffff;
      margin: 6px 0 2px 0;
      letter-spacing: -0.5px;
    }
    .balance-sub {
      font-size: 11px;
      color: #D1FAE5;
      opacity: 0.95;
      margin: 0;
    }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #374151;
      margin: 24px 0 10px 0;
    }
    .note-box {
      background: #F9FAFB;
      border-left: 4px solid #054E2B;
      border-radius: 4px 10px 10px 4px;
      padding: 14px 18px;
      font-size: 12px;
      line-height: 1.6;
      color: #374151;
      margin-bottom: 24px;
    }
    .note-box strong {
      color: #111827;
    }
    .checklist-list {
      margin: 0;
      padding-left: 20px;
      font-size: 12px;
      line-height: 1.8;
      color: #4B5563;
    }
    .cta-area {
      text-align: center;
      padding: 24px 0 8px 0;
    }
    .download-btn {
      display: inline-block;
      background-color: #054E2B;
      color: #ffffff !important;
      text-decoration: none;
      padding: 14px 28px;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.3px;
      box-shadow: 0 4px 12px rgba(5, 78, 43, 0.25);
    }
    .footer {
      background: #FAFBFA;
      padding: 24px 32px;
      text-align: center;
      font-size: 11px;
      line-height: 1.6;
      color: #9CA3AF;
      border-top: 1px solid #EBECEB;
    }
    .footer strong {
      color: #6B7280;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    
    <!-- BRAND HEADER -->
    <div class="header">
      <div class="header-logo">Olixora</div>
      <div class="header-sub">${preset.tagline}</div>
    </div>

    <!-- MAIN BODY -->
    <div class="content">
      
      <div class="greeting-h1">Booking Confirmed, ${customerName}!</div>
      <p class="intro-p">
        We are thrilled to welcome you. Your slot for <strong>${tripName}</strong> is officially registered.
        Attached with this email is your official Tax Invoice and Booking Voucher (<strong>#${invoiceId}</strong>).
      </p>

      <!-- EXPEDITION SUMMARY CARD -->
      <div class="booking-card">
        <div class="pill-group">
          <span class="pill pill-type">${bookingType}</span>
          ${hasTier ? `<span class="pill pill-tier">${courseTier} Tier</span>` : ''}
          <span class="pill pill-duration">${duration}</span>
        </div>

        <div class="expedition-title">${tripName}</div>
        <div class="expedition-sub">Party Size: ${pax} ${pax === 1 ? 'Person (Solo)' : 'Persons (Group)'} • Invoice ID: ${invoiceId}</div>

        <table class="details-table">
          <tr>
            <td class="label-cell">Rendezvous Date:</td>
            <td class="value-cell">${rendezvousDate} (Day 01)</td>
          </tr>
          <tr>
            <td class="label-cell">Transit / Pickup Hub:</td>
            <td class="value-cell">${pickupLocation}</td>
          </tr>
          <tr>
            <td class="label-cell">Package Sub-Total:</td>
            <td class="value-cell">₹${formatINR(totalAmount)}</td>
          </tr>
          ${discount > 0 ? `
          <tr>
            <td class="label-cell">Discount Applied:</td>
            <td class="value-cell" style="color: #059669;">- ₹${formatINR(discount)}</td>
          </tr>` : ''}
          <tr>
            <td class="label-cell">Advance Deposit Received:</td>
            <td class="value-cell" style="color: #059669;">- ₹${formatINR(advancePaid)}</td>
          </tr>
        </table>
      </div>

      <!-- BALANCE PAYABLE CARD -->
      <div class="balance-card">
        <p class="balance-label">Remaining Balance Payable on Rendezvous</p>
        <div class="balance-amount">₹${formatINR(remainingDue)}</div>
        <p class="balance-sub">Settlement Due Date: ${rendezvousDate} (Payable on Day 01 arrival via UPI / Cash)</p>
      </div>

      <!-- OPERATIONAL SCHEDULE & CUSTOM ITINERARY NOTES -->
      <div class="section-title">Expedition & Operational Schedule</div>
      <div class="note-box">
        <strong>${isCustomized ? 'Bespoke Itinerary & Custom Pacing Clause:' : 'Standard Route & Forest Protocol:'}</strong><br>
        ${operationalNote || 'Standard mountain protocol operating under regional forest clearance and national park guidelines. Includes designated campsite allocations and strict Leave-No-Trace rules.'}
      </div>

      <!-- GEAR & PREPARATION CHECKLIST -->
      <div class="section-title">Essential Gear & Preparation Advisory</div>
      <div class="booking-card" style="padding: 16px 20px; margin-bottom: 24px;">
        <ul class="checklist-list">
          ${preset.gearChecklist.map(item => `<li>${item}</li>`).join('')}
        </ul>
      </div>

      <!-- TERMS & CONDITIONS NOTE -->
      <div style="font-size: 11px; line-height: 1.5; color: #6B7280; padding: 0 4px 16px 4px;">
        <strong>Terms & Conditions:</strong> Full settlement is mandatory on Day 01 at the pickup hub. Team Olixora operates under dynamic mountain safety standards and does not compensate for route alterations resulting from extreme weather, natural phenomena, or regional road closures.
      </div>

      <!-- INVOICE DOWNLOAD BUTTON -->
      ${invoicePdfUrl ? `
      <div class="cta-area">
        <a href="${invoicePdfUrl}" class="download-btn" target="_blank">
          View &amp; Download Invoice PDF
        </a>
      </div>` : ''}

    </div>

    <!-- BRAND FOOTER -->
    <div class="footer">
      <strong>Team Olixora</strong> • Giridih, Jharkhand – 815301<br>
      Official Support: <strong>info@olixoratravels.com</strong> | High-Altitude Alpine Operations &amp; Ski Expeditions<br>
      © ${new Date().getFullYear()} Olixora. All rights reserved.
    </div>

  </div>
</body>
</html>`;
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
