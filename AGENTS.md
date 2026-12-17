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

## Legal

- `terms.html` y `privacy.html` son páginas estáticas con el mismo head (tokens de Tailwind) que el marketplace.
- Operador en todos los documentos: Enmanuel Comercializadora, C.A., RIF J-29821056-7, Registro Mercantil Primero de la Circunscripción Judicial del Estado Zulia, Tomo 9-A, N° 49, 06/03/2002; domicilio fiscal Av. 10 con Calle 89B, Sector Veritas, Maracaibo, Estado Zulia; representante legal Eliecer José Depablos Miquilena (C.I. V-12.256.618); correos enmanuelcomercializadora@gmail.com (corporativo) y eliecerdepablos@gmail.com (soporte y asuntos legales).
- El aviso legal del pie se repite en `index.html`, `admin.html`, `terms.html` y `privacy.html`. Mantén el texto y el orden exactos: © 2026 ResuelveYa · operador · RIF · registro · Maracaibo · enlaces a Términos, Privacidad y correo corporativo.
- El formulario de publicación exige aceptar los Términos (`name="legal"`); `app.js` valida esa casilla y muestra el error en `#form-error`. El compositor de ofertas muestra la leyenda con enlaces.
- No hay registro con contraseña todavía: cuando se implemente, reutiliza el bloque de aceptación del modal de publicación.
- Si cambian los datos societarios, actualiza las cuatro páginas y la fecha de vigencia.

## Asistente: memoria y proveedor

- Servir con `python3 server.py` (no `python3 -m http.server`): además de los archivos estáticos expone `GET /api/health` y `POST /api/assistant`, que hace de proxy hacia Ollama.
- La clave de Ollama vive solo en el entorno del servidor. Nombres aceptados: `OLLAMA_API_KEY`, `MULTY_OLLAMA_API_KEY`, `MULTY_API_KEY`, `OLLAMA_CLOUD_API_KEY`, `OLLAMA_KEY`; si no hay variable se lee el archivo `OLLAMA_KEY_FILE` (por defecto `/tmp/ollama_key`, fuera del repo). Opcionales: `OLLAMA_BASE_URL` (por defecto `https://ollama.com`) y `OLLAMA_MODEL` (por defecto `gpt-oss:20b`).
- El proxy reenvía `tools`, así que el modelo puede ejecutar las mismas herramientas que OpenAI; `admin.js` corre el bucle de tool calls y devuelve los resultados. Los errores 401/402/429 se traducen a mensajes claros y `/api/health` expone `lastError` para mostrarlo en Ajustes.
- Nunca mover la clave al navegador: `admin.js` solo llama a `/api/assistant`. El proxy limita a 30 solicitudes por IP cada 10 minutos y recorta mensajes largos.
- Sin clave el proxy responde 503 y el copiloto cae al motor local de comandos; la UI lo indica en Ajustes.
- Memoria en `Store.getMemory()` (`memory.facts` y `memory.chat`, localStorage): los hechos se guardan con “recuerda que …”, se recuperan por coincidencia de palabras y se inyectan en el prompt del sistema; el historial se restaura al recargar. Se administra desde el botón 🧠 del panel y con “olvida …”.
- Proveedores en Ajustes: `auto`, `server` (Ollama), `openai` (clave propia en localStorage) y `local`. `resolveProvider()` decide y `setModeLabel()` muestra el estado con el número de recuerdos.

## Tabulador y métodos de pago

- Comisión por tramos (`DEFAULT_PRICING.tiers` en `store.js`): hasta $50 → 12%, hasta $150 → 15%, hasta $400 → 17%, resto → 20%. El tramo abierto (`upTo: null`) define la comisión máxima.
- Referencias de mercado usadas para fijar el tabulador: freelance 10–20% (Upwork 10%, Workana ~15%, Fiverr 20%); delivery venezolano 20–25%. El panel permite editar tramos, así que cualquier ajuste posterior se hace sin tocar código.
- `Store.feeBreakdown(monto, { method })` es la única fuente de cálculo: comisión según tramo, cargo al cliente (`clientFeePct`), IVA sobre comisiones, IGTF solo para Zelle/USDT/Binance, ganancia (`commission + clientFee`), payout del Resolver y total del cliente. La usan el marketplace, el admin y el asistente.
- Al publicar, `app.js` guarda `task.fee` con el desglose y la tasa del momento. Las tareas antiguas sin `fee` se calculan al vuelo con `feeOf(task)`.
- Contabilidad separa **devengado** (comisiones de publicaciones) de **cobrado** (pagos del libro). El IVA es pasivo, no ganancia.
- Métodos de pago (`Store.getPaymentMethods()`): Pago Móvil, transferencia, Zelle, USDT TRC20, Binance Pay y efectivo, con moneda, nota y activación. Solo los activos se muestran en el marketplace.
- Los datos de cuentas vienen vacíos a propósito: no inventar números de teléfono, cuentas ni wallets.

## Administración, precios y contabilidad

