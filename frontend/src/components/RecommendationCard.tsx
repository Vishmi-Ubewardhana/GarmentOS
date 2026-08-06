import React from 'react';
import type { FactorImpact } from '../services/productivityApi';

interface RecommendationCardProps {
  recommendations: string[];
  factors: FactorImpact[];
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  recommendations,
  factors,
}) => {
  const maxImpact = Math.max(...factors.map(f => Math.abs(f.impact)), 1.0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
      {/* Recommendations Column */}
      <div className="space-y-4">
        <div className="flex items-center gap-1.5">
          <svg className="w-4 h-4 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Smart Recommendations</span>
        </div>

        <ul className="space-y-2.5 text-xs text-zinc-300">
          {recommendations.map((rec, i) => (
            <li key={i} className="flex gap-2 items-start bg-zinc-950/30 p-2.5 rounded-xl border border-zinc-850/40">
              <span className="text-violet-400 font-bold mt-0.5">&bull;</span>
              <span>{rec}</span>
            </li>
          ))}
          {recommendations.length === 0 && (
            <li className="text-zinc-500 italic">No recommendations available. Fill form and click Predict.</li>
          )}
        </ul>
      </div>

      {/* Feature Importance Column */}
      <div className="space-y-4 border-t md:border-t-0 md:border-l border-zinc-800 pt-4 md:pt-0 md:pl-6 font-mono">
        <div className="flex items-center gap-1.5">
          <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">ML Driver Analysis (SHAP Value)</span>
        </div>

        <div className="space-y-3 text-xs">
          {factors.map((f, i) => {
            const isPositive = f.impact >= 0;
            const pctOfMax = (Math.abs(f.impact) / maxImpact) * 100;
            
            return (
              <div key={i} className="space-y-1">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-zinc-350">{f.name}</span>
                  <span className={`font-bold ${isPositive ? 'text-emerald-450' : 'text-rose-400'}`}>
                    {f.label}
                  </span>
                </div>
                
                <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-zinc-850 flex relative">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${isPositive ? 'bg-emerald-500/80' : 'bg-rose-500/80'}`}
                    style={{ width: `${pctOfMax}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
          {factors.length === 0 && (
            <span className="text-zinc-500 italic block py-4 text-center">No factor analysis available.</span>
          )}
        </div>
      </div>
    </div>
  );
};
