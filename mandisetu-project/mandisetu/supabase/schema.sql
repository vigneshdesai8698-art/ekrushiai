-- MANDISETU Supabase / PostgreSQL Schema
-- Supports Users, Farmers, Buyers, Crops, Market Prices, FPO Groups, Selling Requests, Orders, and Notifications

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (Authentication & Role Access)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('farmer', 'buyer', 'fpo_leader', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Farmers Profile
CREATE TABLE IF NOT EXISTS farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  village TEXT,
  taluka TEXT,
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  farm_size_acres NUMERIC(10, 2) DEFAULT 0,
  primary_crops TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Buyers Profile & Verification
CREATE TABLE IF NOT EXISTS buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL,
  buyer_type TEXT NOT NULL CHECK (buyer_type IN ('Exporter', 'Processor / Mill', 'Retail Chain', 'Licensed Mandi Trader', 'FPO Aggregator')),
  crops_required TEXT[] NOT NULL DEFAULT '{}',
  min_quantity_qtl NUMERIC(10, 2) NOT NULL DEFAULT 10,
  max_quantity_qtl NUMERIC(10, 2) NOT NULL DEFAULT 500,
  target_price_per_qtl NUMERIC(10, 2),
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  contact_phone TEXT,
  contact_email TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (verification_status IN ('verified_business', 'pending_verification', 'simulated_demo')),
  verification_note TEXT,
  is_simulated_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Farmer Listed Crops
CREATE TABLE IF NOT EXISTS crops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  variety TEXT,
  grade TEXT NOT NULL DEFAULT 'FAQ (Grade A)',
  quantity_qtl NUMERIC(10, 2) NOT NULL CHECK (quantity_qtl > 0),
  expected_price_per_qtl NUMERIC(10, 2),
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  harvest_date DATE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_fpo', 'negotiating', 'sold')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Market Prices (Strictly distinguishes Verified Live API vs Simulated Demo)
CREATE TABLE IF NOT EXISTS market_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commodity TEXT NOT NULL,
  variety TEXT,
  grade TEXT NOT NULL DEFAULT 'FAQ',
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  market_name TEXT NOT NULL,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  unit TEXT NOT NULL DEFAULT 'Quintal',
  min_price NUMERIC(10, 2) NOT NULL,
  max_price NUMERIC(10, 2) NOT NULL,
  modal_price NUMERIC(10, 2) NOT NULL,
  price_date DATE NOT NULL,
  data_source TEXT NOT NULL,
  data_category TEXT NOT NULL CHECK (data_category IN ('verified_live', 'simulated_demo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. FPO Collective Selling Groups
CREATE TABLE IF NOT EXISTS fpo_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  fpo_registration_code TEXT,
  leader_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  crop_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'FAQ (Grade A)',
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  target_quantity_qtl NUMERIC(10, 2) NOT NULL,
  combined_quantity_qtl NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expected_bulk_price_per_qtl NUMERIC(10, 2),
  target_market TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'ready_for_bulk_sale', 'request_submitted', 'completed')),
  is_simulated_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fpo_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES fpo_groups(id) ON DELETE CASCADE,
  farmer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farmer_name TEXT NOT NULL,
  contributed_quantity_qtl NUMERIC(10, 2) NOT NULL CHECK (contributed_quantity_qtl > 0),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Selling Requests
CREATE TABLE IF NOT EXISTS selling_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  fpo_group_id UUID REFERENCES fpo_groups(id) ON DELETE SET NULL,
  crop_id UUID REFERENCES crops(id) ON DELETE SET NULL,
  crop_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  quantity_qtl NUMERIC(10, 2) NOT NULL CHECK (quantity_qtl > 0),
  asking_price_per_qtl NUMERIC(10, 2) NOT NULL,
  offered_price_per_qtl NUMERIC(10, 2),
  pickup_location TEXT NOT NULL,
  notes TEXT,
  is_collective BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Orders & 5-Stage Tracking
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  selling_request_id UUID UNIQUE NOT NULL REFERENCES selling_requests(id) ON DELETE CASCADE,
  order_code TEXT UNIQUE NOT NULL,
  seller_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  quantity_qtl NUMERIC(10, 2) NOT NULL,
  agreed_price_per_qtl NUMERIC(10, 2) NOT NULL,
  estimated_total_value NUMERIC(12, 2) NOT NULL,
  stage TEXT NOT NULL DEFAULT 'request_submitted' CHECK (
    stage IN ('request_submitted', 'buyer_response', 'negotiation', 'order_confirmed', 'completed')
  ),
  status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'system' CHECK (category IN ('price_alert', 'buyer', 'fpo', 'order', 'system')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Recommended Row Level Security (Enable when deploying on Supabase)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE buyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE crops ENABLE ROW LEVEL SECURITY;
ALTER TABLE fpo_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE selling_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
