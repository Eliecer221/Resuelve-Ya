const CATEGORIES = Object.keys(window.CATEGORY_STYLES);
const CITIES = ['Caracas', 'Valencia', 'Maracaibo', 'Remoto'];
const STORAGE_KEY = 'resuelveya.state.v1';

const storedMemory = window.Store.getMemory();

const state = {
  tasks: window.Store.getTasks(),
  rate: window.Store.getRate(),
  pricing: window.Store.getPricing(),
  paymentMethods: window.Store.getPaymentMethods(),
  ledger: window.Store.getLedger(),
  admin: window.Store.getAdmin(),
  search: '',
  chat: storedMemory.chat.slice(),
  memory: storedMemory,
  server: { configured: false, model: '', baseUrl: '' },
  busy: false,
};

const els = {
  kpis: document.getElementById('kpis'),
  taskList: document.getElementById('admin-task-list'),
  tasksCount: document.getElementById('tasks-count'),
  search: document.getElementById('admin-search'),
  rateValue: document.getElementById('rate-value'),
  rateDate: document.getElementById('rate-date'),
  rateForm: document.getElementById('rate-form'),
  rateInput: document.getElementById('rate-input'),
  rateRefresh: document.getElementById('rate-refresh'),
  headerRate: document.getElementById('header-rate-text'),
  taskModal: document.getElementById('task-modal'),
  taskForm: document.getElementById('task-form'),
  taskModalTitle: document.getElementById('task-modal-title'),
  taskFormError: document.getElementById('task-form-error'),
  taskBsHint: document.getElementById('task-bs-hint'),
  aiModal: document.getElementById('ai-modal'),
  aiForm: document.getElementById('ai-form'),
  aiMode: document.getElementById('ai-mode'),
  aiServerStatus: document.getElementById('ai-server-status'),
  memoryBtn: document.getElementById('memory-btn'),
  memoryCount: document.getElementById('memory-count'),
  memoryModal: document.getElementById('memory-modal'),
  memoryList: document.getElementById('memory-list'),
  memorySummary: document.getElementById('memory-summary'),
  vaultForm: document.getElementById('vault-form'),
  vaultKpis: document.getElementById('vault-kpis'),
  vaultAmount: document.getElementById('vault-amount'),
  vaultDestination: document.getElementById('vault-destination'),
  vaultHint: document.getElementById('vault-hint'),
  vaultMovements: document.getElementById('vault-movements'),
  vaultPinBtn: document.getElementById('vault-pin-btn'),
  vaultPinLabel: document.getElementById('vault-pin-label'),
  pinModal: document.getElementById('pin-modal'),
  pinTitle: document.getElementById('pin-title'),
  pinDesc: document.getElementById('pin-desc'),
  pinCurrent: document.getElementById('pin-current'),
  pinCurrentWrap: document.getElementById('pin-current-wrap'),
  pinInput: document.getElementById('pin-input'),
  pinInput2: document.getElementById('pin-input-2'),
  pinNewWrap: document.getElementById('pin-new-wrap'),
  pinRepeatWrap: document.getElementById('pin-repeat-wrap'),
  pinNewLabel: document.getElementById('pin-new-label'),
  pinError: document.getElementById('pin-error'),
  pinSave: document.getElementById('pin-save'),
  pinCancel: document.getElementById('pin-cancel'),
  pinClose: document.getElementById('pin-close'),
  chatLog: document.getElementById('chat-log'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  chatSend: document.getElementById('chat-send'),
  suggestions: document.getElementById('chat-suggestions'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
  adminEmail: document.getElementById('admin-email'),
  pricingForm: document.getElementById('pricing-form'),
  pricingCommission: document.getElementById('pricing-commission'),
  pricingIva: document.getElementById('pricing-iva'),
  pricingClientFee: document.getElementById('pricing-client-fee'),
  pricingIgtf: document.getElementById('pricing-igtf'),
  pricingMin: document.getElementById('pricing-min'),
  pricingRounding: document.getElementById('pricing-rounding'),
  categoryPrices: document.getElementById('category-prices'),
  commissionTiers: document.getElementById('commission-tiers'),
  addTier: document.getElementById('add-tier'),
  methodsList: document.getElementById('methods-list'),
  addMethod: document.getElementById('add-method'),
  adjustPct: document.getElementById('adjust-pct'),
  adjustScope: document.getElementById('adjust-scope'),
  adjustBtn: document.getElementById('apply-adjust'),
  adjustHint: document.getElementById('adjust-hint'),
  simUsd: document.getElementById('sim-usd'),
  simOutput: document.getElementById('sim-output'),
  accountingKpis: document.getElementById('accounting-kpis'),
  paymentForm: document.getElementById('payment-form'),
  paymentTask: document.getElementById('payment-task'),
  paymentAmount: document.getElementById('payment-amount'),
  paymentMethod: document.getElementById('payment-method'),
  paymentDate: document.getElementById('payment-date'),
  ledgerList: document.getElementById('ledger-list'),
  exportLedger: document.getElementById('export-ledger'),
};

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

const normalize = (value) =>
  String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const bsNumber = (usd) =>
  new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 }).format(Math.round(usd * state.rate.value));

const bs = (usd) => `Bs. ${bsNumber(usd)}`;

const rateText = () =>
  new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(state.rate.value);

const rateDateText = () => {
  const [year, month, day] = String(state.rate.date).slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
};

const formatTime = (minutes) => {
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  if (minutes < 1440) return `hace ${Math.floor(minutes / 60)} h`;
  return `hace ${Math.floor(minutes / 1440)} d`;
};

const showToast = (message) => {
  els.toastMessage.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { els.toast.hidden = true; }, 3200);
};

const persist = () => window.Store.saveTasks(state.tasks);

const syncState = () => {
  state.tasks = window.Store.getTasks();
  state.rate = window.Store.getRate();
  state.pricing = window.Store.getPricing();
  state.paymentMethods = window.Store.getPaymentMethods();
  state.ledger = window.Store.getLedger();
  render();
};

/* ---------- Rendering ---------- */

const kpiTemplate = (label, value, note) => `
  <div class="rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col gap-gutter-xs">
    <span class="font-label text-label-md text-light-on-surface-variant">${label}</span>
    <span class="font-mono text-mono-lg text-light-on-surface leading-tight">${value}</span>
    <span class="font-label text-label-sm text-light-on-surface-variant">${note}</span>
  </div>`;

const renderKpis = () => {
  const totalOffers = state.tasks.reduce((sum, task) => sum + task.offers, 0);
  const budget = state.tasks.reduce((sum, task) => sum + task.budgetMax, 0);
  const cities = new Set(state.tasks.map((task) => task.city)).size;

  els.kpis.innerHTML = [
    kpiTemplate('Tareas publicadas', state.tasks.length, `en ${cities} ${cities === 1 ? 'ciudad' : 'ciudades'}`),
    kpiTemplate('Ofertas recibidas', totalOffers, 'acumuladas en el marketplace'),
    kpiTemplate('Presupuesto publicado', `$${new Intl.NumberFormat('es-VE').format(budget)}`, 'techo de los presupuestos en USD'),
    kpiTemplate('Equivalente en bolívares', bs(budget), `a Bs. ${rateText()} por USD`),
  ].join('');
};

const rowTemplate = (task) => {
  const style = window.CATEGORY_STYLES[task.category] || window.CATEGORY_STYLES['Hogar y reparaciones'];
  return `
    <div class="flex flex-wrap items-start gap-gutter-md p-gutter-md border-b border-light-outline-variant/60 last:border-b-0">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-gutter-xs mb-gutter-xs">
          <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-[2px] rounded-full font-label text-label-sm ${style.badge}">
            <span class="material-symbols-outlined text-[13px]" aria-hidden="true">${style.icon}</span>
            ${esc(task.category)}
          </span>
          ${task.urgent ? '<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-[2px] rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"><span class="material-symbols-outlined text-[12px]" aria-hidden="true">bolt</span>Para hoy</span>' : ''}
          <span class="font-mono text-label-sm text-light-on-surface-variant">${esc(task.id)}</span>
        </div>
        <h3 class="font-title text-title-md text-light-on-surface truncate">${esc(task.title)}</h3>
        <p class="font-body text-body-md text-light-on-surface-variant">${esc(task.city)} · ${task.offers} ${task.offers === 1 ? 'oferta' : 'ofertas'} · ${formatTime(task.postedMinutes)}</p>
      </div>
      <div class="text-right shrink-0">
        <div class="font-mono text-mono-md text-light-on-surface whitespace-nowrap">$${task.budgetMin}–${task.budgetMax} <span class="font-label text-label-sm text-light-on-surface-variant">USD</span></div>
        <div class="font-mono text-[11px] text-light-on-surface-variant whitespace-nowrap">Bs. ${bsNumber(task.budgetMin)}–${bsNumber(task.budgetMax)}</div>
        <div class="font-mono text-[11px] text-light-tertiary whitespace-nowrap" title="Comisión + cargo al cliente">Ganancia ${money(feeOf(task).adminEarning)} · ${feeOf(task).commissionPct}%</div>
      </div>
      <div class="flex items-center gap-gutter-xs shrink-0">
        <button type="button" data-action="edit" data-id="${task.id}" aria-label="Editar ${esc(task.title)}" class="w-9 h-9 rounded-DEFAULT flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
        </button>
        <button type="button" data-action="urgent" data-id="${task.id}" aria-pressed="${Boolean(task.urgent)}" aria-label="Alternar urgencia de ${esc(task.title)}" class="w-9 h-9 rounded-DEFAULT flex items-center justify-center ${task.urgent ? 'bg-light-secondary-container text-light-on-secondary-container' : 'text-light-on-surface-variant hover:bg-light-surface-container'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">bolt</span>
        </button>
        <button type="button" data-action="delete" data-id="${task.id}" aria-label="Eliminar ${esc(task.title)}" class="w-9 h-9 rounded-DEFAULT flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
        </button>
      </div>
    </div>`;
};

const renderTasks = () => {
  const query = normalize(state.search.trim());
  const tasks = state.tasks.filter((task) =>
    !query || normalize(`${task.title} ${task.category} ${task.city} ${task.id}`).includes(query));

  els.tasksCount.textContent = `${tasks.length} de ${state.tasks.length} tareas`;
  els.taskList.innerHTML = tasks.length
    ? tasks.map(rowTemplate).join('')
    : '<p class="p-gutter-lg font-body text-body-md text-light-on-surface-variant">No hay tareas que coincidan con la búsqueda.</p>';
};

const renderRate = () => {
  els.rateValue.textContent = `Bs. ${rateText()}`;
  els.rateDate.textContent = state.rate.source === 'manual'
    ? `Ajuste manual · ${rateDateText()}`
    : `Actualizada el ${rateDateText()}`;
  els.rateInput.placeholder = rateText();
  els.headerRate.textContent = `BCV: Bs. ${rateText()}`;
};


/* ---------- Pricing ---------- */

