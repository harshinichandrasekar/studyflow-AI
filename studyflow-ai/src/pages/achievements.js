import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { barChart, bindTooltips } from "../components/charts.js";
import { ACHIEVEMENTS } from "../core/achievements.js";
import { esc, plural, round1 } from "../core/utils.js";
import { todayKey, formatDate, DAY_SHORT, weekday, fromKey, formatHours } from "../core/dates.js";
import { currentStreak, longestStreak, lastNDays, consistency, weekHours } from "../core/progress.js";

export default {
  title: "Achievements",
  render(root, { store }) {
    const s = store.state;
    const today = todayKey();
    const earned = ACHIEVEMENTS.filter((a) => s.achievements[a.id]);
    const streak = currentStreak(s.activity, today);
    const best = longestStreak(s.activity);
    const last14 = lastNDays(s.activity, 14, today);
    const cons = consistency(s.activity, today);
    const wh = weekHours(s.activity, today);
    const goal = Number(s.prefs.weeklyGoalHours) || 10;
    const sessionsDone = s.activity.filter((a) => a.type === "session").length;

    root.innerHTML = `
      <section class="ach-hero card card-dark">
        <div class="ah-owl">${owlMarkup({ size: 120, bubble: false })}</div>
        <div class="ah-copy">
          <p class="eyebrow">Your progress</p>
          <h2>${earned.length ? `${plural(earned.length, "badge")} earned` : "Your first badge is waiting"}</h2>
          <p class="dh-sub">Badges and streaks only count real activity: completed study sessions, focus sessions and finished assignments.</p>
          <div class="progress pink" style="max-width:360px;margin-top:14px" role="progressbar" aria-valuenow="${earned.length}" aria-valuemin="0" aria-valuemax="${ACHIEVEMENTS.length}" aria-label="Badges earned"><span style="width:${(earned.length / ACHIEVEMENTS.length) * 100}%"></span></div>
          <p class="small" style="margin-top:6px;opacity:.8">${earned.length} of ${ACHIEVEMENTS.length} unlocked</p>
        </div>
        <div class="streak-big"><span class="flame">${icon("flame", 30)}</span><strong>${streak.count}</strong><span>day streak</span><small>${streak.count && !streak.activeToday ? "Study today to keep it" : `Best: ${plural(best, "day")}`}</small></div>
      </section>

      <div class="ach-grid">
        <section class="card">
          <div class="card-head"><div><h2>Study activity</h2><div class="sub">Hours studied over the last 14 days</div></div></div>
          ${barChart(last14.map((d) => ({ label: DAY_SHORT[weekday(d.date)].slice(0, 2), sub: String(fromKey(d.date).getDate()), value: d.hours, highlight: d.date === today, tip: `${formatDate(d.date)}: ${formatHours(d.hours)}${d.active && !d.hours ? " (assignment completed)" : ""}` })), { height: 220, width: 1000, ariaLabel: "Hours studied over the last 14 days" })}
          <div class="activity-row" aria-label="Active days">${last14.map((d) => `<i class="${d.active ? "on" : ""} ${d.date === today ? "today" : ""}" title="${esc(formatDate(d.date))}${d.active ? ": active" : ""}"></i>`).join("")}</div>
          <div class="mini-stats">
            <div><strong>${formatHours(wh)}</strong><span>this week (goal ${formatHours(goal)})</span></div>
            <div><strong>${sessionsDone}</strong><span>study sessions done</span></div>
            <div><strong>${cons.pct}%</strong><span>consistency, ${cons.active}/${cons.of || 0} days</span></div>
          </div>
        </section>
      </div>

      <section class="badges" aria-label="Badges">
        ${ACHIEVEMENTS.map((a) => {
          const got = s.achievements[a.id];
          const [v, t] = a.progress(s);
          return `<article class="card badge-card ${got ? "earned" : "locked"}">
            <div class="medal ${got ? "" : "locked"}">${icon(got ? a.icon : "lock", 26)}</div>
            <h3>${esc(a.title)}</h3><p class="muted">${esc(a.desc)}</p>
            ${got ? `<span class="badge badge-pink">${icon("check", 12)} Earned ${esc(formatDate(todayKey(new Date(got)), { month: "short", day: "numeric" }))}</span>`
              : `<div class="bc-progress"><div class="progress"><span style="width:${Math.min(100, (v / t) * 100)}%"></span></div><span>${round1(v)} / ${t}</span></div>`}
          </article>`; }).join("")}
      </section>`;
    const [owl] = mountOwls(root.querySelector(".ah-owl"), { followPointer: false });
    if (earned.length) owl.setState("celebrate", { revertAfter: 2400 });
    else owl.setState("empty", { revertAfter: 4000 });
    bindTooltips(root);
  },
};
