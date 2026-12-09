export type Language = 'en' | 'hi' | 'mr';

export type UserRole = 'farmer' | 'buyer' | 'fpo_leader' | 'admin';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  preferredLanguage: Language;
  isDemoAccount?: boolean;
  district?: string;
  state?: string;
  village?: string;
}

export interface MarketPrice {
  id: string;
  commodity: string;
  variety: string | null;
  grade: string;
  state: string;
  district: string;
  market_name: string;
  latitude: number | null;
  longitude: number | null;
  unit: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  price_date: string;
  data_source: string;
  data_category: 'verified_live' | 'simulated_demo';
}

export interface PriceTrend {
  id: string;
  commodity: string;
  market_name: string;
  trend_date: string;
  modal_price: number;
  data_category: 'verified_live' | 'simulated_demo';
}

export interface FarmerCrop {
  id: string;
  farmer_id: string;
  crop_name: string;
  variety: string | null;
  grade: string;
  quantity_qtl: number;
  expected_price_per_qtl: number | null;
  district: string;
  state: string;
  harvest_date: string | null;
  status: 'available' | 'in_fpo' | 'negotiating' | 'sold';
  created_at: string;
}

export interface BuyerProfile {
  id: string;
  user_id: string | null;
  business_name: string;
  buyer_type: string;
  crops_required: string[];
  min_quantity_qtl: number;
  max_quantity_qtl: number;
  target_price_per_qtl: number | null;
  district: string;
  state: string;
  contact_phone: string | null;
  contact_email: string | null;
  verification_status: 'verified_business' | 'pending_verification' | 'simulated_demo';
  verification_note: string | null;
  is_simulated_demo: boolean;
}

export interface FpoMember {
  id: string;
  group_id: string;
  farmer_user_id: string;
  farmer_name: string;
  contributed_quantity_qtl: number;
  joined_at: string;
}

export interface FpoGroup {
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
  status: 'open' | 'ready_for_bulk_sale' | 'request_submitted' | 'completed';
  is_simulated_demo: boolean;
  members: FpoMember[];
}

export type OrderStage =
  | 'request_submitted'
  | 'buyer_response'
  | 'negotiation'
  | 'order_confirmed'
  | 'completed';

export interface OrderHistoryEntry {
  stage: OrderStage;
  note: string;
  actor: string;
  timestamp: string;
}

export interface OrderRecord {
  id: string;
  selling_request_id: string;
  order_code: string;
  seller_user_id: string;
  buyer_id: string;
  buyer_name: string;
  buyer_type: string;
  buyer_verification: string;
  seller_name: string;
  crop_name: string;
  quantity_qtl: number;
  asking_price_per_qtl: number;
  offered_price_per_qtl: number | null;
  agreed_price_per_qtl: number;
  estimated_total_value: number;
  pickup_location: string;
  notes: string;
  is_collective: boolean;
  stage: OrderStage;
  status_history: OrderHistoryEntry[];
  updated_at: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: 'price_alert' | 'buyer' | 'fpo' | 'order' | 'system';
  is_read: number;
  created_at: string;
}

export interface MarketNetComparison {
  marketId: string;
  marketName: string;
  district: string;
  state: string;
  grade: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  estimatedDistanceKm: number;
  grossValue: number;
  transportCost: number;
  handlingCharges: number;
  otherExpenses: number;
  totalCosts: number;
  netRealization: number;
  netPerQtl: number;
  priceDate: string;
  dataSource: string;
  dataCategory: 'verified_live' | 'simulated_demo';
}

export interface StructuredAiResponse {
  mode: 'gemini_live' | 'grounded_fallback';
  modelUsed: string;
  disclaimer: string;
  farmerQuestion: string;
  relevantMarketInformation: Array<{
    marketName: string;
    district: string;
    state: string;
    grade: string;
    modalPricePerQtl: number;
    minPricePerQtl: number;
    maxPricePerQtl: number;
    priceDate: string;
    dataSource: string;
    dataCategory: 'verified_live' | 'simulated_demo';
  }>;
  marketComparisonSummary: string;
  estimatedExpenses: {
    bestMarketName: string;
    grossEstimatedValue: number;
    transportCost: number;
    handlingCharges: number;
    otherExpenses: number;
    estimatedNetRealization: number;
    note: string;
  };
  suggestedSellingOptions: Array<{
    optionTitle: string;
    channelType: 'mandi' | 'verified_buyer' | 'fpo_collective';
    estimatedPricePerQtl: number;
    reason: string;
  }>;
  explanationInSelectedLanguage: string;
  language: Language;
  sourceReferencesAndDates: string[];
}
