import { useEffect, useRef, useState } from "react";
import BottomPanel from "./components/BottomPanel";
import CodeEditor from "./components/CodeEditor";
import ConfirmDialog from "./components/ConfirmDialog";
import ExecutionDetailsDialog from "./components/ExecutionDetailsDialog";
import Header from "./components/Header";
import SplitPane from "./components/SplitPane";
import StatusBar from "./components/StatusBar";
import TabBar from "./components/TabBar";
import ToastContainer from "./components/ToastContainer";
import { LANGUAGES } from "./constants/languages";
import { useComparison } from "./hooks/useComparison";
import { useMetrics } from "./hooks/useMetrics";
import { useScripts } from "./hooks/useScripts";
import { useToasts } from "./hooks/useToasts";
import {
  ApiError,
  deleteExecutionHistoryItem,
  executeCode,
  fetchExecutionHistoryItem,
} from "./services/api";
import { runComparison } from "./services/comparison";
import { computeStats } from "./utils/metrics";
import type { ConsoleLine, ExecutionHistoryItem, Language, SavedScript } from "./types";

interface EditorTab {
  id: string;
  name: string;
  language: Language;
  content: string;
  savedId?: string;
  savedContent?: string;
}

interface Draft {
  tabs: EditorTab[];
  activeId: string;
}

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

const extOf = (language: Language) => LANGUAGES[language as keyof typeof LANGUAGES].ext;
const starterOf = (language: Language) => LANGUAGES[language as keyof typeof LANGUAGES].starter;

let tabCounter = 1;
let lineId = 0;

const createTab = (language: Language, name?: string): EditorTab => {
  const id = `tab-${tabCounter}`;
  const defaultName =
    tabCounter === 1 ? `main.${extOf(language)}` : `script${tabCounter}.${extOf(language)}`;
  tabCounter += 1;
  return { id, name: name ?? defaultName, language, content: starterOf(language) };
};

// "main.py" -> "main.java"
const withExtension = (name: string, ext: string) => `${name.replace(/\.[^.]+$/, "")}.${ext}`;

// Tab mein save se alag changes hain ya nahi
const isDirty = (t: EditorTab) =>
  t.savedId !== undefined ? t.content !== t.savedContent : t.content !== starterOf(t.language);

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "unknown error");

// ---- Draft autosave (browser localStorage) ----
const DRAFT_KEY = "polyglotmesh.draft";

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft;
    const valid =
      Array.isArray(draft.tabs) &&
      draft.tabs.length > 0 &&
      draft.tabs.every(
        (t) =>
          t &&
          typeof t.id === "string" &&
          typeof t.name === "string" &&
          typeof t.content === "string" &&
          t.language in LANGUAGES
      );
    if (!valid) return null;
    if (!draft.tabs.some((t) => t.id === draft.activeId)) draft.activeId = draft.tabs[0].id;
    return draft;
  } catch {
    return null;
  }
}

let restoredFromDraft = false;

const initial: Draft = (() => {
  const draft = loadDraft();
  if (draft) {
    // Naye tabs ke ids purane ids se na takrayein
    const highest = Math.max(...draft.tabs.map((t) => Number(t.id.replace("tab-", "")) || 0));
    tabCounter = Math.max(tabCounter, highest + 1);
    restoredFromDraft = true;
    return draft;
  }
  const first = createTab("python");
  return { tabs: [first], activeId: first.id };
})();

