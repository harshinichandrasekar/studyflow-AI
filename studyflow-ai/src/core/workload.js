/**
 * Deadline and workload monitoring. Produces friendly, explained alerts from the
 * student's real assignments, plan and preferences.
 */
import { addDays, diffDays, formatDate, rangeKeys, weekday, DAY_NAMES, formatHours, todayKey } from "./dates.js";
import { dayLoads, sessionHoursByAssignment } from "../planner/index.js";
import { round1 } from "./utils.js";

export function remainingHours(a, sessions) {
  if (a.completed) return 0;
  const done = sessionHoursByAssignment(sessions)[a.id] || 0;
  return Math.max(0, round1((Number(a.estimatedHours) || 0) - done));
}

export function assignmentProgress(a, sessions) {
  if (a.completed) return 1;
  const est = Number(a.estimatedHours) || 0;
  if (!est) return 0;
  const done = sessionHoursByAssignment(sessions)[a.id] || 0;
  return Math.min(1, done / est);
}

/** Free study hours on preferred days from today until the day before `due`. */
function capacityBefore(due, prefs, today) {
  if (due <= today) return 0;
  return rangeKeys(today, addDays(due, -1))
    .filter((k) => prefs.studyDays.includes(weekday(k)))
    .length * prefs.dailyHours;
}

export function computeAlerts(state, today = todayKey()) {
  const { assignments, prefs } = state;
  const sessions = state.plan?.sessions || [];
  const open = assignments.filter((a) => !a.completed);
  const alerts = [];
  const loads = dayLoads(sessions.filter((s) => !s.completed || s.date >= today));
  const planned = new Set(sessions.filter((s) => !s.completed).map((s) => s.assignmentId));

  // Overdue
  for (const a of open.filter((a) => a.dueDate < today)) {
    alerts.push({
      level: "critical", kind: "overdue", assignmentId: a.id,
      title: `“${a.title}” is overdue`,
      text: `It was due ${formatDate(a.dueDate)}. Finish it as soon as you can, or update the due date if you got an extension.`,
      action: { label: "Edit assignment", route: "#/app/assignments", edit: a.id },
    });
  }

  // Urgent: due within 2 days with work left
  for (const a of open.filter((a) => a.dueDate >= today && diffDays(today, a.dueDate) <= 2)) {
    const left = remainingHours(a, sessions);
    if (left <= 0) continue;
    const d = diffDays(today, a.dueDate);
    const when = d === 0 ? "today" : d === 1 ? "tomorrow" : "in 2 days";
    const tooMuch = left > prefs.dailyHours * Math.max(1, d);
    alerts.push({
      level: tooMuch ? "critical" : "warning", kind: "urgent", assignmentId: a.id,
      title: `“${a.title}” is due ${when}`,
      text: `${formatHours(left)} of work is left${tooMuch ? `, which is more than your ${formatHours(prefs.dailyHours)} daily limit allows before the deadline. Start now and consider extra time today.` : `. Make it today’s first task.`}`,
      action: { label: "Start focus", route: "#/app/focus", assignmentId: a.id },
    });
  }

  // Not enough time before the deadline -> start earlier
  for (const a of open.filter((a) => diffDays(today, a.dueDate) > 2)) {
    const left = remainingHours(a, sessions);
    const cap = capacityBefore(a.dueDate, prefs, today);
    const competing = open
      .filter((b) => b.id !== a.id && b.dueDate <= a.dueDate)
      .reduce((s, b) => s + remainingHours(b, sessions), 0);
    if (left + competing > cap && left > 0) {
      alerts.push({
        level: "warning", kind: "start-early", assignmentId: a.id,
        title: `Start “${a.title}” earlier`,
        text: `It needs ${formatHours(left)}, and together with ${formatHours(competing)} of work due before it, that is more than the ${formatHours(cap)} you have on study days before ${formatDate(a.dueDate)}.`,
        action: { label: "Plan it", route: "#/app/planner" },
      });
    }
  }

  // Overlapping deadlines (same day or consecutive days)
  const sorted = [...open].filter((a) => a.dueDate >= today).sort((x, y) => (x.dueDate < y.dueDate ? -1 : 1));
  const seen = new Set();
  for (let i = 0; i < sorted.length; i++) {
    const group = sorted.filter((b) => b.dueDate >= sorted[i].dueDate && diffDays(sorted[i].dueDate, b.dueDate) <= 1);
    const key = group.map((g) => g.id).join(",");
    if (group.length >= 2 && !seen.has(key) && ![...seen].some((k) => group.every((g) => k.includes(g.id)))) {
      seen.add(key);
      const hours = group.reduce((s, b) => s + remainingHours(b, sessions), 0);
      alerts.push({
        level: "warning", kind: "overlap",
        title: `${group.length} deadlines overlap around ${formatDate(group[0].dueDate)}`,
        text: `${group.map((g) => `“${g.title}”`).join(" and ")} are due within a day of each other, with ${formatHours(hours)} of work left in total. Spread the work over the days before.`,
        action: { label: "View calendar", route: "#/app/calendar", date: group[0].dueDate },
      });
    }
  }

  // Overloaded days in the plan -> suggest moving sessions
  for (const day of Object.keys(loads).filter((k) => k >= today && loads[k] > prefs.dailyHours + 1e-9).sort()) {
    const daySessions = sessions.filter((s) => !s.completed && s.date === day);
    const lightest = rangeKeys(today, addDays(today, 13))
      .filter((k) => k !== day && prefs.studyDays.includes(weekday(k)) && (loads[k] || 0) < prefs.dailyHours)
      .sort((x, y) => (loads[x] || 0) - (loads[y] || 0) || (x < y ? -1 : 1))[0];
    alerts.push({
      level: "warning", kind: "overload", date: day,
      title: `${DAY_NAMES[weekday(day)]} ${formatDate(day, { month: "short", day: "numeric" })} is overloaded`,
      text: `${formatHours(loads[day])} planned across ${daySessions.length} session${daySessions.length === 1 ? "" : "s"}, above your ${formatHours(prefs.dailyHours)} limit.${lightest ? ` ${formatDate(lightest)} has ${formatHours(prefs.dailyHours - (loads[lightest] || 0))} free, so try moving a session there.` : " Consider starting earlier or raising your daily hours in Settings."}`,
      action: { label: "Adjust plan", route: "#/app/planner" },
    });
  }

  // Open work with no plan
  const unplanned = open.filter((a) => !planned.has(a.id) && remainingHours(a, sessions) > 0);
  if (unplanned.length && open.length) {
    alerts.push({
      level: "info", kind: "unplanned",
      title: `${unplanned.length} assignment${unplanned.length === 1 ? " isn’t" : "s aren’t"} in your study plan`,
      text: `${unplanned.slice(0, 3).map((a) => `“${a.title}”`).join(", ")}${unplanned.length > 3 ? " and more" : ""}. Generate a plan so each one gets study time before its deadline.`,
      action: { label: "Generate plan", route: "#/app/planner" },
    });
  }

  const rank = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((x, y) => rank[x.level] - rank[y.level]);
}
