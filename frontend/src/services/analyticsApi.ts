import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL;

export interface TrendItem {
  date: string;
  efficiency: number;
  completed: number;
  target: number;
  attendance_rate: number;
  defects: number;
  rolling_mean: number;
  rolling_std: number;
  is_outlier: boolean;
  outlier_label: string;
}

export interface ComparisonItem {
  group_name: string;
  completed: number;
  target: number;
  avg_efficiency: number;
  defects: number;
}

export interface CorrelationItem {
  line_name: string;
  date: string;
  overtime_hours: number;
  defects: number;
  efficiency: number;
}

export interface CorrelationResponse {
  overtime_vs_defects: CorrelationItem[];
}

export const getTrends = async (fromDate: string, toDate: string, lineId?: number): Promise<TrendItem[]> => {
  const params: Record<string, any> = { from_date: fromDate, to_date: toDate };
  if (lineId !== undefined) {
    params.line_id = lineId;
  }
  const res = await axios.get<TrendItem[]>(`${BASE_URL}/analytics/trends`, { params });
  return res.data;
};

export const getComparisons = async (fromDate: string, toDate: string, groupBy: 'line' | 'department'): Promise<ComparisonItem[]> => {
  const res = await axios.get<ComparisonItem[]>(`${BASE_URL}/analytics/comparison`, {
    params: { from_date: fromDate, to_date: toDate, group_by: groupBy }
  });
  return res.data;
};

export const getCorrelations = async (fromDate: string, toDate: string): Promise<CorrelationResponse> => {
  const res = await axios.get<CorrelationResponse>(`${BASE_URL}/analytics/correlation`, {
    params: { from_date: fromDate, to_date: toDate }
  });
  return res.data;
};

export interface HeatmapItem {
  dept: string;
  Mon: number;
  Tue: number;
  Wed: number;
  Thu: number;
  Fri: number;
}

export const getAttendanceHeatmap = async (fromDate: string, toDate: string): Promise<HeatmapItem[]> => {
  const res = await axios.get<HeatmapItem[]>(`${BASE_URL}/analytics/attendance-heatmap`, {
    params: { from_date: fromDate, to_date: toDate }
  });
  return res.data;
};

export const getExportUrl = (fromDate: string, toDate: string): string => {
  return `${BASE_URL}/analytics/export/excel?from_date=${fromDate}&to_date=${toDate}`;
};
