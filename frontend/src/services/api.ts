import type {
  BackendMetrics,
  ExecuteRequest,
  ExecuteResponse,
  ExecutionHistoryItem,
  ExecutionStatus,
} from "../types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const REQUEST_TIMEOUT_MS = 180000;
const STANDARD_REQUEST_TIMEOUT_MS = 10000;

export class ApiError extends Error {
  kind: "network" | "timeout" | "http" | "invalid";

  constructor(kind: ApiError["kind"], message: string) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
  }
}

async function responseError(response: Response, action: string): Promise<ApiError> {
  const body = await response.text();
  let detail = body;

  if (body) {
    try {
      const parsed: unknown = JSON.parse(body);
      if (typeof parsed === "object" && parsed !== null && "error" in parsed) {
        const error = parsed.error;
        if (typeof error === "string") detail = error;
      }
    } catch {
      // Keep plain-text backend error responses as-is.
    }
  }

  return new ApiError(
    "http",
    `${action} (${response.status})${detail ? `: ${detail}` : "."}`
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  action: string
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), STANDARD_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", `${action} timed out.`);
    }
    throw new ApiError("network", `Could not reach the backend (${API_URL}).`);
  } finally {
    clearTimeout(timer);
  }
}

const STATUS_MAP: Record<string, ExecutionStatus> = {
  SUCCESS: "SUCCESS",
  COMPLETED: "SUCCESS",
  ERROR: "ERROR",
  FAILED: "ERROR",
  COMPILATION_ERROR: "ERROR",
  INVALID_REQUEST: "ERROR",
  UNSUPPORTED_LANGUAGE: "ERROR",
  SECURITY_VIOLATION: "ERROR",
  TIMEOUT: "TIMEOUT",
  MEMORY_EXCEEDED: "MEMORY_EXCEEDED",
  RESOURCE_EXHAUSTED: "MEMORY_EXCEEDED",
};

function normalizeResponse(data: unknown): ExecuteResponse {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new ApiError("invalid", "Backend returned an invalid response.");
  }

  const response = data as Record<string, unknown>;
  const rawStatus = typeof response.status === "string" ? response.status.toUpperCase() : "";
  const status = STATUS_MAP[rawStatus];
  if (!status || typeof response.output !== "string") {
    throw new ApiError("invalid", "Backend response is missing a valid status or output.");
  }

  const executionTimeMs = response.executionTimeMs ?? response.executionTime;
  if (typeof executionTimeMs !== "number" || !Number.isFinite(executionTimeMs) || executionTimeMs < 0) {
    throw new ApiError("invalid", "Backend response contains an invalid execution time.");
  }
  if (response.error !== null && response.error !== undefined && typeof response.error !== "string") {
    throw new ApiError("invalid", "Backend response contains an invalid error message.");
  }

  return {
    status,
    output: response.output,
    error: typeof response.error === "string" ? response.error : null,
    executionTimeMs,
  };
}

export async function executeCode(req: ExecuteRequest): Promise<ExecuteResponse> {
  if (USE_MOCK) return mockExecute(req);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}/api/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal: controller.signal,
    });

    if (!res.ok) {
      // Backend kabhi error ka body bhi bhejta hai, use dikhane ki koshish karo
      const text = await res.text().catch(() => "");
      throw new ApiError("http", `Server error ${res.status}${text ? `: ${text}` : ""}`);
    }

    return normalizeResponse(await res.json());
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", `Backend ne ${REQUEST_TIMEOUT_MS / 1000}s mein jawab nahi diya.`);
    }
    throw new ApiError(
      "network",
      `Backend se connect nahi ho paya (${API_URL}). Server chal raha hai aur CORS allowed hai?`
    );
  } finally {
    clearTimeout(timer);
  }
}

