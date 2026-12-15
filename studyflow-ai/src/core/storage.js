/**
 * Local persistence. Every collection lives under its own key
 * ("sf:v1:<userId>:<collection>"), so saving one collection can never
 * overwrite or corrupt another. Reads are validated and fall back to defaults.
 */
const PREFIX = "sf:v1";

function safeParse(raw, fallback) {
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

export const storage = {
  available() {
    try { localStorage.setItem(`${PREFIX}:probe`, "1"); localStorage.removeItem(`${PREFIX}:probe`); return true; }
    catch { return false; }
  },
  getGlobal(key, fallback) { return safeParse(localStorage.getItem(`${PREFIX}:${key}`), fallback); },
  setGlobal(key, value) { localStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value)); },
  removeGlobal(key) { localStorage.removeItem(`${PREFIX}:${key}`); },

  get(userId, collection, fallback) {
    return safeParse(localStorage.getItem(`${PREFIX}:${userId}:${collection}`), fallback);
  },
  set(userId, collection, value) {
    const key = `${PREFIX}:${userId}:${collection}`;
    const json = JSON.stringify(value);
    localStorage.setItem(key, json);
  },
  clearUser(userId) {
    const prefix = `${PREFIX}:${userId}:`;
    Object.keys(localStorage).filter((k) => k.startsWith(prefix)).forEach((k) => localStorage.removeItem(k));
  },
};
