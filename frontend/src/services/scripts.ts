import { ApiError } from "./api";
import type { SavedScript, SaveScriptInput } from "../types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const STORAGE_KEY = "polyglotmesh.scripts";
const REQUEST_TIMEOUT_MS = 10000;

// ---------- MOCK: browser localStorage (VITE_USE_MOCK=true) ----------
function readLocal(): SavedScript[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new ApiError("invalid", "Stored scripts data is invalid.");
  return data.map(normalize);
}

function writeLocal(scripts: SavedScript[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scripts));
  } catch {
    throw new ApiError("invalid", "Could not write to browser storage.");
  }
}

const mockApi = {
  async list(): Promise<SavedScript[]> {
    return readLocal();
  },

  async create(input: SaveScriptInput): Promise<SavedScript> {
    const script: SavedScript = {
      ...input,
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: Date.now(),
    };
    writeLocal([...readLocal(), script]);
    return script;
  },

  async update(id: string, input: SaveScriptInput): Promise<SavedScript> {
    const all = readLocal();
    const index = all.findIndex((s) => s.id === id);
    if (index === -1) throw new ApiError("http", "Script not found.");
    const updated: SavedScript = { ...all[index], ...input, updatedAt: Date.now() };
    all[index] = updated;
    writeLocal(all);
    return updated;
  },

  async remove(id: string): Promise<void> {
    writeLocal(readLocal().filter((s) => s.id !== id));
  },
};

// ---------- REAL: backend API (VITE_USE_MOCK=false) ----------
function normalize(data: unknown): SavedScript {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new ApiError("invalid", "Backend returned an invalid saved script.");
  }
  const script = data as Record<string, unknown>;
  const language = script.language;
  const updated =
    typeof script.updatedAt === "number"
      ? script.updatedAt
      : typeof script.updatedAt === "string"
        ? Date.parse(script.updatedAt)
        : NaN;
  if (
    typeof script.id !== "string" ||
    !script.id ||
    typeof script.name !== "string" ||
    (language !== "java" && language !== "python" && language !== "javascript") ||
    typeof script.code !== "string" ||
    !Number.isFinite(updated)
  ) {
    throw new ApiError("invalid", "Backend returned a saved script with invalid fields.");
  }
  return {
    id: script.id,
    name: script.name,
    language,
    code: script.code,
    updatedAt: updated,
  };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", "Backend did not respond in time.");
    }
    throw new ApiError("network", `Could not reach the backend (${API_URL}).`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const body = await response.text();
    let detail = body;
    try {
      const parsed: unknown = JSON.parse(body);
      if (typeof parsed === "object" && parsed !== null && "error" in parsed) {
        const error = parsed.error;
        if (typeof error === "string") detail = error;
      }
    } catch {
      // Keep plain-text backend error responses as-is.
    }
    throw new ApiError(
      "http",
      `Script request failed (${response.status})${detail ? `: ${detail}` : "."}`
    );
  }
  if (response.status === 204) return undefined;

  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError("invalid", "Backend returned malformed JSON.");
  }
}

const realApi = {
  async list(): Promise<SavedScript[]> {
    const data = await request("/api/scripts");
    if (!Array.isArray(data)) throw new ApiError("invalid", "Backend returned invalid scripts data.");
    return data.map(normalize);
  },
  async create(input: SaveScriptInput): Promise<SavedScript> {
    return normalize(await request("/api/scripts", { method: "POST", body: JSON.stringify(input) }));
  },
  async update(id: string, input: SaveScriptInput): Promise<SavedScript> {
    return normalize(
      await request(`/api/scripts/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) })
    );
  },
  async remove(id: string): Promise<void> {
    await request(`/api/scripts/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};

const api = USE_MOCK ? mockApi : realApi;

export const listScripts = () => api.list();
export const createScript = (input: SaveScriptInput) => api.create(input);
export const updateScript = (id: string, input: SaveScriptInput) => api.update(id, input);
export const deleteScript = (id: string) => api.remove(id);