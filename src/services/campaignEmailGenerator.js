/**
 * OlixoraCRM - Creative Email Engine & Code Injection System
 * 
 * Enables full-fidelity manual HTML/CSS code injection for editorial,
 * high-prestige newsletters inspired by Bose Scope, Apple Pro, and Oura.
 * 
 * Supports universal tag interpolation ({{first_name}}, {{package}}, {{transit_hub}}, etc.)
 * Tagline: "Plan Less, Explore More"
 */

import { CANVA_LOGO_B64 } from '../assets/embedded_assets.js';
import { 
  resolvePackageDescription, 
  resolvePickupLocation, 
  resolveCustomerTrip 
} from './exportService.js';

/**
 * Editorial Starter Templates for Code Injection
 * Modeled after the Bose Scope, Oura, and Apple minimalist layouts from the user references.
 */
export const LUXURY_CODE_STARTERS = {
  SCOPE_EDITORIAL: {
    id: 'SCOPE_EDITORIAL',
    name: '🎧 Scope Editorial (Bose / Dark & Alabaster Hybrid)',
    description: 'High-contrast dark hero header, clean editorial body, 2-column mountain specs, and bento cards.',
    defaultSubject: '🏔️ Our Finest Expedition Windows Yet | {{first_name}}, Priority Access for {{package}}',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Olixora Expeditions</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EAECEB; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <center style="width: 100%; table-layout: fixed; background-color: #EAECEB; padding: 30px 10px 50px 10px;">
    
    <!-- Email Master Container (600px Max) -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 16px 40px rgba(0,0,0,0.08); border: 1px solid #D5D8D6;">
      
      <!-- 1. DARK HERO SECTION (Scope / Bose Aesthetic) -->
      <tr>
        <td style="background-color: #0B0E0C; padding: 36px 32px 36px 32px; text-align: center;">
          <div style="font-size: 11px; font-weight: 700; letter-spacing: 2.5px; text-transform: uppercase; color: #10B981; margin-bottom: 12px;">
            OLIXORA EXPEDITIONS &bull; {{tagline}}
          </div>
          <h1 style="margin: 0 0 12px 0; font-size: 26px; line-height: 1.25; font-weight: 800; color: #FFFFFF; letter-spacing: -0.5px; text-transform: uppercase;">
            OUR FINEST EXPEDITION<br/>WINDOWS YET.
          </h1>
          <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #94A3B8;">
            High-Altitude Alpine Immersion &bull; Certified Guiding &bull; Zero Logistical Drag
          </p>
          <div style="display: inline-block; padding: 8px 18px; border-radius: 9999px; background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); font-size: 11px; font-weight: 700; color: #34D399; letter-spacing: 0.5px;">
            EXCLUSIVE DISPATCH FOR {{first_name}}
          </div>
        </td>
      </tr>

      <!-- 2. EDITORIAL INTRO BODY -->
      <tr>
        <td style="padding: 36px 32px 20px 32px; background-color: #FFFFFF;">
          <h2 style="margin: 0 0 14px 0; font-size: 19px; line-height: 1.35; font-weight: 700; color: #111827;">
            Welcome to the High Trail, {{first_name}}.
          </h2>
          <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.7; color: #4B5563;">
            The snowpack is setting across the higher ridges. Whether your next milestone is summiting the ridgelines of <strong>{{package}}</strong> or pioneering untouched lines in the alpine backcountry, our operational fleet is fully mobilized.
          </p>
          <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.7; color: #4B5563;">
            Departing from our primary mountain gateway at <strong>{{transit_hub}}</strong>, all upcoming departures operate with capped party sizes, private heated dining domes, and full UIAA-certified safety protocols.
          </p>
        </td>
      </tr>

      <!-- 3. BENTO SPECS MODULE (Two-Column Tabular Grid) -->
      <tr>
        <td style="padding: 0 32px 28px 32px; background-color: #FFFFFF;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #F8FAF9; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px 20px;">
            <tr>
              <td colspan="2" style="padding-bottom: 12px; border-bottom: 1px solid #E2E8F0;">
                <span style="font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #054E2B;">
                  TECHNICAL SPECIFICATIONS &bull; {{package}}
                </span>
              </td>
            </tr>
            <tr>
              <td width="50%" style="padding-top: 14px; vertical-align: top;">
                <div style="font-size: 11px; color: #64748B; font-weight: 500;">TRANSIT HUB</div>
                <div style="font-size: 13.5px; font-weight: 700; color: #111827; margin-top: 2px;">{{transit_hub}}</div>
              </td>
              <td width="50%" style="padding-top: 14px; vertical-align: top;">
                <div style="font-size: 11px; color: #64748B; font-weight: 500;">EXPEDITION WINDOW</div>
                <div style="font-size: 13.5px; font-weight: 700; color: #111827; margin-top: 2px;">{{travel_dates}}</div>
              </td>
            </tr>
            <tr>
              <td width="50%" style="padding-top: 12px; vertical-align: top;">
                <div style="font-size: 11px; color: #64748B; font-weight: 500;">SAFETY RATIO</div>
                <div style="font-size: 13.5px; font-weight: 700; color: #111827; margin-top: 2px;">1:4 Lead-to-Traveler</div>
              </td>
              <td width="50%" style="padding-top: 12px; vertical-align: top;">
                <div style="font-size: 11px; color: #64748B; font-weight: 500;">DOSSIER STATUS</div>
                <div style="font-size: 13.5px; font-weight: 700; color: #054E2B; margin-top: 2px;">{{status}}</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- 4. PRIMARY CALL TO ACTION -->
      <tr>
        <td align="center" style="padding: 0 32px 36px 32px; background-color: #FFFFFF;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="border-radius: 12px; background-color: #054E2B;">
                <a href="https://olixoratravels.com" target="_blank" style="display: inline-block; padding: 14px 36px; font-size: 13px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 12px; letter-spacing: 0.5px; text-transform: uppercase;">
                  RESERVE YOUR EXPEDITION WINDOW &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- 5. LUXURY MINIMAL FOOTER -->
      <tr>
        <td style="padding: 24px 32px; background-color: #0B0E0C; text-align: center;">
          <div style="font-size: 11px; color: #94A3B8;">
            Olixora Expeditions &bull; <a href="mailto:bookings@olixoratravels.com" style="color: #34D399; text-decoration: none;">bookings@olixoratravels.com</a>
          </div>
          <div style="margin-top: 6px; font-size: 10px; color: #64748B; letter-spacing: 1px; text-transform: uppercase;">
            PLAN LESS, EXPLORE MORE &bull; REF: #{{id}}
          </div>
        </td>
      </tr>

    </table>

  </center>
</body>
</html>`
  },

  OURA_OBSIDIAN: {
    id: 'OURA_OBSIDIAN',
    name: '💍 Obsidian Telemetry (Oura Ring Style)',
    description: 'Pitch-black theme, neon emerald metrics, subtle glassmorphic borders, and high-altitude stats.',
    defaultSubject: 'Your Alpine Telemetry & Horizon Report, {{first_name}} | Olixora',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Olixora Telemetry</title>
</head>
<body style="margin: 0; padding: 0; background-color: #050806; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #FFFFFF;">
  <center style="width: 100%; table-layout: fixed; background-color: #050806; padding: 32px 10px 48px 10px;">
    
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #0A0F0C; border-radius: 20px; overflow: hidden; border: 1px solid #1E2D23;">
      
      <!-- Obsidian Header -->
      <tr>
        <td style="padding: 36px 32px 24px 32px; text-align: center; border-bottom: 1px solid #141E18;">
          <span style="font-size: 10px; font-weight: 700; letter-spacing: 3px; color: #10B981; text-transform: uppercase;">
            ALPINE READINESS DOSSIER
          </span>
          <h1 style="margin: 12px 0 6px 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; color: #FFFFFF;">
            SUMMIT TELEMETRY
          </h1>
          <p style="margin: 0; font-size: 13px; color: #64748B;">
            Personalized Readiness for {{first_name}} &bull; {{package}}
          </p>
        </td>
      </tr>

      <!-- Metric Highlight Triplet -->
      <tr>
        <td style="padding: 28px 32px 20px 32px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td width="33.3%" style="padding: 6px;">
                <div style="background-color: #111A15; border: 1px solid #1E2E25; border-radius: 12px; padding: 16px 12px; text-align: center;">
                  <div style="font-size: 20px; font-weight: 800; color: #10B981;">100%</div>
                  <div style="font-size: 10px; color: #94A3B8; text-transform: uppercase; margin-top: 4px; letter-spacing: 0.5px;">Oxygen Purity</div>
                </div>
              </td>
              <td width="33.3%" style="padding: 6px;">
                <div style="background-color: #111A15; border: 1px solid #1E2E25; border-radius: 12px; padding: 16px 12px; text-align: center;">
                  <div style="font-size: 20px; font-weight: 800; color: #F59E0B;">UIAA</div>
                  <div style="font-size: 10px; color: #94A3B8; text-transform: uppercase; margin-top: 4px; letter-spacing: 0.5px;">Certified Lead</div>
                </div>
              </td>
              <td width="33.3%" style="padding: 6px;">
                <div style="background-color: #111A15; border: 1px solid #1E2E25; border-radius: 12px; padding: 16px 12px; text-align: center;">
                  <div style="font-size: 20px; font-weight: 800; color: #60A5FA;">{{transit_hub}}</div>
                  <div style="font-size: 10px; color: #94A3B8; text-transform: uppercase; margin-top: 4px; letter-spacing: 0.5px;">Transit Base</div>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Primary Action -->
      <tr>
        <td align="center" style="padding: 0 32px 36px 32px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="border-radius: 12px; background-color: #054E2B;">
                <a href="https://olixoratravels.com" target="_blank" style="display: inline-block; padding: 15px 36px; font-size: 13px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 12px; letter-spacing: 0.5px; text-transform: uppercase;">
                  CLAIM YOUR ALUMNI EXPEDITION CREDIT &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Footer -->
      <tr>
        <td style="padding: 24px 32px; background-color: #060907; border-top: 1px solid #141E18; text-align: center;">
          <div style="font-size: 11px; color: #64748B;">
            Olixora Expeditions &bull; <a href="mailto:bookings@olixoratravels.com" style="color: #34D399; text-decoration: none;">bookings@olixoratravels.com</a>
          </div>
          <div style="margin-top: 6px; font-size: 10px; color: #475569; letter-spacing: 1px; text-transform: uppercase;">
            PLAN LESS, EXPLORE MORE
          </div>
        </td>
      </tr>

    </table>

  </center>
</body>
</html>`
  },

  APPLE_SWISS_MINIMAL: {
    id: 'APPLE_SWISS_MINIMAL',
    name: '🍏 Swiss Minimalist (AirPods Max / Apple Style)',
    description: 'Clean monochrome layout, bold grotesque typography, generous whitespace, and pure technical specs.',
    defaultSubject: '{{package}}. Ready for departure, {{first_name}}.',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Olixora Minimal</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5F5F7; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1D1D1F;">
  <center style="width: 100%; table-layout: fixed; background-color: #F5F5F7; padding: 32px 10px 48px 10px;">
    
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 580px; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #D2D2D7;">
      
      <!-- Brand Minimal Header -->
      <tr>
        <td style="padding: 36px 36px 16px 36px; border-bottom: 1px solid #E5E5EA;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="font-size: 13px; font-weight: 700; letter-spacing: -0.2px; color: #1D1D1F;">OLIXORA</td>
              <td align="right" style="font-size: 11px; font-weight: 600; color: #86868B; text-transform: uppercase; letter-spacing: 1px;">{{tagline}}</td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Hero Statement -->
      <tr>
        <td style="padding: 40px 36px 24px 36px;">
          <div style="font-size: 12px; font-weight: 600; color: #0071E3; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
            EXPEDITION DOSSIER &bull; {{status}}
          </div>
          <h1 style="margin: 0 0 16px 0; font-size: 32px; line-height: 1.15; font-weight: 700; color: #1D1D1F; letter-spacing: -0.8px;">
            {{package}}.<br/>Engineered for the heights.
          </h1>
          <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #515154;">
            Dear {{first_name}}, every logistical component for your upcoming expedition from <strong>{{transit_hub}}</strong> has been refined for absolute clarity.
          </p>
        </td>
      </tr>

      <!-- Specs Grid -->
      <tr>
        <td style="padding: 0 36px 32px 36px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-top: 1px solid #E5E5EA; border-bottom: 1px solid #E5E5EA; padding: 18px 0;">
            <tr>
              <td width="33%" style="padding: 10px 0;">
                <div style="font-size: 11px; color: #86868B;">DATES</div>
                <div style="font-size: 13px; font-weight: 600; color: #1D1D1F; margin-top: 2px;">{{travel_dates}}</div>
              </td>
              <td width="33%" style="padding: 10px 0;">
                <div style="font-size: 11px; color: #86868B;">BASE HUB</div>
                <div style="font-size: 13px; font-weight: 600; color: #1D1D1F; margin-top: 2px;">{{transit_hub}}</div>
              </td>
              <td width="33%" style="padding: 10px 0;">
                <div style="font-size: 11px; color: #86868B;">RATIO</div>
                <div style="font-size: 13px; font-weight: 600; color: #1D1D1F; margin-top: 2px;">1:4 Guides</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Minimal Pill Button -->
      <tr>
        <td align="center" style="padding: 0 36px 40px 36px;">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0">
            <tr>
              <td align="center" style="border-radius: 9999px; background-color: #0071E3;">
                <a href="https://olixoratravels.com" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 13px; font-weight: 600; color: #FFFFFF; text-decoration: none; border-radius: 9999px;">
                  View Complete Expedition Dossier
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>

      <!-- Minimal Footer -->
      <tr>
        <td style="padding: 24px 36px; background-color: #F5F5F7; border-top: 1px solid #E5E5EA; text-align: center; font-size: 11px; color: #86868B;">
          Olixora Expeditions &bull; Plan Less, Explore More &bull; <a href="mailto:bookings@olixoratravels.com" style="color: #0071E3; text-decoration: none;">bookings@olixoratravels.com</a>
        </td>
      </tr>

    </table>

  </center>
</body>
</html>`
  },

  BLANK_CANVAS: {
    id: 'BLANK_CANVAS',
    name: '⚡ Blank Injection Canvas (Clean HTML/CSS/JS Sandbox)',
    description: 'Empty starter with tag placeholders. Inject any HTML, CSS, SVG, or embedded components.',
    defaultSubject: 'Expedition Dispatch from Team Olixora for {{first_name}}',
    code: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    /* Inlined CSS styles go here */
    body { margin: 0; padding: 20px; font-family: sans-serif; background: #0E1310; color: #FFFFFF; }
    .card { max-width: 580px; margin: 0 auto; background: #141C16; padding: 32px; border-radius: 16px; border: 1px solid #233527; }
    .btn { display: inline-block; padding: 12px 28px; background: #054E2B; color: #FFFFFF; text-decoration: none; border-radius: 10px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="card">
    <h1 style="color: #34D399;">Hello {{first_name}}</h1>
    <p>This is a custom campaign for <strong>{{package}}</strong>.</p>
    <p>Transit Hub: <strong>{{transit_hub}}</strong> | Dates: <strong>{{travel_dates}}</strong></p>
    <a href="https://olixoratravels.com" class="btn">Explore Expeditions &rarr;</a>
    <p style="margin-top: 24px; font-size: 11px; color: #64748B;">Plan Less, Explore More &bull; Team Olixora</p>
  </div>
</body>
</html>`
  }
};

