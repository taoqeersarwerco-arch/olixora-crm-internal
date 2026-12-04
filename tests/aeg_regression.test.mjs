import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  interpolateCampaignTags,
  sanitizeCampaignPreviewHtml,
  generateCampaignPlainText,
} from '../src/services/campaignEmailGenerator.js';
import {
  getRecordedPaidAmount,
  isEligibleBookingStatus,
  computeCollectedRevenue,
  computeEligibleBookingsCount,
  computeMonthlySeries,
} from '../src/services/dashboardMetrics.js';
import { fetchAllPaginated } from '../src/services/api.js';
import {
  saveBrandSettings,
  saveFinanceSettings,
  deleteMountainGuide,
} from '../src/services/organizationService.js';

console.log('=== RUNNING A, E, G REGRESSION SUITE ===');

// 1. A1: Campaign preview isolation & escaping
{
  const modalSource = fs.readFileSync('src/components/CampaignComposerModal.jsx', 'utf8');
  assert.ok(modalSource.includes('sandbox=""'), 'CampaignComposerModal iframe must use strict sandbox=""');
  assert.ok(!modalSource.includes('allow-scripts'), 'CampaignComposerModal iframe must not allow scripts');

  const xssTraveler = {
    name: '<img src=x onerror=alert(1)> & "Team"',
    email: 'test@example.com',
  };
  const html = interpolateCampaignTags('<p>Hello <strong>{{name}}</strong></p>', xssTraveler);
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;Team&quot;'), 'HTML interpolation must escape traveler values');
  assert.ok(html.includes('<strong>'), 'Ordinary template markup must be preserved');

  const sanitized = sanitizeCampaignPreviewHtml(
    '<div><p onclick="alert(1)">Hi</p><script>window.evil=1</script><a href="javascript:alert(2)">Link</a></div>'
  );
  assert.ok(!sanitized.includes('<script'), 'sanitizeCampaignPreviewHtml must strip script tags');
  assert.ok(!sanitized.includes('onclick='), 'sanitizeCampaignPreviewHtml must strip inline event handlers');
  assert.ok(!sanitized.includes('javascript:'), 'sanitizeCampaignPreviewHtml must neutralize javascript: URIs');
  assert.ok(sanitized.includes('<p>Hi</p>'), 'Ordinary markup must survive sanitization');

  const plain = generateCampaignPlainText({
    subject: 'Hi {{first_name}}',
    headline: 'Welcome {{name}}',
    bodyText: 'Details for {{name}}',
    traveler: { name: 'Aarav & Co' },
  });
  assert.ok(plain.includes('Aarav & Co'), 'Plain text must not HTML-escape ampersands');
  console.log('✓ A1 passed: passive sandbox, HTML escaping, script stripping, plain-text preserved.');
}

// 2. E1: Dashboard accuracy (zero payments, unpaid leads, discounts, partial payments)
{
  const fixtureCustomers = [
    { id: '1', status: 'Lead', total_amount: 15000, amount_paid: 0, budget: 0, created_at: '2026-11-10', group_size: 2 },
    { id: '2', status: 'Confirmed', total_amount: 12000, budget: 2000, amount_paid: 3000, created_at: '2026-11-12', group_size: 2 },
    { id: '3', status: 'Confirmed', total_amount: 10000, budget: 0, amount_paid: 0, created_at: '2026-11-15', group_size: 1 },
    { id: '4', status: 'Past Traveler', total_amount: 8000, budget: 500, amount_paid: 7500, created_at: '2026-11-20', group_size: 1 },
    { id: '5', status: 'Cancelled', total_amount: 20000, budget: 0, amount_paid: 0, created_at: '2026-11-22', group_size: 3 },
  ];

  assert.equal(getRecordedPaidAmount(fixtureCustomers[0]), 0);
  assert.equal(getRecordedPaidAmount(fixtureCustomers[2]), 0);
  assert.equal(isEligibleBookingStatus('Lead'), false);
  assert.equal(isEligibleBookingStatus('Enquiry'), false);
  assert.equal(isEligibleBookingStatus('Cancelled'), false);
  assert.equal(isEligibleBookingStatus('Confirmed'), true);
  assert.equal(isEligibleBookingStatus('Past Traveler'), true);

  assert.equal(computeCollectedRevenue(fixtureCustomers), 10500, 'Collected revenue must equal recorded amount_paid sum only (3000 + 7500)');
  assert.equal(computeEligibleBookingsCount(fixtureCustomers), 3, 'Only Confirmed/Past Traveler rows count as bookings');

  const series = computeMonthlySeries(fixtureCustomers, 3);
  const nov = series.find((b) => b.key === '2026-11');
  assert.ok(nov, 'November 2026 bucket must exist');
  assert.equal(nov.revenue, 10500, 'Monthly chart revenue must match KPI collected revenue');
  assert.equal(nov.bookings, 3, 'Monthly chart bookings must exclude Lead & Cancelled rows');
  console.log('✓ E1 passed: zero payments, unpaid leads, discounts, partial payments, and chart/KPI consistency verified.');
}