const money = (value) =>
  `$${new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;

const feeOf = (task) => task.fee || window.Store.feeBreakdown(task.budgetMax);

const priceStep = () => ({ none: 0, '0.5': 0.5, '1': 1, '5': 5 }[state.pricing.rounding] || 0);

const roundPrice = (value) => {
  const step = priceStep();
  const numeric = Number(value) || 0;
  if (!step) return Math.round(numeric);
  return Math.round(numeric / step) * step;
};

const priceBreakdown = (amountUsd, method = 'Pago Móvil') => {
  const fee = window.Store.feeBreakdown(amountUsd, { method });
  return {
    amount: fee.base,
    commissionPct: fee.commissionPct,
    clientFeePct: fee.clientFeePct,
    commission: fee.commission,
    clientFee: fee.clientFee,
    iva: fee.iva,
    igtf: fee.igtf,
    total: fee.clientTotal,
    net: fee.resolverPayout,
    adminEarning: fee.adminEarning,
  };
};

const renderSimulator = () => {
  const breakdown = priceBreakdown(els.simUsd.value);
  const rows = [
    ['Precio de la tarea', money(breakdown.amount)],
    ['Equivalente BCV', bs(breakdown.amount)],
    [`Comisión ResuelveYa (${breakdown.commissionPct}%)`, money(breakdown.commission)],
    [`Cargo al cliente (${breakdown.clientFeePct}%)`, money(breakdown.clientFee)],
    [`IVA (${state.pricing.ivaPct}% sobre comisiones)`, money(breakdown.iva)],
    ['Total al cliente', `${money(breakdown.total)} · ${bs(breakdown.total)}`],
    ['Ganancia de ResuelveYa', money(breakdown.adminEarning)],
    ['Neto para el Resolver', money(breakdown.net)],
  ];
  els.simOutput.innerHTML = rows.map(([label, value]) => `
    <div class="flex items-center justify-between gap-gutter-sm">
      <dt class="font-label text-label-sm text-light-on-surface-variant">${esc(label)}</dt>
      <dd class="font-mono text-[13px] text-light-on-surface text-right">${value}</dd>
    </div>`).join('');
};

const tierRowHtml = (tier) => `
  <div class="flex flex-wrap items-center gap-gutter-xs" data-tier-row>
    <span class="font-label text-label-sm text-light-on-surface-variant">Hasta</span>
    <input data-tier-upto type="number" min="1" step="1" value="${tier.upTo ?? ''}" placeholder="sin límite" aria-label="Tope del tramo en USD" class="w-24 rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-mono text-[12px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none">
    <span class="font-label text-label-sm text-light-on-surface-variant">USD →</span>
    <input data-tier-pct type="number" min="0" max="60" step="0.5" value="${tier.pct}" aria-label="Comisión del tramo en porcentaje" class="w-20 rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-mono text-[12px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none">
    <span class="font-label text-label-sm text-light-on-surface-variant">%</span>
    <button type="button" data-remove-tier aria-label="Eliminar tramo" class="w-7 h-7 rounded-DEFAULT inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container">
      <span class="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
    </button>
  </div>`;

const methodRowHtml = (method) => `
  <div class="rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs" data-method-row data-id="${esc(method.id)}">
    <div class="flex flex-wrap items-center gap-gutter-sm">
      <input data-method-name value="${esc(method.name)}" aria-label="Nombre del método" class="flex-1 min-w-[160px] rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-label text-label-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none">
      <select data-method-currency aria-label="Moneda" class="rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-label text-label-sm focus:border-light-primary focus:outline-none">
        ${['Bs', 'USD', 'USD/Bs'].map((currency) => `<option ${method.currency === currency ? 'selected' : ''}>${currency}</option>`).join('')}
      </select>
      <label class="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant">
        <input type="checkbox" data-method-enabled ${method.enabled ? 'checked' : ''} class="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary">
        Activo
      </label>
      <button type="button" data-remove-method aria-label="Eliminar ${esc(method.name)}" class="w-8 h-8 rounded-DEFAULT inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
      </button>
    </div>
    <input data-method-note value="${esc(method.note)}" placeholder="Banco, teléfono, cédula/RIF o correo de la cuenta" aria-label="Datos de la cuenta" class="w-full rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none">
  </div>`;

const renderPricing = () => {
  const pricing = state.pricing;
  els.pricingCommission.value = pricing.commissionPct;
  els.pricingIva.value = pricing.ivaPct;
  els.pricingClientFee.value = pricing.clientFeePct;
  els.pricingIgtf.value = pricing.igtfPct;
  els.pricingMin.value = pricing.minBudget;
  els.pricingRounding.value = pricing.rounding;
  els.adjustHint.textContent = `Aumenta o reduce los presupuestos publicados. Mínimo por tarea: ${money(pricing.minBudget)}.`;

  const inputClass = 'w-full rounded-sm border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 font-mono text-[12px] focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none';
  els.categoryPrices.innerHTML = CATEGORIES.map((category) => {
    const limits = pricing.categories[category] || { min: 0, max: 0 };
    return `
      <div class="grid grid-cols-[1fr_64px_64px] items-center gap-gutter-xs">
        <span class="font-label text-label-sm text-light-on-surface truncate">${esc(category)}</span>
        <input data-price-min="${esc(category)}" type="number" min="0" step="1" value="${limits.min}" aria-label="Mínimo de ${esc(category)}" class="${inputClass}">
        <input data-price-max="${esc(category)}" type="number" min="0" step="1" value="${limits.max}" aria-label="Máximo de ${esc(category)}" class="${inputClass}">
      </div>`;
  }).join('');

  els.commissionTiers.innerHTML = (pricing.tiers || []).map(tierRowHtml).join('');
  renderSimulator();
};

const renderMethods = () => {
  els.methodsList.innerHTML = state.paymentMethods.length
    ? state.paymentMethods.map(methodRowHtml).join('')
    : '<p class="font-body text-body-md text-light-on-surface-variant">No hay métodos configurados.</p>';
};

const readMethodsFromDom = () => [...els.methodsList.querySelectorAll('[data-method-row]')].map((row) => ({
  id: row.dataset.id,
  name: row.querySelector('[data-method-name]').value.trim() || 'Método',
  currency: row.querySelector('[data-method-currency]').value,
  enabled: row.querySelector('[data-method-enabled]').checked,
  note: row.querySelector('[data-method-note]').value.trim(),
}));

const saveMethodsFromDom = () => {
  state.paymentMethods = readMethodsFromDom();
  window.Store.savePaymentMethods(state.paymentMethods);
};

const readTiersFromDom = () =>
  [...els.commissionTiers.querySelectorAll('[data-tier-row]')]
    .map((row) => ({
      upTo: row.querySelector('[data-tier-upto]').value === '' ? null : Number(row.querySelector('[data-tier-upto]').value),
      pct: Number(row.querySelector('[data-tier-pct]').value) || 0,
    }))
    .sort((a, b) => (a.upTo === null ? Infinity : a.upTo) - (b.upTo === null ? Infinity : b.upTo));

const savePricingFromForm = (event) => {
  event.preventDefault();
  const next = {
    ...state.pricing,
    commissionPct: Math.min(60, Math.max(0, Number(els.pricingCommission.value) || 0)),
    ivaPct: Math.min(30, Math.max(0, Number(els.pricingIva.value) || 0)),
    igtfPct: Math.min(10, Math.max(0, Number(els.pricingIgtf.value) || 0)),
    clientFeePct: Math.min(20, Math.max(0, Number(els.pricingClientFee.value) || 0)),
    minBudget: Math.max(1, Math.round(Number(els.pricingMin.value) || 1)),
    rounding: els.pricingRounding.value,
    tiers: readTiersFromDom(),
  };
  if (!next.tiers.length) next.tiers = [{ upTo: null, pct: next.commissionPct }];
  next.commissionPct = next.tiers[next.tiers.length - 1].pct;
  state.pricing = next;
  window.Store.savePricing(next);
  renderPricing();
  renderAccounting();
  showToast('Tarifas guardadas');
};

const applyAdjustment = (pct, scope = 'all') => {
  const factor = 1 + Number(pct) / 100;
  if (!Number.isFinite(factor) || factor <= 0) return { touched: 0, invalid: true };
  let touched = 0;
  state.tasks.forEach((task) => {
    if (scope !== 'all' && task.category !== scope) return;
    const min = Math.max(state.pricing.minBudget, roundPrice(task.budgetMin * factor));
    const max = Math.max(min, roundPrice(task.budgetMax * factor));
    task.budgetMin = min;
    task.budgetMax = max;
    touched += 1;
  });
  persist();
  render();
  return { touched, invalid: false };
};

/* ---------- Accounting ---------- */

const ledgerTotals = () =>
  state.ledger.reduce((acc, entry) => {
    acc.amount += Number(entry.amountUsd) || 0;
    acc.commission += Number(entry.commissionUsd) || 0;
    acc.earning += Number(entry.adminEarningUsd) || 0;
    acc.iva += Number(entry.ivaUsd) || 0;
    acc.igtf += Number(entry.igtfUsd) || 0;
    acc.count += 1;
    return acc;
  }, { amount: 0, commission: 0, earning: 0, iva: 0, igtf: 0, count: 0 });

const renderPaymentTasks = () => {
  const current = els.paymentTask.value;
  els.paymentTask.innerHTML = state.tasks
    .map((task) => `<option value="${task.id}">${esc(task.id)} · ${esc(task.title)}</option>`)
    .join('');
  if (state.tasks.some((task) => task.id === current)) els.paymentTask.value = current;
};

const addPayment = ({ taskId, amountUsd, method = 'Pago Móvil', date, concept }) => {
  const amount = Number(amountUsd);
  if (!(amount > 0)) return null;
  const task = findTask(taskId);
  const breakdown = priceBreakdown(amount, method);
  const entry = {
    id: window.Store.nextPaymentId(state.ledger),
    date: date || new Date().toISOString().slice(0, 10),
    taskId: task ? task.id : '',
    concept: concept || (task ? task.title : 'Pago manual'),
    method,
    amountUsd: breakdown.amount,
    commissionUsd: breakdown.commission,
    clientFeeUsd: breakdown.clientFee,
    ivaUsd: breakdown.iva,
    igtfUsd: breakdown.igtf,
    totalUsd: breakdown.total,
    adminEarningUsd: breakdown.adminEarning,
    rate: state.rate.value,
    commissionPct: breakdown.commissionPct,
    clientFeePct: breakdown.clientFeePct,
    ivaPct: state.pricing.ivaPct,
    igtfPct: state.pricing.igtfPct,
  };
  state.ledger.unshift(entry);
  window.Store.saveLedger(state.ledger);
  renderAccounting();
  return entry;
};

const ledgerRow = (entry) => `
  <tr class="border-t border-light-outline-variant/60">
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap">${esc(entry.date)}</td>
    <td class="px-gutter-sm py-gutter-sm min-w-[180px]">
      <span class="block font-label text-label-sm text-light-on-surface truncate max-w-[220px]">${esc(entry.concept)}</span>
      <span class="font-mono text-[11px] text-light-on-surface-variant">${esc(entry.id)}${entry.taskId ? ` · ${esc(entry.taskId)}` : ''}</span>
    </td>
    <td class="px-gutter-sm py-gutter-sm font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">${esc(entry.method)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.amountUsd)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.commissionUsd)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.clientFeeUsd || 0)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.ivaUsd)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.igtfUsd)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface text-right whitespace-nowrap">${money(entry.totalUsd)}</td>
    <td class="px-gutter-sm py-gutter-sm text-right">
      <button type="button" data-action="delete-payment" data-id="${esc(entry.id)}" aria-label="Eliminar pago ${esc(entry.id)}" class="w-8 h-8 rounded-DEFAULT inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
      </button>
    </td>
  </tr>`;

const renderLedger = () => {
  if (!state.ledger.length) {
    els.ledgerList.innerHTML = '<p class="p-gutter-md font-body text-body-md text-light-on-surface-variant">Aún no hay pagos registrados. Usa el formulario o pídeselo al asistente: “registra un pago de $120 de la mudanza”.</p>';
    return;
  }
  const rows = [...state.ledger].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  els.ledgerList.innerHTML = `
    <table class="w-full text-left">
      <thead class="bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
        <tr>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm">Fecha</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm">Tarea</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm">Método</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">Monto</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">Comisión</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">Cargo</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">IVA</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">IGTF</th>
          <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">Total</th>
          <th class="px-gutter-sm py-gutter-xs"><span class="sr-only">Acciones</span></th>
        </tr>
      </thead>
      <tbody>${rows.map(ledgerRow).join('')}</tbody>
    </table>`;
};

const renderAccounting = () => {
  const totals = ledgerTotals();
  const average = totals.count ? totals.amount / totals.count : 0;
  const accrued = state.tasks.reduce((sum, task) => sum + (Number(feeOf(task).adminEarning) || 0), 0);
  const accruedIva = state.tasks.reduce((sum, task) => sum + (Number(feeOf(task).iva) || 0), 0);
  els.accountingKpis.innerHTML = [
    kpiTemplate('Devengado', money(accrued), `Comisión + cargo · ${state.tasks.length} publicaciones`),
    kpiTemplate('Cobrado', money(totals.earning), `${totals.count} ${totals.count === 1 ? 'pago registrado' : 'pagos registrados'}`),
    kpiTemplate('IVA por pagar', money(totals.iva + accruedIva), `${state.pricing.ivaPct}% sobre comisiones`),
    kpiTemplate('Ticket promedio', money(average), `Facturado ${money(totals.amount)}`),
    kpiTemplate('IGTF acumulado', money(totals.igtf), `Aplica a pagos en divisa`),
  ].join('');
  renderPaymentTasks();
  renderLedger();
  renderVault();
};

const exportLedgerCsv = () => {
  if (!state.ledger.length) return null;
  const header = ['ID', 'Fecha', 'Tarea', 'Concepto', 'Metodo', 'Monto USD', 'Comision USD', 'Cargo cliente USD', 'IVA USD', 'IGTF USD', 'Ganancia USD', 'Total cliente USD', 'Tasa BCV', 'Comision %', 'Cargo %', 'IVA %', 'IGTF %'];
  const rows = state.ledger.map((entry) => [
    entry.id, entry.date, entry.taskId, entry.concept, entry.method,
    entry.amountUsd, Number(entry.commissionUsd).toFixed(2), Number(entry.clientFeeUsd || 0).toFixed(2),
    Number(entry.ivaUsd).toFixed(2), Number(entry.igtfUsd).toFixed(2),
    Number(entry.adminEarningUsd || 0).toFixed(2), Number(entry.totalUsd).toFixed(2), entry.rate,
    entry.commissionPct, entry.clientFeePct || 0, entry.ivaPct, entry.igtfPct,
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `resuelveya-contabilidad-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return link.download;
};

