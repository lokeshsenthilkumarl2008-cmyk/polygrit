import type { SavedScript } from "../types";

interface Props {
  scripts: SavedScript[];
  isLoading: boolean;
  error: string | null;
  activeScriptId: string | null;
  onOpen: (script: SavedScript) => void;
  onDelete: (id: string) => void;
  onRefresh: () => void;
}

const formatDate = (ts: number) =>
  new Date(ts).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

export default function ScriptsPanel({
  scripts,
  isLoading,
  error,
  activeScriptId,
  onOpen,
  onDelete,
  onRefresh,
}: Props) {
  return (
    <div className="metrics-panel">
      <div className="metrics-recent-header scripts-header">
        <span>SAVED SCRIPTS ({scripts.length})</span>
        <button className="clear-btn" onClick={onRefresh} disabled={isLoading}>
          {isLoading ? "Loading..." : "Refresh"}
        </button>
      </div>
              {error && (
        <div className="scripts-error">
          <span>{error}</span>
          <button className="clear-btn" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      {isLoading && scripts.length === 0 && !error && (
        <div className="console-empty metrics-empty">Loading scripts...</div>
      )}

      {!isLoading && scripts.length === 0 && !error && (
        <div className="console-empty metrics-empty">
          No saved scripts yet. Save the active editor tab to keep a script here.
        </div>
      )}

      <ul className="scripts-list">
        {scripts.map((s) => (
          <li key={s.id} className={`script-item ${s.id === activeScriptId ? "current" : ""}`}>
            <div className="script-info">
              <span className="script-name">{s.name}</span>
              <span className="script-meta">
                {s.language} | updated {formatDate(s.updatedAt)}
              </span>
            </div>
            <div className="script-actions">
              <button className="clear-btn" onClick={() => onOpen(s)}>
                Open
              </button>
              <button className="clear-btn danger" onClick={() => onDelete(s.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}