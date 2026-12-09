import { Router } from 'express';
import { db } from '../db/database.js';
import { optionalAuth, type AuthenticatedRequest } from '../services/authService.js';

const router = Router();

router.get('/summary', optionalAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user?.userId || 'usr-farmer-1';

  const myCrops = db
    .prepare('SELECT * FROM crops WHERE farmer_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{
      id: string;
      crop_name: string;
      grade: string;
      quantity_qtl: number;
      expected_price_per_qtl: number | null;
      status: string;
    }>;

  const prices = db
    .prepare('SELECT * FROM market_prices ORDER BY modal_price DESC')
    .all() as Array<{
      id: string;
      commodity: string;
      market_name: string;
      district: string;
      state: string;
      grade: string;
      min_price: number;
      max_price: number;
      modal_price: number;
      price_date: string;
      data_source: string;
      data_category: 'verified_live' | 'simulated_demo';
    }>;

  const modalByCommodity = new Map<string, number>();
  for (const p of prices) {
    if (!modalByCommodity.has(p.commodity)) {
      modalByCommodity.set(p.commodity, p.modal_price);
    }
  }

  let estimatedGrossEarnings = 0;
  let estimatedNetEarnings = 0;
  for (const crop of myCrops) {
    const refPrice = modalByCommodity.get(crop.crop_name) || crop.expected_price_per_qtl || 2200;
    const gross = crop.quantity_qtl * refPrice;
    const estCosts = crop.quantity_qtl * 85 + 950;
    estimatedGrossEarnings += gross;
    estimatedNetEarnings += Math.max(0, gross - estCosts);
  }

  const buyers = db.prepare('SELECT * FROM buyers ORDER BY verification_status ASC').all() as Array<{
    id: string;
    business_name: string;
    buyer_type: string;
    crops_required: string;
    target_price_per_qtl: number;
    district: string;
    state: string;
    verification_status: string;
  }>;

  const orders = db
    .prepare(
      `SELECT o.*, b.business_name as buyer_name FROM orders o
       JOIN buyers b ON o.buyer_id = b.id
       WHERE o.seller_user_id = ? OR o.buyer_id IN (SELECT id FROM buyers WHERE user_id = ?)
       ORDER BY o.updated_at DESC`
    )
    .all(userId, userId);

  const fpoGroups = db.prepare('SELECT * FROM fpo_groups ORDER BY combined_quantity_qtl DESC').all();
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10')
    .all(userId);
  const trends = db.prepare('SELECT * FROM price_trends ORDER BY trend_date ASC').all();

  res.json({
    userId,
    metrics: {
      listedCropsCount: myCrops.length,
      totalListedQuantityQtl: myCrops.reduce((acc, c) => acc + c.quantity_qtl, 0),
      activeRequestsCount: orders.length,
      availableBuyersCount: buyers.length,
      estimatedGrossEarnings: Math.round(estimatedGrossEarnings),
      estimatedNetEarnings: Math.round(estimatedNetEarnings),
      earningsDisclaimer: 'Estimated based on current modal prices minus standard transport/handling deductions. Not guaranteed.',
    },
    highlightPrices: prices.slice(0, 6),
    myCrops,
    availableBuyers: buyers.slice(0, 4).map((b) => ({
      ...b,
      crops_required: JSON.parse(b.crops_required || '[]'),
    })),
    recentOrders: orders.slice(0, 5),
    fpoHighlights: fpoGroups.slice(0, 3),
    notifications,
    trends,
  });
});

export default router;
