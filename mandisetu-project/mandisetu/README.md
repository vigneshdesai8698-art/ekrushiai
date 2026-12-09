# MANDISETU — Bridging Farmers to Better Markets

**PromptWars × HackAegis | Problem Statement 2**

MANDISETU is a full-stack AI-powered agricultural market intelligence and collective selling platform designed for Indian farmers, Farmer Producer Organizations (FPOs), and verified agricultural buyers.

## Key Features
- **Farmer Dashboard**: Harvest lot management, estimated net earnings, 7-day price trends (Recharts), available buyers, and real-time notifications.
- **Gemini AI Market Intelligence**: Grounded structured market recommendations in **English, Hindi (हिन्दी), and Marathi (मराठी)** with strict anti-hallucination grounding, source citations, data dates, and explicit non-guarantee disclaimers.
- **Mandi Price Comparison & Map**: Multi-filter comparison across Wheat, Onion, Tomato, Soybean, Cotton, and Rice with interactive **Leaflet** mapping and optional live **Data.gov.in AGMARKNET** sync.
- **Net Realization Calculator**: Computes `Net Realization = Total Selling Value − Total Associated Costs` across mandis after transport, handling (`hamali`), and mandi fees.
- **Smart Buyer Connectivity**: Transparent verification statuses (`Verified (Demo Profile)`, `Pending Verification`, `Simulated Demo Profile`), buyer registration, and direct selling requests.
- **Collective Selling – FPO**: Create/join FPO groups, pool quantities, explore bulk buyer opportunities, and submit collective selling requests.
- **Order & Transaction Tracking**: 5-stage pipeline (`Request Submitted` → `Buyer Response` → `Negotiation` → `Order Confirmed` → `Completed`) with timestamped audit logs.

## Architecture
- **Frontend**: React + TypeScript + Tailwind CSS + Recharts + Leaflet (`frontend/`)
- **Backend**: Node.js + Express + TypeScript + `node:sqlite` + Google Gemini API (`backend/`)
- **Database**: Local SQLite out-of-the-box for zero-config Demonstration Mode + complete Supabase/PostgreSQL schema (`supabase/schema.sql`) and `@supabase/supabase-js` client wiring.

## Setup & Running Locally

1. Copy `.env.example` to `backend/.env` and optionally configure:
   - `GEMINI_API_KEY` (Google AI Studio)
   - `DATA_GOV_API_KEY` (Official Data.gov.in AGMARKNET API)
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (Optional Supabase cloud DB)
2. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. Start backend & frontend:
   ```bash
   # Terminal 1
   cd backend && npm run dev

   # Terminal 2
   cd frontend && npm run dev
   ```
4. Open `http://localhost:5173`. Demonstration Mode works immediately with 1-click Farmer, FPO Leader, and Buyer accounts.
