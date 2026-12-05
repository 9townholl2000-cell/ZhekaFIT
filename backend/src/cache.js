// Простой кэш в памяти: справочники (абонементы, тренеры, зоны) меняются редко,
// поэтому не ходим в базу на каждый запрос.
export function createCache(ttlMs) {
  const store = new Map();
  return {
    async wrap(key, loader) {
      const hit = store.get(key);
      if (hit && hit.expires > Date.now()) return { value: hit.value, cached: true };
      const value = await loader();
      store.set(key, { value, expires: Date.now() + ttlMs });
      return { value, cached: false };
    },
    clear() {
      store.clear();
    },
  };
}