// 3. E2: Pagination & error propagation
{
  const totalRows = Array.from({ length: 1250 }, (_, idx) => ({ id: idx + 1 }));
  let callCount = 0;
  const paged = await fetchAllPaginated(
    async (from, to) => {
      callCount += 1;
      return { data: totalRows.slice(from, to + 1), error: null };
    },
    { pageSize: 500 }
  );
  assert.equal(callCount, 3);
  assert.equal(paged.rows.length, 1250);
  assert.equal(paged.isComplete, true);

  const capped = await fetchAllPaginated(
    async (from, to) => ({ data: totalRows.slice(from, to + 1), error: null }),
    { pageSize: 500, maxPages: 2 }
  );
  assert.equal(capped.rows.length, 1000);
  assert.equal(capped.isComplete, false, 'Must report isComplete=false when maxPages cap is hit');

  await assert.rejects(
    () => fetchAllPaginated(async () => ({ data: null, error: new Error('RLS denied') })),
    /RLS denied/
  );
  console.log('✓ E2 passed: range pagination, completeness flag, and error propagation verified.');
}

// 4. E3: Settings integrity (independent brand vs finance saves & guide deletion error propagation)
{
  const remotePayloads = [];
  const brandRes = await saveBrandSettings(
    { company_name: 'Olixora Alpine', support_email: 'ops@olixora.com' },
    { updateRemote: async (p) => remotePayloads.push(p) }
  );
  assert.equal(brandRes.mode, 'cloud');
  assert.equal(Object.prototype.hasOwnProperty.call(remotePayloads[0], 'bank_details'), false, 'Brand save must not send bank_details');

  const financeRes = await saveFinanceSettings(
    { bank_name: 'HDFC', upi_id: 'olixora@hdfc', advance_amount_default: 1000, terms_text: 'Standard' },
    { updateRemote: async (p) => remotePayloads.push(p) }
  );
  assert.equal(financeRes.mode, 'cloud');
  assert.equal(Object.prototype.hasOwnProperty.call(remotePayloads[1], 'company_name'), false, 'Finance save must not send company_name');

  const localFallbackRes = await saveBrandSettings(
    { company_name: 'Olixora Offline' },
    { updateRemote: async () => { throw new Error('Network offline'); } }
  );
  assert.equal(localFallbackRes.mode, 'local');
  assert.match(localFallbackRes.cloudError, /Network offline/);

  const failingSupabaseMock = {
    from: () => ({
      delete: () => ({
        eq: async () => ({ error: { message: 'Permission denied on mountain_guides' } }),
      }),
    }),
  };
  await assert.rejects(
    () => deleteMountainGuide('uuid-guide-1', failingSupabaseMock),
    /Permission denied on mountain_guides/
  );
  console.log('✓ E3 passed: independent Brand/Finance payloads, local fallback reporting, and guide deletion errors verified.');
}

console.log('=== ALL A, E, G REGRESSION TESTS PASSED ===');
