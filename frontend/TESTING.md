# Test Checklist

Run with `VITE_USE_MOCK=true` unless a step says "real backend".

## Editor and layout
- [ ] Editor loads with Python starter code
- [ ] Highlighting changes for Java, Python and JavaScript
- [ ] Status bar Ln/Col updates while typing
- [ ] Dragging the divider resizes the bottom panel
- [ ] Layout works in a small window (header stacks)

## Tabs
- [ ] + adds a tab, switching tabs keeps each tab's code
- [ ] Double-click renames, Enter saves, Esc cancels
- [ ] x closes a tab, the last tab cannot be closed
- [ ] Changing language affects only the active tab

## Run and console
- [ ] Run shows output and "Finished in X ms"
- [ ] Ctrl+Enter runs the code from inside the editor
- [ ] Run button is disabled while running
- [ ] Empty editor shows a warning
- [ ] `while True:` shows a timeout warning
- [ ] `raise Exception("x")` shows an error stack
- [ ] `MEMORY_TEST` shows a memory-limit warning
- [ ] Copy and Clear work

## Metrics
- [ ] Cards fill after a few runs, success rate drops after an error run
- [ ] Trend chart shows one bar per run with a tooltip
- [ ] By-language table splits Python and Java runs
- [ ] Green live dot shows on the tab while running
- [ ] Export CSV downloads a file that opens correctly
- [ ] Reset metrics clears everything
- [ ] View loads persisted code, output, and error for a selected run
- [ ] Deleting an individual run requires confirmation and refreshes metrics
- [ ] Status bar shows Runs and Avg

## Compare
- [ ] Measure execution shows engine time versus actual API response time
- [ ] Averages and history table update after each comparison
- [ ] Empty editor shows a warning, Reset clears results

## Scripts and workflow
- [ ] Ctrl+S saves, a second save with changes says "Updated" (no duplicate entry)
- [ ] Save with no changes says "Already saved"
- [ ] Scripts survive a page refresh
- [ ] Open loads code in a new tab, opening it again switches to the same tab
- [ ] Unsaved dot appears on typing and disappears after save
- [ ] Closing an unsaved tab asks for confirmation (Cancel and Esc work)
- [ ] Delete asks for confirmation, the open tab keeps its code
- [ ] Draft restore: refresh brings back tabs and code with a toast

## Error handling
- [ ] VITE_USE_MOCK=false with backend off: "Connection error" on Run, UI does not hang
- [ ] Scripts tab shows an error with a Retry button

## Build
- [ ] `npm run build` passes
- [ ] `npm run lint` passes
- [ ] `.env` is not tracked by git

## Real backend (when available)
- [ ] Python, Java and JavaScript each return real output
- [ ] Infinite loop returns TIMEOUT
- [ ] Scripts save, load and delete through /api/scripts
- [ ] Script update uses PUT and remains stored after a backend restart
- [ ] Run details load by history ID and individual run deletion refreshes metrics
- [ ] No CORS error in the browser console

## Result
Tested on: ____   Passed: ____   Failed / notes: ____