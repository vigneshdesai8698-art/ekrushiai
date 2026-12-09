import { db } from './database.js';
import { hashPassword } from '../services/authService.js';

export function seedDemoData(): void {
  const userCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCountRow.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const today = '2026-12-09';
  const demoPassHash = hashPassword('Demo@123');

  // 1. Seed Demo Users
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, phone, role, preferred_language, is_demo_account, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const users = [
    ['usr-farmer-1', 'ramesh.patil@mandisetu.demo', demoPassHash, 'Ramesh Patil', '+91 98220 11223', 'farmer', 'mr'],
    ['usr-farmer-2', 'sunita.deshmukh@mandisetu.demo', demoPassHash, 'Sunita Deshmukh', '+91 98221 44556', 'farmer', 'hi'],
    ['usr-buyer-1', 'procurement@sahyadriagro.demo', demoPassHash, 'Sahyadri Agro Exports Pvt Ltd', '+91 253 240 8899', 'buyer', 'en'],
    ['usr-buyer-2', 'sourcing@annapurnamills.demo', demoPassHash, 'Annapurna Grain Mills LLP', '+91 731 402 1190', 'buyer', 'hi'],
    ['usr-fpo-1', 'leader@nashikfpo.demo', demoPassHash, 'Nashik Krishi Vikas FPO', '+91 94230 77881', 'fpo_leader', 'mr'],
  ] as const;

  for (const [id, email, pass, name, phone, role, lang] of users) {
    insertUser.run(id, email, pass, name, phone, role, lang, now);
  }

  // 2. Seed Farmer Profiles
  const insertFarmer = db.prepare(`
    INSERT INTO farmers (id, user_id, village, taluka, district, state, farm_size_acres, primary_crops, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertFarmer.run('frm-1', 'usr-farmer-1', 'Pimpalgaon Baswant', 'Niphad', 'Nashik', 'Maharashtra', 6.5, JSON.stringify(['Onion', 'Tomato', 'Wheat']), now);
  insertFarmer.run('frm-2', 'usr-farmer-2', 'Malegaon Bk', 'Baramati', 'Pune', 'Maharashtra', 8.0, JSON.stringify(['Soybean', 'Onion', 'Wheat']), now);
  insertFarmer.run('frm-3', 'usr-fpo-1', 'Ozar', 'Niphad', 'Nashik', 'Maharashtra', 14.0, JSON.stringify(['Onion', 'Tomato', 'Soybean']), now);

  // 3. Seed Farmer Listed Crops
  const insertCrop = db.prepare(`
    INSERT INTO crops (id, farmer_id, crop_name, variety, grade, quantity_qtl, expected_price_per_qtl, district, state, harvest_date, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCrop.run('crp-1', 'usr-farmer-1', 'Onion', 'Bhima Super (Red)', 'FAQ (Grade A)', 48, 2550, 'Nashik', 'Maharashtra', '2026-12-03', 'available', now);
  insertCrop.run('crp-2', 'usr-farmer-1', 'Tomato', 'Abhinav Hybrid', 'Grade A', 22, 1950, 'Nashik', 'Maharashtra', '2026-12-07', 'available', now);
  insertCrop.run('crp-3', 'usr-farmer-1', 'Wheat', 'Lokwan', 'FAQ (Grade A)', 35, 2750, 'Nashik', 'Maharashtra', '2026-11-28', 'negotiating', now);
  insertCrop.run('crp-4', 'usr-farmer-2', 'Soybean', 'JS-335', 'FAQ (Grade A)', 60, 4700, 'Pune', 'Maharashtra', '2026-11-25', 'available', now);

  // 4. Seed Market Prices (Strictly tagged as simulated_demo)
  const insertPrice = db.prepare(`
    INSERT INTO market_prices (id, commodity, variety, grade, state, district, market_name, latitude, longitude, unit, min_price, max_price, modal_price, price_date, data_source, data_category, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Quintal', ?, ?, ?, ?, ?, 'simulated_demo', ?)
  `);

  const marketRows: Array<[string, string, string, string, string, string, string, number, number, number, number, number]> = [
    // Onion
    ['mp-1', 'Onion', 'Red Onion', 'FAQ (Grade A)', 'Maharashtra', 'Nashik', 'Lasalgaon APMC', 20.1436, 74.2397, 1950, 2780, 2460],
    ['mp-2', 'Onion', 'Red Onion', 'FAQ (Grade A)', 'Maharashtra', 'Nashik', 'Pimpalgaon Baswant APMC', 20.1674, 73.9873, 2000, 2820, 2510],
    ['mp-3', 'Onion', 'Red Onion', 'FAQ (Grade A)', 'Maharashtra', 'Pune', 'Pune Gultekdi APMC', 18.4976, 73.8686, 2150, 2950, 2640],
    ['mp-4', 'Onion', 'Red Onion', 'Grade B', 'Maharashtra', 'Nashik', 'Nashik APMC', 19.9975, 73.7898, 1650, 2320, 2050],
    ['mp-5', 'Onion', 'Nashik Red', 'FAQ (Grade A)', 'Delhi', 'New Delhi', 'Azadpur Mandi', 28.7075, 77.1755, 2400, 3250, 2890],

    // Wheat
    ['mp-6', 'Wheat', 'Lokwan', 'FAQ (Grade A)', 'Madhya Pradesh', 'Indore', 'Indore Chhavni Mandi', 22.7072, 75.8758, 2540, 2960, 2780],
    ['mp-7', 'Wheat', 'Sharbati', 'Export / Premium', 'Madhya Pradesh', 'Sehore', 'Sehore Krishi Mandi', 23.2032, 77.0844, 2900, 3450, 3180],
    ['mp-8', 'Wheat', 'HD-2967', 'FAQ (Grade A)', 'Haryana', 'Karnal', 'Karnal Anaj Mandi', 29.6857, 76.9905, 2480, 2760, 2625],
    ['mp-9', 'Wheat', 'Lokwan', 'FAQ (Grade A)', 'Maharashtra', 'Pune', 'Baramati APMC', 18.1517, 74.5767, 2520, 2890, 2710],

    // Tomato
    ['mp-10', 'Tomato', 'Desi / Hybrid', 'Grade A', 'Maharashtra', 'Nashik', 'Nashik APMC', 19.9975, 73.7898, 1400, 2250, 1880],
    ['mp-11', 'Tomato', 'Hybrid', 'Grade A', 'Maharashtra', 'Pune', 'Narayangaon APMC', 19.1204, 73.9721, 1550, 2380, 1960],
    ['mp-12', 'Tomato', 'Hybrid', 'Grade A', 'Karnataka', 'Kolar', 'Kolar APMC', 13.1367, 78.1292, 1600, 2520, 2080],
    ['mp-13', 'Tomato', 'Desi', 'Grade B', 'Delhi', 'New Delhi', 'Azadpur Mandi', 28.7075, 77.1755, 1750, 2680, 2210],

    // Soybean
    ['mp-14', 'Soybean', 'JS-335 (Yellow)', 'FAQ (Grade A)', 'Madhya Pradesh', 'Ujjain', 'Ujjain Mandi', 23.1765, 75.7885, 4350, 4880, 4640],
    ['mp-15', 'Soybean', 'Yellow', 'FAQ (Grade A)', 'Maharashtra', 'Akola', 'Akola APMC', 20.7002, 77.0082, 4280, 4760, 4560],
    ['mp-16', 'Soybean', 'Yellow', 'FAQ (Grade A)', 'Maharashtra', 'Latur', 'Latur APMC', 18.4088, 76.5604, 4420, 4940, 4710],
    ['mp-17', 'Soybean', 'Yellow', 'Grade B', 'Maharashtra', 'Nagpur', 'Nagpur Kalamna APMC', 21.1618, 79.1372, 4050, 4520, 4310],

    // Cotton
    ['mp-18', 'Cotton', 'Long Staple (H-4)', 'FAQ (Grade A)', 'Maharashtra', 'Akola', 'Akola Cotton Market', 20.7002, 77.0082, 6850, 7520, 7210],
    ['mp-19', 'Cotton', 'Shankar-6', 'Export / Premium', 'Gujarat', 'Rajkot', 'Rajkot APMC', 22.3039, 70.8022, 7100, 7780, 7480],
    ['mp-20', 'Cotton', 'Medium Staple', 'FAQ (Grade A)', 'Telangana', 'Warangal', 'Warangal Enumamula Mandi', 17.9866, 79.6224, 6780, 7410, 7120],
    ['mp-21', 'Cotton', 'Long Staple', 'Grade B', 'Maharashtra', 'Yavatmal', 'Yavatmal APMC', 20.3888, 78.1204, 6450, 7050, 6790],

    // Rice
    ['mp-22', 'Rice', 'Basmati 1121', 'Export / Premium', 'Haryana', 'Karnal', 'Karnal Grain Market', 29.6857, 76.9905, 4100, 4850, 4520],
    ['mp-23', 'Rice', 'Sona Masoori', 'FAQ (Grade A)', 'Andhra Pradesh', 'Guntur', 'Guntur APMC', 16.3067, 80.4365, 3150, 3680, 3440],
    ['mp-24', 'Rice', 'Indrayani', 'FAQ (Grade A)', 'Maharashtra', 'Kolhapur', 'Kolhapur APMC', 16.7050, 74.2433, 3550, 4220, 3910],
    ['mp-25', 'Rice', 'Parmal', 'FAQ (Grade A)', 'Punjab', 'Ludhiana', 'Khanna Grain Market', 30.7058, 76.2220, 2280, 2560, 2410],
  ];

  for (const row of marketRows) {
    insertPrice.run(
      row[0],
      row[1],
      row[2],
      row[3],
      row[4],
      row[5],
      row[6],
      row[7],
      row[8],
      row[9],
      row[10],
      row[11],
      today,
      'AGMARKNET / e-NAM (Simulated Demo Dataset)',
      now
    );
  }

  // 5. Seed 7-Day Historical Trends
  const insertTrend = db.prepare(`
    INSERT INTO price_trends (id, commodity, market_name, trend_date, modal_price, data_category)
    VALUES (?, ?, ?, ?, ?, 'simulated_demo')
  `);

  const trendSeries: Record<string, { market: string; prices: number[] }> = {
    Onion: { market: 'Lasalgaon APMC', prices: [2220, 2280, 2310, 2360, 2410, 2390, 2460] },
    Wheat: { market: 'Indore Chhavni Mandi', prices: [2690, 2710, 2705, 2730, 2745, 2760, 2780] },
    Tomato: { market: 'Nashik APMC', prices: [2040, 1980, 1950, 1910, 1840, 1865, 1880] },
    Soybean: { market: 'Latur APMC', prices: [4520, 4580, 4610, 4640, 4675, 4690, 4710] },
    Cotton: { market: 'Rajkot APMC', prices: [7290, 7340, 7320, 7380, 7420, 7455, 7480] },
    Rice: { market: 'Karnal Grain Market', prices: [4380, 4410, 4435, 4460, 4490, 4505, 4520] },
  };
  const dates = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'];

  for (const [commodity, info] of Object.entries(trendSeries)) {
    info.prices.forEach((price, idx) => {
      insertTrend.run(`tr-${commodity.toLowerCase()}-${idx}`, commodity, info.market, dates[idx], price);
    });
  }

  // 6. Seed Buyers (Transparent verification statuses)
  const insertBuyer = db.prepare(`
    INSERT INTO buyers (
      id, user_id, business_name, buyer_type, crops_required,
      min_quantity_qtl, max_quantity_qtl, target_price_per_qtl,
      district, state, contact_phone, contact_email,
      verification_status, verification_note, is_simulated_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertBuyer.run(
    'byr-1', 'usr-buyer-1', 'Sahyadri Agro Exports Pvt Ltd', 'Exporter',
    JSON.stringify(['Onion', 'Tomato']), 40, 800, 2680,
    'Nashik', 'Maharashtra', '+91 253 240 8899', 'procurement@sahyadriagro.demo',
    'verified_business', 'Demo Profile (Simulated): Verified GST & APMC Export License in Demonstration Mode', now
  );
  insertBuyer.run(
    'byr-2', 'usr-buyer-2', 'Annapurna Grain Mills LLP', 'Processor / Mill',
    JSON.stringify(['Wheat', 'Soybean', 'Rice']), 50, 1500, 2820,
    'Indore', 'Madhya Pradesh', '+91 731 402 1190', 'sourcing@annapurnamills.demo',
    'verified_business', 'Demo Profile (Simulated): Verified Mill & FSSAI Registration in Demonstration Mode', now
  );
  insertBuyer.run(
    'byr-3', null, 'Deccan Fresh Retail Supply', 'Retail Chain',
    JSON.stringify(['Onion', 'Tomato', 'Rice']), 20, 300, 2590,
    'Pune', 'Maharashtra', '+91 20 6721 4400', 'fresh@deccanretail.demo',
    'simulated_demo', 'Simulated Demonstration Buyer — Sample Profile for Testing Direct Requests', now
  );
  insertBuyer.run(
    'byr-4', null, 'Vidarbha Cotton Spinning Co-op', 'Processor / Mill',
    JSON.stringify(['Cotton', 'Soybean']), 80, 1200, 7450,
    'Akola', 'Maharashtra', '+91 724 245 6601', 'cotton@vidarbhacoop.demo',
    'pending_verification', 'Pending Verification: Trade license submitted, awaiting document review', now
  );
  insertBuyer.run(
    'byr-5', null, 'Kaveri Agri Bulk Aggregators', 'FPO Aggregator',
    JSON.stringify(['Soybean', 'Wheat', 'Onion']), 100, 2500, 4800,
    'Latur', 'Maharashtra', '+91 238 224 9102', 'bulk@kaveriagri.demo',
    'verified_business', 'Demo Profile (Simulated): Bulk FPO Procurement Partner', now
  );

  // 7. Seed FPO Groups & Members
  const insertFpo = db.prepare(`
    INSERT INTO fpo_groups (
      id, name, fpo_registration_code, leader_user_id, crop_name, grade,
      district, state, target_quantity_qtl, combined_quantity_qtl,
      expected_bulk_price_per_qtl, target_market, status, is_simulated_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertFpo.run(
    'fpo-1', 'Niphad Onion Growers Collective', 'FPO-MH-NSK-2024-018', 'usr-fpo-1',
    'Onion', 'FAQ (Grade A)', 'Nashik', 'Maharashtra', 250, 178, 2720,
    'Sahyadri Agro Exports / Pune APMC', 'open', now
  );
  insertFpo.run(
    'fpo-2', 'Baramati Soybean Bulk Cluster', 'FPO-MH-PUN-2024-042', 'usr-farmer-2',
    'Soybean', 'FAQ (Grade A)', 'Pune', 'Maharashtra', 300, 310, 4840,
    'Kaveri Agri Bulk Aggregators (Latur)', 'ready_for_bulk_sale', now
  );
  insertFpo.run(
    'fpo-3', 'Malwa Lokwan Wheat Sangh', 'FPO-MP-IND-2025-009', 'usr-fpo-1',
    'Wheat', 'FAQ (Grade A)', 'Indore', 'Madhya Pradesh', 400, 220, 2910,
    'Annapurna Grain Mills LLP', 'open', now
  );

  const insertMember = db.prepare(`
    INSERT INTO fpo_members (id, group_id, farmer_user_id, farmer_name, contributed_quantity_qtl, joined_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertMember.run('fpm-1', 'fpo-1', 'usr-fpo-1', 'Nashik Krishi Vikas FPO', 95, now);
  insertMember.run('fpm-2', 'fpo-1', 'usr-farmer-1', 'Ramesh Patil', 48, now);
  insertMember.run('fpm-3', 'fpo-1', 'usr-farmer-2', 'Sunita Deshmukh', 35, now);
  insertMember.run('fpm-4', 'fpo-2', 'usr-farmer-2', 'Sunita Deshmukh', 160, now);
  insertMember.run('fpm-5', 'fpo-2', 'usr-fpo-1', 'Nashik Krishi Vikas FPO', 150, now);
  insertMember.run('fpm-6', 'fpo-3', 'usr-fpo-1', 'Nashik Krishi Vikas FPO', 220, now);

  // 8. Seed Selling Requests & Orders across stages
  const insertReq = db.prepare(`
    INSERT INTO selling_requests (
      id, seller_user_id, buyer_id, fpo_group_id, crop_id, crop_name, grade,
      quantity_qtl, asking_price_per_qtl, offered_price_per_qtl, pickup_location, notes, is_collective, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, selling_request_id, order_code, seller_user_id, buyer_id, crop_name,
      quantity_qtl, agreed_price_per_qtl, estimated_total_value, stage, status_history, updated_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertReq.run(
    'req-1', 'usr-farmer-1', 'byr-2', null, 'crp-3', 'Wheat', 'FAQ (Grade A)',
    35, 2820, 2760, 'Niphad, Nashik, Maharashtra', 'Dry cleaned Lokwan wheat packed in 50kg jute bags.', 0, now
  );
  insertOrder.run(
    'ord-1', 'req-1', 'MS-2026-1041', 'usr-farmer-1', 'byr-2', 'Wheat',
    35, 2760, 96600, 'negotiation',
    JSON.stringify([
      { stage: 'request_submitted', note: 'Farmer submitted 35 qtl Wheat request @ ₹2,820/qtl', actor: 'Ramesh Patil', timestamp: '2026-12-07T09:15:00Z' },
      { stage: 'buyer_response', note: 'Annapurna Grain Mills reviewed moisture sample', actor: 'Annapurna Grain Mills LLP', timestamp: '2026-12-08T11:30:00Z' },
      { stage: 'negotiation', note: 'Buyer counter-offered ₹2,760/qtl with mill pickup', actor: 'Annapurna Grain Mills LLP', timestamp: '2026-12-09T08:45:00Z' },
    ]),
    now, now
  );

  insertReq.run(
    'req-2', 'usr-farmer-1', 'byr-1', null, 'crp-1', 'Onion', 'FAQ (Grade A)',
    48, 2680, 2650, 'Pimpalgaon Baswant, Nashik', 'Export-grade red onion, 55mm+ size.', 0, now
  );
  insertOrder.run(
    'ord-2', 'req-2', 'MS-2026-1042', 'usr-farmer-1', 'byr-1', 'Onion',
    48, 2650, 127200, 'buyer_response',
    JSON.stringify([
      { stage: 'request_submitted', note: 'Farmer submitted 48 qtl Onion request @ ₹2,680/qtl', actor: 'Ramesh Patil', timestamp: '2026-12-08T14:20:00Z' },
      { stage: 'buyer_response', note: 'Sahyadri Agro Exports requested grading inspection slot', actor: 'Sahyadri Agro Exports Pvt Ltd', timestamp: '2026-12-09T09:10:00Z' },
    ]),
    now, now
  );

  insertReq.run(
    'req-3', 'usr-farmer-2', 'byr-5', 'fpo-2', null, 'Soybean', 'FAQ (Grade A)',
    310, 4840, 4810, 'Baramati Collection Center, Pune', 'Collective FPO bulk lot from Baramati cluster.', 1, now
  );
  insertOrder.run(
    'ord-3', 'req-3', 'MS-2026-1038', 'usr-farmer-2', 'byr-5', 'Soybean',
    310, 4810, 1491100, 'order_confirmed',
    JSON.stringify([
      { stage: 'request_submitted', note: 'FPO submitted 310 qtl Soybean bulk lot', actor: 'Baramati Soybean Bulk Cluster', timestamp: '2026-12-04T10:00:00Z' },
      { stage: 'buyer_response', note: 'Kaveri Agri Bulk Aggregators accepted lot specification', actor: 'Kaveri Agri Bulk Aggregators', timestamp: '2026-12-05T12:15:00Z' },
      { stage: 'negotiation', note: 'Agreed on ₹4,810/qtl with FPO weighbridge receipt', actor: 'Kaveri Agri Bulk Aggregators', timestamp: '2026-12-06T16:40:00Z' },
      { stage: 'order_confirmed', note: 'Order confirmed. Transport scheduled for pickup.', actor: 'Kaveri Agri Bulk Aggregators', timestamp: '2026-12-08T10:05:00Z' },
    ]),
    now, now
  );

  // 9. Seed Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `);

  insertNotif.run(
    'ntf-1', 'usr-farmer-1',
    'Onion Modal Price Up at Pimpalgaon & Pune',
    'Simulated Demo Alert: Pune Gultekdi APMC modal price for Red Onion (FAQ) reached ₹2,640/qtl (+₹180 vs Lasalgaon). Check Net Realization before transport.',
    'price_alert', now
  );
  insertNotif.run(
    'ntf-2', 'usr-farmer-1',
    'Counter-Offer Received on Wheat (MS-2026-1041)',
    'Annapurna Grain Mills LLP offered ₹2,760/qtl for 35 qtl Lokwan Wheat. Review in Order Tracking.',
    'order', now
  );
  insertNotif.run(
    'ntf-3', 'usr-farmer-1',
    'FPO Bulk Pool Reaching Target (71%)',
    'Niphad Onion Growers Collective has pooled 178 / 250 qtl. Add 72 qtl more to unlock bulk export buyer pricing.',
    'fpo', now
  );
  insertNotif.run(
    'ntf-4', 'usr-buyer-1',
    'New Farmer Lot Match: 48 qtl Red Onion',
    'Ramesh Patil (Niphad, Nashik) listed 48 qtl FAQ Red Onion matching your procurement requirement.',
    'buyer', now
  );
}
