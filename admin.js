const CATEGORIES = Object.keys(window.CATEGORY_STYLES);
const CITIES = ['Caracas', 'Valencia', 'Maracaibo', 'Remoto'];
const STORAGE_KEY = 'resuelveya.state.v1';

const state = {
  tasks: window.Store.getTasks(),
  rate: window.Store.getRate(),
  search: '',
  chat: [],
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
  chatLog: document.getElementById('chat-log'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  chatSend: document.getElementById('chat-send'),
  suggestions: document.getElementById('chat-suggestions'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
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

const render = () => {
  renderKpis();
  renderTasks();
  renderRate();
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

const SYSTEM_PROMPT = `Eres el copiloto de ResuelveYa, un marketplace de tareas en Venezuela.
Administras las tareas y la tasa BCV. Usa las herramientas para ejecutar cambios; nunca inventes que algo se hizo.
Cuando falte el id de una tarea, llama listar_tareas primero.
Responde en español de Venezuela, breve y concreto, confirmando qué cambió y mostrando montos en USD y Bs.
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

const setModeLabel = () => {
  const { apiKey, model } = window.Store.getAiSettings();
  els.aiMode.textContent = apiKey ? `IA conectada · ${model}` : 'Modo local · comandos en español';
};

const askLLM = async (text) => {
  const { apiKey, model } = window.Store.getAiSettings();
  const history = state.chat
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .slice(-8)
    .map(({ role, content }) => ({ role, content }));
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }, ...history, { role: 'user', content: text }];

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
  renderChat();
  els.chatInput.value = '';
  setBusy(true);

  const { apiKey } = window.Store.getAiSettings();
  let reply;

  if (apiKey) {
    try {
      reply = await askLLM(text);
    } catch (error) {
      reply = `No pude contactar al modelo (${error.message}). Respondo con el motor local:\n\n${localBrain(text)}`;
    }
  } else {
    await delay(320);
    reply = localBrain(text);
  }

  state.chat.push({ role: 'assistant', content: reply });
  setBusy(false);
  renderChat();
};

const SUGGESTIONS = [
  'Publica una tarea de limpieza en Caracas por $70',
  '¿Cuántas tareas hay?',
  'Actualiza la tasa a 950',
  'Elimina la tarea de la mudanza',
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
  els.aiModal.hidden = false;
});
document.getElementById('ai-modal-close').addEventListener('click', () => { els.aiModal.hidden = true; });
els.aiModal.addEventListener('click', (event) => {
  if (event.target === els.aiModal) els.aiModal.hidden = true;
});

document.getElementById('ai-clear').addEventListener('click', () => {
  window.Store.saveAiSettings({ apiKey: '', model: els.aiForm.elements.model.value });
  setModeLabel();
  els.aiModal.hidden = true;
  showToast('El copiloto vuelve al modo local.');
});

els.aiForm.addEventListener('submit', (event) => {
  event.preventDefault();
  window.Store.saveAiSettings({
    apiKey: els.aiForm.elements.apiKey.value.trim(),
    model: els.aiForm.elements.model.value,
  });
  setModeLabel();
  els.aiModal.hidden = true;
  showToast(els.aiForm.elements.apiKey.value.trim() ? 'Copiloto conectado al modelo.' : 'Copiloto en modo local.');
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!els.taskModal.hidden) closeTaskModal();
  else if (!els.aiModal.hidden) els.aiModal.hidden = true;
});

window.addEventListener('resuelveya:change', syncState);
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) syncState();
});

state.chat.push({
  role: 'assistant',
  content: '¡Hola! Soy el copiloto de ResuelveYa. Puedo publicar, editar y eliminar tareas, y actualizar la tasa BCV. ¿Qué hacemos hoy?',
});

render();
renderSuggestions();
if (window.Store.getRate().source !== 'manual') refreshRateFromBcv(true);
renderChat();
setModeLabel();
