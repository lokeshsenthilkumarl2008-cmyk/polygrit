import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

interface EditorTab {
  id: string;
  name: string;
}

interface Props {
  tabs: EditorTab[];
  activeId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onClose: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

export default function TabBar({
  tabs,
  activeId,
  onSelect,
  onAdd,
  onClose,
  onRename,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const discardOnBlur = useRef(false);

  const startEdit = (tab: EditorTab) => {
    discardOnBlur.current = false;
    setEditingId(tab.id);
    setDraft(tab.name);
  };

  const cancelEdit = () => {
    discardOnBlur.current = true;
    setEditingId(null);
    setDraft("");
  };

  const commitEdit = () => {
    const name = draft.trim();
    const currentTab = tabs.find((tab) => tab.id === editingId);

    if (currentTab && name && name !== currentTab.name) {
      onRename(currentTab.id, name);
    }

    cancelEdit();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowLeft":
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case "ArrowRight":
        nextIndex = (index + 1) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    onSelect(nextTab.id);
    tabRefs.current.get(nextTab.id)?.focus();
  };

  const handleEditKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitEdit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  };

  const handleClose = (tabId: string) => {
    if (editingId === tabId) cancelEdit();
    onClose(tabId);
  };

  return (
    <div className="tab-bar" role="tablist" aria-label="Open files">
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId;
        const isEditing = tab.id === editingId;

        return (
          <div
            className={`tab-item${isActive ? " active" : ""}`}
            key={tab.id}
            role="presentation"
          >
            {isEditing ? (
              <input
                className="tab-input"
                aria-label={`Rename ${tab.name}`}
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => {
                  if (discardOnBlur.current) {
                    discardOnBlur.current = false;
                    return;
                  }
                  commitEdit();
                }}
                onKeyDown={handleEditKeyDown}
              />
            ) : (
              <button
                ref={(element) => {
                  if (element) tabRefs.current.set(tab.id, element);
                  else tabRefs.current.delete(tab.id);
                }}
                id={`editor-tab-${tab.id}`}
                className={`tab${isActive ? " active" : ""}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${tab.name}, double-click to rename`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelect(tab.id)}
                onDoubleClick={() => startEdit(tab)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.name}
              </button>
            )}
            {tabs.length > 1 && (
              <button
                className="tab-close"
                type="button"
                aria-label={`Close ${tab.name}`}
                title="Close tab"
                onClick={() => handleClose(tab.id)}
              >
                &times;
              </button>
            )}
          </div>
        );
      })}
      <button
        className="tab-add"
        type="button"
        onClick={onAdd}
        title="New tab"
        aria-label="Create new tab"
      >
        +
      </button>
    </div>
  );
}
