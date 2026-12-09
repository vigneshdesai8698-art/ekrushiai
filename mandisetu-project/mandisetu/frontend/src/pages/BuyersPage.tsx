import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Clock,
  Sparkles,
  MapPin,
  Phone,
  Send,
  Building2,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { BuyerProfile, Language, User } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface BuyersPageProps {
  user: User | null;
  language: Language;
  onOpenAuth: () => void;
  onOrderCreated: () => void;
}

export const BuyersPage: React.FC<BuyersPageProps> = ({
  user,
  language,
  onOpenAuth,
  onOrderCreated,
}) => {
  const t = TRANSLATIONS[language];
  const [buyers, setBuyers] = useState<BuyerProfile[]>([]);
  const [cropFilter, setCropFilter] = useState('All');
  const [verificationFilter, setVerificationFilter] = useState('All');

  // Contact / Selling Request Modal
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerProfile | null>(null);
  const [reqCrop, setReqCrop] = useState('Onion');
  const [reqGrade, setReqGrade] = useState('FAQ (Grade A)');
  const [reqQty, setReqQty] = useState('40');
  const [reqPrice, setReqPrice] = useState('2650');
  const [reqPickup, setReqPickup] = useState('Nashik, Maharashtra');
  const [reqNotes, setReqNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Buyer Registration Form Modal
  const [showBuyerReg, setShowBuyerReg] = useState(false);
  const [bizName, setBizName] = useState('');
  const [bizType, setBizType] = useState('Licensed Mandi Trader');
  const [bizCrops, setBizCrops] = useState('Onion, Tomato');
  const [bizMinQty, setBizMinQty] = useState('20');
  const [bizMaxQty, setBizMaxQty] = useState('400');
  const [bizTargetPrice, setBizTargetPrice] = useState('2600');
  const [bizDistrict, setBizDistrict] = useState('Nashik');
  const [bizState, setBizState] = useState('Maharashtra');
  const [bizPhone, setBizPhone] = useState('+91 98220 00000');

  const [feedback, setFeedback] = useState('');

  const loadBuyers = async () => {
    const params = new URLSearchParams();
    if (cropFilter !== 'All') params.set('crop', cropFilter);
    if (verificationFilter !== 'All') params.set('verification', verificationFilter);
    const res = await apiRequest<{ buyers: BuyerProfile[] }>(`/buyers?${params.toString()}`);
    setBuyers(res.buyers);
  };

  useEffect(() => {
    loadBuyers();
  }, [cropFilter, verificationFilter]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!selectedBuyer) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ orderCode: string }>('/orders/requests', {
        method: 'POST',
        body: JSON.stringify({
          buyerId: selectedBuyer.id,
          cropName: reqCrop,
          grade: reqGrade,
          quantityQtl: Number(reqQty),
          askingPricePerQtl: Number(reqPrice),
          pickupLocation: reqPickup,
          notes: reqNotes,
        }),
      });
      setFeedback(`Selling request submitted! Tracking Code: ${res.orderCode}`);
      setSelectedBuyer(null);
      onOrderCreated();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterBuyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/buyers/register', {
        method: 'POST',
        body: JSON.stringify({
          businessName: bizName,
          buyerType: bizType,
          cropsRequired: bizCrops,
          minQuantityQtl: Number(bizMinQty),
          maxQuantityQtl: Number(bizMaxQty),
          targetPricePerQtl: Number(bizTargetPrice),
          district: bizDistrict,
          state: bizState,
          contactPhone: bizPhone,
        }),
      });
      setShowBuyerReg(false);
      setFeedback('Buyer profile saved with status "Pending Verification" (awaiting KYC review).');
      await loadBuyers();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Buyer registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const renderVerificationBadge = (status: BuyerProfile['verification_status']) => {
    if (status === 'verified_business') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" /> Verified (Demo Profile)
        </span>
      );
    }
    if (status === 'pending_verification') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold">
          <Clock className="w-3.5 h-3.5" /> Pending Verification
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-0.5 text-[11px] font-bold">
        <Sparkles className="w-3.5 h-3.5" /> Simulated Demo Profile
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{t.buyersTitle}</h2>
          <p className="text-xs text-slate-500">
            Connect directly with buyers. Verification statuses are honestly disclosed — never fabricated.
          </p>
        </div>
        <button
          onClick={() => {
            if (!user) return onOpenAuth();
            setShowBuyerReg(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-semibold shadow-sm"
        >
          <Building2 className="w-4 h-4" /> {t.registerBuyer}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl bg-white p-4 border border-emerald-100 shadow-sm">
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="All">All Required Crops</option>
          {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="All">All Verification Statuses</option>
          <option value="verified_business">Verified Business (Demo)</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="simulated_demo">Simulated Demo Profile</option>
        </select>
      </div>

      {/* Buyer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {buyers.map((b) => (
          <div
            key={b.id}
            className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{b.business_name}</h3>
                  <div className="text-xs text-slate-500 font-medium">{b.buyer_type}</div>
                </div>
                {renderVerificationBadge(b.verification_status)}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {b.crops_required.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                  >
                    {c}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div>
                  <span className="text-slate-500 block">Required Quantity</span>
                  <span className="font-bold text-slate-900">
                    {b.min_quantity_qtl} – {b.max_quantity_qtl} Qtl
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Indicative Target</span>
                  <span className="font-bold text-emerald-700">
                    {b.target_price_per_qtl ? `₹${b.target_price_per_qtl.toLocaleString('en-IN')}/qtl` : 'Open Bid'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-700" /> {b.district}, {b.state}
                </span>
                {b.contact_phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-700" /> {b.contact_phone}
                  </span>
                )}
              </div>

              {b.verification_note && (
                <p className="text-[11px] text-slate-500 italic">{b.verification_note}</p>
              )}
            </div>

            <button
              onClick={() => {
                if (!user) return onOpenAuth();
                setSelectedBuyer(b);
                setReqCrop(b.crops_required[0] || 'Onion');
                setReqPrice(String(b.target_price_per_qtl || 2500));
                setReqQty(String(Math.max(20, b.min_quantity_qtl)));
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-xs font-bold transition"
            >
              <Send className="w-3.5 h-3.5" /> {t.sendRequest}
            </button>
          </div>
        ))}
      </div>

      {/* Contact / Selling Request Modal */}
      {selectedBuyer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Contact {selectedBuyer.business_name}
              </h3>
              <button onClick={() => setSelectedBuyer(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendRequest} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Crop</label>
                  <select
                    value={reqCrop}
                    onChange={(e) => setReqCrop(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    {['Onion', 'Wheat', 'Tomato', 'Soybean', 'Cotton', 'Rice'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Grade</label>
                  <select
                    value={reqGrade}
                    onChange={(e) => setReqGrade(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="FAQ (Grade A)">FAQ (Grade A)</option>
                    <option value="Grade B">Grade B</option>
                    <option value="Export / Premium">Export / Premium</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity (Qtl)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={reqQty}
                    onChange={(e) => setReqQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Asking Price (₹/qtl)</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={reqPrice}
                    onChange={(e) => setReqPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pickup Location</label>
                <input
                  required
                  value={reqPickup}
                  onChange={(e) => setReqPickup(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes for Buyer</label>
                <textarea
                  rows={2}
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="Harvest quality, moisture, packing details..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                disabled={submitting}
                type="submit"
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 font-bold"
              >
                {submitting ? 'Submitting...' : 'Submit Selling Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Buyer Registration Modal */}
      {showBuyerReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">{t.registerBuyer}</h3>
              <button onClick={() => setShowBuyerReg(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRegisterBuyer} className="space-y-3 text-xs">
              <input
                required
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="Business / Firm Name"
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={bizType}
                  onChange={(e) => setBizType(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="Licensed Mandi Trader">Licensed Mandi Trader</option>
                  <option value="Exporter">Exporter</option>
                  <option value="Processor / Mill">Processor / Mill</option>
                  <option value="Retail Chain">Retail Chain</option>
                  <option value="FPO Aggregator">FPO Aggregator</option>
                </select>
                <input
                  value={bizCrops}
                  onChange={(e) => setBizCrops(e.target.value)}
                  placeholder="Crops (comma separated)"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={bizMinQty}
                  onChange={(e) => setBizMinQty(e.target.value)}
                  placeholder="Min Qtl"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="number"
                  value={bizMaxQty}
                  onChange={(e) => setBizMaxQty(e.target.value)}
                  placeholder="Max Qtl"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="number"
                  value={bizTargetPrice}
                  onChange={(e) => setBizTargetPrice(e.target.value)}
                  placeholder="Target ₹/qtl"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={bizDistrict}
                  onChange={(e) => setBizDistrict(e.target.value)}
                  placeholder="District"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  required
                  value={bizState}
                  onChange={(e) => setBizState(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  value={bizPhone}
                  onChange={(e) => setBizPhone(e.target.value)}
                  placeholder="Phone"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                disabled={submitting}
                type="submit"
                className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 font-bold"
              >
                {submitting ? 'Saving...' : 'Save Buyer Profile'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
