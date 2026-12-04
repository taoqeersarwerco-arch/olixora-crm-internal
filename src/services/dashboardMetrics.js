/**
 * Pure Dashboard & Reporting metric helpers (E1).
 * Keeps KPI cards, monthly charts, and exports consistent:
 * - Collected revenue sums recorded `amount_paid` ONLY (never falls back to unpaid `total_amount`).
 * - Preserves explicit 0 on unpaid leads and zero-payment bookings.
 * - Counts bookings only for eligible booked/confirmed/completed statuses.
 */

export function parseCurrencyValue(value) {
  if (value === null || value === undefined || value === '') return 0;
  const num = parseFloat(String(value).replace(/[^0-9.-]+/g, ''));
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

export function getRecordedPaidAmount(customer) {
  if (!customer || customer.amount_paid === null || customer.amount_paid === undefined || customer.amount_paid === '') {
    return 0;
  }
  return parseCurrencyValue(customer.amount_paid);
}

export function getNetBookingTotal(customer) {
  const gross = parseCurrencyValue(customer?.total_amount);
  const discount = parseCurrencyValue(customer?.budget);
  return Math.max(0, gross - discount);
}

export function isEligibleBookingStatus(status) {
  const s = String(status || '').toLowerCase().trim();
  if (!s) return false;
  if (s.includes('cancel') || s.includes('drop') || s.includes('lost') || s.includes('reject')) return false;
  if (s.includes('lead') || s.includes('enquir') || s.includes('inquir') || s.includes('talk') || s.includes('new')) return false;
  return s.includes('confirm') || s.includes('book') || s.includes('past') || s.includes('complet');
}

export function computeCollectedRevenue(customers = []) {
  return (customers || []).reduce((sum, c) => sum + getRecordedPaidAmount(c), 0);
}

export function computeEligibleBookingsCount(customers = []) {
  return (customers || []).filter((c) => isEligibleBookingStatus(c?.status)).length;
}

export function computeMonthlySeries(customers = [], monthsCount = 6, parseDateFn) {
  const parseDate =
    parseDateFn ||
    ((dateStr) => {
      if (!dateStr) return null;
      const str = String(dateStr).split('T')[0];
      const parts = str.split('-');
      if (parts.length === 3) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      }
      const d = new Date(dateStr);
      return Number.isNaN(d.getTime()) ? null : d;
    });

  let anchorDate = new Date();
  const validDates = (customers || [])
    .map((c) => parseDate(c.invoice_date || c.created_at || c.travel_start_date))
    .filter(Boolean)
    .sort((a, b) => b - a);
  if (validDates.length > 0) {
    anchorDate = validDates[0];
  }

  const buckets = [];
  const bucketIndexByKey = {};
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      label: d.toLocaleString('en-US', { month: 'short' }),
      fullLabel: d.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
      revenue: 0,
      bookings: 0,
      pax: 0,
      isCurrent: i === 0,
    });
    bucketIndexByKey[key] = buckets.length - 1;
  }

  (customers || []).forEach((c) => {
    const d = parseDate(c.invoice_date || c.created_at || c.travel_start_date);
    if (!d) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const idx = bucketIndexByKey[key];
    if (idx === undefined) return;

    buckets[idx].revenue += getRecordedPaidAmount(c);
    if (isEligibleBookingStatus(c?.status)) {
      buckets[idx].bookings += 1;
      buckets[idx].pax += parseInt(c?.group_size, 10) || 1;
    }
  });

  return buckets;
}
