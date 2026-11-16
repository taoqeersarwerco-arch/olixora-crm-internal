/**
 * Olixora CRM - Invoice Service & ID Sequencing Engine
 * 
 * Manages invoice ID tracking, auto-progression (+1), and traveler-specific invoice settings.
 * Baseline watermark is INV-250410 (matching the reference Canva invoice).
 */

export const BASELINE_MIN_INVOICE_NUM = 250410;

/**
 * Extracts prefix and integer sequence number from any invoice string format.
 * Examples: "INV-250410", "#INV-250410", "INV250410", "INV-TEST-250410"
 */
export function extractInvoiceNumber(invoiceStr) {
  if (!invoiceStr || typeof invoiceStr !== 'string') return null;
  const clean = invoiceStr.trim().replace(/^#/, '');

  // Match standard prefix + number: e.g. "INV-250410" or "INV250410"
  const standardMatch = clean.match(/^([A-Za-z]+(?:-[A-Za-z]+)?-?)(\d+)$/);
  if (standardMatch) {
    const num = parseInt(standardMatch[2], 10);
    if (!isNaN(num)) {
      return {
        prefix: 'INV-',
        num: num,
        raw: clean
      };
    }
  }

  // Fallback: extract last 4+ consecutive digits
  const digitMatch = clean.match(/(\d{4,})/g);
  if (digitMatch && digitMatch.length > 0) {
    const lastDigits = digitMatch[digitMatch.length - 1];
    const num = parseInt(lastDigits, 10);
    if (!isNaN(num)) {
      return {
        prefix: 'INV-',
        num: num,
        raw: clean
      };
    }
  }

  return null;
}

/**
 * Finds the highest invoice ID recorded across Supabase customer records and local tracking.
 */
export function getLastInvoiceId(customers = []) {
  let highestNum = BASELINE_MIN_INVOICE_NUM;

  // 1. Scan database customer records
  if (Array.isArray(customers)) {
    for (const c of customers) {
      if (c && c.invoice_number) {
        const parsed = extractInvoiceNumber(c.invoice_number);
        if (parsed && parsed.num > highestNum) {
          highestNum = parsed.num;
        }
      }
    }
  }

  // 2. Scan localStorage tracking (records custom 3rd-party or studio-generated IDs)
  try {
    const saved = localStorage.getItem('olixora_last_invoice_id');
    if (saved) {
      const parsed = extractInvoiceNumber(saved);
      if (parsed && parsed.num > highestNum) {
        highestNum = parsed.num;
      }
    }
  } catch (e) {
    // Ignore localStorage errors
  }

  return `INV-${highestNum}`;
}

/**
 * Calculates the next progressional invoice ID (e.g. INV-250410 -> INV-250411).
 * Detects the highest ID from database records, third-party manual entries, and local tracking.
 */
export function getNextInvoiceId(customers = [], customCandidate = null) {
  let highestNum = BASELINE_MIN_INVOICE_NUM;

  // 1. Check customCandidate if provided (e.g. user typed a third-party ID in Studio)
  if (customCandidate) {
    const parsed = extractInvoiceNumber(customCandidate);
    if (parsed && parsed.num > highestNum) {
      highestNum = parsed.num;
    }
  }

  // 2. Check all customer records in database
  if (Array.isArray(customers)) {
    for (const c of customers) {
      if (c && c.invoice_number) {
        const parsed = extractInvoiceNumber(c.invoice_number);
        if (parsed && parsed.num > highestNum) {
          highestNum = parsed.num;
        }
      }
    }
  }

  // 3. Check localStorage tracking
  try {
    const saved = localStorage.getItem('olixora_last_invoice_id');
    if (saved) {
      const parsed = extractInvoiceNumber(saved);
      if (parsed && parsed.num > highestNum) {
        highestNum = parsed.num;
      }
    }
  } catch (e) {}

  const nextNum = highestNum + 1;
  return `INV-${nextNum}`;
}

/**
 * Records an invoice ID into CRM tracking.
 * If user creates or enters a custom invoice ID (e.g. INV-250420 from Canva/3rd party),
 * this stores it so that all subsequent invoices automatically sequence +1 from it.
 */
export function recordGeneratedInvoiceId(invoiceId) {
  if (!invoiceId || typeof invoiceId !== 'string') return;
  const parsed = extractInvoiceNumber(invoiceId);
  if (!parsed) return;

  try {
    const currentLast = getLastInvoiceId([]);
    const currParsed = extractInvoiceNumber(currentLast);
    
    // Only update if greater or equal to current highest
    if (!currParsed || parsed.num >= currParsed.num) {
      localStorage.setItem('olixora_last_invoice_id', `INV-${parsed.num}`);
    }
  } catch (e) {}
}

/**
 * Persistence helpers for traveler-specific invoice settings (Booking Type, Tier, Hub, etc.)
 */
export function saveTravelerInvoiceSettings(customerId, settings) {
  if (!customerId) return;
  try {
    const key = `olixora_invoice_settings_${customerId}`;
    localStorage.setItem(key, JSON.stringify(settings));
  } catch (e) {}
}

export function getTravelerInvoiceSettings(customerId) {
  if (!customerId) return null;
  try {
    const key = `olixora_invoice_settings_${customerId}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

