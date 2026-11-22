/**
 * OlixoraCRM - Campaign Email Engine & Personalization System
 * 
 * Generates ultra-modern, responsive, personalized campaign emails
 * structured with executive typography and Olixora brand standards.
 * 
 * Tagline: "Plan Less, Explore More"
 * Brand Theme: Deep Forest Green (#054E2B / #1E5338) & Obsidian (#111827 / #0F172A)
 */

import { CANVA_LOGO_B64 } from '../assets/embedded_assets.js';
import { 
  resolvePackageDescription, 
  resolvePickupLocation, 
  resolveCustomerTrip 
} from './exportService.js';

export const CAMPAIGN_PRESETS = {
  EARLY_BIRD: {
    id: 'EARLY_BIRD',
    label: '🏔️ Upcoming Expedition Launch (Early Bird)',
    subject: '🏔️ Priority Access: Upcoming Himalayan High-Altitude Expeditions | Olixora',
    headline: 'The High Himalayas Are Calling for Next Season',
    bodyText: `Dear {{first_name}},

As the seasons turn across the Garhwal, Pir Panjal, and Zanskar ranges, team Olixora is opening priority early-bird departure windows for our core traveler community.

Whether you are looking to summit the snow ridges of Kedarkantha, experience deep powder in Gulmarg, or push your altitude horizons across Chandrashila, our certified mountain leaders and alpine safety frameworks are ready.

Slots for fixed departures are strictly capped at 12 to 15 pax per expedition to preserve true wilderness immersion and unimpromised logistics.`,
    buttonText: 'Explore Upcoming Departures',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'EXPEDITION DISPATCH • PRIORITY ACCESS'
  },
  ALUMNI_REUNION: {
    id: 'ALUMNI_REUNION',
    label: '🎖️ Mountain Alumni Reunion & Loyalty Privilege',
    subject: '🎖️ Welcome Back to the High Himalayas, {{first_name}} | Alumni Privilege',
    headline: 'Your Next Summit Awaits: Exclusive Returning Traveler Privilege',
    bodyText: `Dear {{first_name}},

It was an absolute privilege having you journey with Olixora on {{package}}. The bonds forged on alpine trails and mountain ridges remain for a lifetime.

As a member of our verified mountain alumni, you unlock an exclusive 10% loyalty credit on all upcoming Himalayan expeditions and advanced ski training programs.

Our operational leads have mapped out prime weather windows for the upcoming season, with your preferred transit hub ({{transit_hub}}) fully mobilized.`,
    buttonText: 'Claim Your Alumni Privilege',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'ALUMNI PRIVILEGE • RETURNING TRAVELER'
  },
  GEAR_PREP: {
    id: 'GEAR_PREP',
    label: '🎒 Mountain Readiness & Essential Gear Guide',
    subject: '🎒 Field Briefing: High-Altitude Packing & Acclimatization for {{package}}',
    headline: 'Preparation Equals Mountain Safety: Your Gear & Fitness Guide',
    bodyText: `Dear {{first_name}},

Preparation is the cornerstone of every successful Himalayan expedition. As you prepare for your journey with Olixora, our lead mountain guides have assembled this essential readiness guide.

Key Priorities Before Departure:
• 3-Layer Clothing Protocol: Moisture-wicking thermal base, insulating mid-layer (fleece/down), and windproof/waterproof hardshell.
• High-Ankle Trekking Boots: Fully broken in with deep lug grip.
• Acclimatization & Aerobic Fitness: Focus on zone-2 cardio and stair climbing with a weighted pack.

Your journey is scheduled with our dedicated operational team standing by at {{transit_hub}}.`,
    buttonText: 'Download Complete Gear Checklist',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'MOUNTAIN ADVISORY • FIELD READINESS'
  },
  CUSTOM_DISPATCH: {
    id: 'CUSTOM_DISPATCH',
    label: '✍️ Custom Bespoke Announcement',
    subject: '{{first_name}}, an important update from Olixora Expeditions',
    headline: 'Official Expedition Announcement',
    bodyText: `Dear {{first_name}},

We are writing to share an important update regarding our upcoming expedition schedules, weather windows, and mountain operations.

At Olixora, our mission is simple: provide transformative mountain experiences with peerless safety standards, certified local leads, and seamless end-to-end logistics.

If you have any questions regarding your dossier or upcoming travels, simply reply directly to this email or connect with your expedition coordinator.`,
    buttonText: 'Visit Olixora Expeditions',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'OFFICIAL DISPATCH • TEAM OLIXORA'
  }
};

/**
 * Interpolates personalization tags in a text string.
 */
