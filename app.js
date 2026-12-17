const storedTasks = window.Store.getTasks();
const storedRate = window.Store.getRate();

const state = {
  search: '',
  category: 'all',
  city: 'all',
  sort: 'recent',
  selectedId: storedTasks[0] ? storedTasks[0].id : null,
  saved: new Set(),
  offerOpen: false,
  tasks: storedTasks,
  rate: storedRate.value,
  rateDate: storedRate.date,
  rateSource: storedRate.source,
};

const els = {
  grid: document.getElementById('task-grid'),
  detail: document.getElementById('task-detail-panel'),
  empty: document.getElementById('empty-state'),
  countLabel: document.getElementById('task-count-label'),
  search: document.getElementById('search-input'),
  category: document.getElementById('category-filter'),
  sort: document.getElementById('sort-select'),
  chips: Array.from(document.querySelectorAll('.city-chip')),
  modal: document.getElementById('post-task-modal'),
  form: document.getElementById('post-task-form'),
  formError: document.getElementById('form-error'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
  postBtn: document.getElementById('btn-post-task'),
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

const formatTime = (minutes) => {
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  if (minutes < 1440) return `hace ${Math.floor(minutes / 60)} h`;
  return `hace ${Math.floor(minutes / 1440)} d`;
};

const formatBudget = (task) => `$${task.budgetMin}–${task.budgetMax}`;

const formatBsNumber = (usd) =>
  new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 }).format(Math.round(usd * state.rate));

const formatBs = (usd) => `Bs. ${formatBsNumber(usd)}`;

const formatRate = () =>
  new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(state.rate);

const formatRateDate = () => {
  const [year, month, day] = state.rateDate.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
};

const initials = (name) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

const visibleTasks = () => {
  const query = state.search.trim().toLowerCase();
  const filtered = state.tasks.filter((task) => {
    const matchesCity = state.city === 'all' || task.city === state.city;
    const matchesCategory = state.category === 'all' || task.category === state.category;
    const haystack = [task.title, task.description, task.category, task.city, task.zone, ...task.skills]
      .join(' ')
      .toLowerCase();
    return matchesCity && matchesCategory && (!query || haystack.includes(query));
  });

  return filtered.sort((a, b) => {
    if (state.sort === 'budget_desc') return b.budgetMax - a.budgetMax;
    if (state.sort === 'offers_asc') return a.offers - b.offers;
    return a.postedMinutes - b.postedMinutes;
  });
};

const selectedTask = () => state.tasks.find((task) => task.id === state.selectedId) || null;

const cardTemplate = (task) => {
  const style = CATEGORY_STYLES[task.category];
  const selected = task.id === state.selectedId;
  return `
    <button type="button" class="task-card group text-left w-full h-full flex flex-col gap-gutter-sm rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest p-gutter-md transition-colors duration-state-change ease-state-change hover:border-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2" data-task-id="${task.id}" aria-pressed="${selected}" aria-controls="task-detail-panel">
      <div class="flex items-start justify-between gap-gutter-sm">
        <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${style.badge}">
          <span class="material-symbols-outlined text-[14px]" aria-hidden="true">${style.icon}</span>
          <span>${escapeHtml(task.category)}</span>
        </span>
        <span class="flex flex-col items-end text-right">
          <span class="font-mono text-mono-md text-light-on-surface whitespace-nowrap">${formatBudget(task)}<span class="font-label text-label-sm text-light-on-surface-variant"> USD</span></span>
          <span class="font-mono text-[11px] leading-4 text-light-on-surface-variant whitespace-nowrap">${formatBs(task.budgetMin)}–${formatBsNumber(task.budgetMax)}</span>
        </span>
      </div>

      <h3 class="font-title text-title-lg text-light-on-surface leading-snug line-clamp-2">${escapeHtml(task.title)}</h3>
      <p class="font-body text-body-md text-light-on-surface-variant line-clamp-2">${escapeHtml(task.description)}</p>

      <div class="mt-auto flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant/60">
        <div class="flex flex-wrap items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
          <span class="material-symbols-outlined text-[15px]" aria-hidden="true">${task.city === 'Remoto' ? 'laptop_mac' : 'location_on'}</span>
          <span>${escapeHtml(task.city)}${task.zone && task.city !== 'Remoto' ? ` · ${escapeHtml(task.zone)}` : ''}</span>
          <span aria-hidden="true">·</span>
          <span>${formatTime(task.postedMinutes)}</span>
        </div>
        <div class="flex items-center justify-between gap-gutter-sm">
          <span class="inline-flex items-center gap-gutter-xs font-label text-label-md ${task.offers <= 2 ? 'text-light-tertiary' : 'text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">local_offer</span>
            <span>${task.offers} ${task.offers === 1 ? 'oferta' : 'ofertas'}</span>
          </span>
          ${task.urgent
            ? '<span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-[2px] rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"><span class="material-symbols-outlined text-[13px]" aria-hidden="true">bolt</span>Para hoy</span>'
            : `<span class="font-label text-label-md text-light-primary group-hover:underline">Ver detalle</span>`}
        </div>
      </div>
    </button>`;
};

