/** Streaks, weekly progress and consistency, computed only from real logged activity. */
import { addDays, startOfWeek, rangeKeys, todayKey } from "./dates.js";
import { round1 } from "./utils.js";

/** Hours studied per day: completed plan sessions + completed focus sessions. */
export function hoursByDay(activity) {
  const map = {};
  for (const a of activity) {
    if (a.type === "session" || a.type === "focus") map[a.date] = (map[a.date] || 0) + (a.hours || 0);
  }
  return map;
}
export function activeDays(activity) {
  return new Set(activity.map((a) => a.date));
}

export function currentStreak(activity, today = todayKey()) {
  const days = activeDays(activity);
  let start = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(start)) { n++; start = addDays(start, -1); }
  return { count: n, activeToday: days.has(today) };
}

export function longestStreak(activity) {
  const days = [...activeDays(activity)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function weekSeries(activity, today = todayKey()) {
  const start = startOfWeek(today);
  const hours = hoursByDay(activity);
  const days = activeDays(activity);
  return rangeKeys(start, addDays(start, 6)).map((date) => ({ date, hours: round1(hours[date] || 0), active: days.has(date), future: date > today }));
}

export function lastNDays(activity, n, today = todayKey()) {
  const hours = hoursByDay(activity);
  const days = activeDays(activity);
  return rangeKeys(addDays(today, -(n - 1)), today).map((date) => ({ date, hours: round1(hours[date] || 0), active: days.has(date) }));
}

export function weekHours(activity, today = todayKey()) {
  return round1(weekSeries(activity, today).reduce((s, d) => s + d.hours, 0));
}

/** Share of the last 14 days with any study activity, since the first activity if more recent. */
export function consistency(activity, today = todayKey()) {
  if (!activity.length) return { pct: 0, active: 0, of: 0 };
  const first = activity.map((a) => a.date).sort()[0];
  const from = first > addDays(today, -13) ? first : addDays(today, -13);
  const span = rangeKeys(from, today);
  const days = activeDays(activity);
  const active = span.filter((d) => days.has(d)).length;
  return { pct: Math.round((active / span.length) * 100), active, of: span.length };
}
