import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.js';

const router = Router();

router.get('/', (req, res) => {
  const { crop, state, verification } = req.query as Record<string, string>;
  const rows = db.prepare('SELECT * FROM buyers ORDER BY verification_status ASC, created_at DESC').all() as Array<{
    id: string;
    user_id: string | null;
    business_name: string;
    buyer_type: string;
    crops_required: string;
    min_quantity_qtl: number;
    max_quantity_qtl: number;
    target_price_per_qtl: number | null;
    district: string;
    state: string;
    contact_phone: string | null;
    contact_email: string | null;
    verification_status: string;
    verification_note: string | null;
    is_simulated_demo: number;
    created_at: string;
  }>;

  const buyers = rows
    .map((b) => ({
      ...b,
      crops_required: JSON.parse(b.crops_required || '[]') as string[],
      is_simulated_demo: Boolean(b.is_simulated_demo),
    }))
    .filter((b) => {
      if (crop && crop !== 'All') {
        const matchCrop = b.crops_required.some((c) => c.toLowerCase() === crop.toLowerCase());
        if (!matchCrop) return false;
      }
      if (state && state !== 'All' && b.state.toLowerCase() !== state.toLowerCase()) return false;
      if (verification && verification !== 'All' && b.verification_status !== verification) return false;
      return true;
    });

  res.json({ buyers });
});

router.post('/register', requireAuth, (req: AuthenticatedRequest, res) => {
  const {
    businessName,
    buyerType,
    cropsRequired,
    minQuantityQtl,
    maxQuantityQtl,
    targetPricePerQtl,
    district,
    state,
    contactPhone,
    contactEmail,
  } = req.body || {};

  if (!businessName || !district || !state) {
    res.status(400).json({ error: 'businessName, district, and state are required.' });
    return;
  }

  const cropsArr = Array.isArray(cropsRequired)
    ? cropsRequired
    : String(cropsRequired || 'Onion,Wheat')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const now = new Date().toISOString();
  const existing = db.prepare('SELECT id FROM buyers WHERE user_id = ?').get(req.user!.userId) as
    | { id: string }
    | undefined;

  if (existing) {
    db.prepare(`
      UPDATE buyers SET
        business_name = ?, buyer_type = ?, crops_required = ?,
        min_quantity_qtl = ?, max_quantity_qtl = ?, target_price_per_qtl = ?,
        district = ?, state = ?, contact_phone = ?, contact_email = ?
      WHERE id = ?
    `).run(
      String(businessName).trim(),
      buyerType || 'Licensed Mandi Trader',
      JSON.stringify(cropsArr),
      Number(minQuantityQtl || 10),
      Number(maxQuantityQtl || 500),
      targetPricePerQtl ? Number(targetPricePerQtl) : null,
      String(district).trim(),
      String(state).trim(),
      contactPhone || null,
      contactEmail || req.user!.email,
      existing.id
    );
    const updated = db.prepare('SELECT * FROM buyers WHERE id = ?').get(existing.id) as { crops_required: string };
    res.json({ buyer: { ...updated, crops_required: JSON.parse(updated.crops_required) } });
    return;
  }

  const id = `byr-${crypto.randomUUID()}`;
  db.prepare(`
    INSERT INTO buyers (
      id, user_id, business_name, buyer_type, crops_required,
      min_quantity_qtl, max_quantity_qtl, target_price_per_qtl,
      district, state, contact_phone, contact_email,
      verification_status, verification_note, is_simulated_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification', 'New registration awaiting KYC / APMC license verification', 0, ?)
  `).run(
    id,
    req.user!.userId,
    String(businessName).trim(),
    buyerType || 'Licensed Mandi Trader',
    JSON.stringify(cropsArr),
    Number(minQuantityQtl || 10),
    Number(maxQuantityQtl || 500),
    targetPricePerQtl ? Number(targetPricePerQtl) : null,
    String(district).trim(),
    String(state).trim(),
    contactPhone || null,
    contactEmail || req.user!.email,
    now
  );

  const created = db.prepare('SELECT * FROM buyers WHERE id = ?').get(id) as { crops_required: string };
  res.status(201).json({ buyer: { ...created, crops_required: JSON.parse(created.crops_required) } });
});

export default router;