const detailTemplate = (task) => {
  if (!task) {
    return `
      <div class="flex flex-col items-center gap-gutter-sm py-gutter-xl text-center">
        <span class="material-symbols-outlined text-[36px] text-light-on-surface-variant" aria-hidden="true">touch_app</span>
        <h2 class="font-title text-title-lg text-light-on-surface">Selecciona una tarea</h2>
        <p class="font-body text-body-md text-light-on-surface-variant max-w-xs">Elige una tarjeta del listado para ver el detalle completo y enviar tu oferta.</p>
      </div>`;
  }

  const style = CATEGORY_STYLES[task.category];
  const saved = state.saved.has(task.id);

  return `
    <div class="flex items-center justify-between gap-gutter-sm">
      <span class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${style.badge}">
        <span class="material-symbols-outlined text-[14px]" aria-hidden="true">${style.icon}</span>
        <span>${escapeHtml(task.category)}</span>
      </span>
      <span class="font-label text-label-md text-light-on-surface-variant">${formatTime(task.postedMinutes)}</span>
    </div>

    <div class="flex flex-col gap-gutter-xs">
      <h2 class="font-headline text-headline-md text-light-on-surface leading-snug">${escapeHtml(task.title)}</h2>
      <div class="flex flex-wrap items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
        <span class="material-symbols-outlined text-[15px]" aria-hidden="true">${task.city === 'Remoto' ? 'laptop_mac' : 'location_on'}</span>
        <span>${escapeHtml(task.city)}${task.zone && task.city !== 'Remoto' ? ` · ${escapeHtml(task.zone)}` : ''}</span>
      </div>
    </div>

    <div class="flex items-center gap-gutter-sm rounded-DEFAULT bg-light-surface-container-low p-gutter-sm">
      <span class="w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">${initials(task.client.name)}</span>
      <div class="flex flex-col">
        <span class="font-label text-label-lg text-light-on-surface">${escapeHtml(task.client.name)}</span>
        <span class="flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant">
          <span class="material-symbols-outlined text-[14px] text-warning" aria-hidden="true">star</span>
          ${task.client.rating.toFixed(1)} · ${task.client.tasks} tareas publicadas
        </span>
      </div>
    </div>

    <p class="font-body text-body-md text-light-on-surface-variant">${escapeHtml(task.description)}</p>

    <div class="rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
      <div class="flex items-end justify-between gap-gutter-sm">
        <div class="flex flex-col">
          <span class="font-label text-label-md text-light-on-surface-variant">Presupuesto sugerido</span>
          <span class="font-mono text-mono-lg text-light-on-surface">${formatBudget(task)} <span class="font-label text-label-md text-light-on-surface-variant">USD</span></span>
          <span class="font-body text-body-md text-light-on-surface-variant">≈ ${formatBs(task.budgetMin)} – ${formatBsNumber(task.budgetMax)}</span>
        </div>
        <span class="inline-flex items-center gap-gutter-xs font-label text-label-md ${task.offers <= 2 ? 'text-light-tertiary' : 'text-light-on-surface-variant'}">
          <span class="material-symbols-outlined text-[15px]" aria-hidden="true">local_offer</span>
          ${task.offers} ${task.offers === 1 ? 'oferta' : 'ofertas'}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-gutter-xs">
        ${task.payments.map((payment) => `<span class="px-gutter-sm py-[2px] rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">${escapeHtml(payment)}</span>`).join('')}
      </div>
      ${(() => {
        const fee = task.fee || window.Store.feeBreakdown(task.budgetMax);
        return `<p class="font-label text-label-sm text-light-on-surface-variant border-t border-light-outline-variant/60 pt-gutter-xs">Comisión de servicio ${fee.commissionPct}% (${moneyUsd(fee.commission)}) · cargo al cliente ${fee.clientFeePct}% · IVA ${moneyUsd(fee.iva)}</p>`;
      })()}
      <p class="font-label text-label-sm text-light-on-surface-variant border-t border-light-outline-variant/60 pt-gutter-xs">
        ${state.rateSource === 'manual' ? 'Tasa aplicada' : 'Tasa BCV'} ${formatRateDate()}: ${formatRate()} Bs. por USD
      </p>
    </div>

    <div class="flex flex-wrap gap-gutter-xs">
      ${task.skills.map((skill) => `<span class="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">${escapeHtml(skill)}</span>`).join('')}
    </div>

    ${state.offerOpen ? `
      <form id="offer-form" class="flex flex-col gap-gutter-sm rounded-DEFAULT border-[1.5px] border-light-primary bg-light-primary-container/30 p-gutter-md">
        <div class="flex flex-col gap-gutter-xs">
          <label for="offer-amount" class="font-label text-label-md text-light-on-surface">Tu oferta (USD)</label>
          <input id="offer-amount" name="amount" type="number" min="1" step="1" required placeholder="${task.budgetMin}" class="w-full rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none">
          <span id="offer-bs" class="font-body text-body-md text-light-on-surface-variant">≈ Bs. 0</span>
        </div>
        <label for="offer-message" class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface">Mensaje para el cliente</span>
          <textarea id="offer-message" name="message" rows="2" required placeholder="Cuéntale cómo resolverás la tarea y tu disponibilidad." class="w-full rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md resize-none focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"></textarea>
        </label>
        <p class="font-label text-label-sm text-light-on-surface-variant leading-relaxed">Al enviar tu oferta aceptas los
          <a href="terms.html" target="_blank" rel="noopener" class="underline hover:text-light-primary">Términos y Condiciones</a> y la
          <a href="privacy.html" target="_blank" rel="noopener" class="underline hover:text-light-primary">Política de Privacidad</a>
          de Enmanuel Comercializadora, C.A. (RIF: J-29821056-7).
        </p>
        <div class="flex justify-end gap-gutter-sm">
          <button type="button" data-action="cancel-offer" class="px-gutter-md py-gutter-xs min-h-[36px] rounded-DEFAULT border-[1.5px] border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container">Cancelar</button>
          <button type="submit" class="px-gutter-md py-gutter-xs min-h-[36px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-95">Enviar oferta</button>
        </div>
      </form>` : `
      <div class="flex flex-col gap-gutter-sm">
        <button type="button" data-action="open-offer" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">send</span>
          Hacer una oferta
        </button>
        <div class="flex items-center justify-between gap-gutter-sm">
          <button type="button" data-action="toggle-save" aria-pressed="${saved}" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[36px] rounded-DEFAULT border-[1.5px] border-light-outline-variant font-label text-label-md ${saved ? 'text-light-primary border-light-primary' : 'text-light-on-surface-variant'} hover:bg-light-surface-container">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">${saved ? 'bookmark_added' : 'bookmark'}</span>
            ${saved ? 'Tarea guardada' : 'Guardar tarea'}
          </button>
          <span class="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant">
            <span class="material-symbols-outlined text-[14px] text-success" aria-hidden="true">verified_user</span>
            Pago protegido
          </span>
        </div>
      </div>`}
  `;
};

