import { db } from '../db/database.js';
import { env } from '../config/env.js';

export interface MarketPriceRecord {
  id: string;
  commodity: string;
  variety: string | null;
  grade: string;
  state: string;
  district: string;
  market_name: string;
  latitude: number | null;
  longitude: number | null;
  unit: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  price_date: string;
  data_source: string;
  data_category: 'verified_live' | 'simulated_demo';
}

export interface NetRealizationInput {
  commodity: string;
  quantityQtl: number;
  sellingPricePerQtl?: number;
  transportCostPerKmPerLoad?: number;
  distanceKm?: number;
  transportCostTotal?: number;
  handlingChargesTotal?: number;
  otherExpensesTotal?: number;
  originDistrict?: string;
}

export interface MarketNetComparison {
  marketId: string;
  marketName: string;
  district: string;
  state: string;
  grade: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  estimatedDistanceKm: number;
  grossValue: number;
  transportCost: number;
  handlingCharges: number;
  otherExpenses: number;
  totalCosts: number;
  netRealization: number;
  netPerQtl: number;
  priceDate: string;
  dataSource: string;
  dataCategory: 'verified_live' | 'simulated_demo';
}

const DISTRICT_COORDS: Record<string, { lat: number; lng: number }> = {
  Nashik: { lat: 20.0, lng: 73.79 },
  Pune: { lat: 18.52, lng: 73.85 },
  'New Delhi': { lat: 28.7, lng: 77.17 },
  Indore: { lat: 22.71, lng: 75.85 },
  Sehore: { lat: 23.2, lng: 77.08 },
  Karnal: { lat: 29.68, lng: 76.99 },
  Kolar: { lat: 13.13, lng: 78.13 },
  Ujjain: { lat: 23.17, lng: 75.78 },
  Akola: { lat: 20.7, lng: 77.0 },
  Latur: { lat: 18.4, lng: 76.56 },
  Nagpur: { lat: 21.14, lng: 79.08 },
  Rajkot: { lat: 22.3, lng: 70.8 },
  Warangal: { lat: 17.97, lng: 79.59 },
  Yavatmal: { lat: 20.38, lng: 78.12 },
  Guntur: { lat: 16.3, lng: 80.43 },
  Kolhapur: { lat: 16.7, lng: 74.24 },
  Ludhiana: { lat: 30.9, lng: 75.85 },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Road distance factor ~1.22x straight-line distance
  return Math.max(12, Math.round(R * c * 1.22));
}