const accountingSummary = () => {
  const totals = ledgerTotals();
  if (!totals.count) {
    return `Todavía no hay pagos registrados. Con la comisión actual de ${state.pricing.commissionPct}% y IVA de ${state.pricing.ivaPct}%, una tarea de $100 deja $${(100 * state.pricing.commissionPct / 100).toFixed(2)} de comisión y $${(100 * state.pricing.commissionPct / 100 * state.pricing.ivaPct / 100).toFixed(2)} de IVA.`;
  }
  const vault = vaultTotals();
  return `Contabilidad (${totals.count} pagos): facturado ${money(totals.amount)} (${bs(totals.amount)}), comisiones ${money(totals.commission)}, cargos al cliente ${money(totals.earning - totals.commission)}, ganancia ${money(totals.earning)}, IVA por pagar ${money(totals.iva)}, IGTF ${money(totals.igtf)}. Ticket promedio ${money(totals.amount / totals.count)}. Bóveda disponible ${money(vault.available)}.`;
};

/* ---------- Vault ---------- */

const KIND_LABELS = { pago_movil: 'Pago Móvil', transferencia: 'Transferencia', zelle: 'Zelle', usdt: 'USDT' };

const maskPayout = (account) => {
  const raw = account.kind === 'pago_movil' ? account.phone
    : account.kind === 'transferencia' ? account.accountNumber
      : account.kind === 'zelle' ? account.email : account.wallet;
  const clean = String(raw || '');
  if (clean.length <= 4) return clean;
  return `${'•'.repeat(Math.min(clean.length - 4, 8))}${clean.slice(-4)}`;
};

const payoutLabel = (account) => {
  const bank = account.bank ? `${account.bank} · ` : '';
  return `${KIND_LABELS[account.kind] || account.kind} · ${bank}${maskPayout(account)} · ${account.owner}`;
};

const vaultTotals = () => {
  const income = state.ledger.reduce((sum, entry) => sum + (Number(entry.adminEarningUsd) || 0), 0);
  const withdrawals = window.Store.getVault().withdrawals;
  const pending = withdrawals.filter((item) => item.status === 'pendiente').reduce((sum, item) => sum + Number(item.amountUsd || 0), 0);
  const done = withdrawals.filter((item) => item.status === 'completado').reduce((sum, item) => sum + Number(item.amountUsd || 0), 0);
  return { income, pending, done, available: income - pending - done };
};

