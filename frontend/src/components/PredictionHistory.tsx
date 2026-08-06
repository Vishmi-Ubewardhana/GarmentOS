import React, { useState } from 'react';
import type { PredictionHistoryItem } from '../services/productivityApi';

interface PredictionHistoryProps {
  history: PredictionHistoryItem[];
  onUpdateActual: (id: number, actual: number) => void;
}

export const PredictionHistory: React.FC<PredictionHistoryProps> = ({
  history,
  onUpdateActual,
}) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [actualInput, setActualInput] = useState<string>('');

  const handleStartEdit = (item: PredictionHistoryItem) => {
    setEditingId(item.id);
    setActualInput(item.actual_productivity ? (item.actual_productivity * 100).toFixed(1) : '');
  };

  const handleSave = (id: number) => {
    const val = parseFloat(actualInput);
    if (!isNaN(val) && val >= 0 && val <= 120) {
      onUpdateActual(id, val / 100);
      setEditingId(null);
    } else {
      alert('Please enter a valid percentage (0-100)');
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Prediction logs & Audits</span>
        </div>
      </div>

      <div className="border border-zinc-850 rounded-xl overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-zinc-950 text-zinc-500 font-bold uppercase text-[9px] border-b border-zinc-850 font-mono">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3 text-right">Predicted</th>
                <th className="px-4 py-3 text-right">Actual</th>
                <th className="px-4 py-3 text-right">Variance</th>
                <th className="px-4 py-3 text-right">Model</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-850 bg-zinc-900/20 font-medium text-zinc-300">
              {history.map((item) => {
                const predVal = item.predicted_productivity * 100;
                const actVal = item.actual_productivity !== null ? item.actual_productivity * 100 : null;
                const diff = actVal !== null ? actVal - predVal : null;
                const diffSign = diff !== null && diff >= 0 ? '+' : '';

                return (
                  <tr key={item.id} className="hover:bg-zinc-850/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-[10px] text-zinc-500">
                      {new Date(item.created_at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-white">Team {item.team}</td>
                    <td className="px-4 py-3 font-mono text-[10px] uppercase text-zinc-400">{item.department}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-zinc-200">
                      {predVal.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      {editingId === item.id ? (
                        <div className="flex items-center justify-end gap-1">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={actualInput}
                            onChange={(e) => setActualInput(e.target.value)}
                            className="w-16 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-right text-xs text-white focus:outline-none"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSave(item.id)}
                            className="p-0.5 bg-emerald-500/20 hover:bg-emerald-500 hover:text-white text-emerald-400 rounded transition-colors cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                          </button>
                        </div>
                      ) : actVal !== null ? (
                        <div className="flex items-center justify-end gap-1.5 font-mono text-zinc-200">
                          <span>{actVal.toFixed(1)}%</span>
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="text-zinc-550 hover:text-zinc-350 cursor-pointer"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleStartEdit(item)}
                          className="px-2 py-0.5 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850 text-zinc-450 hover:text-zinc-300 rounded font-semibold text-[10px] transition-colors cursor-pointer"
                        >
                          Log Actual
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold">
                      {diff !== null ? (
                        <span className={diff >= 0 ? 'text-emerald-450' : 'text-rose-500'}>
                          {diffSign}{diff.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-normal italic">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[9px] text-zinc-500">
                      {item.model_version}
                    </td>
                  </tr>
                );
              })}
              {history.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-500 italic">
                    No predictions saved yet. Run and save predictions to populate logs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
