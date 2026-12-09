import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';

let server: http.Server;
let baseUrl: string;
let authToken = '';

test.before(async () => {
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
      }
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('GET /api/health returns ok and database mode', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const json = (await res.json()) as { status: string; databaseMode: string };
  assert.equal(json.status, 'ok');
  assert.ok(json.databaseMode);
});

test('POST /api/auth/demo logs in demo farmer and returns JWT', async () => {
  const res = await fetch(`${baseUrl}/auth/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'farmer' }),
  });
  assert.equal(res.status, 200);
  const json = (await res.json()) as { token: string; user: { fullName: string; role: string } };
  assert.ok(json.token.length > 20);
  assert.equal(json.user.role, 'farmer');
  authToken = json.token;
});

test('GET /api/markets/prices returns seeded simulated demo markets for Onion', async () => {
  const res = await fetch(`${baseUrl}/markets/prices?commodity=Onion`);
  assert.equal(res.status, 200);
  const json = (await res.json()) as { records: Array<{ data_category: string; modal_price: number }> };
  assert.ok(json.records.length >= 4);
  assert.ok(json.records.every((r) => r.data_category === 'simulated_demo' && r.modal_price > 0));
});

test('POST /api/markets/net-realization computes formula accurately', async () => {
  const res = await fetch(`${baseUrl}/markets/net-realization`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      commodity: 'Onion',
      quantityQtl: 40,
      sellingPricePerQtl: 2500,
      transportCostTotal: 3000,
      handlingChargesTotal: 1500,
      otherExpensesTotal: 500,
      originDistrict: 'Nashik',
    }),
  });
  assert.equal(res.status, 200);
  const json = (await res.json()) as {
    manualCalculation: { grossValue: number; totalCosts: number; netRealization: number };
    marketComparisons: Array<{ netRealization: number }>;
  };
  assert.equal(json.manualCalculation.grossValue, 100000);
  assert.equal(json.manualCalculation.totalCosts, 5000);
  assert.equal(json.manualCalculation.netRealization, 95000);
  assert.ok(json.marketComparisons.length > 0);
});

test('POST /api/ai/analyze returns structured 7-part grounded response in Marathi', async () => {
  const res = await fetch(`${baseUrl}/ai/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: 'Where should I sell 48 quintal Red Onion from Nashik?',
      commodity: 'Onion',
      quantityQtl: 48,
      grade: 'FAQ (Grade A)',
      originDistrict: 'Nashik',
      language: 'mr',
    }),
  });
  assert.equal(res.status, 200);
  const json = (await res.json()) as {
    farmerQuestion: string;
    relevantMarketInformation: unknown[];
    marketComparisonSummary: string;
    estimatedExpenses: { estimatedNetRealization: number };
    suggestedSellingOptions: unknown[];
    explanationInSelectedLanguage: string;
    sourceReferencesAndDates: string[];
    disclaimer: string;
  };
  assert.ok(json.farmerQuestion.includes('Onion'));
  assert.ok(json.relevantMarketInformation.length > 0);
  assert.ok(json.estimatedExpenses.estimatedNetRealization > 0);
  assert.ok(json.suggestedSellingOptions.length > 0);
  assert.ok(json.explanationInSelectedLanguage.length > 20);
  assert.ok(json.sourceReferencesAndDates.length > 0);
  assert.ok(json.disclaimer.length > 10);
});

test('FPO join + Collective selling request creates tracked order and advances stages', async () => {
  // 1. Join FPO
  const joinRes = await fetch(`${baseUrl}/fpos/fpo-1/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ quantityQtl: 25 }),
  });
  assert.equal(joinRes.status, 200);

  // 2. Submit Collective Selling Request
  const submitRes = await fetch(`${baseUrl}/fpos/fpo-1/submit-request`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      buyerId: 'byr-1',
      askingPricePerQtl: 2700,
      notes: 'Test collective FPO request',
    }),
  });
  assert.equal(submitRes.status, 201);
  const created = (await submitRes.json()) as { orderId: string };
  assert.ok(created.orderId);

  // 3. Advance stage from request_submitted -> buyer_response
  const advRes = await fetch(`${baseUrl}/orders/${created.orderId}/advance`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      offeredPricePerQtl: 2680,
      note: 'Buyer responded with grading schedule',
    }),
  });
  assert.equal(advRes.status, 200);
  const advJson = (await advRes.json()) as { stage: string; agreed_price_per_qtl: number };
  assert.equal(advJson.stage, 'buyer_response');
  assert.equal(advJson.agreed_price_per_qtl, 2680);
});
