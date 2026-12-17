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
    commissionPct: 10,
    ivaPct: 16,
    igtfPct: 3,
    minBudget: 15,
    rounding: 'none',
    categories: {
      'Hogar y reparaciones': { min: 25, max: 250 },
      'Fletes y mudanzas': { min: 40, max: 300 },
      'Digital y diseño': { min: 60, max: 400 },
      'Limpieza': { min: 20, max: 150 },
      'Clases y asesorías': { min: 15, max: 120 },
    },
  };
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
      return { apiKey: saved.apiKey || '', model: saved.model || 'gpt-4o-mini' };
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
    nextPaymentId(ledger) {
      const highest = (ledger || []).reduce((best, entry) => {
        const match = String(entry.id).match(/^p-(\d+)$/);
        return match ? Math.max(best, Number(match[1])) : best;
      }, 0);
      return `p-${String(highest + 1).padStart(3, '0')}`;
    },
    reset() {
      localStorage.removeItem(KEY);
      window.dispatchEvent(new CustomEvent('resuelveya:change', { detail: {} }));
    },
  };
})();
