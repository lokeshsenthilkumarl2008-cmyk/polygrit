import { ApiError } from "./api";
import type { SavedScript, SaveScriptInput } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const STORAGE_KEY = "polyglotmesh.scripts";
const REQUEST_TIMEOUT_MS = 10000;

// ---------- MOCK: browser localStorage (VITE_USE_MOCK=true) ----------
function readLocal(): SavedScript[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedScript[]) : [];
  } catch {
    return [];
  }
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
// Expected endpoints (Developer 1 se confirm karna):
//   GET    /api/scripts         -> SavedScript[]
//   POST   /api/scripts         -> SavedScript   body: { name, language, code }
//   PUT    /api/scripts/{id}    -> SavedScript
//   DELETE /api/scripts/{id}    -> 200 or 204
// Field names alag hon to sirf normalize() badalna hai.
function normalize(data: any): SavedScript {
  const updated =
    typeof data.updatedAt === "number" ? data.updatedAt : Date.parse(data.updatedAt) || Date.now();
  return {
    id: String(data.id),
    name: String(data.name ?? "untitled"),
    language: data.language ?? "python",
    code: String(data.code ?? ""),
    updatedAt: updated,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) throw new ApiError("http", `Server error ${res.status}`);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("timeout", "Backend did not respond in time.");
    }
    throw new ApiError("network", `Could not reach the backend (${API_URL}).`);
  } finally {
    clearTimeout(timer);
  }
}

const realApi = {
  async list(): Promise<SavedScript[]> {
    const data = await request<any[]>("/api/scripts");
    return Array.isArray(data) ? data.map(normalize) : [];
  },
  async create(input: SaveScriptInput): Promise<SavedScript> {
    return normalize(await request("/api/scripts", { method: "POST", body: JSON.stringify(input) }));
  },
  async update(id: string, input: SaveScriptInput): Promise<SavedScript> {
    return normalize(
      await request(`/api/scripts/${id}`, { method: "PUT", body: JSON.stringify(input) })
    );
  },
  async remove(id: string): Promise<void> {
    await request(`/api/scripts/${id}`, { method: "DELETE" });
  },
};

const api = USE_MOCK ? mockApi : realApi;

export const listScripts = () => api.list();
export const createScript = (input: SaveScriptInput) => api.create(input);
export const updateScript = (id: string, input: SaveScriptInput) => api.update(id, input);
export const deleteScript = (id: string) => api.remove(id);