/** "What should I work on next?" built from the plan, or from deadlines when there is no plan. */
import { todayKey, diffDays, formatDate, formatHours } from "./dates.js";
import { remainingHours } from "./workload.js";

const W = { easy: 1, medium: 2, hard: 3 };

export function recommendations(state, { limit = 4, today = todayKey() } = {}) {
  const byId = Object.fromEntries(state.assignments.map((a) => [a.id, a]));
  const sessions = state.plan?.sessions || [];
  const out = [];
  const pending = sessions.filter((s) => !s.completed && byId[s.assignmentId] && !byId[s.assignmentId].completed);
  for (const s of pending.filter((s) => s.date < today)) out.push({ kind: "session", session: s, assignment: byId[s.assignmentId], why: `Carried over from ${formatDate(s.date)}. Catch up on this first.` });
  for (const s of pending.filter((s) => s.date === today)) out.push({ kind: "session", session: s, assignment: byId[s.assignmentId], why: "Planned for today." });
  if (out.length < limit) {
    for (const s of pending.filter((s) => s.date > today).slice(0, limit - out.length)) out.push({ kind: "session", session: s, assignment: byId[s.assignmentId], why: `Next up on ${formatDate(s.date)}. Getting ahead frees up that day.` });
  }
  if (out.length < limit) {
    const planned = new Set(pending.map((s) => s.assignmentId));
    const open = state.assignments
      .filter((a) => !a.completed && !planned.has(a.id) && remainingHours(a, sessions) > 0)
      .sort((x, y) => (x.dueDate < y.dueDate ? -1 : x.dueDate > y.dueDate ? 1 : W[y.difficulty] - W[x.difficulty]));
    for (const a of open.slice(0, limit - out.length)) {
      const d = diffDays(today, a.dueDate);
      out.push({ kind: "assignment", assignment: a, why: `${d < 0 ? "Overdue" : d === 0 ? "Due today" : d === 1 ? "Due tomorrow" : `Due in ${d} days`}, ${a.difficulty} difficulty, about ${formatHours(remainingHours(a, sessions))} left. Not in your plan yet.` });
    }
  }
  return out.slice(0, limit);
}
