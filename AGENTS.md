# ResuelveYa

Static marketplace explorer for tasks in Venezuela. No build step: plain HTML + Tailwind CDN + vanilla JS.

## Run

```bash
python3 -m http.server 12000
```

Open http://localhost:12000 (exposed as the port 12000 work host).

## Files

- `index.html` — page shell, Tailwind theme config (design tokens), post-task modal.
- `app.js` — task data, filtering/sorting, card feed, detail panel, offer composer, category shortcuts.

## Conventions

- All copy is Spanish (Venezuela), sentence case. Use "tarea", "resolver", "oferta", "presupuesto".
- Amounts render in USD with the Roboto Mono font; every USD amount also shows its bolívar reference.
- Bolívar values use the official BCV rate: `loadBcvRate()` fetches `ve.dolarapi.com/v1/dolares/oficial` on load and every 6 hours, falling back to the bundled rate in `state.rate` when the API is unreachable. Format with `formatBs()` (es-VE thousands) and `formatRate()` (2 decimals).
- Colors/spacing come from the token scale in `index.html` (`light-*`, `gutter-*`, `rounded-DEFAULT` = 10px); avoid raw hex values except for the selected-card state.
- Interactions are wired through `render()` in `app.js`; state lives in the single `state` object.