const renderCategories = () => {
  const grid = document.getElementById('category-grid');
  grid.innerHTML = Object.entries(CATEGORY_STYLES).map(([name, style]) => {
    const count = state.tasks.filter((task) => task.category === name).length;
    const active = state.category === name;
    return `
      <button type="button" data-category="${escapeHtml(name)}" class="group flex items-center gap-gutter-sm rounded-DEFAULT border-[1.5px] ${active ? 'border-light-primary bg-light-primary-container/40' : 'border-light-outline-variant bg-light-surface-container-lowest'} p-gutter-md text-left transition-colors duration-state-change ease-state-change hover:border-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
        <span class="w-9 h-9 shrink-0 rounded-DEFAULT flex items-center justify-center ${style.badge}">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${style.icon}</span>
        </span>
        <span class="flex flex-col">
          <span class="font-label text-label-lg text-light-on-surface leading-tight">${escapeHtml(name)}</span>
          <span class="font-body text-body-md text-light-on-surface-variant">${count} ${count === 1 ? 'tarea' : 'tareas'}</span>
        </span>
      </button>`;
  }).join('');
};

const render = () => {
  const tasks = visibleTasks();

  if (tasks.length && !tasks.some((task) => task.id === state.selectedId)) {
    state.selectedId = tasks[0].id;
  }
  if (!tasks.length) {
    state.selectedId = null;
    state.offerOpen = false;
  }

  els.grid.innerHTML = tasks.map(cardTemplate).join('');
  els.grid.hidden = tasks.length === 0;
  els.empty.hidden = tasks.length > 0;

  const place = state.city === 'all' ? 'Venezuela' : state.city;
  els.countLabel.textContent = tasks.length
    ? `Mostrando ${tasks.length} ${tasks.length === 1 ? 'tarea activa' : 'tareas activas'} en ${place}`
    : `No hay tareas activas en ${place}`;

  els.detail.innerHTML = detailTemplate(selectedTask());
  document.getElementById('bcv-rate-text').textContent = `BCV: Bs. ${formatRate()}`;
  renderCategories();
};