export function interpolateCampaignTags(text = '', traveler = {}, trip = null) {
  if (!text) return '';

  const fullName = traveler.name ? traveler.name.trim() : 'Valued Traveler';
  const firstName = fullName.split(' ')[0] || 'Traveler';
  const email = traveler.email ? traveler.email.trim() : 'traveler@contact.olixoratravels.com';
  const phone = traveler.phone || traveler.whatsapp || 'Pending Phone';
  
  const pkg = resolvePackageDescription(traveler, trip);
  const transitHub = resolvePickupLocation(traveler, trip);

  let travelDates = 'Upcoming Season';
  if (traveler.dates_unconfirmed) {
    travelDates = 'Dates Flexible';
  } else if (traveler.travel_start_date) {
    travelDates = traveler.travel_end_date 
      ? `${traveler.travel_start_date} to ${traveler.travel_end_date}` 
      : traveler.travel_start_date;
  } else if (trip?.start_date) {
    travelDates = `${trip.start_date} to ${trip.end_date || ''}`;
  }

  const status = traveler.status || 'Registered Traveler';
  const tagline = 'Plan Less, Explore More';

  return text
    .replace(/\{\{first_name\}\}/gi, firstName)
    .replace(/\{\{name\}\}/gi, fullName)
    .replace(/\{\{full_name\}\}/gi, fullName)
    .replace(/\{\{email\}\}/gi, email)
    .replace(/\{\{phone\}\}/gi, phone)
    .replace(/\{\{package\}\}/gi, pkg)
    .replace(/\{\{transit_hub\}\}/gi, transitHub)
    .replace(/\{\{pickup_location\}\}/gi, transitHub)
    .replace(/\{\{travel_dates\}\}/gi, travelDates)
    .replace(/\{\{status\}\}/gi, status)
    .replace(/\{\{tagline\}\}/gi, tagline);
}

/**
 * Generates branded HTML email for an individual campaign recipient.
 */