- Administrador de la app: `eliecerdepablos@gmail.com` (Eliecer José Depablos Miquilena). Se define en `DEFAULT_ADMIN` de `store.js` y se muestra en la cabecera del panel y en Ajustes del asistente.
- `Store.getPricing()` guarda comisión, IVA sobre la comisión, IGTF para divisas, presupuesto mínimo, redondeo y topes por categoría bajo la clave `resuelveya.state.v1`.
- `Store.getLedger()` guarda los pagos registrados con una foto de las tarifas y de la tasa BCV del momento; no recalcules pagos históricos con tarifas nuevas.
- El panel `#pricing` permite editar tarifas, ajustar todos los presupuestos por porcentaje y simular el desglose. El ajuste masivo respeta el mínimo y redondea según la configuración.
- El panel `#accounting` registra pagos, calcula comisión, IVA e IGTF, muestra KPIs y exporta CSV. El IVA se calcula sobre la comisión, no sobre el monto de la tarea.
- El asistente (`admin.js`) entiende: "comisión 12%", "sube los precios 10%", "registra un pago de $120 de la mudanza", "¿cuánto hemos facturado?", "exporta la contabilidad". Las herramientas equivalentes son `configurar_tarifas`, `ajustar_precios`, `registrar_pago`, `reporte_contable` y `exportar_contabilidad`.
- Los scripts locales llevan `?v=` para invalidar la caché del navegador; sube la versión al desplegar cambios de JS.

## Portal de pagos y bóveda de ganancias

- `payments.html` + `payments.js`: portal público donde cualquier usuario registra sus cuentas de cobro (Pago Móvil, transferencia, Zelle, USDT TRC20). Valida titular, documento (mínimo 6 dígitos), banco, teléfono de 11 dígitos y datos por método; guarda en `Store.getPayoutAccounts()` con `isDefault`.
- `payments.html?role=admin` marca las cuentas como "Administración" y avisa que aparecerán como destino de retiro.
- `Store.getPayoutAccounts()/addPayoutAccount()/setDefaultPayoutAccount()/removePayoutAccount()` viven en `store.js`; los bancos están en `BANKS` (códigos 0102–0175).
- Bóveda (`DEFAULT_VAULT = { pinHash, withdrawals }`): la ganancia (`adminEarningUsd = comisión + cargo al cliente`) de cada pago registrado queda retenida. El administrador no puede sacarla sin PIN.
- Saldo disponible = ingresos acumulados − retiros pendientes − retiros completados. Se recalcula desde el libro, no se guarda un saldo mutable.
- Retiro en dos pasos: "Solicitar retiro" crea `w-00N` en estado `pendiente`; "Confirmar" abre el modal de PIN, verifica el hash y marca `completado`. "Cancelar" elimina la solicitud pendiente.
- El PIN (4–6 dígitos) se guarda como SHA-256 con sal fija (`resuelveya:vault:`) vía `crypto.subtle`, con respaldo de hash simple si el navegador no expone SubtleCrypto. Cambiar PIN exige el PIN actual.
- Asistente: `saldo_boveda` y `solicitar_retiro` (monto + cuenta opcional). Si no hay PIN, el asistente abre el formulario en vez de retirar. El reporte contable incluye el disponible de la bóveda.
- Destino del retiro se muestra enmascarado (`••••••4567`) y siempre ligado a una cuenta registrada; nunca se piden claves ni tokens.
- Todo es `localStorage` (demo): no hay backend ni custodia real de dinero.

## App instalable (PWA)

- `manifest.webmanifest`: nombre, `start_url` `/index.html`, `display: standalone`, tema `#1E40AF`, íconos 192/512 + maskable, atajos a tareas, cobros y admin.
- `icons/` se genera por script (PNG RGBA dibujado a mano, sin dependencias); si cambias el logo, regenera los cuatro tamaños.
- `sw.js` cachea el shell (`resuelveya-v1`). Estrategia: navegación *network-first* con respaldo en caché, estáticos *stale-while-revalidate*, y **nunca** toca `/api/*`. Sube `CACHE` al cambiar el shell.
- `pwa.js` registra el service worker, captura `beforeinstallprompt` y muestra `#btn-install-app`; en iOS (o sin prompt) muestra `#install-hint` con las instrucciones de "Añadir a pantalla de inicio".
- `server.py` declara `.webmanifest` como `application/manifest+json` y lo marca `no-store`; sin ese MIME el navegador rechaza el manifest.
- Publicar: con esto la app se instala desde el navegador sin Play Console, sin cuota y sin los 12 testers.

## Materiales para Google Play

- `store/feature-graphic.png` (1024×500) y `store/phone-1..3.png` (1236×2745) son los assets de la ficha. Se regeneran con Pillow y Chromium headless:
  `chromium --headless=new --window-size=412,915 --force-device-scale-factor=3 --virtual-time-budget=9000 --screenshot=store/phone-1.png http://127.0.0.1:12000/index.html`
- El botón "Instalar app" es solo ícono por debajo de `sm`; con texto completo se desbordaba el header a 412 px.
- Ícono de tienda: `icons/icon-512.png` (512×512 PNG de 32 bits).