function normalizeHistoryItem(item: unknown): ExecutionHistoryItem {
  if (typeof item !== "object" || item === null || Array.isArray(item)) {
    throw new ApiError("invalid", "Backend returned an invalid execution history item.");
  }

  const history = item as Record<string, unknown>;
  const language = history.language;
  const status =
    typeof history.status === "string" ? STATUS_MAP[history.status.toUpperCase()] : undefined;
  const timestamp = typeof history.createdAt === "string" ? Date.parse(history.createdAt) : NaN;
  if (
    typeof history.id !== "string" ||
    (language !== "java" && language !== "python" && language !== "javascript") ||
    !status ||
    typeof history.executionTime !== "number" ||
    !Number.isFinite(history.executionTime) ||
    history.executionTime < 0 ||
    !Number.isFinite(timestamp) ||
    typeof history.code !== "string" ||
    typeof history.output !== "string" ||
    (history.error !== null && typeof history.error !== "string")
  ) {
    throw new ApiError("invalid", "Backend returned an invalid execution history item.");
  }

  return {
    id: history.id,
    language,
    status,
    executionTimeMs: history.executionTime,
    timestamp,
    code: history.code,
    output: history.output,
    error: history.error,
  };
}

export async function fetchExecutionHistory(): Promise<ExecutionHistoryItem[]> {
  const response = await fetchWithTimeout(
    `${API_URL}/api/history`,
    undefined,
    "Loading execution history"
  );
  if (!response.ok) throw await responseError(response, "Could not load execution history");

  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new ApiError("invalid", "Backend returned invalid history data.");
  return data.map(normalizeHistoryItem);
}

export async function fetchExecutionHistoryItem(id: string): Promise<ExecutionHistoryItem> {
  const response = await fetchWithTimeout(
    `${API_URL}/api/history/${encodeURIComponent(id)}`,
    undefined,
    "Loading execution details"
  );
  if (!response.ok) throw await responseError(response, "Could not load execution details");
  return normalizeHistoryItem(await response.json());
}

export async function deleteExecutionHistoryItem(id: string): Promise<void> {
  const response = await fetchWithTimeout(
    `${API_URL}/api/history/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Deleting execution history item"
  );
  if (!response.ok) throw await responseError(response, "Could not delete execution history item");
}

export async function fetchBackendMetrics(): Promise<BackendMetrics> {
  const response = await fetchWithTimeout(
    `${API_URL}/api/history/metrics`,
    undefined,
    "Loading backend metrics"
  );
  if (!response.ok) throw await responseError(response, "Could not load backend metrics");

  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new ApiError("invalid", "Backend returned invalid metrics data.");
  }
  const metrics = data as Record<string, unknown>;
  if (
    typeof metrics.totalRuns !== "number" ||
    typeof metrics.successRate !== "number" ||
    typeof metrics.avgMs !== "number" ||
    (metrics.fastestMs !== null && typeof metrics.fastestMs !== "number") ||
    (metrics.slowestMs !== null && typeof metrics.slowestMs !== "number") ||
    (metrics.lastMs !== null && typeof metrics.lastMs !== "number")
  ) {
    throw new ApiError("invalid", "Backend returned metrics with invalid fields.");
  }
  return {
    totalRuns: metrics.totalRuns,
    successRate: metrics.successRate,
    avgMs: metrics.avgMs,
    fastestMs: metrics.fastestMs,
    slowestMs: metrics.slowestMs,
    lastMs: metrics.lastMs,
  };
}

export async function clearExecutionHistory(): Promise<void> {
  const response = await fetchWithTimeout(
    `${API_URL}/api/history`,
    { method: "DELETE" },
    "Clearing execution history"
  );
  if (!response.ok) throw await responseError(response, "Could not clear execution history");
}

// MOCK: backend ke bina testing ke liye. VITE_USE_MOCK=true par chalta hai.
async function mockExecute(req: ExecuteRequest): Promise<ExecuteResponse> {
  await new Promise((resolve) => setTimeout(resolve, 600));

  if (/while\s*\(?\s*(true|True)\s*\)?/.test(req.code)) {
    return { status: "TIMEOUT", output: "", error: "Execution exceeded the 5000 ms time limit.", executionTimeMs: 5000 };
  }
  if (req.code.includes("MEMORY_TEST")) {
    return {
      status: "MEMORY_EXCEEDED",
      output: "",
      error: "Execution exceeded the mock memory limit.",
      executionTimeMs: 8,
    };
  }
  if (req.code.includes("raise") || req.code.includes("throw")) {
    return {
      status: "ERROR",
      output: "",
      error: 'Traceback (most recent call last):\n  File "main", line 3, in <module>\nRuntimeError: mock error',
      executionTimeMs: 8,
    };
  }
  return { status: "SUCCESS", output: `Hello from mock (${req.language})\n`, error: null, executionTimeMs: 12 };
}