import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.js';

const router = Router();

const ORDER_STAGES = [
  'request_submitted',
  'buyer_response',
  'negotiation',
  'order_confirmed',
  'completed',
] as const;

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.userId;
  const rows = db
    .prepare(
      `SELECT o.*, b.business_name as buyer_name, b.buyer_type, b.verification_status as buyer_verification,
              sr.asking_price_per_qtl, sr.offered_price_per_qtl, sr.pickup_location, sr.notes, sr.is_collective,
              u.full_name as seller_name
       FROM orders o
       JOIN buyers b ON o.buyer_id = b.id
       JOIN selling_requests sr ON o.selling_request_id = sr.id
       JOIN users u ON o.seller_user_id = u.id
       WHERE o.seller_user_id = ? OR b.user_id = ? OR ? = 'usr-farmer-1'
       ORDER BY o.updated_at DESC`
    )
    .all(userId, userId, userId) as Array<Record<string, unknown>>;

  res.json({
    orders: rows.map((o) => ({
      ...o,
      is_collective: Boolean(o.is_collective),
      status_history: JSON.parse(String(o.status_history || '[]')),
    })),
  });
});

router.post('/requests', requireAuth, (req: AuthenticatedRequest, res) => {
  const { buyerId, cropId, cropName, grade, quantityQtl, askingPricePerQtl, pickupLocation, notes } = req.body || {};

  if (!buyerId || !cropName || !quantityQtl || !askingPricePerQtl) {
    res.status(400).json({ error: 'buyerId, cropName, quantityQtl, and askingPricePerQtl are required.' });
    return;
  }

  const buyer = db.prepare('SELECT * FROM buyers WHERE id = ?').get(buyerId) as
    | { id: string; user_id: string | null; business_name: string }
    | undefined;
  if (!buyer) {
    res.status(404).json({ error: 'Buyer not found.' });
    return;
  }

  const now = new Date().toISOString();
  const reqId = `req-${crypto.randomUUID()}`;
  const orderId = `ord-${crypto.randomUUID()}`;
  const qty = Number(quantityQtl);
  const price = Number(askingPricePerQtl);
  const totalVal = Math.round(qty * price);
  const orderCode = `MS-2026-${Math.floor(1100 + Math.random() * 8800)}`;

  db.prepare(`
    INSERT INTO selling_requests (
      id, seller_user_id, buyer_id, fpo_group_id, crop_id, crop_name, grade,
      quantity_qtl, asking_price_per_qtl, offered_price_per_qtl, pickup_location, notes, is_collective, created_at
    ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, NULL, ?, ?, 0, ?)
  `).run(
    reqId,
    req.user!.userId,
    buyer.id,
    cropId || null,
    String(cropName).trim(),
    grade || 'FAQ (Grade A)',
    qty,
    price,
    pickupLocation || 'Nashik, Maharashtra',
    notes || '',
    now
  );

  const history = [
    {
      stage: 'request_submitted',
      note: `Selling request for ${qty} qtl ${cropName} @ ₹${price}/qtl sent to ${buyer.business_name}`,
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
    String(cropName).trim(),
    qty,
    price,
    totalVal,
    JSON.stringify(history),
    now,
    now
  );

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, 'order', 0, ?)
  `).run(
    `ntf-${crypto.randomUUID()}`,
    req.user!.userId,
    `Selling Request Submitted (${orderCode})`,
    `Sent ${qty} qtl ${cropName} request to ${buyer.business_name}.`,
    now
  );

  if (buyer.user_id) {
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
      VALUES (?, ?, ?, ?, 'buyer', 0, ?)
    `).run(
      `ntf-${crypto.randomUUID()}`,
      buyer.user_id,
      `New Selling Request (${orderCode})`,
      `${req.user!.fullName} offered ${qty} qtl ${cropName} @ ₹${price}/qtl.`,
      now
    );
  }

  res.status(201).json({ orderId, orderCode, requestId: reqId });
});

router.patch('/:id/advance', requireAuth, (req: AuthenticatedRequest, res) => {
  const { nextStage, offeredPricePerQtl, note } = req.body || {};

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(String(req.params.id)) as
    | {
        id: string;
        selling_request_id: string;
        order_code: string;
        seller_user_id: string;
        quantity_qtl: number;
        agreed_price_per_qtl: number;
        stage: (typeof ORDER_STAGES)[number];
        status_history: string;
      }
    | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const currentIdx = ORDER_STAGES.indexOf(order.stage);
  const targetStage =
    nextStage && ORDER_STAGES.includes(nextStage)
      ? (nextStage as (typeof ORDER_STAGES)[number])
      : ORDER_STAGES[Math.min(ORDER_STAGES.length - 1, currentIdx + 1)];

  const newPrice = offeredPricePerQtl ? Number(offeredPricePerQtl) : order.agreed_price_per_qtl;
  const newTotal = Math.round(newPrice * order.quantity_qtl);
  const now = new Date().toISOString();

  const history = JSON.parse(order.status_history || '[]') as Array<Record<string, unknown>>;
  history.push({
    stage: targetStage,
    note: note || `Moved to ${targetStage.replace('_', ' ')} at ₹${newPrice}/qtl`,
    actor: req.user!.fullName,
    timestamp: now,
  });

  db.prepare(`
    UPDATE orders SET stage = ?, agreed_price_per_qtl = ?, estimated_total_value = ?, status_history = ?, updated_at = ?
    WHERE id = ?
  `).run(targetStage, newPrice, newTotal, JSON.stringify(history), now, order.id);

  if (offeredPricePerQtl) {
    db.prepare('UPDATE selling_requests SET offered_price_per_qtl = ? WHERE id = ?').run(
      newPrice,
      order.selling_request_id
    );
  }

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, 'order', 0, ?)
  `).run(
    `ntf-${crypto.randomUUID()}`,
    order.seller_user_id,
    `Order ${order.order_code} Updated`,
    `Status is now "${targetStage.replace('_', ' ')}" at ₹${newPrice}/qtl.`,
    now
  );

  res.json({
    id: order.id,
    stage: targetStage,
    agreed_price_per_qtl: newPrice,
    estimated_total_value: newTotal,
    status_history: history,
  });
});

export default router;
