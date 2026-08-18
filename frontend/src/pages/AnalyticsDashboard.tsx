import React, { useState, useEffect } from 'react';
import {
  getTrends,
  getComparisons,
  getCorrelations,
  getExportUrl
} from '../services/analyticsApi';
import type {
  TrendItem,
  ComparisonItem,
  CorrelationItem
} from '../services/analyticsApi';
import { useLiveFeed } from '../hooks/useLiveFeed';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';

export const AnalyticsDashboard: React.FC = () => {
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonItem[]>([]);
  const [correlations, setCorrelations] = useState<CorrelationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [groupBy, setGroupBy] = useState<'line' | 'department'>('line');
  const [fromDate, setFromDate] = useState('2026-08-01');
  const [toDate, setToDate] = useState('2026-08-31');
  const [selectedLine, setSelectedLine] = useState<number | undefined>(undefined);

  const { events, connected } = useLiveFeed();

  // Load backend data
  const loadData = async () => {
    setLoading(true);
    try {
      const trendData = await getTrends(fromDate, toDate, selectedLine);
      setTrends(trendData);

      const comparisonData = await getComparisons(fromDate, toDate, groupBy);
      setComparisons(comparisonData);

      const correlationData = await getCorrelations(fromDate, toDate);
      setCorrelations(correlationData.overtime_vs_defects);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [fromDate, toDate, groupBy, selectedLine]);

  // Handle live WebSocket event additions to current dashboard efficiency dynamically
  useEffect(() => {
    if (events.length > 0) {
      const lastEvent = events[0];
      if (lastEvent.event === 'PRODUCTION_ENTRY_CREATED') {
        // Find if entry for today exists in trends, if so update it, if not append it
        const todayStr = new Date().toISOString().split('T')[0];
        setTrends((prev) => {
          const index = prev.findIndex((t) => t.date === todayStr);
          if (index !== -1) {
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              efficiency: lastEvent.data.efficiency,
              completed: updated[index].completed + lastEvent.data.completed,
              target: updated[index].target + lastEvent.data.target
            };
            return updated;
          }
          return prev;
        });
      }
    }
  }, [events]);

  // Heatmap Attendance Data (Mock Analytics standard for presentation)
  const heatmapData = [
    { dept: 'Sewing', Mon: 96, Tue: 97, Wed: 95, Thu: 98, Fri: 94 },
    { dept: 'Cutting', Mon: 94, Tue: 95, Wed: 93, Thu: 92, Fri: 90 },
    { dept: 'Finishing', Mon: 98, Tue: 98, Wed: 99, Thu: 97, Fri: 95 },
    { dept: 'Packing', Mon: 92, Tue: 94, Wed: 95, Thu: 94, Fri: 91 },
    { dept: 'Quality', Mon: 99, Tue: 100, Wed: 98, Thu: 99, Fri: 97 }
  ];

  const getHeatmapColor = (val: number) => {
    if (val >= 98) return 'bg-emerald-500 text-emerald-950 font-bold';
    if (val >= 95) return 'bg-emerald-600/80 text-white';
    if (val >= 92) return 'bg-emerald-800/60 text-zinc-300';
    return 'bg-emerald-950/80 text-zinc-400';
  };

  return (
    <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto text-zinc-300 animate-in fade-in duration-200">
      
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900/60 border border-zinc-800 p-6 rounded-2xl shadow-xl backdrop-blur-md">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>📊</span> Analytics & Diagnostics Center
          </h1>
          <p className="text-xs text-zinc-400">
            Audit long-term efficiency trends, cross-line correlation metrics, and live shopfloor feeds.
          </p>
        </div>

        {/* Live status badge */}
        <div className="flex items-center gap-2 bg-zinc-800/40 border border-zinc-700/60 px-3 py-1.5 rounded-full">
          <span className={`w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></span>
          <span className="text-[10px] font-bold font-mono tracking-wider text-zinc-400 uppercase">
            {connected ? 'WebSocket Live Feed Connected' : 'Feed Offline (Auto Reconnecting...)'}
          </span>
        </div>
      </div>

      {/* Filter Controls Row */}
      <div className="bg-zinc-900 border border-zinc-850 p-4 rounded-xl flex flex-wrap gap-4 items-center justify-between shadow-md">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Start Date */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">From Date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-violet-600 transition"
            />
          </div>

          {/* End Date */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">To Date</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-zinc-800/80 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-violet-600 transition"
            />
          </div>

          {/* Group-By Toggle */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-zinc-550 uppercase">Group Comparisons By</span>
            <div className="flex bg-zinc-850 p-1 rounded-lg border border-zinc-750">
              <button
                onClick={() => setGroupBy('line')}
                className={`px-3 py-1 text-xs rounded-md font-medium transition cursor-pointer ${groupBy === 'line' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                Line
              </button>
              <button
                onClick={() => setGroupBy('department')}
                className={`px-3 py-1 text-xs rounded-md font-medium transition cursor-pointer ${groupBy === 'department' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                Department
              </button>
            </div>
          </div>
        </div>

        {/* Action Button - Export Excel */}
        <a
          href={getExportUrl(fromDate, toDate)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-750 text-white font-medium text-xs rounded-xl border border-zinc-700 transition flex items-center gap-2 shadow-lg"
        >
          📥 Export Telemetry Report (CSV)
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Main Charts - Column Span 8 */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Trend AreaChart with statistical rolling metrics */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <span className="text-[10px] font-mono text-violet-400 uppercase tracking-widest font-bold">Statistical Diagnostics</span>
              <h3 className="text-sm font-bold text-white m-0">Efficiency Anomaly Detection & Trends</h3>
              <p className="text-[11px] text-zinc-500 mt-1">
                Outliers represent deviations outside $1.75\sigma$ rolling 7-day bounds.
              </p>
            </div>

            <div className="h-[280px] w-full">
              {loading ? (
                <div className="h-full w-full flex items-center justify-center text-xs">Computing rolling standard deviations...</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="colorEff" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                    <YAxis domain={[50, 100]} stroke="#71717a" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                      labelStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Area
                      type="monotone"
                      dataKey="efficiency"
                      name="Line Efficiency %"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorEff)"
                    />
                    <Area
                      type="monotone"
                      dataKey="rolling_mean"
                      name="7-Day Mean (μ)"
                      stroke="#3b82f6"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      fill="none"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            
            {/* Outliers Table */}
            <div className="border-t border-zinc-800/80 pt-4">
              <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-2">Detected Efficiency Anomalies</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {trends.filter(t => t.is_outlier).map((item, idx) => (
                  <div key={idx} className="bg-zinc-950/60 border border-zinc-850 p-3 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono text-zinc-400 block">{item.date}</span>
                      <span className="text-zinc-500">Eff: {item.efficiency}% (Mean: {item.rolling_mean}%)</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-red-950/60 text-red-400 border border-red-900/40">
                      {item.outlier_label}
                    </span>
                  </div>
                ))}
                {trends.filter(t => t.is_outlier).length === 0 && (
                  <span className="text-xs text-zinc-500 italic">No statistical anomalies detected in this date range.</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Cross-Line / Department Comparison */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold">Cross-Sectional</span>
                <h3 className="text-sm font-bold text-white m-0">Output & Target Comparison</h3>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisons}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="group_name" stroke="#71717a" fontSize={10} />
                    <YAxis stroke="#71717a" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }} />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Bar dataKey="completed" name="Completed Qty" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target Qty" fill="#27272a" stroke="#4b5563" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Overtime vs Defect correlation */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div>
                <span className="text-[10px] font-mono text-amber-400 uppercase tracking-widest font-bold">Correlative Analysis</span>
                <h3 className="text-sm font-bold text-white m-0">Worker Overtime vs Defect Density</h3>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis type="number" dataKey="overtime_hours" name="Overtime" unit=" hrs" stroke="#71717a" fontSize={10} />
                    <YAxis type="number" dataKey="defects" name="Defects" unit=" qty" stroke="#71717a" fontSize={10} />
                    <ZAxis type="category" dataKey="line_name" name="Line" />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a' }} />
                    <Scatter name="Telemetry Points" data={correlations} fill="#f59e0b" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Heatmap Attendance View */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest font-bold">Heatmap Matrix</span>
              <h3 className="text-sm font-bold text-white m-0">Workforce Attendance Rates by Department</h3>
            </div>
            
            <div className="overflow-x-auto w-full">
              <table className="w-full text-xs text-zinc-400 border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="text-left py-2 font-mono text-zinc-550 uppercase">Department</th>
                    <th className="py-2 font-mono text-zinc-550 uppercase">Monday</th>
                    <th className="py-2 font-mono text-zinc-550 uppercase">Tuesday</th>
                    <th className="py-2 font-mono text-zinc-550 uppercase">Wednesday</th>
                    <th className="py-2 font-mono text-zinc-550 uppercase">Thursday</th>
                    <th className="py-2 font-mono text-zinc-550 uppercase">Friday</th>
                  </tr>
                </thead>
                <tbody>
                  {heatmapData.map((row, idx) => (
                    <tr key={idx} className="border-b border-zinc-850 hover:bg-zinc-850/40">
                      <td className="py-3 font-semibold text-white">{row.dept}</td>
                      <td className="text-center py-2"><span className={`px-3 py-1.5 rounded-lg text-[11px] ${getHeatmapColor(row.Mon)}`}>{row.Mon}%</span></td>
                      <td className="text-center py-2"><span className={`px-3 py-1.5 rounded-lg text-[11px] ${getHeatmapColor(row.Tue)}`}>{row.Tue}%</span></td>
                      <td className="text-center py-2"><span className={`px-3 py-1.5 rounded-lg text-[11px] ${getHeatmapColor(row.Wed)}`}>{row.Wed}%</span></td>
                      <td className="text-center py-2"><span className={`px-3 py-1.5 rounded-lg text-[11px] ${getHeatmapColor(row.Thu)}`}>{row.Thu}%</span></td>
                      <td className="text-center py-2"><span className={`px-3 py-1.5 rounded-lg text-[11px] ${getHeatmapColor(row.Fri)}`}>{row.Fri}%</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Sidebar Live Ticker Feed - Column Span 4 */}
        <div className="lg:col-span-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4 h-[780px] flex flex-col">
          <div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold">Real-Time Activity</span>
            <h3 className="text-sm font-bold text-white m-0">Live Shopfloor Ticker Feed</h3>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              Live broadcast data stream direct from factory floor terminals.
            </p>
          </div>

          {/* scrolling feed list */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
            {events.map((evt, idx) => (
              <div
                key={evt.id || idx}
                className="bg-zinc-950/80 border border-zinc-850 p-3 rounded-xl space-y-1.5 shadow-sm text-xs animate-in slide-in-from-top-4 duration-300"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-violet-400 uppercase tracking-wider font-mono">
                    {evt.event.replace('_', ' ')}
                  </span>
                  <span className="text-zinc-650 font-mono">{evt.timestamp}</span>
                </div>
                <p className="text-zinc-350 text-[11px] leading-relaxed">{evt.message}</p>
              </div>
            ))}

            {events.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-600 p-4">
                <span className="text-2xl mb-2">📡</span>
                <span className="text-[11px]">Listening to factory floor events...</span>
                <span className="text-[9px] text-zinc-700 mt-1 max-w-[200px]">
                  Use attendance logging or add a production entry to trigger live broadcasts.
                </span>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