const showToast = (message) => {
  els.toastMessage.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { els.toast.hidden = true; }, 3200);
};

const moneyUsd = (value) =>
  `$${new Intl.NumberFormat('es-VE', { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;

const updateModalFee = () => {
  const box = document.getElementById('modal-fee');
  if (!box) return;
  const data = new FormData(els.form);
  const max = Number(data.get('budgetMax'));
  if (!max) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const fee = window.Store.feeBreakdown(max);
  box.hidden = false;
  box.innerHTML = `
    <p class="font-label text-label-md text-light-on-surface">Costo estimado de la publicación</p>
    <div class="flex items-center justify-between gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
      <span>Comisión de servicio (${fee.commissionPct}% · tramo del presupuesto)</span>
      <span class="font-mono text-[13px] text-light-on-surface">${moneyUsd(fee.commission)}</span>
    </div>
    <div class="flex items-center justify-between gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
      <span>Cargo de servicio al cliente (${fee.clientFeePct}%)</span>
      <span class="font-mono text-[13px] text-light-on-surface">${moneyUsd(fee.clientFee)}</span>
    </div>
    <div class="flex items-center justify-between gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
      <span>IVA (${fee.ivaPct}% sobre las comisiones)</span>
      <span class="font-mono text-[13px] text-light-on-surface">${moneyUsd(fee.iva)}</span>
    </div>
    <div class="flex items-center justify-between gap-gutter-sm border-t border-light-outline-variant/60 pt-gutter-xs font-label text-label-md text-light-on-surface">
      <span>Total estimado para el cliente</span>
      <span class="font-mono text-[13px]">${moneyUsd(fee.clientTotal)} · ${formatBsNumber(fee.clientTotal)} Bs.</span>
    </div>
    <div class="flex items-center justify-between gap-gutter-sm font-label text-label-md text-light-tertiary">
      <span>ResuelveYa recibe</span>
      <span class="font-mono text-[13px]">${moneyUsd(fee.adminEarning)}</span>
    </div>
    <p class="font-label text-label-sm text-light-on-surface-variant">Se calcula sobre el presupuesto máximo y se confirma al registrar el pago.</p>`;
};

const updateModalBsHint = () => {
  const hint = document.getElementById('modal-bs-hint');
  const data = new FormData(els.form);
  const min = Number(data.get('budgetMin'));
  const max = Number(data.get('budgetMax'));
  hint.textContent = min || max
    ? `≈ ${min ? formatBs(min) : '—'} – ${max ? formatBsNumber(max) : '—'} · Tasa BCV ${formatRate()} Bs./USD`
    : `Referencia BCV: ${formatRate()} Bs. por USD (${formatRateDate()})`;
  updateModalFee();
};

const openModal = () => {
  els.modal.hidden = false;
  document.body.classList.add('overflow-hidden');
  els.formError.hidden = true;
  els.form.reset();
  updateModalBsHint();
  updateModalFee();
  document.querySelector('#post-task-form input[name="title"]').focus();
};

const closeModal = () => {
  els.modal.hidden = true;
  document.body.classList.remove('overflow-hidden');
  els.postBtn.focus();
};

const selectTask = (id, { scroll = false } = {}) => {
  if (state.selectedId === id) return;
  state.selectedId = id;
  state.offerOpen = false;
  render();
  if (scroll && window.matchMedia('(max-width: 1023px)').matches) {
    els.detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

const updateCityChips = () => {
  els.chips.forEach((chip) => {
    const active = chip.dataset.city === state.city;
    chip.setAttribute('aria-pressed', String(active));
    chip.dataset.componentId = active ? 'chip-filter-selected' : 'chip-action';
    chip.classList.toggle('border-light-primary', active);
    chip.classList.toggle('bg-light-primary-container', active);
    chip.classList.toggle('text-light-on-primary-container', active);
    chip.classList.toggle('border-light-outline-variant', !active);
    chip.classList.toggle('bg-light-surface-container-lowest', !active);
    chip.classList.toggle('text-light-on-surface', !active);
  });
};

const resetFilters = () => {
  state.search = '';
  state.category = 'all';
  state.city = 'all';
  els.search.value = '';
  els.category.value = 'all';
  updateCityChips();
  render();
};

els.search.addEventListener('input', (event) => {
  state.search = event.target.value;
  render();
});

els.category.addEventListener('change', (event) => {
  state.category = event.target.value;
  render();
});

els.sort.addEventListener('change', (event) => {
  state.sort = event.target.value;
  render();
});

els.chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.city = chip.dataset.city;
    updateCityChips();
    render();
  });
});

els.grid.addEventListener('click', (event) => {
  const card = event.target.closest('[data-task-id]');
  if (card) selectTask(card.dataset.taskId, { scroll: true });
});

els.detail.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const task = selectedTask();
  if (!task) return;

  if (trigger.dataset.action === 'open-offer') {
    state.offerOpen = true;
    render();
    document.getElementById('offer-amount').focus();
  }

  if (trigger.dataset.action === 'cancel-offer') {
    state.offerOpen = false;
    render();
  }

  if (trigger.dataset.action === 'toggle-save') {
    if (state.saved.has(task.id)) {
      state.saved.delete(task.id);
      showToast('Tarea eliminada de tus guardadas.');
    } else {
      state.saved.add(task.id);
      showToast('Tarea guardada. La verás en tu panel.');
    }
    render();
  }
});

els.detail.addEventListener('input', (event) => {
  if (event.target.id !== 'offer-amount') return;
  const amount = Number(event.target.value) || 0;
  document.getElementById('offer-bs').textContent = `≈ ${formatBs(amount)}`;
});

els.detail.addEventListener('submit', (event) => {
  if (event.target.id !== 'offer-form') return;
  event.preventDefault();
  const task = selectedTask();
  if (!task) return;
  const data = new FormData(event.target);
  const amount = Number(data.get('amount'));

  if (!amount || amount < 1) {
    showToast('Ingresa un monto válido para tu oferta.');
    return;
  }

  task.offers += 1;
  window.Store.saveTasks(state.tasks);
  state.offerOpen = false;
  render();
  showToast(`Oferta de $${amount} USD (${formatBs(amount)}) enviada a ${task.client.name.split(' ')[0]}.`);
});

document.getElementById('reset-filters-btn').addEventListener('click', resetFilters);

document.getElementById('category-grid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  els.category.value = state.category;
  render();
  document.getElementById('explorar').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('categories-all-btn').addEventListener('click', () => {
  state.category = 'all';
  els.category.value = 'all';
  render();
  document.getElementById('explorar').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

els.postBtn.addEventListener('click', openModal);
document.getElementById('modal-close-btn').addEventListener('click', closeModal);
document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);

els.modal.addEventListener('click', (event) => {
  if (event.target === els.modal) closeModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!els.modal.hidden) {
    closeModal();
    return;
  }
  if (state.offerOpen) {
    state.offerOpen = false;
    render();
  }
});

els.form.addEventListener('input', (event) => {
  if (event.target.name === 'budgetMin' || event.target.name === 'budgetMax') updateModalBsHint();
});

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(els.form);
  const title = String(data.get('title') || '').trim();
  const description = String(data.get('description') || '').trim();
  const budgetMin = Number(data.get('budgetMin'));
  const budgetMax = Number(data.get('budgetMax'));

  let error = '';
  if (title.length < 8) error = 'El título debe tener al menos 8 caracteres.';
  else if (description.length < 20) error = 'Describe la tarea con al menos 20 caracteres.';
  else if (!budgetMin || !budgetMax) error = 'Indica un presupuesto mínimo y máximo.';
  else if (budgetMax < budgetMin) error = 'El presupuesto máximo debe ser mayor o igual al mínimo.';
  else if (!data.get('legal')) error = 'Debes aceptar los Términos y Condiciones y la Política de Privacidad para publicar.';

  if (error) {
    els.formError.textContent = error;
    els.formError.hidden = false;
    return;
  }

  const fee = window.Store.feeBreakdown(budgetMax);
  const enabledMethods = window.Store.getPaymentMethods().filter((method) => method.enabled);

  const task = {
    id: window.Store.nextTaskId(state.tasks),
    title,
    category: data.get('category'),
    city: data.get('city'),
    zone: data.get('city') === 'Remoto' ? '100% remoto' : 'Zona por definir',
    budgetMin,
    budgetMax,
    offers: 0,
    postedMinutes: 0,
    urgent: false,
    description,
    client: { name: 'Tú', rating: 5.0, tasks: 1 },
    skills: [String(data.get('category')), 'Nueva'],
    payments: enabledMethods.length ? enabledMethods.map((method) => method.name) : ['Pago Móvil'],
    fee: {
      ...fee,
      rate: state.rate.value,
      date: state.rate.date,
    },
  };

  state.tasks.unshift(task);
  window.Store.saveTasks(state.tasks);
  state.selectedId = task.id;
  state.search = '';
  state.category = 'all';
  state.city = 'all';
  state.sort = 'recent';
  els.search.value = '';
  els.category.value = 'all';
  els.sort.value = 'recent';
  updateCityChips();
  render();
  closeModal();
  showToast('Tu tarea fue publicada. Ya puedes recibir ofertas.');
});

const loadBcvRate = async () => {
  try {
    const response = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', { cache: 'no-store' });
    if (!response.ok) return;
    const data = await response.json();
    if (!(Number(data.promedio) > 0)) return;
    if (window.Store.getRate().source === 'manual') return;
    state.rate = Number(data.promedio);
    state.rateDate = data.fechaActualizacion || state.rateDate;
    window.Store.saveRate(state.rate, state.rateDate, 'bcv');
    if (!state.offerOpen) render();
    updateModalBsHint();
  } catch {
    // API unreachable: keep the bundled BCV rate
  }
};

const syncFromStore = () => {
  state.tasks = window.Store.getTasks();
  const rate = window.Store.getRate();
  state.rate = rate.value;
  state.rateDate = rate.date;
  state.rateSource = rate.source;
  render();
};

window.addEventListener('resuelveya:change', syncFromStore);
window.addEventListener('storage', (event) => {
  if (event.key === 'resuelveya.state.v1') syncFromStore();
});

render();
loadBcvRate();
setInterval(loadBcvRate, 6 * 60 * 60 * 1000);
