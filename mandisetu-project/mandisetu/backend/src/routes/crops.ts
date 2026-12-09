import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { requireAuth, type AuthenticatedRequest } from '../services/authService.js';

const router = Router();

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const crops = db
    .prepare('SELECT * FROM crops WHERE farmer_id = ? ORDER BY created_at DESC')
    .all(req.user!.userId);
  res.json({ crops });
});

router.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const { cropName, variety, grade, quantityQtl, expectedPricePerQtl, district, state, harvestDate } = req.body || {};
  if (!cropName || !quantityQtl || Number(quantityQtl) <= 0) {
    res.status(400).json({ error: 'cropName and positive quantityQtl are required.' });
    return;
  }

  const id = `crp-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO crops (id, farmer_id, crop_name, variety, grade, quantity_qtl, expected_price_per_qtl, district, state, harvest_date, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?)
  `).run(
    id,
    req.user!.userId,
    String(cropName).trim(),
    variety ? String(variety).trim() : null,
    grade || 'FAQ (Grade A)',
    Number(quantityQtl),
    expectedPricePerQtl ? Number(expectedPricePerQtl) : null,
    district || 'Nashik',
    state || 'Maharashtra',
    harvestDate || now.slice(0, 10),
    now
  );

  const created = db.prepare('SELECT * FROM crops WHERE id = ?').get(id);
  res.status(201).json({ crop: created });
});

router.delete('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const cropId = String(req.params.id);
  const existing = db
    .prepare('SELECT id FROM crops WHERE id = ? AND farmer_id = ?')
    .get(cropId, req.user!.userId);
  if (!existing) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  db.prepare('DELETE FROM crops WHERE id = ?').run(cropId);
  res.json({ deleted: true });
});

export default router;
