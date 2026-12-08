import { useEffect } from "react";
import type { ExecutionHistoryItem } from "../types";

interface Props {
  item: ExecutionHistoryItem | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
}

export default function ExecutionDetailsDialog({ item, isLoading, error, onClose }: Props) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <section
        className="dialog execution-details-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="execution-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="execution-details-header">
          <h2 id="execution-details-title">Execution details</h2>
          <button className="clear-btn" onClick={onClose} aria-label="Close execution details">
            Close
          </button>
        </div>
        {isLoading && <p>Loading execution details...</p>}
        {error && <p className="execution-details-error" role="alert">{error}</p>}
        {item && (
          <>
            <p className="execution-details-meta">
              {item.language} | {item.status} | {item.executionTimeMs} ms
            </p>
            <h3>Code</h3>
            <pre>{item.code}</pre>
            <h3>Output</h3>
            <pre>{item.output || "(no output)"}</pre>
            {item.error && (
              <>
                <h3>Error</h3>
                <pre className="execution-details-error">{item.error}</pre>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
