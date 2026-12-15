/**
 * StudyFlow AI: rule-based study planner (the "AI Study Planner Prototype").
 *
 * Pure functions only: no DOM, no storage. Given assignments, existing sessions
 * and the student's preferences, it returns a day-by-day plan with a plain-English
 * reason for every session. A real AI service can replace this later by returning
 * the same output shape (see ./index.js).
 *
 * Rules, in order:
 *  1. Only unfinished work is planned. Remaining hours = estimate - hours of completed sessions.
 *  2. Assignments are ordered by deadline (earliest first), then difficulty (hard first),
 *     then remaining effort (largest first). Earliest-deadline-first gives every
 *     assignment the best chance of finishing on time.
 *  3. Work is split into sessions no longer than the student's max session length
 *     (hard assignments use shorter, more frequent blocks).
 *  4. Sessions go on preferred study days between today and (deadline - buffer days).
 *  5. Each session goes on the day with the most free time that fits it, with a
 *     slight preference for earlier days and for not repeating the same assignment
 *     on one day. This spreads work and avoids last-minute cramming.
 *  6. The daily limit is never exceeded unless there is no other way to finish
 *     before the deadline; those sessions and days are flagged as overloaded.
 *  7. Completed sessions are always kept exactly as they are.
 */
import { addDays, diffDays, formatDate, rangeKeys, weekday, DAY_NAMES, formatHours } from "../core/dates.js";

export const PLANNER_INFO = {
  name: "AI Study Planner Prototype",
  engine: "rule-based",
  summary:
    "A transparent rule-based planner. It prioritizes deadlines, difficulty, estimated effort and your available study time. No external AI model is connected.",
};

const DIFF_WEIGHT = { easy: 1, medium: 2, hard: 3 };
const DIFF_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };

