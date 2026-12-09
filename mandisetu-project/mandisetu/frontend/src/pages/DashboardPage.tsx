import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Sprout,
  IndianRupee,
  PackageCheck,
  Building2,
  Bell,
  Plus,
  Trash2,
  ArrowRight,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { DataSourceBadge } from '../components/DataSourceBadge';
import type {
  AppNotification,
  BuyerProfile,
  FarmerCrop,
  Language,
  MarketPrice,
  OrderRecord,
  PriceTrend,
  User,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface DashboardPageProps {
  user: User | null;
  language: Language;
  onNavigate: (tab: string, prefill?: { crop?: string; quantity?: number; price?: number }) => void;
  onOpenAuth: () => void;
}

interface DashboardSummaryResponse {
  metrics: {
    listedCropsCount: number;
    totalListedQuantityQtl: number;
    activeRequestsCount: number;
    availableBuyersCount: number;
    estimatedGrossEarnings: number;
    estimatedNetEarnings: number;
    earningsDisclaimer: string;
  };
  highlightPrices: MarketPrice[];
  myCrops: FarmerCrop[];
  availableBuyers: BuyerProfile[];
  recentOrders: OrderRecord[];
  notifications: AppNotification[];
  trends: PriceTrend[];
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  language,
  onNavigate,
  onOpenAuth,
}) => {
  const t = TRANSLATIONS[language];
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [trendCrop, setTrendCrop] = useState('Onion');
  const [loading, setLoading] = useState(true);
  const [showAddCrop, setShowAddCrop] = useState(false);

  const [cropName, setCropName] = useState('Onion');
  const [variety, setVariety] = useState('Bhima Super');
  const [grade, setGrade] = useState('FAQ (Grade A)');
  const [quantityQtl, setQuantityQtl] = useState('30');
  const [expectedPrice, setExpectedPrice] = useState('2550');
  const [savingCrop, setSavingCrop] = useState(false);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<DashboardSummaryResponse>('/dashboard/summary');
      setData(res);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [user?.id]);

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSavingCrop(true);
    try {
      await apiRequest('/crops', {
        method: 'POST',
        body: JSON.stringify({
          cropName,
          variety,
          grade,
          quantityQtl: Number(quantityQtl),
          expectedPricePerQtl: Number(expectedPrice),
          district: user.district || 'Nashik',
          state: user.state || 'Maharashtra',
        }),
      });
      setShowAddCrop(false);
      await loadSummary();
    } finally {
      setSavingCrop(false);
    }
  };

  const handleDeleteCrop = async (id: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    await apiRequest(`/crops/${id}`, { method: 'DELETE' });
    await loadSummary();
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    await loadSummary();
  };

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-emerald-100" />
        ))}
      </div>
    );
  }

  const filteredTrends = (data?.trends || []).filter((tr) => tr.commodity === trendCrop);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.kpiListedCrops}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {data?.metrics.listedCropsCount ?? 0} Lots
          </div>
          <div className="text-xs text-emerald-700 font-medium mt-1">
            {data?.metrics.totalListedQuantityQtl ?? 0} Quintals ready
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-green-600 p-5 text-white shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-100">
              {t.kpiNetEarnings}
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold">
            ₹{(data?.metrics.estimatedNetEarnings ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-100 mt-1">
            Est. after transport & handling (Not guaranteed)
          </div>
        </div>

        <div
          onClick={() => onNavigate('orders')}
          className="cursor-pointer rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.kpiActiveOrders}
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {data?.metrics.activeRequestsCount ?? 0} Active
          </div>
          <div className="text-xs text-teal-700 font-medium mt-1 flex items-center gap-1">
            Track stages <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        <div
          onClick={() => onNavigate('buyers')}
          className="cursor-pointer rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.kpiBuyers}
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {data?.metrics.availableBuyersCount ?? 0} Buyers
          </div>
          <div className="text-xs text-sky-700 font-medium mt-1 flex items-center gap-1">
            Connect directly <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Market Trends + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-base">{t.marketTrends}</h3>
              <p className="text-xs text-slate-500">
                Simulated 7-day modal price trajectory (₹ / Quintal)
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
                <button
                  key={c}
                  onClick={() => setTrendCrop(c)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    trendCrop === c
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredTrends} margin={{ top: 8, right: 24, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="greenTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="trend_date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip
                  formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}/qtl`, 'Modal Price']}
                />
                <Area
                  type="monotone"
                  dataKey="modal_price"
                  stroke="#15803d"
                  strokeWidth={2.5}
                  fill="url(#greenTrend)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {filteredTrends[0] && (
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Reference Mandi: {filteredTrends[0].market_name}</span>
              <DataSourceBadge category={filteredTrends[0].data_category} compact />
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-700" />
              <h3 className="font-bold text-slate-900 text-base">{t.notifications}</h3>
            </div>
            {user && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> {t.markAllRead}
              </button>
            )}
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
            {(data?.notifications || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No notifications right now.</p>
            ) : (
              data?.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border text-xs transition ${
                    n.is_read
                      ? 'bg-slate-50 border-slate-200 text-slate-600'
                      : 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                  }`}
                >
                  <div className="font-bold text-slate-900 mb-0.5">{n.title}</div>
                  <p className="leading-relaxed">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* My Listed Crops + Today's Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Listed Crops */}
        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-base">{t.myListedCrops}</h3>
            <button
              onClick={() => {
                if (!user) return onOpenAuth();
                setShowAddCrop((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold transition"
            >
              <Plus className="w-4 h-4" /> {t.addCrop}
            </button>
          </div>

          {showAddCrop && (
            <form
              onSubmit={handleAddCrop}
              className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <select
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
                >
                  {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="Variety"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="FAQ (Grade A)">FAQ (Grade A)</option>
                  <option value="Grade B">Grade B</option>
                  <option value="Export / Premium">Export / Premium</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantityQtl}
                  onChange={(e) => setQuantityQtl(e.target.value)}
                  placeholder="Qty (qtl)"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  min={100}
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  placeholder="Expected ₹/qtl"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
                <button
                  disabled={savingCrop}
                  type="submit"
                  className="rounded-lg bg-emerald-700 text-white text-xs font-semibold px-3 py-2 hover:bg-emerald-800"
                >
                  {savingCrop ? 'Saving...' : 'Save Lot'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {(data?.myCrops || []).map((crop) => (
              <div
                key={crop.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{crop.crop_name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {crop.grade}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {crop.quantity_qtl} Quintals • {crop.district}, {crop.state} • Expected: ₹
                    {(crop.expected_price_per_qtl || 0).toLocaleString('en-IN')}/qtl
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      onNavigate('ai', { crop: crop.crop_name, quantity: crop.quantity_qtl })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> AI Advice
                  </button>
                  <button
                    onClick={() =>
                      onNavigate('calculator', {
                        crop: crop.crop_name,
                        quantity: crop.quantity_qtl,
                        price: crop.expected_price_per_qtl || 2500,
                      })
                    }
                    className="rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    Net Calc
                  </button>
                  {user && (
                    <button
                      onClick={() => handleDeleteCrop(crop.id)}
                      title="Remove lot"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Market Prices & Buyers Preview */}
        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 text-base">{t.todayMarketPrices}</h3>
            <button
              onClick={() => onNavigate('compare')}
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
            >
              Compare All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {(data?.highlightPrices || []).map((mp) => (
              <div
                key={mp.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{mp.commodity}</span>
                    <span className="text-[11px] text-slate-500">• {mp.market_name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {mp.district}, {mp.state} • {mp.price_date}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-emerald-700 text-sm">
                    ₹{mp.modal_price.toLocaleString('en-IN')}/qtl
                  </div>
                  <div className="mt-0.5">
                    <DataSourceBadge category={mp.data_category} compact />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
