import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.js';

const router = Router();

router.get('/', (_req, res) => {
  const groups = db.prepare('SELECT * FROM fpo_groups ORDER BY created_at DESC').all() as Array<{
    id: string;
    name: string;
    fpo_registration_code: string | null;
    leader_user_id: string | null;
    crop_name: string;
    grade: string;
    district: string;
    state: string;
    target_quantity_qtl: number;
    combined_quantity_qtl: number;
    expected_bulk_price_per_qtl: number | null;
    target_market: string | null;
    status: string;
    is_simulated_demo: number;
    created_at: string;
  }>;

  const membersStmt = db.prepare('SELECT * FROM fpo_members WHERE group_id = ? ORDER BY joined_at DESC');
  const enriched = groups.map((g) => ({
    ...g,
    is_simulated_demo: Boolean(g.is_simulated_demo),
    members: membersStmt.all(g.id),
  }));

  const bulkOpportunities = db
    .prepare('SELECT * FROM buyers WHERE max_quantity_qtl >= 300 ORDER BY max_quantity_qtl DESC')
    .all() as Array<{
      id: string;
      business_name: string;
      buyer_type: string;
      crops_required: string;
      min_quantity_qtl: number;
      max_quantity_qtl: number;
      target_price_per_qtl: number | null;
      district: string;
      state: string;
      verification_status: string;
    }>;

  res.json({
    groups: enriched,
    bulkOpportunities: bulkOpportunities.map((b) => ({
      ...b,
      crops_required: JSON.parse(b.crops_required || '[]'),
    })),
  });
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const {
    name,
    cropName,
    grade,
    district,
    state,
    targetQuantityQtl,
    initialContributionQtl,
    expectedBulkPricePerQtl,
    targetMarket,
  } = req.body || {};

  if (!name || !cropName || !targetQuantityQtl) {
    res.status(400).json({ error: 'name, cropName, and targetQuantityQtl are required.' });
    return;
  }

  const groupId = `fpo-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const contrib = Number(initialContributionQtl || 0);
  const target = Number(targetQuantityQtl);
  const status = contrib >= target ? 'ready_for_bulk_sale' : 'open';

  db.prepare(`
    INSERT INTO fpo_groups (
      id, name, fpo_registration_code, leader_user_id, crop_name, grade,
      district, state, target_quantity_qtl, combined_quantity_qtl,
      expected_bulk_price_per_qtl, target_market, status, is_simulated_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    groupId,
    String(name).trim(),
    `FPO-NEW-${Math.floor(1000 + Math.random() * 9000)}`,
    req.user!.userId,
    String(cropName).trim(),
    grade || 'FAQ (Grade A)',
    district || 'Nashik',
    state || 'Maharashtra',
    target,
    contrib,
    expectedBulkPricePerQtl ? Number(expectedBulkPricePerQtl) : null,
    targetMarket || 'Verified Bulk Buyer',
    status,
    now
  );

  if (contrib > 0) {
    db.prepare(`
      INSERT INTO fpo_members (id, group_id, farmer_user_id, farmer_name, contributed_quantity_qtl, joined_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(`fpm-${crypto.randomUUID()}`, groupId, req.user!.userId, req.user!.fullName, contrib, now);
  }

  const group = db.prepare('SELECT * FROM fpo_groups WHERE id = ?').get(groupId);
  const members = db.prepare('SELECT * FROM fpo_members WHERE group_id = ?').all(groupId);
  res.status(201).json({ group: { ...(group as object), members } });
});

router.post('/:id/join', requireAuth, (req: AuthenticatedRequest, res) => {
  const { quantityQtl } = req.body || {};
  const qty = Number(quantityQtl);
  if (!qty || qty <= 0) {
    res.status(400).json({ error: 'Positive quantityQtl is required to join and contribute produce.' });
    return;
  }

  const group = db.prepare('SELECT * FROM fpo_groups WHERE id = ?').get(String(req.params.id)) as
    | { id: string; name: string; combined_quantity_qtl: number; target_quantity_qtl: number; status: string }
    | undefined;

  if (!group) {
    res.status(404).json({ error: 'FPO group not found.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO fpo_members (id, group_id, farmer_user_id, farmer_name, contributed_quantity_qtl, joined_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(`fpm-${crypto.randomUUID()}`, group.id, req.user!.userId, req.user!.fullName, qty, now);

  const newTotal = group.combined_quantity_qtl + qty;
  const newStatus = newTotal >= group.target_quantity_qtl && group.status === 'open' ? 'ready_for_bulk_sale' : group.status;

  db.prepare('UPDATE fpo_groups SET combined_quantity_qtl = ?, status = ? WHERE id = ?').run(
    newTotal,
    newStatus,
    group.id
  );

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, 'fpo', 0, ?)
  `).run(
    `ntf-${crypto.randomUUID()}`,
    req.user!.userId,
    `Contributed ${qty} qtl to ${group.name}`,
    `FPO pool combined quantity is now ${newTotal} / ${group.target_quantity_qtl} qtl.`,
    now
  );

  const updated = db.prepare('SELECT * FROM fpo_groups WHERE id = ?').get(group.id);
  const members = db.prepare('SELECT * FROM fpo_members WHERE group_id = ?').all(group.id);
  res.json({ group: { ...(updated as object), members } });
});

router.post('/:id/submit-request', requireAuth, (req: AuthenticatedRequest, res) => {
  const { buyerId, askingPricePerQtl, notes } = req.body || {};
  const group = db.prepare('SELECT * FROM fpo_groups WHERE id = ?').get(String(req.params.id)) as
    | {
        id: string;
        name: string;
        crop_name: string;
        grade: string;
        combined_quantity_qtl: number;
        expected_bulk_price_per_qtl: number | null;
        district: string;
        state: string;
      }
    | undefined;

  if (!group) {
    res.status(404).json({ error: 'FPO group not found.' });
    return;
  }
  if (group.combined_quantity_qtl <= 0) {
    res.status(400).json({ error: 'FPO group has 0 qtl pooled. Add produce before submitting a collective request.' });
    return;
  }

  const buyer = db.prepare('SELECT * FROM buyers WHERE id = ?').get(buyerId) as
    | { id: string; user_id: string | null; business_name: string }
    | undefined;
  if (!buyer) {
    res.status(404).json({ error: 'Selected buyer not found.' });
    return;
  }

  const now = new Date().toISOString();
  const reqId = `req-${crypto.randomUUID()}`;
  const orderId = `ord-${crypto.randomUUID()}`;
  const price = Number(askingPricePerQtl || group.expected_bulk_price_per_qtl || 2600);
  const totalVal = Math.round(price * group.combined_quantity_qtl);
  const orderCode = `MS-FPO-${Math.floor(1000 + Math.random() * 9000)}`;

  db.prepare(`
    INSERT INTO selling_requests (
      id, seller_user_id, buyer_id, fpo_group_id, crop_id, crop_name, grade,
      quantity_qtl, asking_price_per_qtl, offered_price_per_qtl, pickup_location, notes, is_collective, created_at
    ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, NULL, ?, ?, 1, ?)
  `).run(
    reqId,
    req.user!.userId,
    buyer.id,
    group.id,
    group.crop_name,
    group.grade,
    group.combined_quantity_qtl,
    price,
    `${group.district}, ${group.state} (FPO Hub)`,
    notes || `Collective FPO bulk lot from ${group.name}`,
    now
  );

  const history = [
    {
      stage: 'request_submitted',
      note: `Collective FPO lot (${group.combined_quantity_qtl} qtl ${group.crop_name}) submitted to ${buyer.business_name} @ ₹${price}/qtl`,
      actor: req.user!.fullName,
      timestamp: now,
    },
  ];

  db.prepare(`
    INSERT INTO orders (
      id, selling_request_id, order_code, seller_user_id, buyer_id, crop_name,
      quantity_qtl, agreed_price_per_qtl, estimated_total_value, stage, status_history, updated_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'request_submitted', ?, ?, ?)
  `).run(
    orderId,
    reqId,
    orderCode,
    req.user!.userId,
    buyer.id,
    group.crop_name,
    group.combined_quantity_qtl,
    price,
    totalVal,
    JSON.stringify(history),
    now,
    now
  );

  db.prepare(`UPDATE fpo_groups SET status = 'request_submitted' WHERE id = ?`).run(group.id);

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, 'fpo', 0, ?)
  `).run(
    `ntf-${crypto.randomUUID()}`,
    req.user!.userId,
    `Collective Selling Request Sent (${orderCode})`,
    `${group.name} submitted ${group.combined_quantity_qtl} qtl ${group.crop_name} to ${buyer.business_name}.`,
    now
  );

  res.status(201).json({ orderCode, orderId, requestId: reqId });
});

export default router;
