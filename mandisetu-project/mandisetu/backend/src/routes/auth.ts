import { Router } from 'express';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import {
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../services/authService.js';

const router = Router();

router.post('/register', (req, res) => {
  const { email, password, fullName, phone, role, district, state, village, farmSizeAcres, businessName, buyerType } =
    req.body || {};

  if (!email || !password || !fullName || !role) {
    res.status(400).json({ error: 'email, password, fullName, and role are required.' });
    return;
  }
  if (!['farmer', 'buyer', 'fpo_leader'].includes(role)) {
    res.status(400).json({ error: 'Role must be farmer, buyer, or fpo_leader.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(String(email).trim());
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userId = `usr-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const passwordHash = hashPassword(String(password));

  db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, phone, role, preferred_language, is_demo_account, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'en', 0, ?)
  `).run(userId, String(email).trim().toLowerCase(), passwordHash, String(fullName).trim(), phone || null, role, now);

  if (role === 'farmer' || role === 'fpo_leader') {
    db.prepare(`
      INSERT INTO farmers (id, user_id, village, district, state, farm_size_acres, primary_crops, created_at)
      VALUES (?, ?, ?, ?, ?, ?, '[]', ?)
    `).run(
      `frm-${crypto.randomUUID()}`,
      userId,
      village || '',
      district || 'Nashik',
      state || 'Maharashtra',
      Number(farmSizeAcres || 2),
      now
    );
  }

  if (role === 'buyer') {
    db.prepare(`
      INSERT INTO buyers (
        id, user_id, business_name, buyer_type, crops_required,
        min_quantity_qtl, max_quantity_qtl, district, state,
        contact_phone, contact_email, verification_status, verification_note, is_simulated_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, 10, 500, ?, ?, ?, ?, 'pending_verification', 'Newly registered buyer awaiting document verification', 0, ?)
    `).run(
      `byr-${crypto.randomUUID()}`,
      userId,
      businessName || fullName,
      buyerType || 'Licensed Mandi Trader',
      JSON.stringify(['Onion', 'Wheat']),
      district || 'Nashik',
      state || 'Maharashtra',
      phone || null,
      String(email).trim().toLowerCase(),
      now
    );
  }

  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, 'system', 0, ?)
  `).run(
    `ntf-${crypto.randomUUID()}`,
    userId,
    'Welcome to MANDISETU',
    'Your account is ready. Explore live market comparisons, net realization estimates, and FPO bulk selling.',
    now
  );

  const token = signToken({
    userId,
    email: String(email).trim().toLowerCase(),
    role,
    fullName: String(fullName).trim(),
  });

  res.status(201).json({
    token,
    user: {
      id: userId,
      email: String(email).trim().toLowerCase(),
      fullName: String(fullName).trim(),
      role,
      preferredLanguage: 'en',
      district: district || 'Nashik',
      state: state || 'Maharashtra',
    },
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
    .get(String(email).trim()) as
    | {
        id: string;
        email: string;
        password_hash: string;
        full_name: string;
        role: 'farmer' | 'buyer' | 'fpo_leader' | 'admin';
        preferred_language: 'en' | 'hi' | 'mr';
        is_demo_account: number;
      }
    | undefined;

  if (!user || !verifyPassword(String(password), user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const farmer = db
    .prepare('SELECT district, state, village, farm_size_acres FROM farmers WHERE user_id = ?')
    .get(user.id) as { district: string; state: string; village: string; farm_size_acres: number } | undefined;

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    fullName: user.full_name,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      preferredLanguage: user.preferred_language,
      isDemoAccount: Boolean(user.is_demo_account),
      district: farmer?.district || 'Nashik',
      state: farmer?.state || 'Maharashtra',
      village: farmer?.village || '',
    },
  });
});

router.post('/demo', (req, res) => {
  const { role } = req.body || {};
  const targetEmail =
    role === 'buyer'
      ? 'procurement@sahyadriagro.demo'
      : role === 'fpo_leader'
      ? 'leader@nashikfpo.demo'
      : 'ramesh.patil@mandisetu.demo';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail) as
    | {
        id: string;
        email: string;
        full_name: string;
        role: 'farmer' | 'buyer' | 'fpo_leader' | 'admin';
        preferred_language: 'en' | 'hi' | 'mr';
      }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Demo account not found.' });
    return;
  }

  const farmer = db
    .prepare('SELECT district, state, village FROM farmers WHERE user_id = ?')
    .get(user.id) as { district: string; state: string; village: string } | undefined;

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    fullName: user.full_name,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      preferredLanguage: user.preferred_language,
      isDemoAccount: true,
      district: farmer?.district || 'Nashik',
      state: farmer?.state || 'Maharashtra',
      village: farmer?.village || '',
    },
  });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = db
    .prepare('SELECT id, email, full_name, phone, role, preferred_language, is_demo_account FROM users WHERE id = ?')
    .get(req.user!.userId) as
    | {
        id: string;
        email: string;
        full_name: string;
        phone: string | null;
        role: string;
        preferred_language: string;
        is_demo_account: number;
      }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const farmer = db
    .prepare('SELECT district, state, village, farm_size_acres FROM farmers WHERE user_id = ?')
    .get(user.id) as { district: string; state: string; village: string; farm_size_acres: number } | undefined;

  res.json({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferred_language,
    isDemoAccount: Boolean(user.is_demo_account),
    district: farmer?.district || 'Nashik',
    state: farmer?.state || 'Maharashtra',
    village: farmer?.village || '',
  });
});

router.patch('/language', requireAuth, (req: AuthenticatedRequest, res) => {
  const { language } = req.body || {};
  if (!['en', 'hi', 'mr'].includes(language)) {
    res.status(400).json({ error: 'Language must be en, hi, or mr.' });
    return;
  }
  db.prepare('UPDATE users SET preferred_language = ? WHERE id = ?').run(language, req.user!.userId);
  res.json({ preferredLanguage: language });
});

export default router;