export default function App() {
  const [tabs, setTabs] = useState<EditorTab[]>(initial.tabs);
  const [activeId, setActiveId] = useState(initial.activeId);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [lastRunMs, setLastRunMs] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [historyDetails, setHistoryDetails] = useState<{
    item: ExecutionHistoryItem | null;
    isLoading: boolean;
    error: string | null;
  } | null>(null);

  const { runs, clearRuns, isLoading, loadError, retryLoad } = useMetrics();
  const { results, isComparing, setIsComparing, addResult, clearResults } = useComparison();
  const {
    scripts,
    isLoading: scriptsLoading,
    error: scriptsError,
    refresh: refreshScripts,
    save: saveToStore,
    remove: removeFromStore,
  } = useScripts();
  const { toasts, showToast, dismiss } = useToasts();

  const stats = computeStats(runs);
  const tab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  // Draft autosave: typing rukne ke 0.5 sec baad save hota hai
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ tabs, activeId }));
      } catch {
        // storage full ya blocked ho to chup-chaap ignore karo
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [tabs, activeId]);

  // Pichla session restore hua ho to ek baar batao
  const restoreNotified = useRef(false);
  useEffect(() => {
    if (restoredFromDraft && !restoreNotified.current) {
      restoreNotified.current = true;
      showToast("info", "Restored your last session");
    }
  }, [showToast]);

  const updateActive = (patch: Partial<EditorTab>) => {
    setTabs((prev) => prev.map((t) => (t.id === tab.id ? { ...t, ...patch } : t)));
  };

  const addLine = (type: ConsoleLine["type"], text: string) => {
    setLines((prev) => [...prev, { id: ++lineId, type, text, timestamp: Date.now() }]);
  };

  // ---- Tab handlers ----
  const handleAddTab = () => {
    const newTab = createTab(tab.language);
    setTabs((prev) => [...prev, newTab]);
    setActiveId(newTab.id);
    setCursor({ line: 1, column: 1 });
  };

  const closeTab = (id: string) => {
    const index = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (id === tab.id) {
      setActiveId(remaining[Math.max(0, index - 1)].id);
    }
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length === 1) return;
    const target = tabs.find((t) => t.id === id);
    if (target && isDirty(target)) {
      setConfirm({
        title: "Close tab?",
        message: `"${target.name}" has unsaved changes. Close it anyway?`,
        confirmLabel: "Close tab",
        onConfirm: () => closeTab(id),
      });
    } else {
      closeTab(id);
    }
  };

  const handleRenameTab = (id: string, name: string) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, name } : t)));
  };

  const handleSelectTab = (id: string) => {
    setActiveId(id);
    setCursor({ line: 1, column: 1 });
  };

  // ---- Language change (sirf active tab par) ----
  const handleLanguageChange = (language: Language) => {
    const untouched = tab.content === starterOf(tab.language);
    updateActive({
      language,
      name: withExtension(tab.name, extOf(language)),
      // Code nahi badla hai to naye language ka starter code do
      ...(untouched ? { content: starterOf(language) } : {}),
    });
    setCursor({ line: 1, column: 1 });
  };

  // ---- Run ----
  const handleRun = async () => {
    if (isRunning) return;

    if (!tab.content.trim()) {
      addLine("warning", "Editor is empty. Write some code first.");
      return;
    }

    setIsRunning(true);
    addLine("info", `> Running ${tab.name}...`);

    try {
      const res = await executeCode({ language: tab.language, code: tab.content });
      setLastRunMs(res.executionTimeMs);
      retryLoad();

      if (res.output) addLine("output", res.output);

      if (res.status === "SUCCESS") {
        addLine("info", `Finished in ${res.executionTimeMs} ms`);
      } else if (res.status === "TIMEOUT") {
        addLine("warning", `Timeout: ${res.error ?? "possible infinite loop"}`);
      } else if (res.status === "MEMORY_EXCEEDED") {
        addLine("warning", `Memory limit exceeded: ${res.error ?? ""}`);
      } else {
        addLine("error", res.error ?? "Unknown error");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const label =
          err.kind === "timeout" ? "Timeout" :
          err.kind === "network" ? "Connection error" :
          err.kind === "http" ? "Server error" : "Invalid response";
        addLine("error", `${label}: ${err.message}`);
      } else {
        addLine("error", `Request failed: ${errorMessage(err)}`);
      }
    } finally {
      setIsRunning(false);
    }
  };

  // ---- Polyglot vs REST comparison ----
  const handleCompare = async () => {
    if (isComparing || isRunning) return;

    if (!tab.content.trim()) {
      addLine("warning", "Editor is empty. Write some code first.");
      return;
    }

    setIsComparing(true);
    try {
      const result = await runComparison({ language: tab.language, code: tab.content });
      addResult(result);
    } catch (err) {
      addLine("error", `Comparison failed: ${errorMessage(err)}`);
    } finally {
      setIsComparing(false);
    }
  };

  // ---- Save / load scripts ----
  const handleSave = async () => {
    if (isSaving) return;
    if (!tab.content.trim()) {
      showToast("error", "Nothing to save. Editor is empty.");
      return;
    }

    const tabId = tab.id;
    const content = tab.content;
    const existingId =
      tab.savedId && scripts.some((s) => s.id === tab.savedId) ? tab.savedId : undefined;

    if (existingId && !isDirty(tab)) {
      showToast("info", "Already saved. No changes.");
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveToStore(
        { name: tab.name, language: tab.language, code: content },
        existingId
      );
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, savedId: saved.id, savedContent: content } : t))
      );
      showToast("success", `${existingId ? "Updated" : "Saved"} ${saved.name}`);
    } catch (err) {
      showToast("error", `Save failed: ${errorMessage(err)}`);
      addLine("error", `Save failed: ${errorMessage(err)}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenScript = (script: SavedScript) => {
    // Script pehle se kisi tab mein khula hai to wahi tab dikhao
    const open = tabs.find((t) => t.savedId === script.id);
    if (open) {
      setActiveId(open.id);
      setCursor({ line: 1, column: 1 });
      showToast("info", `${script.name} is already open`);
      return;
    }
    const newTab: EditorTab = {
      ...createTab(script.language, script.name),
      content: script.code,
      savedId: script.id,
      savedContent: script.code,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveId(newTab.id);
    setCursor({ line: 1, column: 1 });
    showToast("success", `Opened ${script.name}`);
  };

  const deleteScript = async (id: string) => {
    try {
      await removeFromStore(id);
      // Delete hui script ke tab ka code tab mein rehta hai, bas "unsaved" ho jata hai
      setTabs((prev) =>
        prev.map((t) =>
          t.savedId === id ? { ...t, savedId: undefined, savedContent: undefined } : t
        )
      );
      showToast("success", "Script deleted");
    } catch (err) {
      showToast("error", `Delete failed: ${errorMessage(err)}`);
      addLine("error", `Delete failed: ${errorMessage(err)}`);
    }
  };

  const handleDeleteScript = (id: string) => {
    const script = scripts.find((s) => s.id === id);
    setConfirm({
      title: "Delete script?",
      message: `"${script?.name ?? "This script"}" will be deleted permanently. Any open tab keeps its code.`,
      confirmLabel: "Delete",
      onConfirm: () => void deleteScript(id),
    });
  };

  const handleConfirm = () => {
    confirm?.onConfirm();
    setConfirm(null);
  };

  const handleClearMetrics = async () => {
    try {
      await clearRuns();
      showToast("success", "Execution history cleared");
    } catch (err) {
      showToast("error", `Could not clear execution history: ${errorMessage(err)}`);
      addLine("error", `Could not clear execution history: ${errorMessage(err)}`);
    }
  };

  const handleViewRun = async (id: string) => {
    setHistoryDetails({ item: null, isLoading: true, error: null });
    try {
      const item = await fetchExecutionHistoryItem(id);
      setHistoryDetails({ item, isLoading: false, error: null });
    } catch (err) {
      setHistoryDetails({
        item: null,
        isLoading: false,
        error: `Could not load execution details: ${errorMessage(err)}`,
      });
    }
  };

  const deleteHistoryItem = async (id: string) => {
    try {
      await deleteExecutionHistoryItem(id);
      setHistoryDetails((current) => (current?.item?.id === id ? null : current));
      retryLoad();
      showToast("success", "Execution deleted");
    } catch (err) {
      showToast("error", `Delete failed: ${errorMessage(err)}`);
      addLine("error", `Delete failed: ${errorMessage(err)}`);
    }
  };

  const handleDeleteRun = (id: string) => {
    setConfirm({
      title: "Delete execution?",
      message: "This execution will be permanently removed from history.",
      confirmLabel: "Delete",
      onConfirm: () => void deleteHistoryItem(id),
    });
  };

  return (
    <div className="ide">
      <Header
        language={tab.language as Language}
        onLanguageChange={handleLanguageChange}
        onRun={handleRun}
        isRunning={isRunning}
        onSave={handleSave}
        isSaving={isSaving}
        isDirty={isDirty(tab)}
      />
      <main className="editor-area">
        <SplitPane
          top={
            <>
              <TabBar
                tabs={tabs.map((t) => ({ id: t.id, name: t.name, dirty: isDirty(t) }))}
                activeId={tab.id}
                onSelect={handleSelectTab}
                onAdd={handleAddTab}
                onClose={handleCloseTab}
                onRename={handleRenameTab}
              />
              <div className="editor-wrapper">
                <CodeEditor
                  tab={tab}
                  onChange={(content) => updateActive({ content })}
                  onCursorChange={(line, column) => setCursor({ line, column })}
                  onRun={handleRun}
                  onSave={handleSave}
                />
              </div>
            </>
          }
          bottom={
            <BottomPanel
              lines={lines}
              onClearConsole={() => setLines([])}
              runs={runs}
              stats={stats}
              onClearMetrics={() => void handleClearMetrics()}
              isLoading={isLoading}
              loadError={loadError}
              onRetryMetrics={retryLoad}
              onViewRun={handleViewRun}
              onDeleteRun={handleDeleteRun}
              comparisons={results}
              isComparing={isComparing}
              onCompare={handleCompare}
              onClearComparisons={clearResults}
              isRunning={isRunning}
              scripts={scripts}
              scriptsLoading={scriptsLoading}
              scriptsError={scriptsError}
              activeScriptId={tab.savedId ?? null}
              onOpenScript={handleOpenScript}
              onDeleteScript={handleDeleteScript}
              onRefreshScripts={refreshScripts}
            />
          }
        />
      </main>
      <StatusBar
        language={tab.language}
        fileName={tab.name}
        line={cursor.line}
        column={cursor.column}
        lastRunMs={lastRunMs}
        totalRuns={stats.totalRuns}
        avgMs={stats.avgMs}
      />
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      {historyDetails && (
        <ExecutionDetailsDialog
          item={historyDetails.item}
          isLoading={historyDetails.isLoading}
          error={historyDetails.error}
          onClose={() => setHistoryDetails(null)}
        />
      )}
    </div>
  );
}