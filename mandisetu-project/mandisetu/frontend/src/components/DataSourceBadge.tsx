import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

interface DataSourceBadgeProps {
  category: 'verified_live' | 'simulated_demo';
  compact?: boolean;
}

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({ category, compact }) => {
  if (category === 'verified_live') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-300">
        <ShieldCheck className="w-3 h-3" />
        {compact ? 'LIVE API' : 'VERIFIED LIVE DATA'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-300">
      <Sparkles className="w-3 h-3" />
      {compact ? 'SIMULATED DEMO' : 'SIMULATED DEMO DATA'}
    </span>
  );
};
