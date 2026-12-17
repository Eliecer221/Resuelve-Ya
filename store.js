// Local persistence shared by the marketplace and the admin console.
(() => {
  const KEY = 'resuelveya.state.v1';
  const DEFAULT_RATE = { value: 939.9151, date: '2026-12-17', source: 'bcv' };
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
    reset() {
      localStorage.removeItem(KEY);
      window.dispatchEvent(new CustomEvent('resuelveya:change', { detail: {} }));
    },
  };
})();
