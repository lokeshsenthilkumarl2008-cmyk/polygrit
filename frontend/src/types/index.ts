export type ExecutionStatus = "SUCCESS" | "ERROR" | "TIMEOUT" | "MEMORY_EXCEEDED";
export type Language = "java" | "python" | "javascript";

export interface ExecuteRequest {
  language: Language;
  code: string;
}

export interface ExecuteResponse {
  status: ExecutionStatus;
  output: string;
  error: string | null;
  executionTimeMs: number;
}

export interface ConsoleLine {
  id: number;
  type: "output" | "error" | "info" | "warning";
  text: string;
  timestamp: number;
}
export interface RunRecord {
  id: number;
  historyId: string;
  language: Language;
  status: ExecutionStatus;
  executionTimeMs: number;
  timestamp: number;
}

export interface BackendMetrics {
  totalRuns: number;
  successRate: number;
  avgMs: number;
  fastestMs: number | null;
  slowestMs: number | null;
  lastMs: number | null;
}

export interface ExecutionHistoryItem {
  id: string;
  language: Language;
  status: ExecutionStatus;
  executionTimeMs: number;
  timestamp: number;
  code: string;
  output: string;
  error: string | null;
}
export interface ComparisonResult {
  id: number;
  language: Language;
  status: ExecutionStatus;
  engineMs: number;
  requestMs: number;
  overheadFactor: number;
  timestamp: number;
}
export interface SavedScript {
  id: string;
  name: string;
  language: Language;
  code: string;
  updatedAt: number;
}

export interface SaveScriptInput {
  name: string;
  language: Language;
  code: string;
}