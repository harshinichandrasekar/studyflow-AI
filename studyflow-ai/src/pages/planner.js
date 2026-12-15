import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { emptyState, activateEmptyOwls, openModal, toast } from "../components/ui.js";
import { openAssignmentForm } from "../components/assignmentForm.js";
import { esc, plural, round1, sum } from "../core/utils.js";
import { todayKey, addDays, formatDate, formatLong, formatHours, weekday, DAY_SHORT, rangeKeys, diffDays } from "../core/dates.js";
import { plannerLabel, dayLoads } from "../planner/index.js";
import { assignmentProgress, remainingHours } from "../core/workload.js";
import { subjectTag, diffMarkup, dueBadge } from "./shared.js";

let busy = false;
let showPast = false;

export default {
  title: "AI Study Planner",
  render(root, { store, navigate }) {
    const s = store.state;
    const info = plannerLabel();
    const today = todayKey();
    const byId = Object.fromEntries(s.assignments.map((a) => [a.id, a]));
    const open = s.assignments.filter((a) => !a.completed);
    const plan = s.plan;
    const sessions = plan?.sessions || [];
    const limit = s.prefs.dailyHours;
    const loads = dayLoads(sessions);
    const over = Object.keys(loads).filter((k) => loads[k] > limit + 1e-9);

    const header = `
      <section class="planner-hero card">
        <div class="ph-copy">
          <span class="badge badge-pink">${icon("sparkle", 13)} ${esc(info.name)}</span>
          <h2>Your personalised study schedule</h2>
          <p class="muted">${esc(info.summary)}</p>
          <ul class="rules">
            <li>${icon("clock", 16)} Earliest deadlines first</li>
            <li>${icon("zap", 16)} Harder work gets shorter, earlier blocks</li>
            <li>${icon("layers", 16)} Big tasks split into sessions of up to ${formatHours(s.prefs.maxSessionHours)}</li>
            <li>${icon("calendar", 16)} ${formatHours(limit)} a day on ${s.prefs.studyDays.slice().sort().map((d) => DAY_SHORT[d]).join(", ")} <a class="link-btn" href="#/app/settings">change</a></li>
          </ul>
          <div class="ph-actions">
            <button class="btn btn-primary btn-lg" type="button" id="gen" ${busy || !open.length ? "disabled" : ""}>${busy ? `<span class="spinner"></span> Planning…` : `${icon("sparkle", 19)} ${plan ? "Regenerate study plan" : "Generate Study Plan"}`}</button>
            ${plan ? `<span class="muted small">Last generated ${esc(new Date(plan.generatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }))}. Completed sessions are kept when you regenerate.</span>` : ""}
          </div>
        </div>
        <div class="ph-owl">${owlMarkup({ size: 150, label: "Hoot planning your schedule" })}</div>
      </section>`;

    if (!s.assignments.length) {
      root.innerHTML = header + `<section class="card">${emptyState({ title: "Nothing to plan yet", text: "Your study journey starts here! Add assignments first, then generate a plan that fits your study time.", actions: `<button class="btn btn-primary" type="button" data-add>${icon("plus", 18)} Add assignment</button><button class="btn btn-secondary" type="button" data-demo>${icon("database", 18)} Load demo data</button>` })}</section>`;
      bind();
      activateEmptyOwls(root);
      return;
    }

    if (!plan) {
      root.innerHTML = header + `<section class="card">${emptyState({ title: "Ready when you are", text: `You have ${plural(open.length, "open assignment")} with ${formatHours(sum(open, (a) => remainingHours(a, [])))} of estimated work. Press Generate Study Plan and every session will come with an explanation.`, owlState: "planning" })}</section>`;
      bind();
      activateEmptyOwls(root);
      return;
    }

    const visible = sessions.filter((x) => showPast || x.date >= today || !x.completed);
    const days = [...new Set(visible.map((x) => x.date))].sort();
    const pastDone = sessions.filter((x) => x.date < today && x.completed).length;
    const strip = rangeKeys(today, addDays(today, 13));
    const maxLoad = Math.max(limit, ...strip.map((k) => loads[k] || 0));
    const doneHours = round1(sum(sessions.filter((x) => x.completed), (x) => x.hours));
    const totalHours = round1(sum(sessions, (x) => x.hours));

    root.innerHTML = header + `
      ${s.meta.planStale ? `<div class="alert stale" data-level="warning" role="status"><span class="alert-icon">${icon("reset", 16)}</span><div class="alert-body"><div class="alert-title">Your plan may be out of date</div><div class="alert-text">Assignments or study preferences changed since this plan was generated. Regenerate to include the changes. Completed sessions are kept.</div></div><button class="btn btn-sm btn-dark" type="button" data-regen>Regenerate</button></div>` : ""}

      <div class="planner-grid">
        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Next 14 days</h2><div class="sub">Planned hours per day against your ${formatHours(limit)} limit</div></div>
              ${over.length ? `<span class="badge badge-solid-pink">${icon("alert", 13)} ${plural(over.length, "overloaded day")}</span>` : `<span class="badge">${icon("check", 13)} Within limits</span>`}</div>
            <div class="load-strip" role="list">
              ${strip.map((k) => { const h = loads[k] || 0; const isOver = h > limit + 1e-9; const pref = s.prefs.studyDays.includes(weekday(k));
                return `<a role="listitem" class="ls-day ${isOver ? "over" : ""} ${k === today ? "today" : ""} ${pref ? "" : "off"}" href="#plan-${k}" title="${esc(formatDate(k))}: ${formatHours(h)} planned${isOver ? " (over limit)" : ""}">
                  <span class="ls-bar"><span style="height:${(h / maxLoad) * 100}%"></span><i style="bottom:${(limit / maxLoad) * 100}%"></i></span>
                  <span class="ls-h">${h ? formatHours(h) : "–"}</span><span class="ls-d">${DAY_SHORT[weekday(k)].slice(0, 2)}<b>${Number(k.slice(8))}</b></span></a>`; }).join("")}
            </div>
          </section>

          <section class="plan-days" aria-label="Day-by-day schedule">
            <div class="pd-head"><h2>Day-by-day plan</h2>
              ${pastDone ? `<button class="btn btn-sm btn-ghost" type="button" data-past>${showPast ? "Hide" : "Show"} ${pastDone} past completed</button>` : ""}</div>
            ${days.length ? days.map((d) => dayBlock(d)).join("") : `<div class="card">${emptyState({ title: "All planned sessions are done", text: "Great work! Add new assignments or regenerate when things change.", owlState: "celebrate", size: 110 })}</div>`}
          </section>
        </div>

        <div class="col">
          <section class="card">
            <div class="card-head"><div><h2>Why this plan</h2><div class="sub">How the planner made its decisions</div></div></div>
            <ul class="notes">${(plan.notes || []).map((n) => `<li class="${n.type}">${icon(n.type === "warning" ? "alert" : "info", 16)}<span>${esc(n.text)}</span></li>`).join("") || `<li class="info">${icon("info", 16)}<span>No open work needed planning.</span></li>`}</ul>
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Assignment progress</h2><div class="sub">${formatHours(doneHours)} of ${formatHours(totalHours)} planned hours done</div></div></div>
            <ul class="ap-list">
              ${s.assignments.slice().sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate < b.dueDate ? -1 : 1)).map((a) => {
                const p = Math.round(assignmentProgress(a, sessions) * 100);
                const mine = sessions.filter((x) => x.assignmentId === a.id);
                return `<li class="${a.completed ? "is-done" : ""}"><div class="ap-top"><strong>${esc(a.title)}</strong><span>${p}%</span></div>
                  <div class="progress ${a.completed ? "pink" : ""}"><span style="width:${p}%"></span></div>
                  <div class="ap-meta">${subjectTag(a.subject)} ${dueBadge(a, today)} <span class="muted">${a.completed ? "Completed" : `${mine.filter((x) => x.completed).length}/${mine.length} sessions`}</span></div></li>`; }).join("")}
            </ul>
          </section>
        </div>
      </div>`;

    function dayBlock(d) {
      const list = visible.filter((x) => x.date === d);
      const h = loads[d] || 0;
      const isOver = h > limit + 1e-9;
      const rel = diffDays(today, d);
      return `<section class="day-block card ${isOver ? "over" : ""} ${d === today ? "is-today" : ""}" id="plan-${d}" aria-labelledby="dh-${d}">
        <header class="day-head"><div><h3 id="dh-${d}">${esc(formatLong(d))}</h3><span class="muted small">${rel === 0 ? "Today" : rel === 1 ? "Tomorrow" : rel < 0 ? `${-rel} day${rel === -1 ? "" : "s"} ago` : `In ${rel} days`}</span></div>
          <div class="day-load"><span class="${isOver ? "over-text" : ""}">${formatHours(h)} / ${formatHours(limit)}</span>${isOver ? `<span class="badge badge-solid-pink">${icon("alert", 13)} Overloaded</span>` : ""}</div></header>
        <ul class="plan-sessions">${list.map((x) => sessionItem(x)).join("")}</ul>
      </section>`;
    }
    function sessionItem(x) {
      const a = byId[x.assignmentId];
      return `<li class="ps ${x.completed ? "done" : ""} ${x.overload ? "flag" : ""}">
        <button class="check-btn" type="button" data-toggle="${x.id}" aria-pressed="${x.completed}" aria-label="${x.completed ? "Mark session not done" : "Mark session complete"}: ${esc(a?.title || "")}, part ${x.part}">${icon(x.completed ? "checkCircle" : "circle", 24)}</button>
        <div class="ps-main">
          <div class="ps-title">${esc(a?.title || "Removed assignment")}</div>
          <div class="ps-meta">${a ? subjectTag(a.subject) : ""}<span>${icon("clock", 14)} ${formatHours(x.hours)}</span><span>Part ${x.part} of ${x.parts}</span>${a ? diffMarkup(a.difficulty) : ""}${x.moved ? `<span class="badge badge-outline">${icon("move", 12)} Moved by you</span>` : ""}${x.completed ? `<span class="badge">${icon("check", 12)} Done</span>` : ""}</div>
          <details class="why"><summary>Why this was scheduled here</summary><ul>${(x.reason || []).map((r) => `<li>${esc(r)}</li>`).join("")}${x.moved ? `<li>You moved this session to ${esc(formatDate(x.date))}.</li>` : ""}</ul></details>
        </div>
        ${!x.completed ? `<button class="btn btn-sm btn-secondary" type="button" data-move="${x.id}">${icon("move", 15)} Move</button>` : ""}
      </li>`;
    }

    bind();

    function bind() {
      const [owl] = mountOwls(root.querySelector(".ph-owl"));
      if (busy) owl.setState("planning");
      else if (!plan) owl.say("Ready to plan your week?", "info");
      else owl.say(over.length ? `${plural(over.length, "day")} over your limit. Try moving a session.` : "Your week looks balanced!", "info");
      root.querySelector("#gen")?.addEventListener("click", generate);
      root.querySelector("[data-regen]")?.addEventListener("click", generate);
      root.querySelector("[data-add]")?.addEventListener("click", () => openAssignmentForm());
      root.querySelector("[data-demo]")?.addEventListener("click", () => { store.loadDemoData(); toast({ title: "Demo data loaded", tone: "success" }); });
      root.querySelector("[data-past]")?.addEventListener("click", () => { showPast = !showPast; navigate("#/app/planner"); });
      root.querySelectorAll("[data-toggle]").forEach((b) => (b.onclick = () => {
        const x = sessions.find((y) => y.id === b.dataset.toggle);
        store.setSessionComplete(x.id, !x.completed);
        if (!x.completed) toast({ title: "Session complete", text: `${byId[x.assignmentId]?.title || ""} · part ${x.part}`, tone: "success" });
      }));
      root.querySelectorAll("[data-move]").forEach((b) => (b.onclick = () => openMove(sessions.find((y) => y.id === b.dataset.move))));

      async function generate() {
        if (busy) return;
        busy = true;
        const btn = root.querySelector("#gen");
        if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> Planning…`; }
        owl.setState("planning");
        owl.say("Weighing deadlines, difficulty and your free time…", "info");
        try {
          await new Promise((r) => setTimeout(r, 1100)); // let Hoot finish thinking; planning itself is instant
          busy = false;
          const result = await store.generatePlan();
          const n = result.sessions.filter((x) => !x.completed).length;
          toast({ title: plan ? "Study plan regenerated" : "Study plan generated", text: `${plural(n, "session")} scheduled${result.overloaded.length ? `, ${plural(result.overloaded.length, "day")} over your limit` : ""}.`, tone: "success", iconName: "sparkle" });
        } catch (err) {
          busy = false;
          toast({ title: "Couldn’t generate the plan", text: err.message, tone: "warning" });
          navigate("#/app/planner");
        }
      }
    }

    function openMove(x) {
      const a = byId[x.assignmentId];
      const suggestions = rangeKeys(today, addDays(today, 20))
        .filter((k) => k !== x.date && k <= (a?.dueDate || "9999") && s.prefs.studyDays.includes(weekday(k)) && (loads[k] || 0) + x.hours <= limit + 1e-9)
        .slice(0, 6);
      const { el, close } = openModal({
        title: "Move study session",
        subtitle: `${a?.title || ""} · ${formatHours(x.hours)} · currently ${formatDate(x.date)}`,
        size: "sm",
        body: `
          ${suggestions.length ? `<p class="label" style="margin-bottom:8px">Days with room for this session</p><div class="chip-group" role="group" aria-label="Suggested days">${suggestions.map((k) => `<button class="chip" type="button" data-day="${k}" aria-pressed="false">${esc(formatDate(k))} · ${formatHours(limit - (loads[k] || 0))} free</button>`).join("")}</div>` : `<p class="muted">No preferred day before the deadline has enough free time. You can still pick a date below.</p>`}
          <div class="field" style="margin-top:18px"><label for="move-date">Or choose a date</label><input id="move-date" class="input" type="date" min="${today}" value="${x.date}" /></div>
          <p class="hint muted small" id="move-hint" style="margin-top:8px"></p>`,
        footer: `<button class="btn btn-secondary" type="button" data-close>Cancel</button><button class="btn btn-primary" type="button" id="move-save">Move session</button>`,
      });
      const input = el.querySelector("#move-date");
      const hint = el.querySelector("#move-hint");
      const update = () => {
        const k = input.value;
        el.querySelectorAll("[data-day]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.day === k)));
        if (!k) { hint.textContent = ""; return; }
        const after = round1((loads[k] || 0) + (k === x.date ? 0 : x.hours));
        const msgs = [`${formatDate(k)} would have ${formatHours(after)} planned.`];
        if (after > limit) msgs.push(`That is over your ${formatHours(limit)} daily limit.`);
        if (a && k > a.dueDate) msgs.push("This is after the assignment is due!");
        else if (a && k === a.dueDate) msgs.push("This is the due date itself, which leaves no buffer.");
        if (!s.prefs.studyDays.includes(weekday(k))) msgs.push("It is not one of your preferred study days.");
        hint.textContent = msgs.join(" ");
        hint.classList.toggle("warn", msgs.length > 1);
      };
      el.querySelectorAll("[data-day]").forEach((c) => (c.onclick = () => { input.value = c.dataset.day; update(); }));
      input.oninput = update;
      update();
      el.querySelector("#move-save").onclick = () => {
        const k = input.value;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) { input.setAttribute("aria-invalid", "true"); input.focus(); return; }
        if (k === x.date) { close(); return; }
        store.moveSession(x.id, k);
        close();
        toast({ title: "Session moved", text: `${a?.title || "Session"} is now on ${formatDate(k)}.`, tone: "success", iconName: "move" });
      };
    }
  },
};
