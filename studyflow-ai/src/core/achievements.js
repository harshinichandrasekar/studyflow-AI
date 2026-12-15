/** Achievement rules. Each is checked against real logged activity only. */
import { currentStreak, weekHours } from "./progress.js";

const count = (s, type) => s.activity.filter((a) => a.type === type).length;

export const ACHIEVEMENTS = [
  { id: "first-plan", title: "Master Planner", desc: "Generate your first study plan.", icon: "sparkle", progress: (s) => [Math.min(1, s.meta.plansGenerated || 0), 1] },
  { id: "first-assignment", title: "First Win", desc: "Complete your first assignment.", icon: "check", progress: (s) => [Math.min(1, count(s, "assignment")), 1] },
  { id: "first-focus", title: "In the Zone", desc: "Finish your first 25-minute focus session.", icon: "timer", progress: (s) => [Math.min(1, count(s, "focus")), 1] },
  { id: "five-sessions", title: "Session Stacker", desc: "Complete 5 planned study sessions.", icon: "layers", progress: (s) => [Math.min(5, count(s, "session")), 5] },
  { id: "three-assignments", title: "Hat Trick", desc: "Complete 3 assignments.", icon: "trophy", progress: (s) => [Math.min(3, count(s, "assignment")), 3] },
  { id: "weekly-goal", title: "Goal Getter", desc: "Reach your weekly study-hour goal.", icon: "target", progress: (s) => { const g = Number(s.prefs.weeklyGoalHours) || 10; return [Math.min(g, weekHours(s.activity)), g]; } },
  { id: "streak-3", title: "On a Roll", desc: "Study 3 days in a row.", icon: "flame", progress: (s) => [Math.min(3, currentStreak(s.activity).count), 3] },
  { id: "streak-7", title: "Unstoppable", desc: "Study 7 days in a row.", icon: "flame", progress: (s) => [Math.min(7, currentStreak(s.activity).count), 7] },
  { id: "focus-5", title: "Deep Focus", desc: "Complete 5 focus sessions.", icon: "eye", progress: (s) => [Math.min(5, count(s, "focus")), 5] },
];

/** Returns ids of achievements whose conditions are now met but were not yet earned. */
export function newlyEarned(state) {
  return ACHIEVEMENTS.filter((a) => {
    if (state.achievements[a.id]) return false;
    const [v, t] = a.progress(state);
    return v >= t;
  }).map((a) => a.id);
}
