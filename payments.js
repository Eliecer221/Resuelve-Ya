const KIND_LABELS = {
  pago_movil: 'Pago Móvil',
  transferencia: 'Transferencia bancaria',
  zelle: 'Zelle',
  usdt: 'USDT (TRC20)',
};

const KIND_FIELDS = {
  pago_movil: ['bank', 'phone'],
  transferencia: ['bank', 'account', 'accountType'],
  zelle: ['email'],
  usdt: ['wallet'],
};

const CURRENCY = { pago_movil: 'Bs', transferencia: 'Bs', zelle: 'USD', usdt: 'USD' };

const isAdminMode = new URLSearchParams(window.location.search).get('role') === 'admin';

const els = {
  form: document.getElementById('account-form'),
  error: document.getElementById('form-error'),
  list: document.getElementById('account-list'),
  currency: document.getElementById('currency-hint'),
  roleNote: document.getElementById('role-note'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
};

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const mask = (value) => {
  const clean = String(value || '').replace(/\s+/g, '');
  if (clean.length <= 4) return clean;
  return `${'•'.repeat(Math.min(clean.length - 4, 8))}${clean.slice(-4)}`;
};

const showToast = (message) => {
  els.toastMessage.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { els.toast.hidden = true; }, 2600);
};

const setError = (message) => {
  els.error.textContent = message || '';
  els.error.hidden = !message;
};

const bankOptions = () => {
  const options = window.Store.banks()
    .map((bank) => `<option value="${bank.code}">${esc(bank.name)} (${bank.code})</option>`)
    .join('');
  els.form.elements.bank.innerHTML = `<option value="">Selecciona un banco</option>${options}`;
};

const applyKind = () => {
  const kind = els.form.elements.kind.value;
  const visible = KIND_FIELDS[kind] || [];
  document.querySelectorAll('[data-for]').forEach((field) => {
    field.hidden = !visible.includes(field.dataset.for);
  });
  els.currency.textContent = CURRENCY[kind] || 'Bs';
};

const describe = (account) => {
  if (account.kind === 'pago_movil') {
    return `${account.bank || 'Banco'} · ${mask(account.phone)}`;
  }
  if (account.kind === 'transferencia') {
    return `${account.bank || 'Banco'} · ${account.accountType === 'corriente' ? 'Corriente' : 'Ahorro'} · ${mask(account.accountNumber)}`;
  }
  if (account.kind === 'zelle') return mask(account.email);
  return mask(account.wallet);
};

const accountCard = (account) => `
  <article class="rounded-DEFAULT border-[1.5px] border-light-outline-variant bg-light-surface-container-low p-gutter-sm flex flex-col gap-gutter-xs">
    <div class="flex items-start justify-between gap-gutter-sm">
      <div class="min-w-0">
        <p class="font-label text-label-md text-light-on-surface truncate">${esc(KIND_LABELS[account.kind] || account.kind)} · ${esc(account.currency)}</p>
        <p class="font-mono text-[12px] text-light-on-surface-variant break-all">${esc(describe(account))}</p>
        <p class="font-body text-body-md text-light-on-surface-variant truncate">${esc(account.owner)} · ${esc(account.docType)}-${esc(account.docId)}</p>
      </div>
      <div class="flex flex-col items-end gap-gutter-xs shrink-0">
        ${account.isDefault ? '<span class="px-gutter-sm py-[2px] rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">Predeterminada</span>' : ''}
        ${account.role === 'admin' ? '<span class="px-gutter-sm py-[2px] rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-sm">Administración</span>' : ''}
      </div>
    </div>
    <div class="flex items-center justify-end gap-gutter-sm">
      ${account.isDefault ? '' : `<button type="button" data-default="${account.id}" class="font-label text-label-sm text-light-primary hover:underline">Usar por defecto</button>`}
      <button type="button" data-remove="${account.id}" class="font-label text-label-sm text-light-error hover:underline">Eliminar</button>
    </div>
  </article>`;

const renderAccounts = () => {
  const accounts = window.Store.getPayoutAccounts();
  els.list.innerHTML = accounts.length
    ? accounts.map(accountCard).join('')
    : '<p class="font-body text-body-md text-light-on-surface-variant">Todavía no registras cuentas. Completa el formulario para recibir tus pagos.</p>';
};

const readForm = () => {
  const data = Object.fromEntries(new FormData(els.form).entries());
  const kind = data.kind;
  const bank = window.Store.banks().find((item) => item.code === data.bank);

  return {
    owner: String(data.owner || '').trim(),
    docType: data.docType,
    docId: String(data.docId || '').replace(/\D/g, ''),
    kind,
    bank: bank ? bank.name : '',
    bankCode: bank ? bank.code : '',
    phone: String(data.phone || '').replace(/\D/g, ''),
    accountNumber: String(data.accountNumber || '').replace(/\D/g, ''),
    accountType: data.accountType || 'ahorro',
    email: String(data.email || '').trim(),
    wallet: String(data.wallet || '').trim(),
    currency: CURRENCY[kind],
    role: isAdminMode ? 'admin' : 'user',
    isDefault: Boolean(data.isDefault),
  };
};

const validate = (account) => {
  if (account.owner.length < 3) return 'Escribe el nombre del titular.';
  if (account.docId.length < 6) return 'El documento debe tener al menos 6 dígitos.';
  if (account.kind === 'pago_movil') {
    if (!account.bankCode) return 'Selecciona el banco del Pago Móvil.';
    if (!/^04\d{9}$/.test(account.phone)) return 'El teléfono debe tener 11 dígitos y empezar por 04.';
  }
  if (account.kind === 'transferencia') {
    if (!account.bankCode) return 'Selecciona el banco de la cuenta.';
    if (!/^\d{20}$/.test(account.accountNumber)) return 'El número de cuenta debe tener 20 dígitos.';
  }
  if (account.kind === 'zelle' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(account.email)) {
    return 'Escribe un correo válido para Zelle.';
  }
  if (account.kind === 'usdt' && account.wallet.length < 20) {
    return 'La wallet USDT debe tener al menos 20 caracteres.';
  }
  const duplicate = window.Store.getPayoutAccounts().some((item) =>
    item.kind === account.kind
    && ((account.phone && item.phone === account.phone)
      || (account.accountNumber && item.accountNumber === account.accountNumber)
      || (account.email && item.email.toLowerCase() === account.email.toLowerCase())
      || (account.wallet && item.wallet === account.wallet)));
  if (duplicate) return 'Esa cuenta ya está registrada.';
  return '';
};

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  setError('');
  const account = readForm();
  const problem = validate(account);
  if (problem) {
    setError(problem);
    return;
  }
  const created = window.Store.addPayoutAccount(account);
  if (account.isDefault) window.Store.setDefaultPayoutAccount(created.id);
  els.form.reset();
  applyKind();
  renderAccounts();
  showToast('Cuenta guardada. Ya puedes recibir pagos.');
});

els.form.elements.kind.addEventListener('change', applyKind);

els.list.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-remove]');
  if (remove) {
    window.Store.removePayoutAccount(remove.dataset.remove);
    renderAccounts();
    showToast('Cuenta eliminada.');
    return;
  }
  const mark = event.target.closest('[data-default]');
  if (mark) {
    window.Store.setDefaultPayoutAccount(mark.dataset.default);
    renderAccounts();
    showToast('Cuenta predeterminada actualizada.');
  }
});

if (isAdminMode) els.roleNote.hidden = false;

bankOptions();
applyKind();
renderAccounts();
