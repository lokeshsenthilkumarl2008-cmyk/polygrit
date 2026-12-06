import { useCallback, useEffect, useState } from "react";
import { createScript, deleteScript, listScripts, updateScript } from "../services/scripts";
import type { SavedScript, SaveScriptInput } from "../types";

const sortNewest = (list: SavedScript[]) => [...list].sort((a, b) => b.updatedAt - a.updatedAt);

export function useScripts() {
  const [scripts, setScripts] = useState<SavedScript[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await listScripts();
      setScripts(sortNewest(list));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load scripts.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = () => {
    setIsLoading(true);
    void load();
  };

  // existingId ho to update, warna naya script banao
  const save = async (input: SaveScriptInput, existingId?: string): Promise<SavedScript> => {
    const saved = existingId ? await updateScript(existingId, input) : await createScript(input);
    setScripts((prev) => sortNewest([...prev.filter((s) => s.id !== saved.id), saved]));
    return saved;
  };

  const remove = async (id: string) => {
    await deleteScript(id);
    setScripts((prev) => prev.filter((s) => s.id !== id));
  };

  return { scripts, isLoading, error, refresh, save, remove };
}