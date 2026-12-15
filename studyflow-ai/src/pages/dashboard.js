import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { emptyState, activateEmptyOwls, toast } from "../components/ui.js";
import { barChart, ring, bindTooltips } from "../components/charts.js";
import { openAssignmentForm } from "../components/assignmentForm.js";
import { esc, sum, round1, plural } from "../core/utils.js";
import { todayKey, diffDays, formatHours, DAY_SHORT, weekday, fromKey, startOfWeek, addDays } from "../core/dates.js";
import { computeAlerts, assignmentProgress } from "../core/workload.js";
import { currentStreak, longestStreak, weekSeries, weekHours, consistency } from "../core/progress.js";
import { recommendations } from "../core/recommend.js";
import { owlTip } from "../core/owlTips.js";
import { dueBadge, subjectTag, diffMarkup } from "./shared.js";
import { alertList, bindAlertActions } from "./alerts.js";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default {
  title: "Dashboard",
  render(root, { navigate, store }) {
    const s = store.state;
    const today = todayKey();
    const name = s.profile.name || "there";

    if (!s.assignments.length) {
      root.innerHTML = `
        <section class="card welcome-empty">
          ${emptyState({
            title: "Your study journey starts here!",
            text: `Hi ${name}! Add your assignments and StudyFlow AI will build a day-by-day plan around your ${formatHours(s.prefs.dailyHours)} of daily study time. Want to look around first? Load realistic sample assignments.`,
            actions: `<button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add your first assignment</button>
                      <button class="btn btn-secondary" type="button" data-demo>${icon("database", 18)} Load demo data</button>`,
            size: 150,
          })}
        </section>
        <section class="how-cards">
          ${[["book", "1. Add assignments", "Title, subject, due date, difficulty and how long you think it will take."], ["sparkle", "2. Generate your plan", "The planner spreads the work over your study days and explains every choice."], ["timer", "3. Study and track", "Tick off sessions, use Focus Mode and build a streak."]]
            .map(([i, t, d]) => `<div class="card how-card"><span class="icon-tile">${icon(i, 20)}</span><h3>${t}</h3><p class="muted">${d}</p></div>`).join("")}
        </section>`;
      activateEmptyOwls(root);
      root.querySelector("[data-add]").onclick = () => openAssignmentForm();
      root.querySelector("[data-demo]").onclick = () => {
        const n = store.loadDemoData();
        toast({ title: "Demo data loaded", text: `${plural(n, "sample assignment")} added. Next: generate your study plan.`, tone: "success", action: { label: "Open AI Study Planner", onClick: () => navigate("#/app/planner") } });
      };
      return;
    }

    const sessions = s.plan?.sessions || [];
    const total = s.assignments.length;
    const completed = s.assignments.filter((a) => a.completed).length;
    const open = s.assignments.filter((a) => !a.completed);
    const weekStart = startOfWeek(today), weekEnd = addDays(weekStart, 6);
    const plannedUpcoming = round1(sum(sessions.filter((x) => !x.completed && x.date >= today), (x) => x.hours));
    const plannedWeek = round1(sum(sessions.filter((x) => x.date >= weekStart && x.date <= weekEnd), (x) => x.hours));
    const streak = currentStreak(s.activity, today);
    const best = longestStreak(s.activity);
    const week = weekSeries(s.activity, today);
    const wHours = weekHours(s.activity, today);
    const goal = Number(s.prefs.weeklyGoalHours) || 10;
    const cons = consistency(s.activity, today);
    const alerts = computeAlerts(s, today);
    const recs = recommendations(s, { limit: 4, today });
    const upcoming = open.slice().sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1)).slice(0, 5);
    const avgProgress = total ? sum(s.assignments, (a) => assignmentProgress(a, sessions)) / total : 0;
    const sessionsDone = s.activity.filter((a) => a.type === "session").length;
    const focusDone = s.activity.filter((a) => a.type === "focus").length;

    root.innerHTML = `
      <section class="dash-hero card card-dark">
        <div class="dh-copy">
          <p class="eyebrow">${esc(greeting())}</p>
          <h2>Welcome back, ${esc(name)}.</h2>
          <p class="dh-sub">${open.length ? `You have ${plural(open.length, "open assignment")}${upcoming[0] ? `, and the next deadline is “${esc(upcoming[0].title)}” (${esc(dueBadgeText(upcoming[0], today))})` : ""}.` : "Every assignment is complete. Beautiful work."}</p>
          <div class="quick-actions" role="group" aria-label="Quick actions">
            <button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add assignment</button>
            <a class="btn btn-ghost on-dark" href="#/app/planner">${icon("sparkle", 18)} ${s.plan ? "View study plan" : "Generate study plan"}</a>
            <a class="btn btn-ghost on-dark" href="#/app/focus">${icon("timer", 18)} Start focus</a>
            <a class="btn btn-ghost on-dark" href="#/app/today">${icon("today", 18)} Today</a>
          </div>
        </div>
        <div class="dh-owl">${owlMarkup({ size: 128, label: "Hoot, your study assistant" })}</div>
      </section>

      <section class="stats" aria-label="Summary">
        ${stat("book", "Total assignments", total, `${open.length} open`)}
        ${stat("checkCircle", "Completed", completed, total ? `${Math.round((completed / total) * 100)}% of all assignments` : "")}
        ${stat("clock", "Planned study hours", formatHours(plannedUpcoming), s.plan ? `${formatHours(plannedWeek)} this week` : "No plan generated yet")}
        ${stat("flame", "Study streak", plural(streak.count, "day"), streak.count && !streak.activeToday ? "Study today to keep it going" : `Longest: ${plural(best, "day")}`, streak.count > 0)}
      </section>

      <div class="dash-grid">
        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Weekly progress</h2><div class="sub">Hours from completed study and focus sessions this week</div></div>
              <span class="badge ${wHours >= goal ? "badge-solid-pink" : ""}">${formatHours(wHours)} / ${formatHours(goal)} goal</span></div>
            ${barChart(week.map((d) => ({ label: DAY_SHORT[weekday(d.date)], value: d.hours, highlight: d.date === today, muted: d.future, tip: `${DAY_SHORT[weekday(d.date)]} ${fromKey(d.date).getDate()}: ${formatHours(d.hours)} studied` })), { refLine: round1(goal / Math.max(1, s.prefs.studyDays.length)), refLabel: "daily share of goal", ariaLabel: "Hours studied each day this week" })}
            <div class="mini-stats">
              <div><strong>${sessionsDone}</strong><span>study sessions done</span></div>
              <div><strong>${focusDone}</strong><span>focus sessions</span></div>
              <div><strong>${cons.pct}%</strong><span>consistency (${cons.active}/${cons.of || 0} days)</span></div>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Next recommended tasks</h2><div class="sub">${s.plan ? "From your study plan, most urgent first" : "Based on deadlines and difficulty"}</div></div><a class="btn btn-sm btn-ghost" href="#/app/today">Today ${icon("arrowRight", 15)}</a></div>
            ${recs.length ? `<ol class="rec-list">${recs.map((r, i) => `
              <li class="rec">
                <span class="rec-n">${i + 1}</span>
                <div class="rec-main"><div class="rec-title">${esc(r.assignment.title)}</div>
                  <div class="rec-meta">${subjectTag(r.assignment.subject)}${r.session ? `<span>${formatHours(r.session.hours)} session</span>` : ""}${diffMarkup(r.assignment.difficulty)}</div>
                  <div class="rec-why">${esc(r.why)}</div></div>
                ${r.session ? `<button class="btn btn-sm btn-secondary" type="button" data-done-session="${r.session.id}">${icon("check", 15)} Done</button>` : `<a class="btn btn-sm btn-secondary" href="#/app/planner">Plan</a>`}
              </li>`).join("")}</ol>` : `<p class="muted">Nothing left to recommend. You are all caught up!</p>`}
          </section>
        </div>

        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Overall progress</h2><div class="sub">Average completion across assignments</div></div></div>
            <div class="progress-overview">
              ${ring(avgProgress, { label: `${Math.round(avgProgress * 100)}%`, sub: "complete", size: 120 })}
              <ul class="po-list">
                <li><span class="dot dark"></span>${completed} completed</li>
                <li><span class="dot pink"></span>${open.filter((a) => diffDays(today, a.dueDate) <= 3).length} due within 3 days</li>
                <li><span class="dot sage"></span>${open.filter((a) => diffDays(today, a.dueDate) > 3).length} later</li>
              </ul>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Upcoming deadlines</h2></div><a class="btn btn-sm btn-ghost" href="#/app/calendar">Calendar ${icon("arrowRight", 15)}</a></div>
            ${upcoming.length ? `<ul class="deadline-list">${upcoming.map((a) => `
              <li><div class="dl-main"><div class="dl-title">${esc(a.title)}</div><div class="dl-meta">${subjectTag(a.subject)} ${dueBadge(a, today)}</div>
              <div class="progress" aria-label="${Math.round(assignmentProgress(a, sessions) * 100)}% done"><span style="width:${Math.round(assignmentProgress(a, sessions) * 100)}%"></span></div></div></li>`).join("")}</ul>` : `<p class="muted">No upcoming deadlines.</p>`}
          </section>

          <section class="card">
            <div class="card-head"><div><h2>Workload alerts</h2><div class="sub">${alerts.length ? "What needs attention and why" : "All clear"}</div></div>${alerts.length ? `<span class="badge badge-pink">${alerts.length}</span>` : ""}</div>
            ${alerts.length ? alertList(alerts.slice(0, 4)) + (alerts.length > 4 ? `<a class="btn btn-sm btn-ghost" style="margin-top:10px" href="#/app/today">See all ${alerts.length} alerts</a>` : "") : `<p class="muted">No overlapping deadlines or overloaded days. Nice and balanced.</p>`}
          </section>
        </div>
      </div>`;

    const [owl] = mountOwls(root.querySelector(".dh-owl"));
    owl.say(owlTip(s), "info");
    if (alerts.some((a) => a.level === "critical")) owl.setState("error", { revertAfter: 2400 });
    bindTooltips(root);
    bindAlertActions(root, alerts, navigate);
    root.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => openAssignmentForm()));
    root.querySelectorAll("[data-done-session]").forEach((b) => (b.onclick = () => {
      store.setSessionComplete(b.dataset.doneSession, true);
      toast({ title: "Session complete", text: "Nice work. Your progress and streak are updated.", tone: "success" });
    }));
  },
};

function dueBadgeText(a, today) {
  const d = diffDays(today, a.dueDate);
  return d < 0 ? "overdue" : d === 0 ? "due today" : d === 1 ? "due tomorrow" : `due in ${d} days`;
}

function stat(ic, label, value, sub, hot = false) {
  return `<div class="card stat ${hot ? "hot" : ""}"><span class="icon-tile">${icon(ic, 20)}</span><div><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></div></div>`;
}