export function generateCampaignEmailHtml({
  traveler = {},
  trip = null,
  subject = '',
  headline = '',
  bodyText = '',
  buttonText = 'Explore Expeditions',
  buttonUrl = 'https://olixoratravels.com',
  badgeText = 'EXPEDITION DISPATCH',
  theme = 'dark'
}) {
  const isDark = theme === 'dark';
  const resolvedPkg = resolvePackageDescription(traveler, trip);
  const resolvedHub = resolvePickupLocation(traveler, trip);

  const personalizedSubject = interpolateCampaignTags(subject, traveler, trip);
  const personalizedHeadline = interpolateCampaignTags(headline, traveler, trip);
  const personalizedBody = interpolateCampaignTags(bodyText, traveler, trip);
  const personalizedButtonText = interpolateCampaignTags(buttonText, traveler, trip);

  // Convert plain newlines in body to formatted HTML paragraphs
  const bodyParagraphs = personalizedBody
    .split(/\n\n+/)
    .map(p => `<p style="margin: 0 0 16px 0; font-size: 14.5px; line-height: 1.65; color: ${isDark ? '#E2E8F0' : '#334155'};">${p.replace(/\n/g, '<br/>')}</p>`)
    .join('');

  // Styles configuration
  const pageBg = isDark ? '#070908' : '#F1F5F2';
  const cardBg = isDark ? '#0E1310' : '#FFFFFF';
  const borderCol = isDark ? '#1C2920' : '#E2E8F0';
  const textMain = isDark ? '#F8FAFC' : '#0F172A';
  const textMuted = isDark ? '#94A3B8' : '#64748B';
  const accentGreen = '#054E2B';
  const sageGlow = isDark ? '#1E5338' : '#D1E7DD';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${personalizedSubject}</title>
</head>
<body style="margin:0; padding:0; background-color:${pageBg}; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing:antialiased; color:${textMain};">
  <center style="width:100%; table-layout:fixed; background-color:${pageBg}; padding-top:28px; padding-bottom:40px;">
    
    <!-- Container (Max 600px standard email layout) -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px; margin:0 auto; background-color:${cardBg}; border:1px solid ${borderCol}; border-radius:18px; overflow:hidden; box-shadow:0 12px 36px rgba(0,0,0,${isDark ? '0.5' : '0.08'});">
      
      <!-- 1. Header Bar: Brand Logo & Tagline -->
      <tr>
        <td style="padding: 24px 28px 18px 28px; background: ${isDark ? '#080C09' : '#FAFCFA'}; border-bottom: 1px solid ${borderCol}; text-align: center;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td align="center">
                ${CANVA_LOGO_B64 ? `<img src="${CANVA_LOGO_B64}" alt="Olixora Expeditions" width="150" style="display:block; margin:0 auto 10px auto; max-width:160px; height:auto; border:0;" />` : `<h2 style="margin:0 0 4px 0; color:#1E5338; font-size:22px; font-weight:700; letter-spacing:-0.5px;">OLIXORA</h2>`}
                <div style="font-size: 10px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #1E5338;">
                  Plan Less, Explore More
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- 2. Hero Capsule & Badge -->
      <tr>
        <td style="padding: 28px 32px 16px 32px; background: linear-gradient(180deg, ${isDark ? '#101B14' : '#EAF4EE'} 0%, ${cardBg} 100%);">
          <div style="display:inline-block; padding: 4px 12px; border-radius: 9999px; background: ${isDark ? 'rgba(5,78,43,0.5)' : '#D6EADF'}; border: 1px solid rgba(30,83,56,0.3); font-size: 10px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: ${isDark ? '#34D399' : '#054E2B'}; margin-bottom: 14px;">
            ${badgeText}
          </div>
          <h1 style="margin: 0; font-size: 23px; line-height: 1.3; font-weight: 700; color: ${textMain}; letter-spacing: -0.4px;">
            ${personalizedHeadline}
          </h1>
        </td>
      </tr>

      <!-- 3. Primary Body Content -->
      <tr>
        <td style="padding: 10px 32px 24px 32px;">
          ${bodyParagraphs}
        </td>
      </tr>

      <!-- 4. Recipient Tailored Expedition Context Card -->
      <tr>
        <td style="padding: 0 32px 28px 32px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${isDark ? '#141E18' : '#F8FAFC'}; border: 1px solid ${isDark ? '#23382B' : '#E2E8F0'}; border-radius: 12px; padding: 16px 20px;">
            <tr>
              <td style="padding-bottom: 8px;">
                <span style="font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: ${textMuted}; display: block;">
                  Traveler Dossier Reference
                </span>
                <span style="font-size: 13.5px; font-weight: 700; color: ${textMain};">
                  ${traveler.name || 'Anonymous Traveler'}
                </span>
              </td>
            </tr>
            <tr>
              <td style="border-top: 1px solid ${isDark ? '#1F3325' : '#E2E8F0'}; padding-top: 10px;">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td width="50%" style="font-size: 11.5px; color: ${textMuted};">
                      Assigned Expedition: <strong style="color:${isDark ? '#34D399' : '#054E2B'};">${resolvedPkg}</strong>
                    </td>
                    <td width="50%" align="right" style="font-size: 11.5px; color: ${textMuted};">
                      Base Transit Hub: <strong style="color:${textMain};">${resolvedHub}</strong>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- 5. Primary Call to Action Button -->
      <tr>
        <td align="center" style="padding: 0 32px 32px 32px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="border-radius: 12px; background-color: #054E2B;">
                <a href="${buttonUrl}" target="_blank" style="display: inline-block; padding: 13px 30px; font-size: 13px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 12px; letter-spacing: 0.2px;">
                  ${personalizedButtonText} &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- 6. Alpine Ethos & Legal Footnote -->
      <tr>
        <td style="padding: 24px 32px; background: ${isDark ? '#070A08' : '#F8FAFC'}; border-top: 1px solid ${borderCol}; text-align: center;">
          <p style="margin: 0 0 10px 0; font-size: 11px; line-height: 1.5; color: ${textMuted};">
            You are receiving this communication because you are registered as an active traveler or expedition lead in the Olixora CRM database.
          </p>
          <div style="font-size: 10.5px; color: ${textMuted}; font-weight: 500;">
            Olixora Expeditions &bull; Dehradun / Srinagar Operational Bases &bull; 
            <a href="mailto:bookings@olixoratravels.com" style="color: ${isDark ? '#34D399' : '#054E2B'}; text-decoration: none;">bookings@olixoratravels.com</a>
          </div>
          <div style="margin-top: 8px; font-size: 10px; color: ${textMuted}; letter-spacing: 1px; text-transform: uppercase;">
            Plan Less, Explore More &bull; &copy; ${new Date().getFullYear()} Olixora
          </div>
        </td>
      </tr>

    </table>

  </center>
</body>
</html>`;
}

/**
 * Generates clean plain text version for SMS or text-mode mailers.
 */
export function generateCampaignPlainText({
  traveler = {},
  trip = null,
  subject = '',
  headline = '',
  bodyText = '',
  buttonText = 'Explore Expeditions',
  buttonUrl = 'https://olixoratravels.com'
}) {
  const pSubject = interpolateCampaignTags(subject, traveler, trip);
  const pHeadline = interpolateCampaignTags(headline, traveler, trip);
  const pBody = interpolateCampaignTags(bodyText, traveler, trip);
  const pButton = interpolateCampaignTags(buttonText, traveler, trip);
  const resolvedPkg = resolvePackageDescription(traveler, trip);

  return `OLIXORA EXPEDITIONS | Plan Less, Explore More
Subject: ${pSubject}

${pHeadline}
--------------------------------------------------

${pBody}

Assigned Expedition: ${resolvedPkg}
Action: ${pButton} -> ${buttonUrl}

--------------------------------------------------
Olixora Expeditions • Plan Less, Explore More
Himalayan Operations Base • bookings@olixoratravels.com • https://olixoratravels.com
`;
}
