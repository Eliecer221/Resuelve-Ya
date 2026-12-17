// Local persistence shared by the marketplace and the admin console.
(() => {
  const KEY = 'resuelveya.state.v1';
  const DEFAULT_RATE = { value: 939.9151, date: '2026-12-17', source: 'bcv' };
  const DEFAULT_ADMIN = {
    email: 'eliecerdepablos@gmail.com',
    name: 'Eliecer José Depablos Miquilena',
    role: 'Administrador',
    company: 'Enmanuel Comercializadora, C.A.',
    rif: 'J-29821056-7',
  };
  const DEFAULT_PRICING = {
    commissionPct: 15,
    clientFeePct: 5,
    ivaPct: 16,
    igtfPct: 3,
    minBudget: 15,
    rounding: 'none',
    tiers: [
      { upTo: 50, pct: 12 },
      { upTo: 150, pct: 15 },
      { upTo: 400, pct: 17 },
      { upTo: null, pct: 20 },
    ],
    categories: {
      'Hogar y reparaciones': { min: 25, max: 250 },
      'Fletes y mudanzas': { min: 40, max: 300 },
      'Digital y diseño': { min: 60, max: 400 },
      'Limpieza': { min: 20, max: 150 },
      'Clases y asesorías': { min: 15, max: 120 },
    },
  };
  const DEFAULT_VAULT = { pinHash: '', withdrawals: [] };
  const BANKS = [
    { code: '0102', name: 'Banco de Venezuela' },
    { code: '0105', name: 'Mercantil' },
    { code: '0108', name: 'BBVA Provincial' },
    { code: '0114', name: 'Bancaribe' },
    { code: '0115', name: 'Banco Exterior' },
    { code: '0116', name: 'BOD' },
    { code: '0134', name: 'Banesco' },
    { code: '0137', name: 'Sofitasa' },
    { code: '0138', name: 'Banco Plaza' },
    { code: '0151', name: 'Fondo Común' },
    { code: '0163', name: 'Banco del Tesoro' },
    { code: '0168', name: 'Bancrecer' },
    { code: '0174', name: 'Banplus' },
    { code: '0175', name: 'Bicentenario' },
    { code: '0177', name: 'Banfanb' },
    { code: '0191', name: 'BNC' },
  ];
  const DEFAULT_PAYMENT_METHODS = [
    { id: 'pm', name: 'Pago Móvil', currency: 'Bs', enabled: true, note: 'Banco, teléfono y cédula/RIF del cobrador' },
    { id: 'transfer', name: 'Transferencia bancaria', currency: 'Bs', enabled: true, note: 'Cuenta en bolívares a nombre de Enmanuel Comercializadora, C.A.' },
    { id: 'zelle', name: 'Zelle', currency: 'USD', enabled: true, note: 'Correo asociado a la cuenta Zelle' },
    { id: 'usdt', name: 'USDT (TRC20)', currency: 'USD', enabled: true, note: 'Dirección de wallet para cripto' },
    { id: 'binance', name: 'Binance Pay', currency: 'USD', enabled: false, note: 'ID de Binance Pay' },
    { id: 'cash', name: 'Efectivo', currency: 'USD/Bs', enabled: true, note: 'Se coordina entre Cliente y Resolver' },
  ];
  const clone = (value) => JSON.parse(JSON.stringify(value));

  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  };

  const write = (patch) => {
    const next = { ...read(), ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage unavailable (private mode): keep the session in memory only
    }
    window.dispatchEvent(new CustomEvent('resuelveya:change', { detail: next }));
    return next;
  };

  window.Store = {
    getTasks() {
      const saved = read().tasks;
      return Array.isArray(saved) && saved.length ? saved : clone(window.SEED_TASKS);
    },
    nextTaskId(tasks) {
      const highest = (tasks || []).reduce((best, task) => {
        const match = String(task.id).match(/^t-(\d+)$/);
        return match ? Math.max(best, Number(match[1])) : best;
      }, 100);
      return `t-${highest + 1}`;
    },
    saveTasks(tasks) {
      write({ tasks: clone(tasks) });
    },
    getRate() {
      const saved = read().rate;
      return saved && Number(saved.value) > 0 ? { source: 'bcv', ...saved } : { ...DEFAULT_RATE };
    },
    saveRate(value, date, source = 'bcv') {
      write({ rate: { value: Number(value), date, source } });
    },
    getAiSettings() {
      const saved = read().ai || {};
      return {
        apiKey: saved.apiKey || '',
        model: saved.model || 'gpt-4o-mini',
        provider: saved.provider || 'auto',
        serverModel: saved.serverModel || '',
      };
    },
    saveAiSettings(settings) {
      write({ ai: settings });
    },
    getAdmin() {
      return { ...DEFAULT_ADMIN, ...(read().admin || {}) };
    },
    saveAdmin(admin) {
      write({ admin: clone(admin) });
    },
    getPricing() {
      const saved = read().pricing || {};
      return {
        ...clone(DEFAULT_PRICING),
        ...saved,
        categories: { ...clone(DEFAULT_PRICING.categories), ...(saved.categories || {}) },
      };
    },
    savePricing(pricing) {
      write({ pricing: clone(pricing) });
    },
    getLedger() {
      const saved = read().ledger;
      return Array.isArray(saved) ? saved : [];
    },
    saveLedger(ledger) {
      write({ ledger: clone(ledger) });
    },
    getPaymentMethods() {
      const saved = read().paymentMethods;
      return Array.isArray(saved) && saved.length ? saved : clone(DEFAULT_PAYMENT_METHODS);
    },
    savePaymentMethods(methods) {
      write({ paymentMethods: clone(methods) });
    },
    commissionPctFor(amount) {
      const pricing = this.getPricing();
      const value = Math.max(0, Number(amount) || 0);
      const tier = (pricing.tiers || []).find((item) => item.upTo === null || item.upTo === undefined || value <= Number(item.upTo));
      return tier ? Number(tier.pct) : Number(pricing.commissionPct);
    },
    feeBreakdown(amount, options = {}) {
      const pricing = this.getPricing();
      const value = Math.max(0, Number(amount) || 0);
      const pct = this.commissionPctFor(value);
      const commission = (value * pct) / 100;
      const clientFee = (value * Number(pricing.clientFeePct || 0)) / 100;
      const iva = ((commission + clientFee) * Number(pricing.ivaPct || 0)) / 100;
      const foreign = /zelle|usdt|binance|divisa/i.test(String(options.method || ''));
      const igtf = foreign ? (value * Number(pricing.igtfPct || 0)) / 100 : 0;
      return {
        base: value,
        commissionPct: pct,
        clientFeePct: Number(pricing.clientFeePct || 0),
        ivaPct: Number(pricing.ivaPct || 0),
        igtfPct: Number(pricing.igtfPct || 0),
        commission,
        clientFee,
        iva,
        igtf,
        adminEarning: commission + clientFee,
        resolverPayout: value - commission,
        clientTotal: value + clientFee + iva + igtf,
      };
    },
    getMemory() {
      const saved = read().memory || {};
      return {
        facts: Array.isArray(saved.facts) ? saved.facts : [],
        chat: Array.isArray(saved.chat) ? saved.chat : [],
      };
    },
    saveMemory(memory) {
      write({
        memory: {
          facts: (memory.facts || []).slice(-60),
          chat: (memory.chat || []).slice(-60),
        },
      });
    },
    addFact(text) {
      const clean = String(text || '').trim();
      if (!clean) return null;
      const memory = this.getMemory();
      if (memory.facts.some((fact) => fact.text.toLowerCase() === clean.toLowerCase())) return null;
      const fact = { id: `f-${Date.now()}`, text: clean, createdAt: new Date().toISOString() };
      memory.facts = [...memory.facts, fact].slice(-60);
      this.saveMemory(memory);
      return fact;
    },
    removeFact(id) {
      const memory = this.getMemory();
      memory.facts = memory.facts.filter((fact) => fact.id !== id);
      this.saveMemory(memory);
      return memory.facts;
    },
    clearMemory() {
      this.saveMemory({ facts: [], chat: [] });
    },
    nextPaymentId(ledger) {
      const highest = (ledger || []).reduce((best, entry) => {
        const match = String(entry.id).match(/^p-(\d+)$/);
        return match ? Math.max(best, Number(match[1])) : best;
      }, 0);
      return `p-${String(highest + 1).padStart(3, '0')}`;
    },
    banks() {
      return clone(BANKS);
    },
    getVault() {
      const saved = read().vault || {};
      return {
        pinHash: saved.pinHash || '',
        withdrawals: Array.isArray(saved.withdrawals) ? saved.withdrawals : [],
      };
    },
    saveVault(vault) {
      write({ vault: clone(vault) });
    },
    getPayoutAccounts() {
      const saved = read().payoutAccounts;
      return Array.isArray(saved) ? saved : [];
    },
    savePayoutAccounts(accounts) {
      write({ payoutAccounts: clone(accounts) });
    },
    addPayoutAccount(account) {
      const accounts = this.getPayoutAccounts();
      const next = {
        id: `c-${Date.now()}`,
        createdAt: new Date().toISOString(),
        isDefault: accounts.length === 0,
        ...account,
      };
      if (next.isDefault) accounts.forEach((item) => { item.isDefault = false; });
      this.savePayoutAccounts([...accounts, next]);
      return next;
    },
    removePayoutAccount(id) {
      const accounts = this.getPayoutAccounts().filter((account) => account.id !== id);
      if (accounts.length && !accounts.some((account) => account.isDefault)) accounts[0].isDefault = true;
      this.savePayoutAccounts(accounts);
      return accounts;
    },
    setDefaultPayoutAccount(id) {
      const accounts = this.getPayoutAccounts().map((account) => ({ ...account, isDefault: account.id === id }));
      this.savePayoutAccounts(accounts);
      return accounts;
    },
    reset() {
      localStorage.removeItem(KEY);
      window.dispatchEvent(new CustomEvent('resuelveya:change', { detail: {} }));
    },
  };
})();