export function queryMarketPrices(filters: {
  commodity?: string;
  state?: string;
  district?: string;
  market?: string;
  grade?: string;
  category?: 'all' | 'verified_live' | 'simulated_demo';
}): MarketPriceRecord[] {
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (filters.commodity && filters.commodity !== 'All') {
    clauses.push('LOWER(commodity) = LOWER(?)');
    params.push(filters.commodity);
  }
  if (filters.state && filters.state !== 'All') {
    clauses.push('LOWER(state) = LOWER(?)');
    params.push(filters.state);
  }
  if (filters.district && filters.district !== 'All') {
    clauses.push('LOWER(district) = LOWER(?)');
    params.push(filters.district);
  }
  if (filters.market && filters.market !== 'All') {
    clauses.push('LOWER(market_name) LIKE LOWER(?)');
    params.push(`%${filters.market}%`);
  }
  if (filters.grade && filters.grade !== 'All') {
    clauses.push('LOWER(grade) LIKE LOWER(?)');
    params.push(`%${filters.grade}%`);
  }
  if (filters.category && filters.category !== 'all') {
    clauses.push('data_category = ?');
    params.push(filters.category);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const sql = `SELECT * FROM market_prices ${where} ORDER BY data_category ASC, modal_price DESC`;
  return db.prepare(sql).all(...params) as unknown as MarketPriceRecord[];
}

export function calculateNetRealizationAcrossMarkets(input: NetRealizationInput): {
  formula: string;
  manualCalculation: {
    quantityQtl: number;
    sellingPricePerQtl: number;
    grossValue: number;
    transportCost: number;
    handlingCharges: number;
    otherExpenses: number;
    totalCosts: number;
    netRealization: number;
    netPerQtl: number;
  };
  marketComparisons: MarketNetComparison[];
} {
  const qty = Math.max(0.1, Number(input.quantityQtl || 10));
  const origin = DISTRICT_COORDS[input.originDistrict || 'Nashik'] || DISTRICT_COORDS.Nashik;

  const markets = queryMarketPrices({
    commodity: input.commodity || 'Onion',
    category: 'all',
  });

  const baseRatePerKm = Number(input.transportCostPerKmPerLoad ?? 28);
  const manualDistance = Number(input.distanceKm ?? 45);
  const manualTransport =
    input.transportCostTotal !== undefined
      ? Number(input.transportCostTotal)
      : Math.round(manualDistance * baseRatePerKm + qty * 18);
  const handlingPerQtl = input.handlingChargesTotal !== undefined
    ? Number(input.handlingChargesTotal) / qty
    : 45;
  const manualHandling =
    input.handlingChargesTotal !== undefined
      ? Number(input.handlingChargesTotal)
      : Math.round(qty * 45);
  const manualOther =
    input.otherExpensesTotal !== undefined
      ? Number(input.otherExpensesTotal)
      : Math.round(qty * 25);

  const fallbackPrice = markets[0]?.modal_price || 2400;
  const sellingPrice = Number(input.sellingPricePerQtl || fallbackPrice);
  const manualGross = Math.round(qty * sellingPrice);
  const manualTotalCosts = Math.round(manualTransport + manualHandling + manualOther);
  const manualNet = manualGross - manualTotalCosts;

  const marketComparisons: MarketNetComparison[] = markets
    .map((m) => {
      const mLat = m.latitude ?? origin.lat;
      const mLng = m.longitude ?? origin.lng;
      const distKm = haversineKm(origin.lat, origin.lng, mLat, mLng);
      const grossValue = Math.round(qty * m.modal_price);
      const transportCost = Math.round(distKm * baseRatePerKm + qty * 15);
      const handlingCharges = Math.round(qty * handlingPerQtl);
      const otherExpenses = Math.round(grossValue * 0.01 + qty * 10); // ~1% mandi/weighing/misc
      const totalCosts = transportCost + handlingCharges + otherExpenses;
      const netRealization = grossValue - totalCosts;

      return {
        marketId: m.id,
        marketName: m.market_name,
        district: m.district,
        state: m.state,
        grade: m.grade,
        modalPrice: m.modal_price,
        minPrice: m.min_price,
        maxPrice: m.max_price,
        estimatedDistanceKm: distKm,
        grossValue,
        transportCost,
        handlingCharges,
        otherExpenses,
        totalCosts,
        netRealization,
        netPerQtl: Math.round(netRealization / qty),
        priceDate: m.price_date,
        dataSource: m.data_source,
        dataCategory: m.data_category,
      };
    })
    .sort((a, b) => b.netRealization - a.netRealization);

  return {
    formula: 'Net Realization = Total Selling Value - Total Associated Costs',
    manualCalculation: {
      quantityQtl: qty,
      sellingPricePerQtl: sellingPrice,
      grossValue: manualGross,
      transportCost: manualTransport,
      handlingCharges: manualHandling,
      otherExpenses: manualOther,
      totalCosts: manualTotalCosts,
      netRealization: manualNet,
      netPerQtl: Math.round(manualNet / qty),
    },
    marketComparisons,
  };
}

export async function syncLiveAgmarknetData(commodity?: string): Promise<{
  syncedCount: number;
  status: 'synced' | 'no_api_key' | 'unavailable';
  message: string;
}> {
  if (!env.dataGovApiKey) {
    return {
      syncedCount: 0,
      status: 'no_api_key',
      message:
        'DATA_GOV_API_KEY is not configured in backend/.env. Displaying clearly labeled Simulated Demonstration Data only.',
    };
  }

  try {
    const params = new URLSearchParams({
      'api-key': env.dataGovApiKey,
      format: 'json',
      limit: '25',
    });
    if (commodity && commodity !== 'All') {
      params.set('filters[commodity]', commodity);
    }

    const url = `https://api.data.gov.in/resource/${env.dataGovResourceId}?${params.toString()}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      return {
        syncedCount: 0,
        status: 'unavailable',
        message: `Data.gov.in AGMARKNET API returned HTTP ${response.status}. Simulated demo records remain separated.`,
      };
    }

    const json = (await response.json()) as {
      records?: Array<{
        state?: string;
        district?: string;
        market?: string;
        commodity?: string;
        variety?: string;
        grade?: string;
        arrival_date?: string;
        min_price?: string;
        max_price?: string;
        modal_price?: string;
      }>;
    };

    const records = json.records || [];
    if (records.length === 0) {
      return {
        syncedCount: 0,
        status: 'unavailable',
        message: 'Data.gov.in returned 0 records for the selected query.',
      };
    }

    const insert = db.prepare(`
      INSERT OR REPLACE INTO market_prices (
        id, commodity, variety, grade, state, district, market_name,
        latitude, longitude, unit, min_price, max_price, modal_price,
        price_date, data_source, data_category, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Quintal', ?, ?, ?, ?, 'Data.gov.in AGMARKNET Official API', 'verified_live', ?)
    `);

    const now = new Date().toISOString();
    let count = 0;
    for (const r of records) {
      const modal = Number(r.modal_price);
      const min = Number(r.min_price);
      const max = Number(r.max_price);
      if (!r.commodity || !r.market || Number.isNaN(modal)) continue;

      const coords = DISTRICT_COORDS[r.district || ''] || { lat: 20.59, lng: 78.96 };
      const id = `live-${r.commodity}-${r.market}-${r.arrival_date || 'today'}`.replace(/[^a-zA-Z0-9-]/g, '_');
      insert.run(
        id,
        r.commodity,
        r.variety || 'Standard',
        r.grade || 'FAQ',
        r.state || 'India',
        r.district || 'Unknown',
        r.market,
        coords.lat,
        coords.lng,
        Number.isNaN(min) ? modal : min,
        Number.isNaN(max) ? modal : max,
        modal,
        r.arrival_date || now.slice(0, 10),
        now
      );
      count++;
    }

    return {
      syncedCount: count,
      status: 'synced',
      message: `Synced ${count} verified live records from Data.gov.in AGMARKNET API.`,
    };
  } catch (err) {
    return {
      syncedCount: 0,
      status: 'unavailable',
      message: `Could not reach Data.gov.in API (${err instanceof Error ? err.message : 'network error'}). Simulated demo dataset remains separated.`,
    };
  }
}
