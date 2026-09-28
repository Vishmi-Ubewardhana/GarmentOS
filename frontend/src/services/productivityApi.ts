import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL;

export interface ProductivityRequest {
  production_date?: string;
  quarter: string;
  department: string;
  day: string;
  team: number;
  targeted_productivity: number;
  smv: number;
  wip: number;
  over_time: number;
  incentive: number;
  idle_time: number;
  idle_men: number;
  no_of_style_change: number;
  no_of_workers: number;
}

export interface FactorImpact {
  name: string;
  impact: number;
  label: string;
}

export interface ProductivityResponse {
  predicted_productivity: number;
  confidence: number;
  status: string;
  risk_level: string;
  factors: FactorImpact[];
  recommendations: string[];
}

export interface LineTelemetryResponse {
  telemetry: ProductivityRequest;
  metadata: {
    line_id: number;
    line_name: string;
    total_assigned_workers: number;
    active_workers_present: number;
    downtime_events_count: number;
    data_source: string;
  };
}

export interface PredictionSaveRequest {
  team: string;
  department: string;
  predicted_productivity: number;
  confidence: number;
  predicted_by: string;
}

export interface PredictionHistoryItem {
  id: number;
  team: string;
  department: string;
  predicted_productivity: number;
  actual_productivity: number | null;
  confidence: number | null;
  model_version: string;
  predicted_by: string;
  created_at: string;
}

export const predictProductivity = async (data: ProductivityRequest): Promise<ProductivityResponse> => {
  const res = await axios.post<ProductivityResponse>(`${BASE_URL}/ml/productivity/predict`, data);
  return res.data;
};

export const predictRealtimeProductivity = async (lineId: number): Promise<ProductivityResponse> => {
  const res = await axios.post<ProductivityResponse>(`${BASE_URL}/ml/productivity/predict-realtime/${lineId}`);
  return res.data;
};

export const getLineTelemetry = async (lineId: number): Promise<LineTelemetryResponse> => {
  const res = await axios.get<LineTelemetryResponse>(`${BASE_URL}/ml/productivity/line-telemetry/${lineId}`);
  return res.data;
};

export const askAiAssistant = async (message: string, currentInput?: ProductivityRequest): Promise<string> => {
  const res = await axios.post<{ reply: string }>(`${BASE_URL}/ml/chat`, {
    message,
    current_input: currentInput,
  });
  return res.data.reply;
};

export const savePrediction = async (data: PredictionSaveRequest): Promise<PredictionHistoryItem> => {
  const res = await axios.post<PredictionHistoryItem>(`${BASE_URL}/predictions/`, data);
  return res.data;
};

export const getPredictions = async (): Promise<PredictionHistoryItem[]> => {
  const res = await axios.get<PredictionHistoryItem[]>(`${BASE_URL}/predictions/`);
  return res.data;
};

export const updateActualProductivity = async (id: number, actual: number): Promise<PredictionHistoryItem> => {
  const res = await axios.put<PredictionHistoryItem>(
    `${BASE_URL}/predictions/${id}/actual`,
    null,
    { params: { actual_productivity: actual } }
  );
  return res.data;
};