const hashPin = async (pin) => {
  const bytes = new TextEncoder().encode(`resuelveya:vault:${pin}`);
  if (window.crypto && window.crypto.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  let hash = 0;
  bytes.forEach((byte) => { hash = (hash * 31 + byte) % 2147483647; });
  return `fallback-${hash}`;
};

const pinMatches = async (pin) => (await hashPin(pin)) === window.Store.getVault().pinHash;

const vaultRow = (row) => {
  const status = row.status === 'acreditado'
    ? '<span class="px-gutter-sm py-[2px] rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm">Acreditado</span>'
    : row.status === 'pendiente'
      ? '<span class="px-gutter-sm py-[2px] rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm">Pendiente</span>'
      : '<span class="px-gutter-sm py-[2px] rounded-full bg-light-surface-container-high text-light-on-surface-variant font-label text-label-sm">Completado</span>';
  const actions = row.status === 'pendiente'
    ? `<div class="flex items-center gap-gutter-xs justify-end">
        <button type="button" data-confirm="${row.id}" class="px-gutter-sm py-[3px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm">Confirmar</button>
        <button type="button" data-cancel="${row.id}" class="px-gutter-sm py-[3px] rounded-DEFAULT border-[1.5px] border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">Cancelar</button>
      </div>`
    : '';
  return `<tr class="border-t border-light-outline-variant/60">
    <td class="px-gutter-sm py-gutter-sm font-label text-label-sm ${row.type === 'ingreso' ? 'text-light-success' : 'text-light-tertiary'} whitespace-nowrap">${row.type === 'ingreso' ? 'Ingreso' : 'Retiro'}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-light-on-surface-variant whitespace-nowrap">${esc(row.date)}</td>
    <td class="px-gutter-sm py-gutter-sm font-label text-label-sm text-light-on-surface min-w-[160px] max-w-[220px] truncate">${esc(row.concept)}<span class="block font-mono text-[11px] text-light-on-surface-variant">${esc(row.id)}</span></td>
    <td class="px-gutter-sm py-gutter-sm font-label text-label-sm text-light-on-surface-variant max-w-[220px] truncate">${esc(row.destination)}</td>
    <td class="px-gutter-sm py-gutter-sm font-mono text-[12px] text-right whitespace-nowrap">${row.type === 'ingreso' ? '+' : '−'}${money(row.amount)}</td>
    <td class="px-gutter-sm py-gutter-sm">${status}</td>
    <td class="px-gutter-sm py-gutter-sm">${actions}</td>
  </tr>`;
};

const renderVault = () => {
  const totals = vaultTotals();
  const accounts = window.Store.getPayoutAccounts();
  const pinSet = Boolean(window.Store.getVault().pinHash);

  els.vaultKpis.innerHTML = [
    kpiTemplate('Disponible', money(totals.available), 'Listo para retirar'),
    kpiTemplate('En tránsito', money(totals.pending), 'Retiros por confirmar'),
    kpiTemplate('Retirado', money(totals.done), 'Enviado a tus cuentas'),
    kpiTemplate('Ingresos', money(totals.income), 'Comisión + cargo acumulados'),
  ].join('');

  els.vaultDestination.innerHTML = accounts.length
    ? accounts.map((account) => `<option value="${account.id}">${esc(payoutLabel(account))}${account.isDefault ? ' · predeterminada' : ''}</option>`).join('')
    : '<option value="">Sin cuentas registradas</option>';
  els.vaultAmount.max = Math.max(0, totals.available).toFixed(2);
  els.vaultHint.textContent = !accounts.length
    ? 'No hay cuentas registradas. Añádelas en el portal de pagos para poder retirar.'
    : pinSet
      ? `Puedes retirar hasta ${money(totals.available)}. El retiro queda pendiente hasta que lo confirmes con tu PIN.`
      : 'Crea tu PIN para poder confirmar retiros.';
  els.vaultPinLabel.textContent = pinSet ? 'Cambiar PIN' : 'Configurar PIN';

  const rows = [
    ...state.ledger
      .filter((entry) => Number(entry.adminEarningUsd) > 0)
      .map((entry) => ({
        type: 'ingreso',
        id: entry.id,
        date: entry.date,
        concept: entry.concept,
        destination: entry.method,
        amount: Number(entry.adminEarningUsd),
        status: 'acreditado',
      })),
    ...window.Store.getVault().withdrawals.map((item) => ({
      type: 'retiro',
      id: item.id,
      date: item.date,
      concept: 'Retiro a cuenta propia',
      destination: item.destinationLabel,
      amount: Number(item.amountUsd),
      status: item.status,
    })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));

  els.vaultMovements.innerHTML = rows.length
    ? `<table class="w-full border-collapse">
        <thead class="bg-light-surface-container-low">
          <tr>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-left">Tipo</th>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-left">Fecha</th>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-left">Detalle</th>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-left">Destino</th>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-right">Monto</th>
            <th class="px-gutter-sm py-gutter-xs font-label text-label-sm text-left">Estado</th>
            <th class="px-gutter-sm py-gutter-xs"><span class="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>${rows.map(vaultRow).join('')}</tbody>
      </table>`
    : '<p class="p-gutter-md font-body text-body-md text-light-on-surface-variant">Aún no hay movimientos. Registra un pago para acreditar la ganancia en la bóveda.</p>';
};

let pinMode = 'create';
let pinWithdrawalId = '';

const setPinError = (message) => {
  els.pinError.textContent = message || '';
  els.pinError.hidden = !message;
};

const openPinModal = (mode, withdrawalId = '') => {
  pinMode = mode;
  pinWithdrawalId = withdrawalId;
  els.pinError.hidden = true;
  els.pinCurrent.value = '';
  els.pinInput.value = '';
  els.pinInput2.value = '';
  els.pinCurrentWrap.hidden = mode !== 'change';
  els.pinNewWrap.hidden = false;
  els.pinRepeatWrap.hidden = mode === 'confirm';
  els.pinTitle.textContent = mode === 'confirm' ? 'Confirmar retiro' : mode === 'change' ? 'Cambiar PIN' : 'Crear PIN';
  els.pinDesc.textContent = mode === 'confirm'
    ? 'Ingresa tu PIN para autorizar el retiro.'
    : mode === 'change'
      ? 'Ingresa tu PIN actual y el nuevo.'
      : 'Elige un PIN de 4 a 6 dígitos. No lo compartas con nadie.';
  els.pinNewLabel.textContent = mode === 'change' ? 'Nuevo PIN' : 'PIN';
  els.pinModal.hidden = false;
  setTimeout(() => (mode === 'change' ? els.pinCurrent : els.pinInput).focus(), 40);
};

const closePinModal = () => {
  els.pinModal.hidden = true;
  pinWithdrawalId = '';
};

const createWithdrawal = (amount, account) => {
  const vault = window.Store.getVault();
  const nextId = `w-${String(vault.withdrawals.length + 1).padStart(3, '0')}`;
  const item = {
    id: nextId,
    date: new Date().toISOString().slice(0, 10),
    amountUsd: Number(amount),
    status: 'pendiente',
    destinationId: account.id,
    destinationLabel: payoutLabel(account),
    method: KIND_LABELS[account.kind] || account.kind,
    currency: account.currency,
    createdAt: new Date().toISOString(),
  };
  vault.withdrawals.unshift(item);
  window.Store.saveVault(vault);
  renderVault();
  return item;
};

const requestWithdrawal = () => {
  const totals = vaultTotals();
  const amount = Number(els.vaultAmount.value);
  const account = window.Store.getPayoutAccounts().find((item) => item.id === els.vaultDestination.value);
  if (!(amount > 0)) {
    showToast('Escribe un monto mayor que cero.');
    return;
  }
  if (amount > totals.available + 0.001) {
    showToast(`Solo hay ${money(totals.available)} disponibles en la bóveda.`);
    return;
  }
  if (!account) {
    showToast('Registra una cuenta de destino en el portal de pagos.');
    return;
  }
  if (!window.Store.getVault().pinHash) {
    showToast('Crea tu PIN antes de retirar.');
    openPinModal('create');
    return;
  }
  const item = createWithdrawal(amount, account);
  els.vaultAmount.value = '';
  showToast(`Retiro ${item.id} solicitado. Confírmalo con tu PIN.`);
};

const confirmPin = async () => {
  const vault = window.Store.getVault();
  if (pinMode === 'confirm') {
    if (!vault.pinHash) {
      setPinError('Configura un PIN antes de retirar.');
      return;
    }
    if (!(await pinMatches(els.pinInput.value.trim()))) {
      setPinError('PIN incorrecto.');
      return;
    }
    const withdrawal = vault.withdrawals.find((item) => item.id === pinWithdrawalId);
    if (!withdrawal || withdrawal.status !== 'pendiente') {
      setPinError('Ese retiro ya no está pendiente.');
      return;
    }
    withdrawal.status = 'completado';
    withdrawal.confirmedAt = new Date().toISOString();
    window.Store.saveVault(vault);
    closePinModal();
    renderVault();
    showToast(`Retiro de ${money(withdrawal.amountUsd)} confirmado hacia ${withdrawal.destinationLabel}.`);
    return;
  }

  const next = els.pinInput.value.trim();
  if (!/^\d{4,6}$/.test(next)) {
    setPinError('El PIN debe tener de 4 a 6 dígitos.');
    return;
  }
  if (next !== els.pinInput2.value.trim()) {
    setPinError('Los PIN no coinciden.');
    return;
  }
  if (pinMode === 'change' && !(await pinMatches(els.pinCurrent.value.trim()))) {
    setPinError('El PIN actual no es correcto.');
    return;
  }
  vault.pinHash = await hashPin(next);
  window.Store.saveVault(vault);
  closePinModal();
  renderVault();
  showToast(pinMode === 'change' ? 'PIN actualizado.' : 'PIN creado. Ya puedes confirmar retiros.');
};

els.vaultForm.addEventListener('submit', (event) => {
  event.preventDefault();
  requestWithdrawal();
});

els.vaultPinBtn.addEventListener('click', () => {
  openPinModal(window.Store.getVault().pinHash ? 'change' : 'create');
});

els.vaultMovements.addEventListener('click', (event) => {
  const confirmButton = event.target.closest('[data-confirm]');
  if (confirmButton) {
    openPinModal('confirm', confirmButton.dataset.confirm);
    return;
  }
  const cancelButton = event.target.closest('[data-cancel]');
  if (!cancelButton) return;
  const vault = window.Store.getVault();
  const item = vault.withdrawals.find((entry) => entry.id === cancelButton.dataset.cancel);
  if (!item || item.status !== 'pendiente') return;
  if (!window.confirm(`¿Cancelar el retiro ${item.id} de ${money(item.amountUsd)}?`)) return;
  vault.withdrawals = vault.withdrawals.filter((entry) => entry.id !== item.id);
  window.Store.saveVault(vault);
  renderVault();
  showToast('Retiro cancelado.');
});

els.pinSave.addEventListener('click', confirmPin);
els.pinCancel.addEventListener('click', closePinModal);
els.pinClose.addEventListener('click', closePinModal);
els.pinModal.addEventListener('click', (event) => {
  if (event.target === els.pinModal) closePinModal();
});
els.pinInput2.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') confirmPin();
});
els.pinInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && pinMode === 'confirm') confirmPin();
});

const render = () => {
  els.adminEmail.textContent = state.admin.email;
  renderKpis();
  renderTasks();
  renderRate();
  renderPricing();
  renderMethods();
  renderAccounting();
  renderVault();
};

/* ---------- Task actions ---------- */

const findTask = (id) => state.tasks.find((task) => task.id === id);

const openTaskModal = (task = null) => {
  els.taskForm.reset();
  els.taskFormError.hidden = true;
  els.taskForm.elements.id.value = task ? task.id : '';
  els.taskModalTitle.textContent = task ? 'Editar tarea' : 'Nueva tarea';

  if (task) {
    els.taskForm.elements.title.value = task.title;
    els.taskForm.elements.category.value = task.category;
    els.taskForm.elements.city.value = task.city;
    els.taskForm.elements.budgetMin.value = task.budgetMin;
    els.taskForm.elements.budgetMax.value = task.budgetMax;
    els.taskForm.elements.description.value = task.description;
    els.taskForm.elements.urgent.checked = Boolean(task.urgent);
  }

  updateTaskBsHint();
  els.taskModal.hidden = false;
  document.body.classList.add('overflow-hidden');
  els.taskForm.elements.title.focus();
};

const closeTaskModal = () => {
  els.taskModal.hidden = true;
  document.body.classList.remove('overflow-hidden');
};

const updateTaskBsHint = () => {
  const min = Number(els.taskForm.elements.budgetMin.value);
  const max = Number(els.taskForm.elements.budgetMax.value);
  els.taskBsHint.textContent = min || max
    ? `≈ ${min ? bs(min) : '—'} – ${max ? bsNumber(max) : '—'} · Tasa BCV ${rateText()} Bs./USD`
    : `Referencia BCV: ${rateText()} Bs. por USD`;
};

const saveTaskFromForm = (event) => {
  event.preventDefault();
  const data = new FormData(els.taskForm);
  const id = String(data.get('id') || '');
  const title = String(data.get('title') || '').trim();
  const description = String(data.get('description') || '').trim();
  const budgetMin = Number(data.get('budgetMin'));
  const budgetMax = Number(data.get('budgetMax'));

  let error = '';
  if (title.length < 8) error = 'El título debe tener al menos 8 caracteres.';
  else if (!budgetMin || !budgetMax) error = 'Indica un presupuesto mínimo y máximo.';
  else if (budgetMax < budgetMin) error = 'El presupuesto máximo debe ser mayor o igual al mínimo.';
  else if (description.length < 20) error = 'La descripción debe tener al menos 20 caracteres.';

  if (error) {
    els.taskFormError.textContent = error;
    els.taskFormError.hidden = false;
    return;
  }

  const payload = {
    title,
    category: data.get('category'),
    city: data.get('city'),
    budgetMin,
    budgetMax,
    description,
    urgent: data.get('urgent') === 'on',
  };

  if (id) {
    const task = findTask(id);
    Object.assign(task, payload);
    showToast('Tarea actualizada en el marketplace.');
  } else {
    state.tasks.unshift({
      id: window.Store.nextTaskId(state.tasks),
      ...payload,
      zone: payload.city === 'Remoto' ? '100% remoto' : 'Zona por definir',
      offers: 0,
      postedMinutes: 0,
      client: { name: 'Tú', rating: 5, tasks: 1 },
      skills: [payload.category],
      payments: ['Pago Móvil'],
    });
    showToast('Tarea publicada en el marketplace.');
  }

  persist();
  closeTaskModal();
};

/* ---------- Rate ---------- */

const saveRate = (value, date = state.rate.date, source = 'manual') => {
  window.Store.saveRate(value, date, source);
  state.rate = window.Store.getRate();
  render();
};

const refreshRateFromBcv = async (silent = false) => {
  els.rateRefresh.disabled = true;
  try {
    const response = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!(Number(data.promedio) > 0)) throw new Error('La API no devolvió una tasa válida');
    saveRate(Number(data.promedio), data.fechaActualizacion || state.rate.date, 'bcv');
    if (!silent) showToast(`Tasa BCV actualizada a Bs. ${rateText()}.`);
  } catch (error) {
    if (!silent) showToast(`No se pudo actualizar desde BCV (${error.message}).`);
  } finally {
    els.rateRefresh.disabled = false;
  }
};

