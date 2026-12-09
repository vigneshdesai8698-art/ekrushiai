import React, { useState } from 'react';
import { Sparkles, Send, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { apiRequest } from '../api/client';
import { DataSourceBadge } from '../components/DataSourceBadge';
import type { Language, StructuredAiResponse } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface AiIntelligencePageProps {
  language: Language;
  initialCrop?: string;
  initialQuantity?: number;
  onActionNavigate: (tab: string) => void;
}

export const AiIntelligencePage: React.FC<AiIntelligencePageProps> = ({
  language,
  initialCrop,
  initialQuantity,
  onActionNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const [commodity, setCommodity] = useState(initialCrop || 'Onion');
  const [quantityQtl, setQuantityQtl] = useState(initialQuantity || 48);
  const [grade, setGrade] = useState('FAQ (Grade A)');
  const [originDistrict, setOriginDistrict] = useState('Nashik');
  const [question, setQuestion] = useState(
    'Where should I sell my harvest for the best net realization after transport costs?'
  );
  const [responseLang, setResponseLang] = useState<Language>(language);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<StructuredAiResponse | null>(null);

  const presetQuestions: Array<{ label: string; crop: string; qty: number; q: string }> = [
    {
      label: 'Best Onion mandi from Nashik',
      crop: 'Onion',
      qty: 48,
      q: 'Should I sell 48 quintal Grade A Red Onion in Lasalgaon, Pune, or through an FPO?',
    },
    {
      label: 'Wheat: Local vs Indore',
      crop: 'Wheat',
      qty: 35,
      q: 'Compare wheat markets and explain net earnings after transport and handling costs.',
    },
    {
      label: 'Soybean bulk selling',
      crop: 'Soybean',
      qty: 60,
      q: 'Is selling 60 qtl Soybean via FPO collective better than selling alone at APMC?',
    },
  ];

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<StructuredAiResponse>('/ai/analyze', {
        method: 'POST',
        body: JSON.stringify({
          question,
          commodity,
          quantityQtl,
          grade,
          originDistrict,
          language: responseLang,
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze market data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-6 text-white shadow-md">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Grounded Gemini Market Intelligence
            </div>
            <h2 className="text-2xl font-extrabold">{t.askAiTitle}</h2>
            <p className="text-sm text-emerald-100 mt-1 max-w-2xl">{t.askAiSubtitle}</p>
          </div>
          <div className="flex gap-1.5 bg-white/10 p-1 rounded-xl">
            {(
              [
                ['en', 'English'],
                ['hi', 'हिन्दी'],
                ['mr', 'मराठी'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setResponseLang(code)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  responseLang === code ? 'bg-white text-emerald-800' : 'text-white hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Query Form */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap gap-2">
          {presetQuestions.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setCommodity(p.crop);
                setQuantityQtl(p.qty);
                setQuestion(p.q);
              }}
              className="rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity (Qtl)</label>
            <input
              type="number"
              min={1}
              value={quantityQtl}
              onChange={(e) => setQuantityQtl(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Grade</label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">Any Grade</option>
              <option value="FAQ (Grade A)">FAQ (Grade A)</option>
              <option value="Grade B">Grade B</option>
              <option value="Export / Premium">Export / Premium</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Your District</label>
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
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about mandi prices, transport costs, buyers, or FPO selling..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            disabled={loading}
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 text-sm font-bold shadow-sm transition disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Analyzing...' : t.askAiBtn}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Structured 7-Part AI Response */}
      {result && (
        <div className="space-y-4 animate-fade-up">
          {/* Mandatory Non-Guarantee Disclaimer */}
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <div className="font-bold mb-0.5">{result.modelUsed}</div>
              <div>{result.disclaimer}</div>
            </div>
          </div>

          {/* 1. Question, 2. Relevant Market Information, 3. Market Comparison */}
          <div className="rounded-2xl bg-white p-6 border-2 border-emerald-200 shadow-sm space-y-4">
            <div className="text-xs text-slate-500">
              <span className="font-bold text-slate-700 uppercase">1. Farmer&apos;s Question:</span>{' '}
              {result.farmerQuestion}
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 text-sm">
                2. Relevant Market Information (Supplied Grounded Dataset)
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-emerald-50 text-emerald-900 text-[11px] uppercase">
                    <tr>
                      <th className="px-3 py-2">Market</th>
                      <th className="px-3 py-2">Grade</th>
                      <th className="px-3 py-2">Min–Max</th>
                      <th className="px-3 py-2">Modal</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Data Classification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.relevantMarketInformation.map((m, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-semibold">
                          {m.marketName} ({m.district})
                        </td>
                        <td className="px-3 py-2">{m.grade}</td>
                        <td className="px-3 py-2">
                          ₹{m.minPricePerQtl}–₹{m.maxPricePerQtl}
                        </td>
                        <td className="px-3 py-2 font-bold text-emerald-700">
                          ₹{m.modalPricePerQtl}/qtl
                        </td>
                        <td className="px-3 py-2">{m.priceDate}</td>
                        <td className="px-3 py-2">
                          <DataSourceBadge category={m.dataCategory} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase text-slate-700 mb-1">
                3. Market Comparison Summary
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{result.marketComparisonSummary}</p>
            </div>
          </div>

          {/* 4. Estimated Expenses + 5. Suggested Selling Options */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
              <h4 className="font-bold text-slate-900 text-sm mb-3">
                4. Estimated Expenses & Net Realization ({result.estimatedExpenses.bestMarketName})
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Gross Estimated Value</span>
                  <span className="font-bold">
                    ₹{result.estimatedExpenses.grossEstimatedValue.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Transport Cost</span>
                  <span className="text-amber-700 font-semibold">
                    − ₹{result.estimatedExpenses.transportCost.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Handling / Hamali</span>
                  <span className="text-amber-700 font-semibold">
                    − ₹{result.estimatedExpenses.handlingCharges.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-600">Mandi & Other Expenses</span>
                  <span className="text-amber-700 font-semibold">
                    − ₹{result.estimatedExpenses.otherExpenses.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between pt-2 text-sm">
                  <span className="font-bold text-emerald-900">Estimated Net Realization</span>
                  <span className="font-extrabold text-emerald-700">
                    ₹{result.estimatedExpenses.estimatedNetRealization.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-3">{result.estimatedExpenses.note}</p>
            </div>

            <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
              <h4 className="font-bold text-slate-900 text-sm mb-3">5. Suggested Selling Options</h4>
              <div className="space-y-2.5">
                {result.suggestedSellingOptions.map((opt, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        {opt.optionTitle}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{opt.reason}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-emerald-700 text-xs">
                        ₹{opt.estimatedPricePerQtl.toLocaleString('en-IN')}/qtl
                      </div>
                      <button
                        onClick={() =>
                          onActionNavigate(
                            opt.channelType === 'fpo_collective'
                              ? 'fpo'
                              : opt.channelType === 'verified_buyer'
                              ? 'buyers'
                              : 'compare'
                          )
                        }
                        className="mt-1 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        Explore →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6. Explanation in Selected Language & 7. Source References */}
          <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm space-y-4">
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4">
              <div className="text-xs font-bold uppercase text-emerald-800 mb-1.5">
                6. Explanation in Selected Language ({result.language.toUpperCase()})
              </div>
              <p className="text-sm sm:text-base text-slate-900 leading-relaxed font-medium">
                {result.explanationInSelectedLanguage}
              </p>
            </div>

            <div className="pt-1 text-xs text-slate-600">
              <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                <FileText className="w-3.5 h-3.5 text-emerald-700" /> 7. Source References & Data Dates
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {result.sourceReferencesAndDates.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
