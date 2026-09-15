import React, { useState, useEffect } from 'react';
import {
  predictProductivity,
  predictRealtimeProductivity,
  getLineTelemetry,
  getPredictions,
  savePrediction,
  updateActualProductivity,
} from '../services/productivityApi';
import type {
  ProductivityRequest,
  ProductivityResponse,
  PredictionHistoryItem,
} from '../services/productivityApi';
import { PredictionForm } from '../components/PredictionForm';
import { PredictionCard } from '../components/PredictionCard';
import { RecommendationCard } from '../components/RecommendationCard';
import { PredictionHistory } from '../components/PredictionHistory';
import { ProductivityChart } from '../components/ProductivityChart';
import { AIPredictionAssistant } from '../components/AIPredictionAssistant';

interface ProductivityPredictionProps {
  productionLines: Array<{ id: number | string; line_name: string; worker_count: number; capacity?: number }>;
  productionOrders: Array<{ id: string; production_number: string; priority?: string; quantity: number; product?: { product_name?: string } }>;
  userEmail: string;
}

export const ProductivityPrediction: React.FC<ProductivityPredictionProps> = ({
  productionLines,
  productionOrders,
  userEmail,
}) => {
  const [loading, setLoading] = useState(false);
  const [realtimeLoading, setRealtimeLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [prediction, setPrediction] = useState<ProductivityResponse | null>(null);
  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [telemetryInfo, setTelemetryInfo] = useState<string | null>(null);
  const [currentInput, setCurrentInput] = useState<ProductivityRequest>({
    production_date: new Date().toISOString().split('T')[0],
    quarter: 'Quarter1',
    department: 'Sewing',
    day: 'Monday',
    team: 1,
    targeted_productivity: 0.80,
    smv: 26.5,
    wip: 900,
    over_time: 3000,
    incentive: 40,
    idle_time: 0,
    idle_men: 0,
    no_of_style_change: 0,
    no_of_workers: 50,
  });

  const loadHistory = async () => {
    try {
      const data = await getPredictions();
      setHistory(data);
    } catch (err) {
      console.error('Error loading prediction history:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    getPredictions()
      .then((data) => {
        if (isMounted) setHistory(data);
      })
      .catch((err) => {
        console.error('Error loading prediction history:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePredict = async (data: ProductivityRequest) => {
    setLoading(true);
    setSaved(false);
    setTelemetryInfo(null);
    setCurrentInput(data);
    try {
      const res = await predictProductivity(data);
      setPrediction(res);
    } catch (err) {
      console.error('Error running prediction:', err);
      alert('Could not run prediction. Please verify your backend server is active.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunRealtimeSync = async () => {
    setRealtimeLoading(true);
    setSaved(false);
    const selectedLineId = Number(currentInput.team) || 1;
    try {
      // 1. Fetch telemetry
      const telemetryRes = await getLineTelemetry(selectedLineId);
      setCurrentInput(telemetryRes.telemetry);
      setTelemetryInfo(`Live sync active for ${telemetryRes.metadata.line_name} (${telemetryRes.metadata.active_workers_present} workers present)`);

      // 2. Predict realtime
      const res = await predictRealtimeProductivity(selectedLineId);
      setPrediction(res);
      await loadHistory();
    } catch (err) {
      console.error('Error running realtime sync prediction:', err);
      alert('Real-time sync failed. Please verify FastAPI backend connection.');
    } finally {
      setRealtimeLoading(false);
    }
  };

  const handleSavePrediction = async () => {
    if (!prediction) return;
    setSaving(true);
    try {
      await savePrediction({
        team: currentInput.team.toString(),
        department: currentInput.department,
        predicted_productivity: prediction.predicted_productivity,
        confidence: prediction.confidence,
        predicted_by: userEmail || 'manager@garmentos.com',
      });
      setSaved(true);
      await loadHistory();
    } catch (err) {
      console.error('Error saving prediction:', err);
      alert('Failed to save prediction record.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateActual = async (id: number, actual: number) => {
    try {
      await updateActualProductivity(id, actual);
      await loadHistory();
    } catch (err) {
      console.error('Error updating actual productivity:', err);
      alert('Failed to update actual productivity record.');
    }
  };

  return (
    <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200 text-zinc-300">
      {/* Banner */}
      <div className="bg-gradient-to-r from-violet-900/40 via-indigo-900/30 to-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white m-0 flex items-center gap-2">
            <span>🧠</span> ML Productivity Diagnostics
          </h2>
          <p className="text-xs text-zinc-400">
            Real-Time Telemetry & Assembly Line XGBoost Regression Diagnostics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRunRealtimeSync}
            disabled={realtimeLoading}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium text-xs shadow-lg transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
            {realtimeLoading ? 'Syncing Live Telemetry...' : '⚡ Run Real-Time Line Sync'}
          </button>
        </div>
      </div>

      {telemetryInfo && (
        <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl px-4 py-2 text-xs text-emerald-400 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span>📡</span> {telemetryInfo}
          </span>
          <span className="text-[10px] bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded font-mono">LIVE ERP DATA</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Input Form and AI Assistant */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-550 font-mono">Configuration</span>
              <h3 className="text-sm font-bold text-white m-0">Line Parameters</h3>
            </div>
            <PredictionForm
              onSubmit={handlePredict}
              loading={loading}
              productionLines={productionLines}
              productionOrders={productionOrders}
              initialValues={currentInput}
            />
          </div>

          <AIPredictionAssistant currentFormInput={currentInput} />
        </div>

        {/* Right Side: Prediction Dashboard and Metrics */}
        <div className="lg:col-span-8 space-y-6">
          {prediction ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-5">
                <PredictionCard
                  prediction={prediction}
                  targetProductivity={currentInput.targeted_productivity}
                  team={currentInput.team.toString()}
                  department={currentInput.department}
                  onSave={handleSavePrediction}
                  saving={saving}
                  saved={saved}
                />
              </div>
              <div className="md:col-span-7">
                <RecommendationCard
                  recommendations={prediction.recommendations}
                  factors={prediction.factors}
                />
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900/45 border border-zinc-800 rounded-2xl p-8 text-center flex flex-col items-center justify-center h-[260px] shadow-inner">
              <div className="w-12 h-12 bg-zinc-850 rounded-full flex items-center justify-center text-xl mb-3 border border-zinc-800">📊</div>
              <h4 className="text-xs font-bold text-zinc-350">Diagnostic Console Idle</h4>
              <p className="text-[11px] text-zinc-500 max-w-sm mt-1">
                Click **⚡ Run Real-Time Line Sync** or configure assembly line factors on the left to run ML diagnostic score card.
              </p>
            </div>
          )}

          {/* Charts Row */}
          <ProductivityChart history={history} />

          {/* History Row */}
          <PredictionHistory history={history} onUpdateActual={handleUpdateActual} />
        </div>
      </div>
    </div>
  );
};