/**
 * Backward compatibility presets for earlier invocations
 */
export const CAMPAIGN_PRESETS = {
  EARLY_BIRD: {
    id: 'EARLY_BIRD',
    label: '🏔️ Upcoming Expedition Launch (Early Bird)',
    subject: '🏔️ Priority Access: Upcoming Himalayan High-Altitude Expeditions | Olixora',
    headline: 'The High Himalayas Are Calling for Next Season',
    bodyText: `Dear {{first_name}},\n\nAs the seasons turn across the Garhwal, Pir Panjal, and Zanskar ranges, team Olixora is opening priority early-bird departure windows for our core traveler community.\n\nWhether you are looking to summit the snow ridges of Kedarkantha, experience deep powder in Gulmarg, or push your altitude horizons across Chandrashila, our certified mountain leaders and alpine safety frameworks are ready.\n\nSlots for fixed departures are strictly capped at 12 to 15 pax per expedition to preserve true wilderness immersion and uncompromised logistics.`,
    buttonText: 'Explore Upcoming Departures',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'EXPEDITION DISPATCH • PRIORITY ACCESS'
  },
  ALUMNI_REUNION: {
    id: 'ALUMNI_REUNION',
    label: '🎖️ Mountain Alumni Reunion & Loyalty Privilege',
    subject: '🎖️ Welcome Back to the High Himalayas, {{first_name}} | Alumni Privilege',
    headline: 'Your Next Summit Awaits: Exclusive Returning Traveler Privilege',
    bodyText: `Dear {{first_name}},\n\nHaving conquered the trails with us previously, you know what sets an Olixora expedition apart: razor-sharp safety, alpine culinary excellence, and unmatched companionship.\n\nWe are pleased to extend an exclusive Alumni Credit applicable to any upcoming 2026-2027 departure.`,
    buttonText: 'Claim Your Alumni Expedition Credit',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'ALUMNI EXCLUSIVE • EXPEDITION PRIVILEGE'
  },
  GEAR_PREP: {
    id: 'GEAR_PREP',
    label: '🎒 Winter Expedition Gear & Packing Guide',
    subject: '🎒 Crucial Gear & Acclimatization Briefing for Your Upcoming Expedition',
    headline: 'Essential Winter Packing & High-Altitude Acclimatization Protocol',
    bodyText: `Dear {{first_name}},\n\nProper gear preparation is the bedrock of safety and summit success in high-altitude environments.\n\nOur expedition leaders have compiled the definitive packing checklist covering three-layer thermal systems, UIAA crampon fitments, and high-altitude hydration strategies.`,
    buttonText: 'Download Official Packing Checklist',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'FIELD BRIEFING • TECHNICAL GEAR'
  },
  CUSTOM_DISPATCH: {
    id: 'CUSTOM_DISPATCH',
    label: '✉️ Custom Executive Dispatch',
    subject: 'Expedition Dispatch from Team Olixora for {{first_name}}',
    headline: 'Personalized Mountain Dispatch',
    bodyText: `Dear {{first_name}},\n\nWe are finalizing departure logistics for your upcoming mountain experience.\n\nPlease review your transit arrangements and let our base operations know if you require bespoke rental gear or special dietary allocations.`,
    buttonText: 'Contact Expedition Leader',
    buttonUrl: 'https://olixoratravels.com',
    badge: 'OPERATIONAL DISPATCH'
  }
};

