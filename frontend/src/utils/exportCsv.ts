import type { RunRecord } from "../types";

export function runsToCsv(runs: RunRecord[]): string {
  const header = "id,time,language,status,duration_ms";
  const rows = runs.map((r) =>
    [r.id, new Date(r.timestamp).toISOString(), r.language, r.status, r.executionTimeMs].join(",")
  );
  return [header, ...rows].join("\n");
}

export function downloadFile(filename: string, content: string, mime = "text/csv") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}