/* ---------- AI copilot: tools ---------- */

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const runTool = (name, args = {}) => {
  if (name === 'crear_tarea') {
    const category = CATEGORIES.includes(args.categoria) ? args.categoria : 'Hogar y reparaciones';
    const city = CITIES.includes(args.ciudad) ? args.ciudad : 'Caracas';
    const min = Math.max(1, Math.round(Number(args.presupuesto_min) || 40));
    const max = Math.max(min, Math.round(Number(args.presupuesto_max) || min * 1.25));
    const task = {
      id: window.Store.nextTaskId(state.tasks),
      title: String(args.titulo || 'Tarea sin título').slice(0, 80),
      category,
      city,
      zone: city === 'Remoto' ? '100% remoto' : 'Zona por definir',
      budgetMin: min,
      budgetMax: max,
      offers: 0,
      postedMinutes: 0,
      urgent: Boolean(args.urgente),
      description: String(args.descripcion || 'Solicitud creada desde el copiloto IA.'),
      client: { name: 'Tú', rating: 5, tasks: 1 },
      skills: [category],
      payments: ['Pago Móvil'],
    };
    state.tasks.unshift(task);
    persist();
    return {
      ok: true,
      message: `Tarea creada: “${task.title}” en ${city} por $${min}–${max} USD (Bs. ${bsNumber(min)}–${bsNumber(max)}).`,
      data: task,
    };
  }

  if (name === 'editar_tarea') {
    const task = findTask(args.id);
    if (!task) return { ok: false, message: `No encontré la tarea ${args.id}.` };

    if (args.titulo) task.title = String(args.titulo).slice(0, 80);
    if (CATEGORIES.includes(args.categoria)) task.category = args.categoria;
    if (CITIES.includes(args.ciudad)) {
      task.city = args.ciudad;
      task.zone = args.ciudad === 'Remoto' ? '100% remoto' : task.zone;
    }
    if (Number(args.presupuesto_min) > 0) task.budgetMin = Math.round(Number(args.presupuesto_min));
    if (Number(args.presupuesto_max) > 0) task.budgetMax = Math.round(Number(args.presupuesto_max));
    if (task.budgetMax < task.budgetMin) task.budgetMax = task.budgetMin;
    if (typeof args.urgente === 'boolean') task.urgent = args.urgente;

    persist();
    return {
      ok: true,
      message: `Tarea actualizada: “${task.title}” · $${task.budgetMin}–${task.budgetMax} USD (Bs. ${bsNumber(task.budgetMin)}–${bsNumber(task.budgetMax)})${task.urgent ? ' · Para hoy' : ''}.`,
      data: task,
    };
  }

  if (name === 'eliminar_tarea') {
    const task = findTask(args.id);
    if (!task) return { ok: false, message: `No encontré la tarea ${args.id}.` };
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    persist();
    return { ok: true, message: `Tarea eliminada: “${task.title}” (${task.id}).` };
  }

  if (name === 'actualizar_tasa') {
    const value = Number(args.tasa);
    if (!(value > 0)) return { ok: false, message: 'La tasa debe ser un número mayor que cero.' };
    saveRate(value);
    return { ok: true, message: `Tasa BCV actualizada a Bs. ${rateText()} por USD. Los precios en bolívares ya se recalcularon.` };
  }

  if (name === 'listar_tareas') {
    const tasks = state.tasks.filter((task) =>
      (!args.ciudad || task.city === args.ciudad) &&
      (!args.categoria || task.category === args.categoria));
    return {
      ok: true,
      message: tasks.length
        ? `Tareas (${tasks.length}):\n${tasks.slice(0, 6).map((task) => `• ${task.title} — ${task.city} · $${task.budgetMin}–${task.budgetMax} · ${task.offers} ofertas`).join('\n')}`
        : 'No hay tareas con ese filtro.',
      data: tasks,
    };
  }


  if (name === 'configurar_tarifas') {
    const next = { ...state.pricing, tiers: [...(state.pricing.tiers || [])] };
    if (Number(args.comision) >= 0) {
      next.commissionPct = Math.min(60, Number(args.comision));
      const open = next.tiers.findIndex((tier) => tier.upTo === null || tier.upTo === undefined);
      if (open >= 0) next.tiers[open] = { ...next.tiers[open], pct: next.commissionPct };
    }
    if (Number(args.cliente) >= 0) next.clientFeePct = Math.min(20, Number(args.cliente));
    if (Number(args.iva) >= 0) next.ivaPct = Math.min(30, Number(args.iva));
    if (Number(args.igtf) >= 0) next.igtfPct = Math.min(10, Number(args.igtf));
    if (Number(args.minimo) > 0) next.minBudget = Math.round(Number(args.minimo));
    if (['none', '0.5', '1', '5'].includes(args.redondeo)) next.rounding = args.redondeo;
    state.pricing = next;
    window.Store.savePricing(next);
    renderPricing();
    renderAccounting();
    return {
      ok: true,
      message: `Tarifas actualizadas: comisión máxima ${next.commissionPct}%, cargo al cliente ${next.clientFeePct}%, IVA ${next.ivaPct}%, IGTF ${next.igtfPct}%, mínimo $${next.minBudget}, redondeo ${next.rounding === 'none' ? 'sin redondeo' : next.rounding + ' USD'}.`,
      data: next,
    };
  }

  if (name === 'ajustar_precios') {
    const pct = Number(args.porcentaje);
    if (!Number.isFinite(pct) || pct === 0) {
      return { ok: false, message: 'Indica un porcentaje distinto de cero, por ejemplo 10 o -5.' };
    }
    const scope = CATEGORIES.includes(args.categoria) ? args.categoria : 'all';
    const { touched } = applyAdjustment(pct, scope);
    if (!touched) return { ok: false, message: 'No hay tareas en ese alcance.' };
    return {
      ok: true,
      message: `Ajusté ${touched} ${touched === 1 ? 'tarea' : 'tareas'} en ${pct > 0 ? '+' : ''}${pct}%${scope === 'all' ? '' : ` (${scope})`}.`,
      data: { touched, scope, pct },
    };
  }

  if (name === 'registrar_pago') {
    const task = args.tarea ? matchTask(String(args.tarea)) : null;
    const entry = addPayment({
      taskId: task ? task.id : '',
      amountUsd: args.monto,
      method: args.metodo || 'Pago Móvil',
      date: args.fecha,
    });
    if (!entry) return { ok: false, message: 'El monto debe ser mayor que cero.' };
    return {
      ok: true,
      message: `Pago ${entry.id} registrado: ${money(entry.amountUsd)} por “${entry.concept}” (${entry.method}). Comisión ${money(entry.commissionUsd)}, IVA ${money(entry.ivaUsd)}, IGTF ${money(entry.igtfUsd)}, total al cliente ${money(entry.totalUsd)}.`,
      data: entry,
    };
  }

  if (name === 'saldo_boveda') {
    const totals = vaultTotals();
    const pinSet = Boolean(window.Store.getVault().pinHash);
    const accounts = window.Store.getPayoutAccounts().length;
    return {
      ok: true,
      message: `Bóveda de ganancias: disponible ${money(totals.available)}, en tránsito ${money(totals.pending)}, retirado ${money(totals.done)} e ingresos acumulados ${money(totals.income)}. ${accounts} ${accounts === 1 ? 'cuenta registrada' : 'cuentas registradas'} y PIN ${pinSet ? 'activo' : 'sin configurar'}.`,
      data: totals,
    };
  }

  if (name === 'solicitar_retiro') {
    const totals = vaultTotals();
    const amount = Number(args.monto);
    const accounts = window.Store.getPayoutAccounts();
    const wanted = String(args.cuenta || '').toLowerCase();
    const account = (wanted
      ? accounts.find((item) => item.id === wanted
        || payoutLabel(item).toLowerCase().includes(wanted)
        || String(item.bank || '').toLowerCase().includes(wanted))
      : null) || accounts.find((item) => item.isDefault) || accounts[0];

    if (!(amount > 0)) return { ok: false, message: 'El monto del retiro debe ser mayor que cero.' };
    if (amount > totals.available + 0.001) {
      return { ok: false, message: `Solo hay ${money(totals.available)} disponibles en la bóveda.` };
    }
    if (!account) {
      return { ok: false, message: 'No hay cuentas de destino. Regístralas en el portal de pagos antes de retirar.' };
    }
    if (!window.Store.getVault().pinHash) {
      openPinModal('create');
      return { ok: false, message: 'Primero crea el PIN de la bóveda; abrí el formulario para que lo definas.' };
    }
    const item = createWithdrawal(amount, account);
    return {
      ok: true,
      message: `Retiro ${item.id} de ${money(amount)} solicitado hacia ${payoutLabel(account)}. Queda pendiente: confírmalo con tu PIN en la bóveda.`,
      data: item,
    };
  }

  if (name === 'recordar') {
    const fact = window.Store.addFact(args.texto);
    setModeLabel();
    return {
      ok: Boolean(fact),
      message: fact ? `Recordado: ${fact.text}` : 'Ese dato ya estaba en memoria.',
    };
  }

  if (name === 'metodos_pago') {
    const methods = window.Store.getPaymentMethods().filter((method) => method.enabled);
    return {
      ok: true,
      message: methods.length
        ? `Métodos activos: ${methods.map((method) => `${method.name} (${method.currency})`).join(', ')}.`
        : 'No hay métodos de pago activos. Añádelos en el panel de métodos de pago.',
      data: methods,
    };
  }

  if (name === 'reporte_contable') {
    return { ok: true, message: accountingSummary() };
  }

  if (name === 'exportar_contabilidad') {
    const fileName = exportLedgerCsv();
    return fileName
      ? { ok: true, message: `Generé el archivo ${fileName} con ${state.ledger.length} pagos.` }
      : { ok: false, message: 'No hay pagos registrados para exportar.' };
  }

  return { ok: false, message: `Herramienta desconocida: ${name}.` };
};

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'crear_tarea',
      description: 'Publica una nueva tarea en el marketplace de ResuelveYa.',
      parameters: {
        type: 'object',
        properties: {
          titulo: { type: 'string', description: 'Título breve de la tarea' },
          categoria: { type: 'string', enum: CATEGORIES },
          ciudad: { type: 'string', enum: CITIES },
          presupuesto_min: { type: 'number', description: 'Presupuesto mínimo en USD' },
          presupuesto_max: { type: 'number', description: 'Presupuesto máximo en USD' },
          descripcion: { type: 'string', description: 'Detalle del trabajo a realizar' },
          urgente: { type: 'boolean', description: 'Marcar como “Para hoy”' },
        },
        required: ['titulo', 'categoria', 'ciudad', 'presupuesto_min', 'presupuesto_max', 'descripcion'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'editar_tarea',
      description: 'Edita una tarea existente por su id. Usa listar_tareas si no conoces el id.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Id de la tarea, por ejemplo t-103' },
          titulo: { type: 'string' },
          categoria: { type: 'string', enum: CATEGORIES },
          ciudad: { type: 'string', enum: CITIES },
          presupuesto_min: { type: 'number' },
          presupuesto_max: { type: 'number' },
          urgente: { type: 'boolean' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'eliminar_tarea',
      description: 'Elimina una tarea del marketplace por su id.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string', description: 'Id de la tarea' } },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'actualizar_tasa',
      description: 'Cambia la tasa BCV usada para convertir los precios a bolívares.',
      parameters: {
        type: 'object',
        properties: { tasa: { type: 'number', description: 'Bolívares por 1 USD' } },
        required: ['tasa'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'listar_tareas',
      description: 'Lista las tareas publicadas, opcionalmente filtradas por ciudad o categoría.',
      parameters: {
        type: 'object',
        properties: {
          ciudad: { type: 'string', enum: CITIES },
          categoria: { type: 'string', enum: CATEGORIES },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'configurar_tarifas',
      description: 'Ajusta la comisión, el IVA, el IGTF, el presupuesto mínimo o el redondeo de precios.',
      parameters: {
        type: 'object',
        properties: {
          comision: { type: 'number', description: 'Comisión del tramo superior en porcentaje (0-60)' },
          cliente: { type: 'number', description: 'Cargo de servicio al cliente en porcentaje (0-20)' },
          iva: { type: 'number', description: 'IVA sobre la comisión en porcentaje (0-30)' },
          igtf: { type: 'number', description: 'IGTF aplicado a pagos en divisa (0-10)' },
          minimo: { type: 'number', description: 'Presupuesto mínimo por tarea en USD' },
          redondeo: { type: 'string', enum: ['none', '0.5', '1', '5'], description: 'Paso de redondeo de precios' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'ajustar_precios',
      description: 'Aplica un ajuste porcentual a los presupuestos de las tareas publicadas.',
      parameters: {
        type: 'object',
        properties: {
          porcentaje: { type: 'number', description: 'Variación a aplicar, por ejemplo 10 o -5' },
          categoria: { type: 'string', enum: CATEGORIES, description: 'Categoría a ajustar; omitir para todas' },
        },
        required: ['porcentaje'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'registrar_pago',
      description: 'Registra un pago recibido y calcula comisión, IVA e IGTF según las tarifas vigentes.',
      parameters: {
        type: 'object',
        properties: {
          monto: { type: 'number', description: 'Monto de la tarea en USD' },
          tarea: { type: 'string', description: 'Id o título de la tarea' },
          metodo: { type: 'string', description: 'Pago Móvil, Transferencia, Efectivo, Zelle o USDT' },
          fecha: { type: 'string', description: 'Fecha ISO AAAA-MM-DD' },
        },
        required: ['monto'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'saldo_boveda',
      description: 'Consulta el saldo de la bóveda de ganancias: disponible, en tránsito y retirado.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'solicitar_retiro',
      description: 'Solicita pasar ganancia de la bóveda a una cuenta registrada. Queda pendiente hasta confirmarla con el PIN.',
      parameters: {
        type: 'object',
        properties: {
          monto: { type: 'number', description: 'Monto en USD a retirar' },
          cuenta: { type: 'string', description: 'Banco, etiqueta o id de la cuenta destino (opcional)' },
        },
        required: ['monto'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'recordar',
      description: 'Guarda un dato permanente en la memoria del asistente: preferencias, acuerdos o datos de la cuenta.',
      parameters: {
        type: 'object',
        properties: {
          texto: { type: 'string', description: 'Dato a recordar, redactado de forma autosuficiente' },
        },
        required: ['texto'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'metodos_pago',
      description: 'Lista los métodos de pago activos configurados para Venezuela.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reporte_contable',
      description: 'Devuelve facturado, comisiones, IVA, IGTF y ticket promedio.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'exportar_contabilidad',
      description: 'Genera y descarga un CSV con todos los pagos registrados.',
      parameters: { type: 'object', properties: {} },
    },
  },
];

/* ---------- AI copilot: local brain ---------- */

const CATEGORY_KEYWORDS = [
  [/limpieza|limpiar|aseo|lavado/, 'Limpieza'],
  [/flete|mudanza|traslad|camion|transporte/, 'Fletes y mudanzas'],
  [/diseno|logo|web|branding|redes|ilustra|pixel/, 'Digital y diseño'],
  [/clase|curso|tutor|ingles|matematica|asesoria|entrenamiento/, 'Clases y asesorías'],
];

const detectCategory = (text) =>
  (CATEGORY_KEYWORDS.find(([pattern]) => pattern.test(text)) || [null, 'Hogar y reparaciones'])[1];

const detectCity = (text) => {
  if (/remoto|online|virtual/.test(text)) return 'Remoto';
  if (/maracaibo/.test(text)) return 'Maracaibo';
  if (/valencia/.test(text)) return 'Valencia';
  return 'Caracas';
};

const extractNumbers = (text) =>
  [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map((match) => Number(match[0].replace(',', '.')));

const parseTitle = (text) => {
  const rest = text
    .replace(/^.*?\b(?:tarea|trabajo|servicio)\b\s*(?:de|para|:)?\s*/i, '')
    .replace(/\b(?:en|para)\s+(?:caracas|valencia|maracaibo|remoto)\b.*$/i, '')
    .replace(/\b(?:por|entre|presupuesto|desde|hasta)\b.*$/i, '')
    .replace(/\burgente\b/gi, '')
    .replace(/[.,;:\s]+$/g, '')
    .trim();
  if (rest.length < 4) return '';
  const title = rest.charAt(0).toUpperCase() + rest.slice(1);
  return /^(limpieza|mudanza|flete|diseno|diseño|logo|clase|reparacion|reparación)$/i.test(title) ? `Servicio de ${title.toLowerCase()}` : title;
};

const matchTask = (text) => {
  const idMatch = text.match(/t-\d+/i);
  if (idMatch) return findTask(idMatch[0].toLowerCase());

  const words = normalize(text).split(/[^a-z0-9]+/).filter((word) => word.length > 3);
  let best = null;
  let bestScore = 0;
  state.tasks.forEach((task) => {
    const haystack = normalize(`${task.title} ${task.category} ${task.city}`);
    const score = words.filter((word) => haystack.includes(word)).length;
    if (score > bestScore) {
      best = task;
      bestScore = score;
    }
  });
  return bestScore > 0 ? best : null;
};

const localBrain = (text) => {
  const t = normalize(text);
  const numbers = extractNumbers(t);

  if (/\b(boveda|saldo retenido|ganancia retenida|cuanto hay en la boveda)\b/.test(t)) {
    return runTool('saldo_boveda', {}).message;
  }

  const remember = text.match(/^\s*recuerda(?: que)?\s+(.+)$/i);
  if (remember) {
    const fact = window.Store.addFact(remember[1]);
    setModeLabel();
    return fact ? `Lo recordaré: “${fact.text}”.` : 'Eso ya estaba en mi memoria.';
  }

  if (/^\s*olvida\s+(?:todo|la memoria)\s*$/i.test(text)) {
    window.Store.clearMemory();
    state.chat = [];
    state.memory = { facts: [], chat: [] };
    setModeLabel();
    return 'Memoria borrada. Empezamos de cero.';
  }

  const forget = text.match(/^\s*olvida(?: el recuerdo)?\s+(.+)$/i);
  if (forget) {
    const needle = forget[1].toLowerCase();
    const match = window.Store.getMemory().facts.find((fact) => fact.text.toLowerCase().includes(needle));
    if (!match) return `No encontré un recuerdo con “${forget[1]}”.`;
    window.Store.removeFact(match.id);
    setModeLabel();
    return `Olvidé: “${match.text}”.`;
  }

  if (/\b(que recuerdas|mis recuerdos|tu memoria|memoria|recuerdos)\b/.test(t)) {
    const facts = window.Store.getMemory().facts;
    return facts.length
      ? `Recuerdo ${facts.length} ${facts.length === 1 ? 'dato' : 'datos'}:\n${facts.map((fact) => `• ${fact.text}`).join('\n')}`
      : 'Todavía no tengo recuerdos guardados. Dime “recuerda que …”.';
  }

  if (/\b(metodos? de pago|formas? de pago|como pagan|pago movil|zelle|usdt)\b/.test(t)) {
    return runTool('metodos_pago', {}).message;
  }

  if (/\b(contabilidad|facturad|facturacion|balance|cierre|ingresos|cuanto hemos|reporte contable)\b/.test(t)) {
    return accountingSummary();
  }

  if (/\b(exporta|exportar|csv|descarga)\b/.test(t)) {
    const fileName = exportLedgerCsv();
    return fileName
      ? `Generé ${fileName} con ${state.ledger.length} pagos registrados.`
      : 'No hay pagos registrados para exportar todavía.';
  }

  if (/\b(registra|registrar|anota|anotar|cobra|cobro|ingresa)\b/.test(t) && numbers.length) {
    const task = matchTask(text);
    const method = /zelle/.test(t) ? 'Zelle'
      : /usdt|cripto/.test(t) ? 'USDT'
        : /efectivo/.test(t) ? 'Efectivo'
          : /transferencia/.test(t) ? 'Transferencia'
            : 'Pago Móvil';
    const entry = addPayment({ taskId: task ? task.id : '', amountUsd: numbers[0], method });
    return entry
      ? `Pago ${entry.id} registrado: ${money(entry.amountUsd)}${task ? ` de “${task.title}”` : ''} por ${entry.method}. Comisión ${money(entry.commissionUsd)}, IVA ${money(entry.ivaUsd)}, IGTF ${money(entry.igtfUsd)}.`
      : 'El monto debe ser mayor que cero.';
  }

  if (/\b(comision|iva|igtf|tarifa|minimo|redondeo)\b/.test(t)) {
    const args = {};
    const commission = t.match(/comision[^0-9]{0,15}(\d+(?:[.,]\d+)?)/);
    const iva = t.match(/\biva\b[^0-9]{0,15}(\d+(?:[.,]\d+)?)/);
    const igtf = t.match(/igtf[^0-9]{0,15}(\d+(?:[.,]\d+)?)/);
    const minimum = t.match(/minimo[^0-9]{0,15}(\d+(?:[.,]\d+)?)/);
    const clientFee = t.match(/cargo (?:al|del) cliente[^0-9]{0,15}(\d+(?:[.,]\d+)?)/);
    if (commission) args.comision = Number(commission[1].replace(',', '.'));
    if (iva) args.iva = Number(iva[1].replace(',', '.'));
    if (igtf) args.igtf = Number(igtf[1].replace(',', '.'));
    if (minimum) args.minimo = Number(minimum[1].replace(',', '.'));
    if (clientFee) args.cliente = Number(clientFee[1].replace(',', '.'));
    if (Object.keys(args).length) return runTool('configurar_tarifas', args).message;
    return `Tarifas vigentes: comisión ${state.pricing.commissionPct}%, IVA ${state.pricing.ivaPct}%, IGTF ${state.pricing.igtfPct}%, mínimo $${state.pricing.minBudget}. Dime “comisión 12%” para cambiarla.`;
  }

  if (/\b(sube|sube|subir|aumenta|aumentar|baja|bajar|reduce|reducir|ajusta|ajustar|incrementa)\b/.test(t)
    && (/\b(precios|tarifas)\b/.test(t) || (/\b(precio|tarifa|presupuestos?)\b/.test(t) && /%|todos|todas|general|masiv/.test(t)))) {
    const magnitude = numbers.find((value) => value !== 0) || 10;
    const pct = /\b(baja|bajar|reduce|reducir|descuento|menos)\b/.test(t) ? -magnitude : magnitude;
    const category = CATEGORY_KEYWORDS.some(([pattern]) => pattern.test(t)) ? detectCategory(t) : 'all';
    return runTool('ajustar_precios', { porcentaje: pct, categoria: category }).message;
  }

  if (/\b(tasa|bcv|cambio)\b/.test(t)) {
    if (numbers.length) return runTool('actualizar_tasa', { tasa: numbers[0] }).message;
    return `La tasa oficial es Bs. ${rateText()} por USD (${rateDateText()}). Dime “actualiza la tasa a 950” para cambiarla.`;
  }

  if (/\b(crea|crear|publica|publicar|agrega|agregar|nueva)\b/.test(t) && /\b(tarea|trabajo|servicio)\b/.test(t)) {
    const category = detectCategory(t);
    const title = parseTitle(text) || `Servicio de ${category.toLowerCase()}`;
    const [min, max] = numbers.length >= 2
      ? [numbers[0], numbers[1]]
      : numbers.length === 1
        ? [numbers[0], Math.round(numbers[0] * 1.25)]
        : [40, 80];

    return runTool('crear_tarea', {
      titulo: title,
      categoria: category,
      ciudad: detectCity(t),
      presupuesto_min: min,
      presupuesto_max: max,
      descripcion: `${title}. Solicitud publicada desde el centro de control con el copiloto IA.`,
      urgente: /urgente|para hoy|prioridad/.test(t),
    }).message;
  }

  if (/\b(elimina|eliminar|borra|borrar|quita|quitar)\b/.test(t)) {
    const task = matchTask(text);
    if (!task) return 'No encontré esa tarea. Dime el título o el ID, por ejemplo “elimina t-104”.';
    return runTool('eliminar_tarea', { id: task.id }).message;
  }

  if (/\b(presupuesto|precio|monto)\b/.test(t) && /\b(cambia|cambiar|actualiza|ajusta|pon|sube|baja)\b/.test(t)) {
    const task = matchTask(text);
    if (!task) return '¿De qué tarea quieres cambiar el presupuesto? Dime el título o el ID.';
    if (!numbers.length) return `El presupuesto de “${task.title}” es $${task.budgetMin}–${task.budgetMax} USD.`;
    const min = numbers[0];
    const max = numbers.length > 1 ? numbers[1] : Math.max(min, Math.round(min * 1.2));
    return runTool('editar_tarea', { id: task.id, presupuesto_min: min, presupuesto_max: max }).message;
  }

  if (/\b(urgente|destaca|destacar|prioridad|para hoy)\b/.test(t)) {
    const task = matchTask(text);
    if (!task) return '¿A qué tarea le cambio la urgencia? Dime el título o el ID.';
    return runTool('editar_tarea', { id: task.id, urgente: !task.urgent }).message;
  }

  if (/\b(cuantas|resumen|total|indicador|estadistica|como va)\b/.test(t)) {
    const offers = state.tasks.reduce((sum, task) => sum + task.offers, 0);
    const budget = state.tasks.reduce((sum, task) => sum + task.budgetMax, 0);
    return `Hay ${state.tasks.length} tareas activas y ${offers} ofertas recibidas. Presupuesto publicado: $${new Intl.NumberFormat('es-VE').format(budget)} USD (${bs(budget)}). Tasa BCV: Bs. ${rateText()}.`;
  }

  if (/\b(lista|listar|muestra|mostrar|ver|ensena)\b/.test(t)) {
    const wantsCity = /caracas|valencia|maracaibo|remoto/.test(t);
    const wantsCategory = CATEGORY_KEYWORDS.some(([pattern]) => pattern.test(t));
    return runTool('listar_tareas', {
      ciudad: wantsCity ? detectCity(t) : undefined,
      categoria: wantsCategory ? detectCategory(t) : undefined,
    }).message;
  }

  return 'Puedo crear, editar y eliminar tareas, y actualizar la tasa BCV. Prueba: “publica una tarea de limpieza en Caracas por $70”, “cambia el presupuesto de la mudanza a 150”, “elimina la tarea del logo” o “actualiza la tasa a 950”.';
};

/* ---------- AI copilot: chat ---------- */

const SYSTEM_PROMPT = `Eres el asistente de administración y contaduría de ResuelveYa, un marketplace de tareas en Venezuela.
Operas como administrador (eliecerdepablos@gmail.com) y puedes gestionar tareas, precios, tasa BCV y contabilidad.
Usa las herramientas para ejecutar cambios; nunca inventes que algo se hizo.
Cuando falte el id de una tarea, llama listar_tareas primero.
Responde en español de Venezuela, breve y concreto, confirmando qué cambió y mostrando montos en USD y Bs.
Tarifas vigentes: comisión por tramos (máxima ${state.pricing.commissionPct}%), cargo al cliente ${state.pricing.clientFeePct}%, IVA ${state.pricing.ivaPct}% sobre las comisiones, IGTF ${state.pricing.igtfPct}% en divisas, mínimo $${state.pricing.minBudget} por tarea.
Métodos de pago activos: ${window.Store.getPaymentMethods().filter((method) => method.enabled).map((method) => method.name).join(', ')}.
La tasa actual es Bs. ${rateText()} por USD.`;

const renderChat = () => {
  els.chatLog.innerHTML = state.chat.map((message) => {
    if (message.role === 'user') {
      return `<div class="self-end max-w-[85%] rounded-DEFAULT rounded-br-sm bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm font-body text-body-md whitespace-pre-line">${esc(message.content)}</div>`;
    }
    if (message.role === 'log') {
      return `<div class="self-start flex items-center gap-gutter-xs font-label text-label-sm text-light-tertiary"><span class="material-symbols-outlined text-[14px]" aria-hidden="true">check_circle</span>${esc(message.content)}</div>`;
    }
    return `<div class="self-start max-w-[90%] rounded-DEFAULT rounded-bl-sm bg-light-surface-container-low border border-light-outline-variant/60 px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface whitespace-pre-line">${esc(message.content)}</div>`;
  }).join('');
  els.chatLog.scrollTop = els.chatLog.scrollHeight;
};

const logSystem = (message) => {
  state.chat.push({ role: 'log', content: message });
  renderChat();
};

const setBusy = (busy) => {
  state.busy = busy;
  els.chatInput.disabled = busy;
  els.chatSend.disabled = busy;
  els.chatInput.placeholder = busy ? 'El copiloto está trabajando…' : 'Ej: publica una tarea de limpieza en Caracas por $70';
};

const persistChat = () => {
  window.Store.saveMemory({ facts: window.Store.getMemory().facts, chat: state.chat.slice(-60) });
  state.memory = window.Store.getMemory();
  renderMemoryBadge();
};

const renderMemoryBadge = () => {
  if (!els.memoryCount) return;
  els.memoryCount.textContent = String(window.Store.getMemory().facts.length);
};

const renderMemoryModal = () => {
  const memory = window.Store.getMemory();
  els.memorySummary.textContent = `${memory.facts.length} ${memory.facts.length === 1 ? 'recuerdo guardado' : 'recuerdos guardados'} · ${memory.chat.length} mensajes en el historial`;
  els.memoryList.innerHTML = memory.facts.length
    ? memory.facts.slice().reverse().map((fact) => `
      <div class="flex items-start justify-between gap-gutter-sm rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-gutter-xs">
        <p class="font-body text-body-md text-light-on-surface">${esc(fact.text)}</p>
        <button type="button" data-forget="${fact.id}" aria-label="Olvidar este recuerdo" class="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-high">
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
        </button>
      </div>`).join('')
    : '<p class="font-body text-body-md text-light-on-surface-variant">Todavía no hay recuerdos. Dile al asistente “recuerda que …”.</p>';
};

const memoryFactsFor = (text) => {
  const facts = window.Store.getMemory().facts;
  if (!facts.length) return [];
  const words = text.toLowerCase().split(/[^a-záéíóúñ0-9]+/).filter((word) => word.length > 3);
  const scored = facts.map((fact) => {
    const haystack = fact.text.toLowerCase();
    return { fact, score: words.reduce((sum, word) => sum + (haystack.includes(word) ? 1 : 0), 0) };
  });
  const relevant = scored.filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.fact);
  return (relevant.length ? relevant : facts.slice(-8)).slice(0, 8);
};

const systemPrompt = (text) => {
  const facts = memoryFactsFor(text);
  if (!facts.length) return SYSTEM_PROMPT;
  return `${SYSTEM_PROMPT}\n\nMemoria de la cuenta (datos que el administrador pidió recordar):\n${facts.map((fact) => `- ${fact.text}`).join('\n')}`;
};

const historyMessages = () => state.chat
  .filter((message) => message.role === 'user' || message.role === 'assistant')
  .slice(-12)
  .map(({ role, content }) => ({ role, content }));

const resolveProvider = () => {
  const { provider, apiKey } = window.Store.getAiSettings();
  if (provider === 'local') return 'local';
  if (provider === 'openai') return apiKey ? 'openai' : 'local';
  if (provider === 'server') return state.server.configured ? 'server' : 'local';
  if (state.server.configured) return 'server';
  return apiKey ? 'openai' : 'local';
};

const setModeLabel = () => {
  const { model, serverModel } = window.Store.getAiSettings();
  const provider = resolveProvider();
  const facts = window.Store.getMemory().facts.length;
  const label = provider === 'server'
    ? `Ollama · ${serverModel || state.server.model || 'modelo del servidor'}`
    : provider === 'openai'
      ? `IA conectada · ${model}`
      : 'Administración y contaduría · modo local';
  els.aiMode.textContent = `${label} · ${facts} ${facts === 1 ? 'recuerdo' : 'recuerdos'}`;
  renderMemoryBadge();
};

const checkServer = async () => {
  try {
    const response = await fetch('/api/health', { cache: 'no-store' });
    if (!response.ok) throw new Error('sin servidor');
    const data = await response.json();
    state.server = {
      configured: Boolean(data.configured),
      model: data.model || '',
      baseUrl: data.baseUrl || '',
      lastError: data.lastError || '',
    };
  } catch {
    state.server = { configured: false, model: '', baseUrl: '' };
  }
  if (els.aiServerStatus) {
    els.aiServerStatus.textContent = !state.server.configured
      ? 'El servidor de IA no está disponible todavía. El copiloto sigue funcionando con el motor local.'
      : state.server.lastError
        ? `Servidor conectado (${state.server.baseUrl} · ${state.server.model}), pero la última llamada falló: ${state.server.lastError}`
        : `Servidor de IA disponible: ${state.server.baseUrl} · modelo ${state.server.model}.`;
  }
  setModeLabel();
};

const askServer = async (text) => {
  const { serverModel } = window.Store.getAiSettings();
  const model = serverModel || state.server.model || undefined;
  const messages = [
    { role: 'system', content: systemPrompt(text) },
    ...historyMessages(),
    { role: 'user', content: text },
  ];

  for (let step = 0; step < 3; step += 1) {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, tools: TOOLS }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `el servidor respondió ${response.status}`);

    const calls = data.tool_calls || [];
    if (!calls.length) return data.reply || 'Listo.';

    messages.push({ role: 'assistant', content: data.reply || '', tool_calls: calls });
    calls.forEach((call) => {
      const name = (call.function && call.function.name) || '';
      let args = (call.function && call.function.arguments) || {};
      if (typeof args === 'string') {
        try {
          args = JSON.parse(args);
        } catch {
          args = {};
        }
      }
      const result = runTool(name, args);
      logSystem(result.message);
      messages.push({ role: 'tool', content: JSON.stringify(result) });
    });
  }

  return 'No pude completar la operación. Intenta con una instrucción más concreta.';
};

const askLLM = async (text) => {
  const { apiKey, model } = window.Store.getAiSettings();
  const messages = [{ role: 'system', content: systemPrompt(text) }, ...historyMessages(), { role: 'user', content: text }];

  for (let step = 0; step < 3; step += 1) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, tools: TOOLS, tool_choice: 'auto', temperature: 0.2 }),
    });
    if (!response.ok) throw new Error(`el modelo respondió ${response.status}`);
    const data = await response.json();
    const message = data.choices && data.choices[0] && data.choices[0].message;
    if (!message) throw new Error('respuesta vacía del modelo');
    messages.push(message);

    const calls = message.tool_calls || [];
    if (!calls.length) return message.content || 'Listo.';

    calls.forEach((call) => {
      let args = {};
      try {
        args = JSON.parse(call.function.arguments || '{}');
      } catch {
        args = {};
      }
      const result = runTool(call.function.name, args);
      logSystem(result.message);
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    });
  }

  return 'No pude completar la operación. Intenta con una instrucción más concreta.';
};

const sendMessage = async (raw) => {
  const text = String(raw || '').trim();
  if (!text || state.busy) return;

  state.chat.push({ role: 'user', content: text });
  persistChat();
  renderChat();
  els.chatInput.value = '';
  setBusy(true);

  const provider = resolveProvider();
  let reply;

  if (provider === 'server') {
    try {
      reply = await askServer(text);
    } catch (error) {
      reply = `No pude contactar al servidor de IA (${error.message}). Respondo con el motor local:\n\n${localBrain(text)}`;
    }
  } else if (provider === 'openai') {
    try {
      reply = await askLLM(text);
    } catch (error) {
      reply = `No pude contactar al modelo (${error.message}). Respondo con el motor local:\n\n${localBrain(text)}`;
    }
  } else {
    await delay(200);
    reply = localBrain(text);
  }

  state.chat.push({ role: 'assistant', content: reply });
  setBusy(false);
  renderChat();
  persistChat();
};

const SUGGESTIONS = [
  'Registra un pago de $120 de la mudanza',
  '¿Cuánto hemos facturado?',
  'Sube los precios 10%',
  'Comisión 12% e IVA 16%',
  'Exporta la contabilidad',
];

const renderSuggestions = () => {
  els.suggestions.innerHTML = SUGGESTIONS.map((text) =>
    `<button type="button" class="px-gutter-sm py-gutter-xs rounded-full border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary">${esc(text)}</button>`).join('');
};

/* ---------- Events ---------- */

document.getElementById('btn-new-task').addEventListener('click', () => openTaskModal());
document.getElementById('task-modal-close').addEventListener('click', closeTaskModal);
document.getElementById('task-cancel').addEventListener('click', closeTaskModal);
els.taskModal.addEventListener('click', (event) => {
  if (event.target === els.taskModal) closeTaskModal();
});
els.taskForm.addEventListener('submit', saveTaskFromForm);
els.taskForm.addEventListener('input', (event) => {
  if (event.target.name === 'budgetMin' || event.target.name === 'budgetMax') updateTaskBsHint();
});

els.taskList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const task = findTask(button.dataset.id);
  if (!task) return;

  if (button.dataset.action === 'edit') openTaskModal(task);

  if (button.dataset.action === 'urgent') {
    task.urgent = !task.urgent;
    persist();
    showToast(task.urgent ? 'Tarea marcada como “Para hoy”.' : 'Urgencia retirada.');
  }

  if (button.dataset.action === 'delete') {
    if (!window.confirm(`¿Eliminar “${task.title}” del marketplace?`)) return;
    state.tasks = state.tasks.filter((item) => item.id !== task.id);
    persist();
    showToast('Tarea eliminada del marketplace.');
  }
});

document.getElementById('reset-data').addEventListener('click', () => {
  if (!window.confirm('¿Restablecer las tareas y la tasa a los datos de ejemplo?')) return;
  window.Store.reset();
  showToast('Datos de ejemplo restablecidos.');
});

els.search.addEventListener('input', (event) => {
  state.search = event.target.value;
  renderTasks();
});

els.rateForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = Number(els.rateInput.value);
  if (!(value > 0)) {
    showToast('Ingresa una tasa válida mayor que cero.');
    return;
  }
  saveRate(value);
  showToast(`Tasa BCV actualizada a Bs. ${rateText()}.`);
  els.rateInput.value = '';
});

els.rateRefresh.addEventListener('click', () => refreshRateFromBcv());

els.chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  sendMessage(els.chatInput.value);
});

