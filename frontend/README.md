# PolyglotMesh IDE (Frontend)

A browser-based IDE built with React, TypeScript and Monaco Editor. A developer can write Java, Python and JavaScript in tabs, run the code through the backend execution API, inspect persisted performance metrics, compare engine execution with request latency, and save scripts for later.

## Features

**Editor**
- Monaco Editor (the editor used in VS Code) with syntax highlighting for Java, Python and JavaScript
- Multiple tabs: add, rename (double-click) and close, each with its own code and language
- Language selector with starter code
- Run button and `Ctrl+Enter`, Save button and `Ctrl+S`
- Resizable split pane: editor on top, panel below
- Status bar with line, column, language, last run time, total runs and average time

**Console tab**
- Timestamped output with separate colors for output, info, warning and error lines
- Timeout (infinite loop) and memory-limit warnings
- Copy and Clear

**Metrics tab**
- Cards: last run, average, fastest, slowest, total runs, success rate
- Execution trend chart of recent runs
- Per-language breakdown and recent runs table
- View full execution details or delete individual history records
- Live indicator while code is running
- Export to CSV and Reset

**Compare tab**
- Runs the active tab's code once and compares backend engine time with measured end-to-end API response time
- Bar chart, request-overhead factor, averages and session history table

**Scripts tab**
- Save, update, open and delete scripts
- Opening a script that is already open switches to its tab

**Workflow**
- Unsaved-changes dot on tabs and on the Save button
- Draft autosave: tabs and code come back after a page refresh
- Toast messages for save, open and delete
- Confirm dialogs before closing an unsaved tab and before deleting a script
- Connection, server and timeout error handling with a Retry option for scripts

## Tech Stack

React, TypeScript, Vite, `@monaco-editor/react`, plain CSS

## Getting Started

```bash
cd frontend
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080` | Base URL of the Spring Boot backend |
| `VITE_USE_MOCK` | `false` | `true` uses the built-in mock for execution and for script storage |

Restart `npm run dev` after changing `.env`.

## API Contract

### Execute code

`POST {VITE_API_URL}/api/execute`

```json
{ "language": "python", "code": "print('hi')" }
```

Response:

```json
{ "status": "SUCCESS", "output": "hi\n", "error": null, "executionTimeMs": 12 }
```

`status` is one of `SUCCESS`, `ERROR`, `TIMEOUT`, `MEMORY_EXCEEDED`. If field names differ, only `normalizeResponse` in `src/services/api.ts` needs to change.

### Saved scripts

| Method | Endpoint | Body | Returns |
|---|---|---|---|
| GET | `/api/scripts` | none | list of scripts |
| POST | `/api/scripts` | `{ name, language, code }` | created script (201) |
| PUT | `/api/scripts/{id}` | `{ name, language, code }` | updated script |
| DELETE | `/api/scripts/{id}` | none | 200 or 204 |

A script looks like `{ id, name, language, code, updatedAt }`. If field names differ, only `normalize` in `src/services/scripts.ts` needs to change.

The backend allows CORS for `http://localhost:5173` and `http://127.0.0.1:5173`, including `PUT` for script updates.

## Mock Mode

With `VITE_USE_MOCK=true` the app works without a backend.

Execution mock:

| Code contains | Result |
|---|---|
| anything normal | success output |
| `while True` / `while(true)` | TIMEOUT |
| `raise` or `throw` | ERROR with a stack trace |
| `MEMORY_TEST` | MEMORY_EXCEEDED |

Saved scripts are kept in the browser's localStorage in mock mode.

## Important Notes

- Compare values are real only when `VITE_USE_MOCK=false`; mock mode returns simulated execution values.
- Draft autosave and mock scripts use browser localStorage. Clearing site data removes them.

## Project Structure

```
src/
  components/   UI: Header, TabBar, CodeEditor, SplitPane, BottomPanel, Console,
                MetricsPanel, ComparisonPanel, ScriptsPanel, StatusBar,
                ToastContainer, ConfirmDialog and small helpers
  hooks/        useMetrics, useComparison, useScripts, useToasts
  services/     api.ts (execute), comparison.ts, scripts.ts
  utils/        metrics.ts, exportCsv.ts
  constants/    language config and starter code
  types/        shared TypeScript types
```

## Status

The frontend is complete and