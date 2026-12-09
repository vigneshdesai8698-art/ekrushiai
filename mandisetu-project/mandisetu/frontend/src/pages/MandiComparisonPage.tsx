import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { RefreshCw, MapPin, Filter, Calculator } from 'lucide-react';
import { apiRequest } from '../api/client';
import { DataSourceBadge } from '../components/DataSourceBadge';
import { MandiMap } from '../components/MandiMap';
import type { Language, MarketPrice } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface MandiComparisonPageProps {
  language: Language;
  onSelectForCalculator: (crop: string, quantity: number, price: number) => void;
}

export const MandiComparisonPage: React.FC<MandiComparisonPageProps> = ({
  language,
  onSelectForCalculator,
}) => {
  const t = TRANSLATIONS[language];
  const [records, setRecords] = useState<MarketPrice[]>([]);
  const [commodities, setCommodities] = useState<string[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [grades, setGrades] = useState<string[]>([]);

  const [commodity, setCommodity] = useState('Onion');
  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [marketSearch, setMarketSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [quantityQtl, setQuantityQtl] = useState(25);
  const [selectedMarketId, setSelectedMarketId] = useState<string | undefined>();

  const [syncMessage, setSyncMessage] = useState('');
  const [syncing, setSyncing] = useState(false);

  const loadPrices = async () => {
    const params = new URLSearchParams();
    if (commodity !== 'All') params.set('commodity', commodity);
    if (stateFilter !== 'All') params.set('state', stateFilter);
    if (districtFilter !== 'All') params.set('district', districtFilter);
    if (marketSearch.trim()) params.set('market', marketSearch.trim());
    if (gradeFilter !== 'All') params.set('grade', gradeFilter);

    const res = await apiRequest<{
      records: MarketPrice[];
      meta: {
        availableCommodities: string[];
        availableStates: string[];
        availableDistricts: string[];
        availableGrades: string[];
      };
    }>(`/markets/prices?${params.toString()}`);

    setRecords(res.records);
    setCommodities(res.meta.availableCommodities);
    setStates(res.meta.availableStates);
    setDistricts(res.meta.availableDistricts);
    setGrades(res.meta.availableGrades);
  };

  useEffect(() => {
    loadPrices();
  }, [commodity, stateFilter, districtFilter, gradeFilter, marketSearch]);

  const handleSyncLive = async () => {
    setSyncing(true);
    setSyncMessage('');
    try {
      const res = await apiRequest<{ message: string }>('/markets/sync-live', {
        method: 'POST',
        body: JSON.stringify({ commodity }),
      });
      setSyncMessage(res.message);
      await loadPrices();
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Sync check failed');
    } finally {
      setSyncing(false);
    }
  };

  const chartData = records.slice(0, 8).map((r) => ({
    name: r.market_name.replace(' APMC', '').replace(' Mandi', ''),
    Min: r.min_price,
    Modal: r.modal_price,
    Max: r.max_price,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header & Live Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{t.compareTitle}</h2>
          <p className="text-xs text-slate-500">
            Compare AGMARKNET / e-NAM style mandi prices across states, grades, and quantities.
          </p>
        </div>
        <button
          onClick={handleSyncLive}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {t.syncLiveBtn}
        </button>
      </div>

      {syncMessage && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 font-medium">
          {syncMessage}
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl bg-white p-4 border border-emerald-100 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wide mb-3">
          <Filter className="w-4 h-4" /> Filter Markets & Quantity
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Crop</label>
            <select
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">All Crops</option>
              {commodities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">All States</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">District</label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Market Search</label>
            <input
              value={marketSearch}
              onChange={(e) => setMarketSearch(e.target.value)}
              placeholder="e.g. Lasalgaon"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Grade</label>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">All Grades</option>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Quantity (Qtl)</label>
            <input
              type="number"
              min={1}
              value={quantityQtl}
              onChange={(e) => setQuantityQtl(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
            />
          </div>
        </div>
      </div>

      {/* Charts + Interactive Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
          <h3 className="font-bold text-slate-900 text-sm mb-3">
            Min / Modal / Max Price Comparison (₹/Quintal)
          </h3>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                <Legend />
                <Bar dataKey="Min" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Modal" fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Max" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-700" /> Interactive Mandi Locations Map
            </h3>
            <span className="text-[11px] text-slate-500">Click any pin for modal price</span>
          </div>
          <MandiMap
            markets={records}
            selectedMarketId={selectedMarketId}
            onSelectMarket={(m) => setSelectedMarketId(m.id)}
          />
        </div>
      </div>

      {/* Comparison Table */}
      <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-emerald-50 text-emerald-900 uppercase text-[11px] font-bold">
              <tr>
                <th className="px-4 py-3">Market Name</th>
                <th className="px-4 py-3">Crop & Grade</th>
                <th className="px-4 py-3">Min (₹/qtl)</th>
                <th className="px-4 py-3">Max (₹/qtl)</th>
                <th className="px-4 py-3">Modal (₹/qtl)</th>
                <th className="px-4 py-3">Est. Value ({quantityQtl} qtl)</th>
                <th className="px-4 py-3">Date & Source</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelectedMarketId(r.id)}
                  className={`cursor-pointer transition ${
                    selectedMarketId === r.id ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{r.market_name}</div>
                    <div className="text-slate-500">
                      {r.district}, {r.state}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-800">{r.commodity}</div>
                    <div className="text-slate-500">{r.grade}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">₹{r.min_price.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 font-medium">₹{r.max_price.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700 text-sm">
                    ₹{r.modal_price.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    ₹{Math.round(r.modal_price * quantityQtl).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <div className="text-slate-600">{r.price_date}</div>
                    <div className="text-[11px] text-slate-500">{r.data_source}</div>
                    <DataSourceBadge category={r.data_category} compact />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectForCalculator(r.commodity, quantityQtl, r.modal_price);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 text-[11px] font-semibold"
                    >
                      <Calculator className="w-3.5 h-3.5" /> Net Calc
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No markets match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