els.suggestions.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) sendMessage(button.textContent);
});

document.getElementById('ai-settings-btn').addEventListener('click', () => {
  const settings = window.Store.getAiSettings();
  els.aiForm.elements.apiKey.value = settings.apiKey;
  els.aiForm.elements.model.value = settings.model;
  els.aiForm.elements.provider.value = settings.provider;
  els.aiForm.elements.serverModel.value = settings.serverModel;
  checkServer();
  els.aiModal.hidden = false;
});
document.getElementById('ai-modal-close').addEventListener('click', () => { els.aiModal.hidden = true; });
els.aiModal.addEventListener('click', (event) => {
  if (event.target === els.aiModal) els.aiModal.hidden = true;
});

document.getElementById('ai-clear').addEventListener('click', () => {
  window.Store.saveAiSettings({
    apiKey: '',
    model: els.aiForm.elements.model.value,
    provider: 'local',
    serverModel: els.aiForm.elements.serverModel.value.trim(),
  });
  setModeLabel();
  els.aiModal.hidden = true;
  showToast('El copiloto vuelve al modo local.');
});

els.aiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  window.Store.saveAiSettings({
    apiKey: els.aiForm.elements.apiKey.value.trim(),
    model: els.aiForm.elements.model.value,
    provider: els.aiForm.elements.provider.value,
    serverModel: els.aiForm.elements.serverModel.value.trim(),
  });
  setModeLabel();
  els.aiModal.hidden = true;
  const provider = resolveProvider();
  showToast(provider === 'server'
    ? 'Copiloto conectado al servidor Ollama.'
    : provider === 'openai' ? 'Copiloto conectado a OpenAI.' : 'Copiloto en modo local.');
});


