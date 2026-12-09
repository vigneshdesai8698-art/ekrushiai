import React, { useEffect, useState } from 'react';
import { Users, Plus, PackagePlus, Send, X, Building2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { BuyerProfile, FpoGroup, Language, User } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface FpoPageProps {
  user: User | null;
  language: Language;
  onOpenAuth: () => void;
  onOrderCreated: () => void;
}

export const FpoPage: React.FC<FpoPageProps> = ({
  user,
  language,
  onOpenAuth,
  onOrderCreated,
}) => {
  const t = TRANSLATIONS[language];
  const [groups, setGroups] = useState<FpoGroup[]>([]);
  const [bulkBuyers, setBulkBuyers] = useState<BuyerProfile[]>([]);
  const [feedback, setFeedback] = useState('');

  // Join & contribute state
  const [joinQtyMap, setJoinQtyMap] = useState<Record<string, string>>({});

  // Create FPO modal
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [cropName, setCropName] = useState('Onion');
  const [grade, setGrade] = useState('FAQ (Grade A)');
  const [district, setDistrict] = useState('Nashik');
  const [state, setState] = useState('Maharashtra');
  const [targetQty, setTargetQty] = useState('200');
  const [initialContrib, setInitialContrib] = useState('35');
  const [bulkPrice, setBulkPrice] = useState('2700');

  // Collective request modal
  const [collectiveGroup, setCollectiveGroup] = useState<FpoGroup | null>(null);
  const [selectedBuyerId, setSelectedBuyerId] = useState('');
  const [askingPrice, setAskingPrice] = useState('2750');
  const [notes, setNotes] = useState('');

  const loadFpos = async () => {
    const res = await apiRequest<{ groups: FpoGroup[]; bulkOpportunities: BuyerProfile[] }>('/fpos');
    setGroups(res.groups);
    setBulkBuyers(res.bulkOpportunities);
    if (res.bulkOpportunities[0] && !selectedBuyerId) {
      setSelectedBuyerId(res.bulkOpportunities[0].id);
    }
  };

  useEffect(() => {
    loadFpos();
  }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return onOpenAuth();
    await apiRequest('/fpos', {
      method: 'POST',
      body: JSON.stringify({
        name,
        cropName,
        grade,
        district,
        state,
        targetQuantityQtl: Number(targetQty),
        initialContributionQtl: Number(initialContrib),
        expectedBulkPricePerQtl: Number(bulkPrice),
      }),
    });
    setShowCreate(false);
    setName('');
    setFeedback('FPO Collective Group created successfully!');
    await loadFpos();
  };

  const handleJoinGroup = async (groupId: string) => {
    if (!user) return onOpenAuth();
    const qty = Number(joinQtyMap[groupId] || 20);
    await apiRequest(`/fpos/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify({ quantityQtl: qty }),
    });
    setFeedback(`Added ${qty} quintals to FPO pool!`);
    await loadFpos();
  };

  const handleSubmitCollective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !collectiveGroup) return;
    const res = await apiRequest<{ orderCode: string }>(
      `/fpos/${collectiveGroup.id}/submit-request`,
      {
        method: 'POST',
        body: JSON.stringify({
          buyerId: selectedBuyerId,
          askingPricePerQtl: Number(askingPrice),
          notes,
        }),
      }
    );
    setCollectiveGroup(null);
    setFeedback(`Collective FPO selling request submitted! Order Code: ${res.orderCode}`);
    await loadFpos();
    onOrderCreated();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{t.fpoTitle}</h2>
          <p className="text-xs text-slate-500">
            Pool produce with neighboring farmers to unlock bulk buyer prices and shared transport.
          </p>
        </div>
        <button
          onClick={() => {
            if (!user) return onOpenAuth();
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> {t.createFpo}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      )}

      {/* FPO Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {groups.map((g) => {
          const pct = Math.min(
            100,
            Math.round((g.combined_quantity_qtl / Math.max(1, g.target_quantity_qtl)) * 100)
          );
          return (
            <div
              key={g.id}
              className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-bold text-slate-900 text-base">{g.name}</h3>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {g.crop_name} ({g.grade}) • {g.district}, {g.state}
                    {g.fpo_registration_code ? ` • ${g.fpo_registration_code}` : ''}
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                    g.status === 'ready_for_bulk_sale'
                      ? 'bg-emerald-100 text-emerald-800'
                      : g.status === 'request_submitted'
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {g.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-700">
                    Combined Pool: <strong className="text-emerald-700">{g.combined_quantity_qtl} qtl</strong> /{' '}
                    {g.target_quantity_qtl} qtl
                  </span>
                  <span className="text-emerald-700">{pct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-emerald-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {g.expected_bulk_price_per_qtl && (
                  <div className="text-xs text-slate-600 mt-2">
                    Target Bulk Rate:{' '}
                    <strong className="text-emerald-800">
                      ₹{g.expected_bulk_price_per_qtl.toLocaleString('en-IN')}/qtl
                    </strong>{' '}
                    • Buyer/Market: {g.target_market}
                  </div>
                )}
              </div>

              {/* Members */}
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <div className="text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                  Contributing Farmers ({g.members.length})
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto text-xs">
                  {g.members.map((m) => (
                    <div key={m.id} className="flex justify-between text-slate-700">
                      <span>{m.farmer_name}</span>
                      <span className="font-semibold">{m.contributed_quantity_qtl} qtl</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="number"
                  min={1}
                  value={joinQtyMap[g.id] ?? '20'}
                  onChange={(e) => setJoinQtyMap({ ...joinQtyMap, [g.id]: e.target.value })}
                  className="w-20 rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                />
                <button
                  onClick={() => handleJoinGroup(g.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-2 text-xs font-bold transition"
                >
                  <PackagePlus className="w-3.5 h-3.5" /> {t.joinContribute}
                </button>
                <button
                  onClick={() => {
                    if (!user) return onOpenAuth();
                    setCollectiveGroup(g);
                    setAskingPrice(String(g.expected_bulk_price_per_qtl || 2700));
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold transition"
                >
                  <Send className="w-3.5 h-3.5" /> {t.submitCollective}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bulk Opportunities */}
      <div className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
          <Building2 className="w-4 h-4 text-emerald-700" /> Bulk-Selling Buyer Opportunities (300+ Qtl Capacity)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {bulkBuyers.map((b) => (
            <div key={b.id} className="rounded-xl bg-emerald-50/50 border border-emerald-200 p-3.5 text-xs">
              <div className="font-bold text-slate-900">{b.business_name}</div>
              <div className="text-slate-600 mt-0.5">
                {b.buyer_type} • {b.district}, {b.state}
              </div>
              <div className="mt-2 font-semibold text-emerald-800">
                Volume: {b.min_quantity_qtl} – {b.max_quantity_qtl} qtl • Target ₹
                {(b.target_price_per_qtl || 0).toLocaleString('en-IN')}/qtl
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create FPO Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">{t.createFpo}</h3>
              <button onClick={() => setShowCreate(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateGroup} className="space-y-3 text-xs">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="FPO Group Name (e.g. Sinnar Onion Farmers Pool)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="FAQ (Grade A)">FAQ (Grade A)</option>
                  <option value="Grade B">Grade B</option>
                  <option value="Export / Premium">Export / Premium</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Target Qtl</label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={targetQty}
                    onChange={(e) => setTargetQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Your Qtl</label>
                  <input
                    type="number"
                    min={0}
                    value={initialContrib}
                    onChange={(e) => setInitialContrib(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Bulk ₹/qtl</label>
                  <input
                    type="number"
                    min={100}
                    value={bulkPrice}
                    onChange={(e) => setBulkPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 font-bold"
              >
                Create FPO Collective Pool
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Submit Collective Request Modal */}
      {collectiveGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Submit Collective Lot: {collectiveGroup.name}
              </h3>
              <button onClick={() => setCollectiveGroup(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSubmitCollective} className="space-y-3 text-xs">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 font-semibold text-emerald-900">
                Combined Lot: {collectiveGroup.combined_quantity_qtl} Quintals of {collectiveGroup.crop_name}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Bulk Buyer</label>
                <select
                  value={selectedBuyerId}
                  onChange={(e) => setSelectedBuyerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  {bulkBuyers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.business_name} ({b.district})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Asking Bulk Price (₹/qtl)</label>
                <input
                  type="number"
                  required
                  value={askingPrice}
                  onChange={(e) => setAskingPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Logistics / Grading Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Collection center pickup, weighbridge details..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 font-bold"
              >
                Send Collective Selling Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
