import React from 'react';
import type { ProductivityResponse } from '../services/productivityApi';

interface PredictionCardProps {
  prediction: ProductivityResponse;
  targetProductivity: number;
  team: string;
  department: string;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
}

export const PredictionCard: React.FC<PredictionCardProps> = ({
  prediction,
  targetProductivity,
  team,
  department,
  onSave,
  saving,
  saved,
}) => {
  const score = prediction.predicted_productivity * 100;
  const target = targetProductivity * 100;
  const diff = score - target;
  const diffSign = diff >= 0 ? '+' : '';

  // SVG Circle calculation
  const radius = 55;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let statusColor = 'text-rose-500';
  let statusBg = 'bg-rose-500/10 border-rose-500/20';
  let progressColor = 'stroke-rose-500';

  if (prediction.status === 'Excellent') {
    statusColor = 'text-emerald-400';
    statusBg = 'bg-emerald-500/10 border-emerald-500/20';
    progressColor = 'stroke-emerald-500';
  } else if (prediction.status === 'Good') {
    statusColor = 'text-violet-400';
    statusBg = 'bg-violet-500/10 border-violet-500/20';
    progressColor = 'stroke-violet-500';
  } else if (prediction.status === 'Average') {
    statusColor = 'text-amber-500';
    statusBg = 'bg-amber-500/10 border-amber-500/20';
    progressColor = 'stroke-amber-500';
  }

  let riskColor = 'text-emerald-500 bg-emerald-500/10 border border-emerald-500/20';
  if (prediction.risk_level === 'High') {
    riskColor = 'text-rose-500 bg-rose-500/10 border border-rose-500/20';
  } else if (prediction.risk_level === 'Medium') {
    riskColor = 'text-amber-500 bg-amber-500/10 border border-amber-500/20';
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6 flex flex-col justify-between h-full relative overflow-hidden shadow-xl">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-violet-600/5 blur-3xl rounded-full"></div>

      <div className="flex justify-between items-center">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Prediction Result</span>
          <h4 className="text-xs font-bold text-white mt-0.5">Team {team} &bull; {department}</h4>
        </div>
        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${riskColor} flex items-center gap-1`}>
          <span>{prediction.risk_level === 'High' ? '🔴' : prediction.risk_level === 'Medium' ? '🟡' : '🟢'}</span>
          {prediction.risk_level} Risk
        </span>
      </div>

      {/* Circular Gauge */}
      <div className="flex justify-center items-center py-2 relative">
        <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
          <circle
            stroke="rgba(63, 63, 70, 0.2)"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <circle
            className={`transition-all duration-700 ease-out ${progressColor}`}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-white font-mono tracking-tight">{score.toFixed(1)}%</span>
          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 mt-1 rounded border ${statusBg} ${statusColor}`}>
            {prediction.status}
          </span>
        </div>
      </div>

      {/* Info row */}
      {prediction.confidence !== undefined && prediction.confidence !== null && (
        <div className="flex justify-between items-center text-[10px] text-zinc-500 bg-zinc-950/40 p-2 rounded-lg border border-zinc-850">
          <span>Model Confidence</span>
          <span className="font-mono font-bold text-zinc-300">
            {prediction.confidence <= 1 ? (prediction.confidence * 100).toFixed(1) : prediction.confidence.toFixed(1)}%
          </span>
        </div>
      )}

      {/* Target Comparison Grid */}
      <div className="grid grid-cols-3 gap-2 bg-zinc-950 p-3 rounded-xl border border-zinc-850 text-center font-mono">
        <div>
          <span className="text-[8px] font-bold text-zinc-500 uppercase block">Target</span>
          <span className="text-xs text-zinc-300 font-bold mt-0.5">{target.toFixed(0)}%</span>
        </div>
        <div className="border-x border-zinc-850">
          <span className="text-[8px] font-bold text-zinc-500 uppercase block">Expected</span>
          <span className="text-xs text-white font-bold mt-0.5">{score.toFixed(1)}%</span>
        </div>
        <div>
          <span className="text-[8px] font-bold text-zinc-500 uppercase block">Variance</span>
          <span className={`text-xs font-bold mt-0.5 ${diff >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
            {diffSign}{diff.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Save Button */}
      <button
        type="button"
        onClick={onSave}
        disabled={saving || saved}
        className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer active:scale-[0.98] ${
          saved
            ? 'bg-emerald-600/10 border border-emerald-500/20 text-emerald-400'
            : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-200 border border-zinc-700/60'
        }`}
      >
        {saving ? (
          <span className="flex items-center justify-center gap-1.5">
            <span className="w-3.5 h-3.5 border-2 border-zinc-300 border-t-transparent rounded-full animate-spin"></span>
            Saving...
          </span>
        ) : saved ? (
          <span className="flex items-center justify-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
            Prediction Saved
          </span>
        ) : (
          'Save Prediction Output'
        )}
      </button>
    </div>
  );
};
