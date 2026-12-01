const PREFIX = 'zunio_';

export const storage = {
  get<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(`${PREFIX}${key}`);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
    } catch (e) {
      console.warn(`[Zunio Storage] Failed saving ${key}:`, e);
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(`${PREFIX}${key}`);
    } catch (e) {
      console.warn(`[Zunio Storage] Failed removing ${key}:`, e);
    }
  },

  session: {
    get<T>(key: string, defaultValue: T): T {
      try {
        const item = sessionStorage.getItem(`${PREFIX}${key}`);
        return item ? JSON.parse(item) : defaultValue;
      } catch {
        return defaultValue;
      }
    },
    set<T>(key: string, value: T): void {
      try {
        sessionStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
      } catch (e) {
        console.warn(`[Zunio SessionStorage] Failed saving ${key}:`, e);
      }
    },
    remove(key: string): void {
      try {
        sessionStorage.removeItem(`${PREFIX}${key}`);
      } catch (e) {
        console.warn(`[Zunio SessionStorage] Failed removing ${key}:`, e);
      }
    }
  }
};
