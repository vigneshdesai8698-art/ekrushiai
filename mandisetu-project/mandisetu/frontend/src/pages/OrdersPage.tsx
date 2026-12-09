import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ArrowRight, Users, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Language, OrderRecord, OrderStage, User } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface OrdersPageProps {
  user: User | null;
  language: Language;
  onOpenAuth: () => void;
}

const STAGES: Array<{ key: OrderStage; labelKey: string }> = [
  { key: 'request_submitted', labelKey: 'stageSubmitted' },
  { key: 'buyer_response', labelKey: 'stageBuyerResponse' },
  { key: 'negotiation', labelKey: 'stageNegotiation' },
  { key: 'order_confirmed', labelKey: 'stageConfirmed' },
  { key: 'completed', labelKey: 'stageCompleted' },
];

export const OrdersPage: React.FC<OrdersPageProps> = ({ user, language, onOpenAuth }) => {
  const t = TRANSLATIONS[language];
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [counterOfferMap, setCounterOfferMap] = useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ orders: OrderRecord[] }>('/orders');
      setOrders(res.orders);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  const handleAdvance = async (order: OrderRecord, nextStage?: OrderStage) => {
    const offeredPrice = counterOfferMap[order.id]
      ? Number(counterOfferMap[order.id])
      : order.agreed_price_per_qtl;
    const note = noteMap[order.id] || undefined;

    await apiRequest(`/orders/${order.id}/advance`, {
      method: 'PATCH',
      body: JSON.stringify({
        nextStage,
        offeredPricePerQtl: offeredPrice,
        note,
      }),
    });
    await loadOrders();
  };

  if (!user) {
    return (
      <div className="rounded-2xl bg-white p-10 border border-emerald-100 text-center space-y-3">
        <h3 className="font-bold text-lg text-slate-900">{t.ordersTitle}</h3>
        <p className="text-sm text-slate-600">
          Sign in or click 1-Click Demo Mode to view and manage live selling requests & order stages.
        </p>
        <button
          onClick={onOpenAuth}
          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-sm font-bold"
        >
          {t.signIn}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">{t.ordersTitle}</h2>
        <p className="text-xs text-slate-500">
          Visual 5-stage tracking from initial selling request through negotiation to completion.
        </p>
      </div>

      {loading && orders.length === 0 && (
        <div className="text-sm text-slate-500 py-8 text-center">Loading tracked orders...</div>
      )}

      {orders.length === 0 && !loading && (
        <div className="rounded-2xl bg-white p-8 border border-emerald-100 text-center text-sm text-slate-500">
          No selling requests yet. Send a request from Verified Buyers or FPO Collective!
        </div>
      )}

      <div className="space-y-5">
        {orders.map((order) => {
          const currentIdx = STAGES.findIndex((s) => s.key === order.stage);
          const isCompleted = order.stage === 'completed';

          return (
            <div
              key={order.id}
              className="rounded-2xl bg-white p-5 border border-emerald-100 shadow-sm space-y-5"
            >
              {/* Top Meta */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-slate-900 text-base">
                      {order.order_code}
                    </span>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-bold">
                      {order.crop_name} • {order.quantity_qtl} qtl
                    </span>
                    {order.is_collective && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 text-teal-800 px-2.5 py-0.5 text-[11px] font-bold">
                        <Users className="w-3 h-3" /> FPO Collective Lot
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    Seller: <strong>{order.seller_name}</strong> → Buyer:{' '}
                    <strong>{order.buyer_name}</strong> ({order.buyer_type})
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-500">Agreed / Current Price</div>
                  <div className="text-lg font-extrabold text-emerald-700">
                    ₹{order.agreed_price_per_qtl.toLocaleString('en-IN')}/qtl
                  </div>
                  <div className="text-xs font-semibold text-slate-700">
                    Est. Total: ₹{order.estimated_total_value.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* 5-Stage Visual Stepper */}
              <div className="grid grid-cols-5 gap-2">
                {STAGES.map((stage, idx) => {
                  const done = idx <= currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <div key={stage.key} className="flex flex-col items-center text-center">
                      <div className="flex items-center w-full justify-center mb-1.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                            done
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          } ${active ? 'ring-4 ring-emerald-100' : ''}`}
                        >
                          {done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] leading-tight font-semibold ${
                          done ? 'text-emerald-900' : 'text-slate-400'
                        }`}
                      >
                        {t[stage.labelKey]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Controls */}
              {!isCompleted && (
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 flex flex-wrap items-center gap-2.5">
                  <input
                    type="number"
                    value={counterOfferMap[order.id] ?? String(order.agreed_price_per_qtl)}
                    onChange={(e) =>
                      setCounterOfferMap({ ...counterOfferMap, [order.id]: e.target.value })
                    }
                    className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                    title="Price per quintal"
                  />
                  <input
                    value={noteMap[order.id] ?? ''}
                    onChange={(e) => setNoteMap({ ...noteMap, [order.id]: e.target.value })}
                    placeholder="Add status update or negotiation note..."
                    className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => handleAdvance(order)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-1.5 text-xs font-bold"
                  >
                    Advance to {t[STAGES[Math.min(4, currentIdx + 1)].labelKey]}{' '}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Audit Timeline */}
              <div className="border-t border-slate-100 pt-3">
                <div className="text-[11px] font-bold text-slate-500 uppercase mb-2 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Status Timeline
                </div>
                <div className="space-y-1.5">
                  {order.status_history.map((entry, idx) => (
                    <div key={idx} className="text-xs flex flex-wrap justify-between gap-2 text-slate-700">
                      <span>
                        <strong className="text-emerald-800 capitalize">
                          {entry.stage.replace('_', ' ')}:
                        </strong>{' '}
                        {entry.note} ({entry.actor})
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