let counter = 0;
const defaultId = () => `ses_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function sessionHoursByAssignment(sessions, { completedOnly = true } = {}) {
  const map = {};
  for (const s of sessions) {
    if (completedOnly && !s.completed) continue;
    map[s.assignmentId] = (map[s.assignmentId] || 0) + s.hours;
  }
  return map;
}

export function dayLoads(sessions) {
  const map = {};
  for (const s of sessions) map[s.date] = (map[s.date] || 0) + s.hours;
  return map;
}

export function overloadedDays(sessions, prefs) {
  const loads = dayLoads(sessions);
  const limit = Number(prefs.dailyHours) || 0;
  return Object.keys(loads)
    .filter((k) => loads[k] > limit + 1e-9)
    .sort();
}

/** Split hours into n near-equal half-hour sessions no longer than maxLen. */
export function splitIntoSessions(hours, maxLen) {
  const units = Math.max(1, Math.ceil(hours * 2 - 1e-9)); // half-hour units
  const maxUnits = Math.max(1, Math.round(maxLen * 2));
  const n = Math.ceil(units / maxUnits);
  const per = Math.floor(units / n);
  const extra = units % n;
  return Array.from({ length: n }, (_, i) => (per + (i < extra ? 1 : 0)) / 2);
}

export function generateRulePlan({ assignments, sessions = [], prefs, today, makeId = defaultId }) {
  const dailyHours = Math.max(0.5, Number(prefs.dailyHours) || 2);
  const studyDays = Array.isArray(prefs.studyDays) && prefs.studyDays.length ? prefs.studyDays : [1, 2, 3, 4, 5];
  const maxSession = Math.max(0.5, Number(prefs.maxSessionHours) || 2);
  const buffer = Math.max(0, Number(prefs.bufferDays ?? 1));

  const kept = sessions.filter((s) => s.completed);
  const doneHours = sessionHoursByAssignment(kept);
  const load = {};
  for (const s of kept) load[s.date] = (load[s.date] || 0) + s.hours;
  const free = (k) => dailyHours - (load[k] || 0);

  const notes = [];
  const unscheduled = [];

  const tasks = assignments
    .filter((a) => !a.completed)
    .map((a) => {
      const done = doneHours[a.id] || 0;
      return { a, done, remaining: Math.max(0, (Number(a.estimatedHours) || 0) - done) };
    })
    .filter((t) => {
      if (t.remaining > 0) return true;
      notes.push({ type: "info", text: `“${t.a.title}” already has all ${formatHours(t.a.estimatedHours)} of estimated work done, so nothing new was scheduled. Mark it complete when you hand it in.` });
      return false;
    })
    .sort((x, y) =>
      x.a.dueDate !== y.a.dueDate
        ? x.a.dueDate < y.a.dueDate ? -1 : 1
        : (DIFF_WEIGHT[y.a.difficulty] || 2) - (DIFF_WEIGHT[x.a.difficulty] || 2) || y.remaining - x.remaining
    );

  const created = [];
  tasks.forEach((t, rank) => {
    const { a } = t;
    const daysLeft = diffDays(today, a.dueDate);
    const overdue = daysLeft < 0;
    let end = overdue ? addDays(today, 1) : addDays(a.dueDate, -buffer);
    let usedBuffer = buffer > 0 && !overdue;
    if (end < today) { end = overdue ? today : a.dueDate; usedBuffer = false; }
    let window = rangeKeys(today, end);
    let candidates = window.filter((k) => studyDays.includes(weekday(k)));
    let usedNonPreferred = false;
    if (!candidates.length && usedBuffer) {
      // No preferred day before the buffer: allow up to the due date itself.
      window = rangeKeys(today, a.dueDate < today ? today : a.dueDate);
      candidates = window.filter((k) => studyDays.includes(weekday(k)));
      usedBuffer = false;
    }
    if (!candidates.length) { candidates = window; usedNonPreferred = true; }

    const chunkMax = a.difficulty === "hard" ? Math.max(0.5, Math.min(maxSession, 1.5)) : maxSession;
    const parts = splitIntoSessions(t.remaining, chunkMax);
    const placed = [];
    const onDay = {};
    let usedBufferLost = false;

    const pick = (size) => {
      let best = null;
      candidates.forEach((k, i) => {
        if (free(k) + 1e-9 < size) return;
        const score = free(k) - (onDay[k] ? 0.75 : 0) - (i / Math.max(1, candidates.length)) * 0.5;
        if (!best || score > best.score) best = { k, score };
      });
      return best && best.k;
    };

    for (let size of parts) {
      let day = pick(size);
      let overload = false;
      if (!day) {
        // Try a shorter block that still fits somewhere.
        const roomiest = candidates.reduce((b, k) => (free(k) > free(b) ? k : b), candidates[0]);
        const room = Math.floor(free(roomiest) * 2) / 2;
        if (room >= 0.5) {
          place(roomiest, room, false);
          size = Math.round((size - room) * 2) / 2;
          if (size <= 0) continue;
          day = pick(size);
        }
      }
      if (!day && usedBuffer && !overdue) {
        // Give up the buffer before going over the daily limit.
        const late = rangeKeys(addDays(end, 1), a.dueDate).filter((k) => studyDays.includes(weekday(k)) && free(k) + 1e-9 >= size);
        if (late.length) { day = late[0]; usedBufferLost = true; }
      }
      if (!day) {
        // Nothing fits: put it on the least-loaded day and flag it.
        day = candidates.reduce((b, k) => ((load[k] || 0) < (load[b] || 0) ? k : b), candidates[0]);
        overload = true;
      }
      place(day, size, overload);
    }

    function place(day, hours, overload) {
      load[day] = (load[day] || 0) + hours;
      onDay[day] = true;
      placed.push({ day, hours, overload });
    }

    placed.sort((p, q) => (p.day < q.day ? -1 : p.day > q.day ? 1 : 0));
    const total = placed.length;
    placed.forEach((p, i) => {
      const reasons = [];
      const dueText = overdue
        ? `It was due ${formatDate(a.dueDate)} and is overdue, so it is scheduled as soon as possible.`
        : `Due ${formatDate(a.dueDate)} (${daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`}).`;
      reasons.push(`Priority #${rank + 1} of ${tasks.length}: ${dueText}`);
      reasons.push(`${DIFF_LABEL[a.difficulty] || "Medium"} difficulty with ${formatHours(t.remaining)} of ${formatHours(a.estimatedHours)} still to do${t.done ? ` (${formatHours(t.done)} already completed)` : ""}.`);
      if (total > 1) reasons.push(`Split into ${total} sessions${a.difficulty === "hard" ? " of at most " + formatHours(chunkMax) + " because hard work goes better in shorter focused blocks" : " so no single sitting is too long"}; this is part ${i + 1}.`);
      if (p.overload) reasons.push(`There is not enough free study time before the deadline, so this goes over your ${formatHours(dailyHours)} daily limit. Consider starting earlier or adding study time.`);
      else if (usedNonPreferred) reasons.push(`${DAY_NAMES[weekday(p.day)]} is not one of your preferred study days, but none are left before the deadline.`);
      else if (p.day > end) reasons.push(`The days before your ${buffer === 1 ? "1-day" : buffer + "-day"} deadline buffer were full, so this uses ${DAY_NAMES[weekday(p.day)]} rather than going over your daily limit.`);
      else reasons.push(`${DAY_NAMES[weekday(p.day)]} is a preferred study day with free time${usedBuffer ? `, and the plan finishes ${buffer === 1 ? "a day" : buffer + " days"} before the deadline as a buffer` : ""}.`);
      created.push({
        id: makeId(),
        assignmentId: a.id,
        date: p.day,
        hours: p.hours,
        part: i + 1,
        parts: total,
        completed: false,
        completedAt: null,
        moved: false,
        overload: p.overload,
        reason: reasons,
      });
    });

    if (placed.some((p) => p.overload)) {
      unscheduled.push(a.id);
      notes.push({ type: "warning", text: `“${a.title}” needs ${formatHours(t.remaining)} but there is not enough free time on your study days before it is due. Start it now, raise your daily hours, or ask about an extension.` });
    }
    if (usedBufferLost) notes.push({ type: "info", text: `“${a.title}” could not finish a day early without going over your limit, so some work runs up to the due date.` });
    if (overdue) notes.push({ type: "warning", text: `“${a.title}” is past its due date. It has been put at the front of the plan.` });
  });

  const all = [...kept, ...created].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));
  const over = overloadedDays(all, { dailyHours });

  const summary = [];
  if (tasks.length) {
    summary.push({ type: "info", text: `Planned ${tasks.length} assignment${tasks.length === 1 ? "" : "s"} by deadline first, then difficulty, then remaining effort.` });
    summary.push({ type: "info", text: `Used your limit of ${formatHours(dailyHours)} a day on ${studyDays.slice().sort().map((d) => DAY_NAMES[d].slice(0, 3)).join(", ")}, with sessions of at most ${formatHours(maxSession)}.` });
    if (kept.length) summary.push({ type: "info", text: `Kept your ${kept.length} completed session${kept.length === 1 ? "" : "s"} unchanged and planned only the work that is left.` });
  }
  if (over.length) summary.push({ type: "warning", text: `${over.length} day${over.length === 1 ? " is" : "s are"} over your daily limit: ${over.map((k) => formatDate(k)).join(", ")}.` });

  return {
    engine: PLANNER_INFO.engine,
    generatedAt: new Date().toISOString(),
    sessions: all,
    notes: [...summary, ...notes],
    overloaded: over,
    unscheduled,
  };
}
