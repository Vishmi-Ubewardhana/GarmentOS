import React, { useState, useEffect } from 'react';
import type { ProductivityRequest } from '../services/productivityApi';

interface PredictionFormProps {
  onSubmit: (data: ProductivityRequest) => void;
  loading: boolean;
  productionLines: Array<{ id: number | string; line_name: string; worker_count: number; capacity?: number }>;
  productionOrders: Array<{ id: string; production_number: string; priority?: string; quantity: number; product?: { product_name?: string } }>;
  initialValues?: Partial<ProductivityRequest>;
}

export const PredictionForm: React.FC<PredictionFormProps> = ({
  onSubmit,
  loading,
  productionLines,
  productionOrders,
  initialValues,
}) => {
  const [formData, setFormData] = useState<ProductivityRequest>({
    production_date: initialValues?.production_date || new Date().toISOString().split('T')[0],
    quarter: initialValues?.quarter || 'Quarter 1',
    department: initialValues?.department || 'Sewing',
    day: initialValues?.day || 'Monday',
    team: initialValues?.team || 1,
    targeted_productivity: initialValues?.targeted_productivity ?? 0.80,
    smv: initialValues?.smv ?? 26.5,
    wip: initialValues?.wip ?? 900,
    over_time: initialValues?.over_time ?? 3000,
    incentive: initialValues?.incentive ?? 40,
    idle_time: initialValues?.idle_time ?? 0,
    idle_men: initialValues?.idle_men ?? 0,
    no_of_style_change: initialValues?.no_of_style_change ?? 0,
    no_of_workers: initialValues?.no_of_workers ?? 50,
  });

  useEffect(() => {
    if (initialValues) {
      setFormData(prev => ({
        ...prev,
        ...initialValues,
        production_date: initialValues.production_date || prev.production_date || new Date().toISOString().split('T')[0],
      }));
    }
  }, [initialValues]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: ['targeted_productivity', 'smv', 'wip', 'over_time', 'incentive', 'idle_time', 'idle_men', 'no_of_style_change', 'no_of_workers', 'team'].includes(name)
        ? parseFloat(value) || 0
        : value,
    }));
  };

  const handleAutoFillLine = (lineId: string) => {
    if (!lineId) return;
    const line = productionLines.find(l => l.id.toString() === lineId);
    if (!line) return;

    setFormData(prev => ({
      ...prev,
      team: typeof line.id === 'number' ? line.id : (parseInt(String(line.id), 10) || 1),
      no_of_workers: line.worker_count > 0 ? line.worker_count : 45,
      department: line.line_name.toLowerCase().includes('finishing') ? 'Finishing' : 'Sewing',
      wip: line.capacity ? line.capacity * 2.5 : 900,
      smv: 26.15,
      over_time: 3000,
      incentive: 40,
      idle_time: 0,
      idle_men: 0,
      no_of_style_change: 0,
    }));
  };

  const handleAutoFillOrder = (orderId: string) => {
    if (!orderId) return;
    const order = productionOrders.find(o => o.id === orderId);
    if (!order) return;

    setFormData(prev => ({
      ...prev,
      targeted_productivity: order.priority === 'Critical' ? 0.85 : 0.80,
      wip: Math.round(order.quantity * 0.1),
      smv: order.product?.product_name?.toLowerCase().includes('jacket') ? 32.5 : order.product?.product_name?.toLowerCase().includes('t-shirt') ? 14.5 : 26.15,
      no_of_workers: 52,
      over_time: order.priority === 'Critical' ? 4500 : 3000,
      incentive: order.priority === 'Critical' ? 60 : 40,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Auto-fill Helpers */}
      <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-850 space-y-2.5">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">ERP Data Auto-Fill</span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[9px] text-zinc-450 mb-1">Fill from Active Line</label>
            <select
              onChange={(e) => handleAutoFillLine(e.target.value)}
              defaultValue=""
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 focus:outline-none focus:border-violet-500"
            >
              <option value="" disabled>Select Line...</option>
              {productionLines.map(l => (
                <option key={l.id} value={l.id.toString()}>{l.line_name} ({l.worker_count} operators)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[9px] text-zinc-450 mb-1">Fill from Active Order</label>
            <select
              onChange={(e) => handleAutoFillOrder(e.target.value)}
              defaultValue=""
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-300 focus:outline-none focus:border-violet-500"
            >
              <option value="" disabled>Select PO...</option>
              {productionOrders.map(o => (
                <option key={o.id} value={o.id}>{o.production_number} ({o.product?.product_name || 'Garment'})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        {/* Production Date */}
        <div className="col-span-2">
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Production Date</label>
          <input
            type="date"
            name="production_date"
            value={formData.production_date || new Date().toISOString().split('T')[0]}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500 font-mono text-xs"
          />
        </div>

        {/* Department */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Department</label>
          <select
            name="department"
            value={formData.department}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            <option value="Sewing">Sewing</option>
            <option value="Finishing">Finishing</option>
          </select>
        </div>

        {/* Team */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Team / Line ID</label>
          <select
            name="team"
            value={formData.team}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            {[1,2,3,4,5,6,7,8,9,10,11,12].map(t => (
              <option key={t} value={t}>Team {t}</option>
            ))}
          </select>
        </div>

        {/* Quarter */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Quarter</label>
          <select
            name="quarter"
            value={formData.quarter}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            <option value="Quarter 1">Quarter 1</option>
            <option value="Quarter 2">Quarter 2</option>
            <option value="Quarter 3">Quarter 3</option>
            <option value="Quarter 4">Quarter 4</option>
            <option value="Quarter 5">Quarter 5</option>
          </select>
        </div>

        {/* Day */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Day of Week</label>
          <select
            name="day"
            value={formData.day}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          >
            <option value="Monday">Monday</option>
            <option value="Tuesday">Tuesday</option>
            <option value="Wednesday">Wednesday</option>
            <option value="Thursday">Thursday</option>
            <option value="Saturday">Saturday</option>
            <option value="Sunday">Sunday</option>
          </select>
        </div>

        {/* Target Productivity */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Target Productivity (0-1)</label>
          <input
            type="number"
            step="0.05"
            min="0.1"
            max="1.0"
            name="targeted_productivity"
            value={formData.targeted_productivity}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Workers */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Workers Assigned</label>
          <input
            type="number"
            min="1"
            max="150"
            name="no_of_workers"
            value={formData.no_of_workers}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* SMV */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Standard Minute Value (SMV)</label>
          <input
            type="number"
            step="0.1"
            min="1"
            name="smv"
            value={formData.smv}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* WIP */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Work in Progress (WIP)</label>
          <input
            type="number"
            min="0"
            name="wip"
            value={formData.wip}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Overtime */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Total Overtime (Mins)</label>
          <input
            type="number"
            min="0"
            name="over_time"
            value={formData.over_time}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Incentive */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Incentive (LKR/unit)</label>
          <input
            type="number"
            min="0"
            name="incentive"
            value={formData.incentive}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Idle Time */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Idle Time (Hours)</label>
          <input
            type="number"
            step="0.5"
            min="0"
            name="idle_time"
            value={formData.idle_time}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Idle Men */}
        <div>
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Idle Workers</label>
          <input
            type="number"
            min="0"
            name="idle_men"
            value={formData.idle_men}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>

        {/* Style Changes */}
        <div className="col-span-2">
          <label className="block text-zinc-450 mb-1 font-semibold uppercase tracking-wider text-[9px]">Number of Style Changes</label>
          <input
            type="number"
            min="0"
            name="no_of_style_change"
            value={formData.no_of_style_change}
            onChange={handleChange}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-zinc-300 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl shadow-lg font-bold uppercase tracking-wider text-xs cursor-pointer transition-all active:scale-[0.98] disabled:opacity-50"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            Running Simulation...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            Predict Productivity
          </>
        )}
      </button>
    </form>
  );
};
