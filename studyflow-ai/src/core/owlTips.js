/** Context-aware messages from Hoot, based on the student's real data. */
import { todayKey, diffDays } from "./dates.js";
import { currentStreak } from "./progress.js";

export function owlTip(s, today = todayKey()) {
  const open = s.assignments.filter((a) => !a.completed);
  if (!s.assignments.length) return "Your study journey starts here! Add your first assignment.";
  if (!open.length) return "Everything is done. Enjoy the free time, you earned it!";
  const due = open.filter((a) => diffDays(today, a.dueDate) <= 1 && diffDays(today, a.dueDate) >= 0);
  if (due.length) return `“${due[0].title}” is due ${diffDays(today, due[0].dueDate) === 0 ? "today" : "tomorrow"}. Let’s start there.`;
  if (!s.plan) return "Generate a study plan and I’ll spread the work out for you.";
  if (s.meta.planStale) return "Your assignments changed. Regenerate the plan to keep it accurate.";
  const todays = s.plan.sessions.filter((x) => x.date === today && !x.completed);
  if (todays.length) return `${todays.length} session${todays.length > 1 ? "s" : ""} planned today. One at a time!`;
  const st = currentStreak(s.activity, today);
  if (st.count >= 2 && !st.activeToday) return `Keep your ${st.count}-day streak alive with one session today.`;
  if (st.count >= 2) return `${st.count}-day streak! Consistency beats cramming.`;
  return "Nothing scheduled today. A short focus session keeps the momentum going.";
}
