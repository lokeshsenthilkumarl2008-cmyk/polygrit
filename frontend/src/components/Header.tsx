import LanguageSelector from "./LanguageSelector";
import type { Language } from "../types";

interface Props {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onRun: () => void;
  isRunning: boolean;
  onSave: () => void;
  isSaving: boolean;
  isDirty: boolean;
}

export default function Header({
  language,
  onLanguageChange,
  onRun,
  isRunning,
  onSave,
  isSaving,
  isDirty,
}: Props) {
  return (
    <header className="header">
      <div className="header-title">
        <span className="logo">&#9670;</span>
        <h1>PolyglotMesh IDE</h1>
      </div>
      <div className="header-actions">
        <label htmlFor="lang">Language</label>
        <LanguageSelector value={language} onChange={onLanguageChange} />
        <button
          className={`save-btn ${isDirty ? "dirty" : ""}`}
          onClick={onSave}
          disabled={isSaving}
          title={isDirty ? "Unsaved changes (Ctrl+S)" : "Save (Ctrl+S)"}
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button className="run-btn" onClick={onRun} disabled={isRunning} title="Run (Ctrl+Enter)">
          {isRunning ? "Running..." : "\u25B6 Run"}
        </button>
      </div>
    </header>
  );
}