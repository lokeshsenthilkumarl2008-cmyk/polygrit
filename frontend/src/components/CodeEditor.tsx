import { useEffect, useRef } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";

interface EditorTab {
  id: string;
  language: string;
  content: string;
}

interface Props {
  tab: EditorTab;
  onChange: (value: string) => void;
  onCursorChange: (line: number, column: number) => void;
  onRun: () => void;
    onSave: () => void;
}

export default function CodeEditor({ tab, onChange, onCursorChange, onRun,onSave }: Props) {
  // Ref rakhne se Monaco hamesha latest onRun call karta hai
  const runRef = useRef(onRun);
  useEffect(() => {
    runRef.current = onRun;
  }, [onRun]);

    const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  }, [onSave]);

  const handleMount: OnMount = (editor, monaco) => {
    editor.onDidChangeCursorPosition((e) => {
      onCursorChange(e.position.lineNumber, e.position.column);
    });
    // Ctrl+Enter (Mac par Cmd+Enter) se code run karo
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
        // Ctrl+S (Mac par Cmd+S) se script save karo
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current());
  };

  return (
    <Editor
      height="100%"
      theme="vs-dark"
      path={tab.id}
      language={tab.language}
      value={tab.content}
      onChange={(v) => onChange(v ?? "")}
      onMount={handleMount}
      options={{
        fontSize: 14,
        minimap: { enabled: false },
        automaticLayout: true,
        scrollBeyondLastLine: false,
        tabSize: 4,
        wordWrap: "on",
      }}
    />
  );
}