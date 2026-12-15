// Date helpers. All app dates are local calendar days stored as "YYYY-MM-DD".

const pad = (n) => String(n).padStart(2, "0");

export function toKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function todayKey(now = new Date()) {
  return toKey(now);
}
export function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
/** Whole days from a to b (b - a). */
export function diffDays(a, b) {
  const ms = fromKey(b) - fromKey(a);
  return Math.round(ms / 86400000);
}
export function weekday(key) {
  return fromKey(key).getDay(); // 0 = Sunday
}
export function rangeKeys(start, end) {
  const out = [];
  for (let k = start; k <= end; k = addDays(k, 1)) out.push(k);
  return out;
}
export function startOfWeek(key, weekStartsOn = 1) {
  const d = fromKey(key);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  d.setDate(d.getDate() - diff);
  return toKey(d);
}
export function startOfMonth(key) {
  const d = fromKey(key);
  return toKey(new Date(d.getFullYear(), d.getMonth(), 1));
}
export function addMonths(key, n) {
  const d = fromKey(key);
  return toKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const fmtCache = new Map();
function fmt(opts) {
  const k = JSON.stringify(opts);
  if (!fmtCache.has(k)) fmtCache.set(k, new Intl.DateTimeFormat(undefined, opts));
  return fmtCache.get(k);
}
export const formatDate = (key, opts = { weekday: "short", month: "short", day: "numeric" }) => fmt(opts).format(fromKey(key));
export const formatMonth = (key) => fmt({ month: "long", year: "numeric" }).format(fromKey(key));
export const formatLong = (key) => fmt({ weekday: "long", month: "long", day: "numeric" }).format(fromKey(key));

/** Friendly relative label for a due date. */
export function relativeDue(key, today = todayKey()) {
  const d = diffDays(today, key);
  if (d < -1) return `${-d} days overdue`;
  if (d === -1) return "1 day overdue";
  if (d === 0) return "Due today";
  if (d === 1) return "Due tomorrow";
  if (d < 7) return `Due in ${d} days`;
  return `Due ${formatDate(key, { month: "short", day: "numeric" })}`;
}

export function formatHours(h) {
  const v = Math.round(h * 10) / 10;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}h`;
}
