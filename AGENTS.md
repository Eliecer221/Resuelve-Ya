# ResuelveYa

Static marketplace explorer for tasks in Venezuela. No build step: plain HTML + Tailwind CDN + vanilla JS.

## Run

```bash
python3 -m http.server 12000
```

Open http://localhost:12000 (exposed as the port 12000 work host).

## Files

- `index.html` — marketplace shell, Tailwind theme config (design tokens), post-task modal.
- `app.js` — filtering/sorting, card feed, detail panel, offer composer, category shortcuts.
- `admin.html` / `admin.js` — admin console: KPIs, rate control, task CRUD, AI copilot.
- `data.js` — `window.CATEGORY_STYLES` and `window.SEED_TASKS` shared by both pages.
- `store.js` — `window.Store`, the localStorage layer (`resuelveya.state.v1`) that keeps both pages in sync.

## Conventions

- All copy is Spanish (Venezuela), sentence case. Use "tarea", "resolver", "oferta", "presupuesto".
- Amounts render in USD with the Roboto Mono font; every USD amount also shows its bolívar reference.
- Bolívar values use the official BCV rate: `loadBcvRate()` fetches `ve.dolarapi.com/v1/dolares/oficial` on load and every 6 hours, falling back to the bundled rate in `state.rate` when the API is unreachable. Format with `formatBs()` (es-VE thousands) and `formatRate()` (2 decimals).
- Colors/spacing come from the token scale in `index.html` (`light-*`, `gutter-*`, `rounded-DEFAULT` = 10px); avoid raw hex values except for the selected-card state.
- Interactions are wired through `render()` in `app.js`; state lives in the single `state` object.
- Persist every mutation through `Store.saveTasks()` / `Store.saveRate()`; both pages listen to `resuelveya:change` and the `storage` event, so edits appear in the other tab without reloading.

## Admin console

- Route: `admin.html` (linked from the marketplace header as "Panel admin").
- Rate card: manual saves are marked `source: 'manual'` and the marketplace stops auto-overwriting them; "Actualizar desde BCV" restores `source: 'bcv'` and resumes the daily feed.
- Task ids come from `Store.nextTaskId()` (`t-101`, `t-102`, …) so the copilot and the tables can reference them.
- "Restablecer demo" clears storage and falls back to `SEED_TASKS`.

## AI copilot

- Works with no setup: `localBrain()` parses Spanish commands (create, delete, budget edit, urgency, rate, stats, listing) and runs the same tools the model would call.
- Optional LLM: set an OpenAI key in the copilot settings modal. The key is stored only in `localStorage` and used for `chat/completions` with function calling (`TOOLS` in `admin.js`).
- Both paths execute through `runTool()`, so every action is validated and persisted the same way.