els.memoryBtn.addEventListener('click', () => {
  renderMemoryModal();
  els.memoryModal.hidden = false;
});
document.getElementById('memory-close').addEventListener('click', () => { els.memoryModal.hidden = true; });
document.getElementById('memory-done').addEventListener('click', () => { els.memoryModal.hidden = true; });
els.memoryModal.addEventListener('click', (event) => {
  if (event.target === els.memoryModal) els.memoryModal.hidden = true;
});
els.memoryList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-forget]');
  if (!button) return;
  window.Store.removeFact(button.dataset.forget);
  renderMemoryModal();
  setModeLabel();
});
document.getElementById('memory-clear').addEventListener('click', () => {
  if (!window.confirm('¿Vaciar la memoria y el historial del asistente?')) return;
  window.Store.clearMemory();
  state.chat = [];
  state.memory = { facts: [], chat: [] };
  renderMemoryModal();
  renderChat();
  setModeLabel();
});

/* ---------- Pricing & accounting events ---------- */

els.pricingForm.addEventListener('submit', savePricingFromForm);

els.addTier.addEventListener('click', () => {
  els.commissionTiers.insertAdjacentHTML('beforeend', tierRowHtml({ upTo: null, pct: 20 }));
});

els.commissionTiers.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-tier]');
  if (!button) return;
  button.closest('[data-tier-row]').remove();
});

