import { Router } from 'express';
import { db } from '../db/database.js';
import {
  calculateNetRealizationAcrossMarkets,
  queryMarketPrices,
  syncLiveAgmarknetData,
} from '../services/marketDataService.js';

const router = Router();

router.get('/prices', (req, res) => {
  const { commodity, state, district, market, grade, category } = req.query as Record<string, string>;
  const records = queryMarketPrices({
    commodity,
    state,
    district,
    market,
    grade,
    category: (category as 'all' | 'verified_live' | 'simulated_demo') || 'all',
  });

  const filtersRow = db
    .prepare('SELECT DISTINCT commodity FROM market_prices ORDER BY commodity ASC')
    .all() as Array<{ commodity: string }>;
  const statesRow = db
    .prepare('SELECT DISTINCT state FROM market_prices ORDER BY state ASC')
    .all() as Array<{ state: string }>;
  const districtsRow = db
    .prepare('SELECT DISTINCT district FROM market_prices ORDER BY district ASC')
    .all() as Array<{ district: string }>;
  const gradesRow = db
    .prepare('SELECT DISTINCT grade FROM market_prices ORDER BY grade ASC')
    .all() as Array<{ grade: string }>;

  res.json({
    records,
    meta: {
      total: records.length,
      verifiedLiveCount: records.filter((r) => r.data_category === 'verified_live').length,
      simulatedDemoCount: records.filter((r) => r.data_category === 'simulated_demo').length,
      availableCommodities: filtersRow.map((r) => r.commodity),
      availableStates: statesRow.map((r) => r.state),
      availableDistricts: districtsRow.map((r) => r.district),
      availableGrades: gradesRow.map((r) => r.grade),
    },
  });
});

router.get('/trends', (req, res) => {
  const { commodity } = req.query as { commodity?: string };
  const rows =
    commodity && commodity !== 'All'
      ? db
          .prepare('SELECT * FROM price_trends WHERE LOWER(commodity) = LOWER(?) ORDER BY trend_date ASC')
          .all(commodity)
      : db.prepare('SELECT * FROM price_trends ORDER BY trend_date ASC').all();

  res.json({ trends: rows });
});

router.post('/sync-live', async (req, res) => {
  const { commodity } = req.body || {};
  const result = await syncLiveAgmarknetData(commodity);
  res.json(result);
});

router.post('/net-realization', (req, res) => {
  const {
    commodity,
    quantityQtl,
    sellingPricePerQtl,
    transportCostPerKmPerLoad,
    distanceKm,
    transportCostTotal,
    handlingChargesTotal,
    otherExpensesTotal,
    originDistrict,
  } = req.body || {};

  const result = calculateNetRealizationAcrossMarkets({
    commodity: commodity || 'Onion',
    quantityQtl: Number(quantityQtl || 20),
    sellingPricePerQtl: sellingPricePerQtl !== undefined ? Number(sellingPricePerQtl) : undefined,
    transportCostPerKmPerLoad:
      transportCostPerKmPerLoad !== undefined ? Number(transportCostPerKmPerLoad) : undefined,
    distanceKm: distanceKm !== undefined ? Number(distanceKm) : undefined,
    transportCostTotal: transportCostTotal !== undefined ? Number(transportCostTotal) : undefined,
    handlingChargesTotal: handlingChargesTotal !== undefined ? Number(handlingChargesTotal) : undefined,
    otherExpensesTotal: otherExpensesTotal !== undefined ? Number(otherExpensesTotal) : undefined,
    originDistrict: originDistrict || 'Nashik',
  });

  res.json(result);
});

export default router;
