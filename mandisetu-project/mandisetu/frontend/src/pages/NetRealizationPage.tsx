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
import { Calculator, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { DataSourceBadge } from '../components/DataSourceBadge';
import type { Language, MarketNetComparison } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface NetRealizationPageProps {
  language: Language;
  initialCrop?: string;
  initialQuantity?: number;
  initialPrice?: number;
}

export const NetRealizationPage: React.FC<NetRealizationPageProps> = ({
  language,
  initialCrop,
  initialQuantity,
  initialPrice,
}) => {
  const t = TRANSLATIONS[language];
  const [commodity, setCommodity] = useState(initialCrop || 'Onion');
  const [originDistrict, setOriginDistrict] = useState('Nashik');
  const [quantityQtl, setQuantityQtl] = useState(initialQuantity || 40);
  const [sellingPricePerQtl, setSellingPricePerQtl] = useState(initialPrice || 2510);
  const [transportCostTotal, setTransportCostTotal] = useState(3200);
  const [handlingChargesTotal, setHandlingChargesTotal] = useState(1800);
  const [otherExpensesTotal, setOtherExpensesTotal] = useState(950);

  const [comparisons, setComparisons] = useState<MarketNetComparison[]>([]);
  const [manualResult, setManualResult] = useState<{
    grossValue: number;
    totalCosts: number;
    netRealization: number;
    netPerQtl: number;
  } | null>(null);

  const runCalculation = async () => {
    const res = await apiRequest<{
      manualCalculation: {
        grossValue: number;
        totalCosts: number;
        netRealization: number;
        netPerQtl: number;
      };
      marketComparisons: MarketNetComparison[];
    }>('/markets/net-realization', {
      method: 'POST',
      body: JSON.stringify({
        commodity,
        quantityQtl,
        sellingPricePerQtl,
        transportCostTotal,
        handlingChargesTotal,
        otherExpensesTotal,
        originDistrict,
      }),
    });
    setManualResult(res.manualCalculation);
    setComparisons(res.marketComparisons);
  };

  useEffect(() => {
    runCalculation();
  }, [
    commodity,
    originDistrict,
    quantityQtl,
    sellingPricePerQtl,
    transportCostTotal,
    handlingChargesTotal,
    otherExpensesTotal,
  ]);

  const chartData = comparisons.slice(0, 6).map((m) => ({
    name: m.marketName.replace(' APMC', '').replace(' Mandi', ''),
    'Net Realization': m.netRealization,
    'Total Costs': m.totalCosts,
  }));

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">{t.calcTitle}</h2>
        <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-emerald-100/80 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-900">
          <Calculator className="w-4 h-4 text-emerald-700" />
          {t.calcFormula}
        </div>
      </div>

      {/* Inputs + Result Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Crop</label>
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Origin District</label>
              <select
                value={originDistrict}
                onChange={(e) => setOriginDistrict(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {['Nashik', 'Pune', 'Indore', 'Akola', 'Latur', 'Karnal', 'Kolhapur'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity (Quintals)
              </label>
              <input
                type="number"
                min={1}
                value={quantityQtl}
                onChange={(e) => setQuantityQtl(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selling Price (₹/qtl)
              </label>
              <input
                type="number"
                min={100}
                value={sellingPricePerQtl}
                onChange={(e) => setSellingPricePerQtl(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Transport Cost (₹)
              </label>
              <input
                type="number"
                min={0}
                value={transportCostTotal}
                onChange={(e) => setTransportCostTotal(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Handling / Hamali (₹)
              </label>
              <input
                type="number"
                min={0}
                value={handlingChargesTotal}
                onChange={(e) => setHandlingChargesTotal(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Other / Mandi Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={otherExpensesTotal}
                onChange={(e) => setOtherExpensesTotal(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-800 to-green-700 p-6 text-white shadow-md flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Your Estimated Net Realization
            </div>
            <div className="text-3xl font-extrabold mt-2">
              ₹{(manualResult?.netRealization ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-emerald-100 mt-1">
              Effective ₹{(manualResult?.netPerQtl ?? 0).toLocaleString('en-IN')} per Quintal
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/20 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-emerald-100">Total Selling Value:</span>
              <span className="font-bold">
                ₹{(manualResult?.grossValue ?? 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-100">Total Associated Costs:</span>
              <span className="font-bold text-amber-200">
                − ₹{(manualResult?.totalCosts ?? 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Market Net Realization Chart + Table */}
      <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Estimated Net Realization by Mandi ({quantityQtl} qtl {commodity} from {originDistrict})
            </h3>
            <p className="text-xs text-slate-500">
              Distance-adjusted transport + handling + ~1% mandi/weighing charges automatically deducted.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            <AlertTriangle className="w-3.5 h-3.5" /> {t.disclaimerShort}
          </span>
        </div>

        <div className="h-64 w-full mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
              <Legend />
              <Bar dataKey="Net Realization" stackId="a" fill="#16a34a" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Total Costs" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-emerald-50 text-emerald-900 uppercase text-[11px] font-bold">
              <tr>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">Est. Distance</th>
                <th className="px-4 py-3">Modal Price</th>
                <th className="px-4 py-3">Gross Value</th>
                <th className="px-4 py-3">Transport + Handling + Other</th>
                <th className="px-4 py-3">Net Realization</th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisons.map((m, idx) => (
                <tr key={m.marketId} className={idx === 0 ? 'bg-emerald-50/50' : ''}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900 flex items-center gap-2">
                      {m.marketName}
                      {idx === 0 && (
                        <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                          TOP NET
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500">
                      {m.district}, {m.state} ({m.grade})
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">~{m.estimatedDistanceKm} km</td>
                  <td className="px-4 py-3 font-semibold">₹{m.modalPrice.toLocaleString('en-IN')}/qtl</td>
                  <td className="px-4 py-3">₹{m.grossValue.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-amber-800">
                    − ₹{m.totalCosts.toLocaleString('en-IN')}
                    <div className="text-[10px] text-slate-500">
                      (Tr: ₹{m.transportCost} + Hdl: ₹{m.handlingCharges} + Oth: ₹{m.otherExpenses})
                    </div>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700 text-sm">
                    ₹{m.netRealization.toLocaleString('en-IN')}
                    <div className="text-[11px] font-medium text-slate-500">
                      ₹{m.netPerQtl.toLocaleString('en-IN')}/qtl net
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <DataSourceBadge category={m.dataCategory} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