els.addMethod.addEventListener('click', () => {
  state.paymentMethods.push({ id: `m-${Date.now()}`, name: 'Nuevo método', currency: 'Bs', enabled: true, note: '' });
  window.Store.savePaymentMethods(state.paymentMethods);
  renderMethods();
  showToast('Método añadido. Completa los datos de la cuenta.');
});

els.methodsList.addEventListener('change', saveMethodsFromDom);
els.methodsList.addEventListener('input', (event) => {
  if (event.target.matches('[data-method-name], [data-method-note]')) saveMethodsFromDom();
});

els.methodsList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-method]');
  if (!button) return;
  const row = button.closest('[data-method-row]');
  state.paymentMethods = state.paymentMethods.filter((method) => method.id !== row.dataset.id);
  window.Store.savePaymentMethods(state.paymentMethods);
  renderMethods();
  showToast('Método de pago eliminado');
});
els.simUsd.addEventListener('input', renderSimulator);

els.adjustBtn.addEventListener('click', () => {
  const pct = Number(els.adjustPct.value);
  if (!Number.isFinite(pct) || pct === 0) {
    showToast('Indica una variación distinta de cero');
    return;
  }
  const scope = els.adjustScope.value;
  const { touched } = applyAdjustment(pct, scope);
  showToast(`${touched} ${touched === 1 ? 'tarea ajustada' : 'tareas ajustadas'} (${pct > 0 ? '+' : ''}${pct}%)`);
  logSystem(`Precios ajustados ${pct > 0 ? '+' : ''}${pct}% · ${scope === 'all' ? 'todas las categorías' : scope} · ${touched} tareas`);
});

els.categoryPrices.addEventListener('change', (event) => {
  const input = event.target.closest('[data-price-min], [data-price-max]');
  if (!input) return;
  const category = input.dataset.priceMin || input.dataset.priceMax;
  const limits = { ...(state.pricing.categories[category] || { min: 0, max: 0 }) };
  const value = Math.max(0, Math.round(Number(input.value) || 0));
  if (input.dataset.priceMin) limits.min = value;
  else limits.max = value;
  if (limits.max < limits.min) limits.max = limits.min;
  state.pricing.categories[category] = limits;
  window.Store.savePricing(state.pricing);
  renderPricing();
  showToast(`Topes de ${category}: ${money(limits.min)}–${money(limits.max)}`);
});

els.paymentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const entry = addPayment({
    taskId: els.paymentTask.value,
    amountUsd: els.paymentAmount.value,
    method: els.paymentMethod.value,
    date: els.paymentDate.value || undefined,
  });
  if (!entry) {
    showToast('Indica un monto mayor que cero');
    return;
  }
  els.paymentAmount.value = '';
  showToast(`Pago ${entry.id} registrado · comisión ${money(entry.commissionUsd)}`);
  logSystem(`Pago ${entry.id} registrado por ${money(entry.amountUsd)} (${entry.method})`);
});

els.ledgerList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action="delete-payment"]');
  if (!button) return;
  state.ledger = state.ledger.filter((item) => item.id !== button.dataset.id);
  window.Store.saveLedger(state.ledger);
  renderAccounting();
  showToast(`Pago ${button.dataset.id} eliminado`);
});

els.exportLedger.addEventListener('click', () => {
  const name = exportLedgerCsv();
  showToast(name ? `Archivo generado: ${name}` : 'Registra un pago antes de exportar');
});

els.paymentDate.value = new Date().toISOString().slice(0, 10);

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!els.taskModal.hidden) closeTaskModal();
  else if (!els.aiModal.hidden) els.aiModal.hidden = true;
});

window.addEventListener('resuelveya:change', syncState);
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) syncState();
});

if (!state.chat.length) {
  state.chat.push({
    role: 'assistant',
    content: 'Hola. Soy el asistente de administración y contaduría de ResuelveYa. Gestiono tareas, precios, tasa BCV y el libro de pagos. Puedo recordar datos entre sesiones: dime “recuerda que …”. ¿Qué revisamos hoy?',
  });
}

render();
renderSuggestions();
if (window.Store.getRate().source !== 'manual') refreshRateFromBcv(true);
renderChat();
setModeLabel();
checkServer();
