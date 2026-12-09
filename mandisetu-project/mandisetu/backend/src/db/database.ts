import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

fs.mkdirSync(path.dirname(env.dbFilePath), { recursive: true });

export const db = new DatabaseSync(env.dbFilePath);
db.exec('PRAGMA foreign_keys = ON;');

export const supabaseAdmin: SupabaseClient | null =
  env.supabaseUrl && env.supabaseServiceRoleKey
    ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
        auth: { persistSession: false },
      })
    : null;

export function getDatabaseMode(): 'supabase+sqlite-cache' | 'local-sqlite' {
  return supabaseAdmin ? 'supabase+sqlite-cache' : 'local-sqlite';
}

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL CHECK (role IN ('farmer', 'buyer', 'fpo_leader', 'admin')),
      preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
      is_demo_account INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS farmers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      village TEXT,
      taluka TEXT,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      farm_size_acres REAL DEFAULT 0,
      primary_crops TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS buyers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
      business_name TEXT NOT NULL,
      buyer_type TEXT NOT NULL,
      crops_required TEXT NOT NULL DEFAULT '[]',
      min_quantity_qtl REAL NOT NULL DEFAULT 10,
      max_quantity_qtl REAL NOT NULL DEFAULT 500,
      target_price_per_qtl REAL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      contact_phone TEXT,
      contact_email TEXT,
      verification_status TEXT NOT NULL CHECK (verification_status IN ('verified_business', 'pending_verification', 'simulated_demo')),
      verification_note TEXT,
      is_simulated_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crops (
      id TEXT PRIMARY KEY,
      farmer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      variety TEXT,
      grade TEXT NOT NULL DEFAULT 'FAQ (Grade A)',
      quantity_qtl REAL NOT NULL,
      expected_price_per_qtl REAL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      harvest_date TEXT,
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_fpo', 'negotiating', 'sold')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS market_prices (
      id TEXT PRIMARY KEY,
      commodity TEXT NOT NULL,
      variety TEXT,
      grade TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      market_name TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      unit TEXT NOT NULL DEFAULT 'Quintal',
      min_price REAL NOT NULL,
      max_price REAL NOT NULL,
      modal_price REAL NOT NULL,
      price_date TEXT NOT NULL,
      data_source TEXT NOT NULL,
      data_category TEXT NOT NULL CHECK (data_category IN ('verified_live', 'simulated_demo')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS price_trends (
      id TEXT PRIMARY KEY,
      commodity TEXT NOT NULL,
      market_name TEXT NOT NULL,
      trend_date TEXT NOT NULL,
      modal_price REAL NOT NULL,
      data_category TEXT NOT NULL CHECK (data_category IN ('verified_live', 'simulated_demo'))
    );

    CREATE TABLE IF NOT EXISTS fpo_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      fpo_registration_code TEXT,
      leader_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      crop_name TEXT NOT NULL,
      grade TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      target_quantity_qtl REAL NOT NULL,
      combined_quantity_qtl REAL NOT NULL DEFAULT 0,
      expected_bulk_price_per_qtl REAL,
      target_market TEXT,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'ready_for_bulk_sale', 'request_submitted', 'completed')),
      is_simulated_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fpo_members (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL REFERENCES fpo_groups(id) ON DELETE CASCADE,
      farmer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      farmer_name TEXT NOT NULL,
      contributed_quantity_qtl REAL NOT NULL,
      joined_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS selling_requests (
      id TEXT PRIMARY KEY,
      seller_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
      fpo_group_id TEXT REFERENCES fpo_groups(id) ON DELETE SET NULL,
      crop_id TEXT REFERENCES crops(id) ON DELETE SET NULL,
      crop_name TEXT NOT NULL,
      grade TEXT NOT NULL,
      quantity_qtl REAL NOT NULL,
      asking_price_per_qtl REAL NOT NULL,
      offered_price_per_qtl REAL,
      pickup_location TEXT NOT NULL,
      notes TEXT,
      is_collective INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      selling_request_id TEXT UNIQUE NOT NULL REFERENCES selling_requests(id) ON DELETE CASCADE,
      order_code TEXT UNIQUE NOT NULL,
      seller_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
      crop_name TEXT NOT NULL,
      quantity_qtl REAL NOT NULL,
      agreed_price_per_qtl REAL NOT NULL,
      estimated_total_value REAL NOT NULL,
      stage TEXT NOT NULL DEFAULT 'request_submitted' CHECK (
        stage IN ('request_submitted', 'buyer_response', 'negotiation', 'order_confirmed', 'completed')
      ),
      status_history TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'system' CHECK (category IN ('price_alert', 'buyer', 'fpo', 'order', 'system')),
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
}
