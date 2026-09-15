import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { PredictionHistoryItem } from '../services/productivityApi';

interface ProductivityChartProps {
  history: PredictionHistoryItem[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-lg text-[10px] font-mono shadow-xl">
        <p className="text-zinc-500 font-bold mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: <span className="font-bold text-white">{p.value}%</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const ProductivityChart: React.FC<ProductivityChartProps> = ({ history }) => {
  const trendData = [...history]
    .reverse()
    .slice(-8)
    .map((item, idx) => ({
      name: `Log ${idx + 1}`,
      expected: Math.round(item.predicted_productivity * 100),
      actual: item.actual_productivity !== null ? Math.round(item.actual_productivity * 100) : null,
      date: new Date(item.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    }));

  const teamMap: { [team: string]: { sum: number; count: number } } = {};
  history.forEach((item) => {
    const t = `Team ${item.team}`;
    if (!teamMap[t]) teamMap[t] = { sum: 0, count: 0 };
    teamMap[t].sum += item.predicted_productivity * 100;
    teamMap[t].count += 1;
  });
  const teamData = Object.keys(teamMap).map((key) => ({
    name: key,
    productivity: Math.round(teamMap[key].sum / teamMap[key].count),
  })).sort((a, b) => a.name.localeCompare(b.name));

  const actualVsPredData = history
    .filter((item) => item.actual_productivity !== null)
    .slice(0, 6)
    .map((item) => ({
      name: `T${item.team} (${new Date(item.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })})`,
      predicted: Math.round(item.predicted_productivity * 100),
      actual: Math.round(item.actual_productivity! * 100),
    }))
    .reverse();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Chart 1: Prediction Trend */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3 shadow-xl">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">Performance Projections</span>
          <h4 className="text-xs font-bold text-white m-0">Expected Productivity Trend</h4>
        </div>
        <div className="h-48 text-[10px] font-mono">
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="date" stroke="#71717a" tickLine={false} />
                <YAxis domain={[40, 100]} stroke="#71717a" tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="expected" name="Expected" stroke="#a78bfa" strokeWidth={2.5} dot={{ fill: '#a78bfa', r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-650 italic text-center">Log predictions to draw line trend.</div>
          )}
        </div>
      </div>

      {/* Chart 2: Team Comparison */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3 shadow-xl">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">Team Comparison</span>
          <h4 className="text-xs font-bold text-white m-0">Expected Productivity by Team</h4>
        </div>
        <div className="h-48 text-[10px] font-mono">
          {teamData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#71717a" tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="productivity" name="Productivity" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-650 italic text-center">Log predictions to draw team metrics.</div>
          )}
        </div>
      </div>

      {/* Chart 3: Predicted vs Actual */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3 shadow-xl">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">Model Audit</span>
          <h4 className="text-xs font-bold text-white m-0">Predicted vs Actual Productivity</h4>
        </div>
        <div className="h-48 text-[10px] font-mono">
          {actualVsPredData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={actualVsPredData} margin={{ top: 10, right: 5, left: -25, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="name" stroke="#71717a" tickLine={false} />
                <YAxis domain={[40, 100]} stroke="#71717a" tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '9px', paddingTop: '10px' }} />
                <Bar dataKey="predicted" name="Predicted" fill="#a78bfa" radius={[3, 3, 0, 0]} maxBarSize={20} />
                <Bar dataKey="actual" name="Actual" fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-zinc-650 italic text-center">Log actual output in history table to compare.</div>
          )}
        </div>
      </div>
    </div>
  );
};