/**
 * Universal Personalization Tag Interpolator
 * Replaces tags anywhere in arbitrary HTML, CSS, attributes, or script strings.
 */
export function interpolateCampaignTags(code = '', traveler = {}, trip = null) {
  if (!code) return '';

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
  const travelerId = traveler.id || 'CUST';

  return code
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
    .replace(/\{\{id\}\}/gi, travelerId)
    .replace(/\{\{tagline\}\}/gi, tagline);
}

/**
 * Strips HTML tags to generate a plain-text version from injected code.
 */
export function generatePlainTextFromHtml(html = '') {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates email HTML: accepts direct injected code OR structured fields.
 */
export function generateCampaignEmailHtml({
  code = null,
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
  if (code) {
    return interpolateCampaignTags(code, traveler, trip);
  }

  // Structured fallback
  const pSubject = interpolateCampaignTags(subject, traveler, trip);
  const pHeadline = interpolateCampaignTags(headline, traveler, trip);
  const pBody = interpolateCampaignTags(bodyText, traveler, trip);
  const pButton = interpolateCampaignTags(buttonText, traveler, trip);
  const resolvedPkg = resolvePackageDescription(traveler, trip);
  const transitHub = resolvePickupLocation(traveler, trip);

  const isDark = theme === 'dark';
  const bgMain = isDark ? '#0B0F0D' : '#F4F5F4';
  const bgCard = isDark ? '#141C16' : '#FFFFFF';
  const textTitle = isDark ? '#FFFFFF' : '#111827';
  const textBody = isDark ? '#CBD5E1' : '#4B5563';
  const cardBorder = isDark ? '#233527' : '#E2E8F0';

  const paragraphsHtml = pBody.split('\n\n').filter(Boolean).map(p => 
    `<p style="margin: 0 0 16px 0; font-size: 14.5px; line-height: 1.7; color: ${textBody}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">${p.replace(/\n/g, '<br/>')}</p>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${pSubject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${bgMain};">
  <center style="width: 100%; table-layout: fixed; background-color: ${bgMain}; padding: 30px 10px 50px 10px;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: ${bgCard}; border-radius: 16px; overflow: hidden; border: 1px solid ${cardBorder};">
      <tr>
        <td style="padding: 32px 32px 24px 32px; text-align: center; background-color: #054E2B;">
          <div style="font-size: 10.5px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #A7F3D0; margin-bottom: 8px;">
            ${badgeText} &bull; Plan Less, Explore More
          </div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF;">
            ${pHeadline}
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding: 32px 32px 24px 32px;">
          ${paragraphsHtml}
          <div style="margin-top: 24px; padding: 16px; border-radius: 10px; background-color: ${isDark ? '#1B261E' : '#F8FAF9'}; border: 1px solid ${cardBorder};">
            <span style="font-size: 12px; font-weight: bold; color: #10B981;">Target Expedition: ${resolvedPkg}</span>
            <div style="font-size: 11px; color: ${textBody}; margin-top: 4px;">Transit Hub: ${transitHub}</div>
          </div>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding: 0 32px 36px 32px;">
          <a href="${buttonUrl}" target="_blank" style="display: inline-block; padding: 13px 32px; font-size: 13px; font-weight: 700; color: #FFFFFF; text-decoration: none; border-radius: 10px; background-color: #054E2B; text-transform: uppercase;">
            ${pButton} &rarr;
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding: 20px 32px; background-color: ${isDark ? '#080C0A' : '#F1F3F2'}; text-align: center; font-size: 11px; color: #64748B;">
          Olixora Expeditions &bull; Plan Less, Explore More &bull; bookings@olixoratravels.com
        </td>
      </tr>
    </table>
  </center>
</body>
</html>`;
}

/**
 * Generates clean plain text version
 */
export function generateCampaignPlainText({
  code = null,
  traveler = {},
  trip = null,
  subject = '',
  headline = '',
  bodyText = '',
  buttonText = 'Explore Expeditions',
  buttonUrl = 'https://olixoratravels.com'
}) {
  if (code) {
    const interpolated = interpolateCampaignTags(code, traveler, trip);
    return generatePlainTextFromHtml(interpolated);
  }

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
