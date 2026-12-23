// Something that behaves like localStorage, for the tests. full() makes every later write fail, as a full one does.

export function memoryStorage(entries = {}) {
  const m = new Map(Object.entries(entries)); let full = false;
  return {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null, removeItem: (k) => { m.delete(k); },
    setItem(k, v) { if (full) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    full(on = true) { full = on; }, keys: () => [...m.keys()].sort(), text: () => JSON.stringify([...m]),
  };
}
