import { icon } from "../components/icons.js";
import { owlMarkup, Owl, caretPoint } from "../components/owl.js";
import { logoMarkup } from "../components/layout.js";
import { store } from "../core/store.js";
import { esc } from "../core/utils.js";
import { DAY_NAMES } from "../core/dates.js";
import { auth } from "../core/auth.js";

const GOALS = ["Stay ahead of deadlines", "Improve my grades", "Study more consistently", "Reduce stress", "Balance study and work", "Prepare for exams"];

export default {
  render(root, { navigate }) {
    const s = store.state;
    const draft = {
      name: s.profile.name || "",
      dailyHours: s.prefs.dailyHours || 3,
      studyDays: [...(s.prefs.studyDays || [1, 2, 3, 4, 5])],
      goals: [...(s.profile.goals || [])],
      weeklyGoalHours: s.prefs.weeklyGoalHours || 10,
    };
    let step = 0;
    const STEPS = 5;

    root.innerHTML = `
      <div class="onb-shell">
        <header class="onb-top">${logoMarkup(false)}<span class="muted small">${store.user?.mode === "demo" ? "Demo mode" : esc(store.user?.email || "")}</span>
          <button class="btn btn-ghost btn-sm" type="button" id="onb-exit">${icon("logout", 16)} Exit</button></header>
        <main class="onb-main">
          <div class="onb-owl">${owlMarkup({ size: 150 })}</div>
          <section class="onb-card card" aria-live="polite">
            <div class="onb-progress" aria-hidden="true"><span></span></div>
            <p class="onb-step" id="onb-step"></p>
            <form id="onb-form" novalidate><div id="onb-body"></div>
              <div class="onb-foot"><button class="btn btn-ghost" type="button" id="onb-back">${icon("chevronLeft", 18)} Back</button><button class="btn btn-primary" type="submit" id="onb-next">Continue ${icon("arrowRight", 18)}</button></div>
            </form>
          </section>
        </main>
      </div>`;

    const owl = new Owl(root.querySelector(".onb-owl .owl-wrap"));
    const body = root.querySelector("#onb-body");
    const back = root.querySelector("#onb-back");
    const next = root.querySelector("#onb-next");
    const MSG = [
      "Hi, I’m Hoot! What should I call you?",
      "How much time can you study on a typical day?",
      "Which days work best for studying?",
      "What are you hoping to achieve?",
      "All set! Let’s build your study space.",
    ];

    function draw() {
      root.querySelector(".onb-progress span").style.width = `${((step + 1) / STEPS) * 100}%`;
      root.querySelector("#onb-step").textContent = `Step ${step + 1} of ${STEPS}`;
      back.style.visibility = step === 0 ? "hidden" : "visible";
      next.innerHTML = step === STEPS - 1 ? `Go to my dashboard ${icon("arrowRight", 18)}` : `Continue ${icon("arrowRight", 18)}`;
      owl.setState(step === STEPS - 1 ? "success" : step === 1 ? "thinking" : "idle");
      owl.say(MSG[step], step === STEPS - 1 ? "success" : "info");

      if (step === 0) body.innerHTML = `
        <h1 class="onb-title">Welcome to StudyFlow AI</h1>
        <p class="muted">A few quick questions and your dashboard and study planner will be personalised for you.</p>
        <div class="field" style="margin-top:22px"><label for="onb-name">Your name</label><input id="onb-name" class="input" value="${esc(draft.name)}" placeholder="e.g. Priya" maxlength="50" autocomplete="given-name" autofocus /><div class="error" id="onb-err" hidden>Please tell us your name.</div></div>`;
      if (step === 1) body.innerHTML = `
        <h1 class="onb-title">Daily study time</h1>
        <p class="muted">The planner won’t schedule more than this on any day unless a deadline leaves no choice.</p>
        <div class="hours-pick"><output id="onb-hours-out" for="onb-hours">${draft.dailyHours}</output><span>hours per day</span></div>
        <label class="sr-only" for="onb-hours">Daily study hours</label>
        <input id="onb-hours" type="range" min="0.5" max="10" step="0.5" value="${draft.dailyHours}" />
        <div class="chip-group presets">${[1, 2, 3, 4, 6].map((h) => `<button type="button" class="chip" data-h="${h}" aria-pressed="${draft.dailyHours == h}">${h}h</button>`).join("")}</div>`;
      if (step === 2) body.innerHTML = `
        <h1 class="onb-title">Preferred study days</h1>
        <p class="muted">Pick the days you usually have time. You can change these later in Settings.</p>
        <div class="chip-group days" style="margin-top:20px" role="group" aria-label="Preferred study days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip" data-day="${d}" aria-pressed="${draft.studyDays.includes(d)}">${DAY_NAMES[d]}</button>`).join("")}</div>
        <p class="muted small" id="onb-days-sum" style="margin-top:14px"></p>
        <div class="error" id="onb-err" hidden>Choose at least one study day.</div>`;
      if (step === 3) body.innerHTML = `
        <h1 class="onb-title">Your study goals</h1>
        <p class="muted">Choose any that apply.</p>
        <div class="chip-group" style="margin-top:18px" role="group" aria-label="Study goals">${GOALS.map((g) => `<button type="button" class="chip" data-goal="${esc(g)}" aria-pressed="${draft.goals.includes(g)}">${esc(g)}</button>`).join("")}</div>
        <div class="field" style="margin-top:22px"><label for="onb-weekly">Weekly study-hour goal</label><input id="onb-weekly" class="input" type="number" min="1" max="80" step="0.5" value="${draft.weeklyGoalHours}" style="max-width:160px" /><span class="hint">Suggested from your answers: ${suggested()}h. Used for weekly progress and the Goal Getter badge.</span></div>`;
      if (step === 4) body.innerHTML = `
        <h1 class="onb-title">Nice to meet you, ${esc(draft.name)}!</h1>
        <p class="muted">Here’s how StudyFlow will plan for you:</p>
        <ul class="onb-summary">
          <li>${icon("clock", 18)} <span><strong>${draft.dailyHours}h</strong> of study a day, at most</span></li>
          <li>${icon("calendar", 18)} <span>On <strong>${draft.studyDays.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAY_NAMES[d].slice(0, 3)).join(", ")}</strong></span></li>
          <li>${icon("target", 18)} <span>Weekly goal of <strong>${draft.weeklyGoalHours}h</strong></span></li>
          ${draft.goals.length ? `<li>${icon("sparkle", 18)} <span>${esc(draft.goals.join(" · "))}</span></li>` : ""}
        </ul>
        <label class="demo-check"><input type="checkbox" id="onb-demo" /><span><strong>Start with sample assignments</strong><br /><span class="muted">Loads 8 realistic demo assignments you can edit or delete. You can also do this later.</span></span></label>`;
      wire();
      (body.querySelector("[autofocus]") || body.querySelector("input, button"))?.focus();
    }

    const suggested = () => Math.round(draft.dailyHours * draft.studyDays.length * 0.7 * 2) / 2 || 1;
    function daysSummary() {
      const el = body.querySelector("#onb-days-sum");
      if (el) el.textContent = draft.studyDays.length ? `${draft.studyDays.length} day${draft.studyDays.length > 1 ? "s" : ""} × ${draft.dailyHours}h = up to ${draft.studyDays.length * draft.dailyHours}h of study a week.` : "";
    }

    function wire() {
      const name = body.querySelector("#onb-name");
      if (name) {
        const follow = () => { if (owl.state !== "watching") owl.setState("watching"); const p = caretPoint(name); owl.lookAt(p.x, p.y, 260); };
        name.addEventListener("input", () => { draft.name = name.value; body.querySelector("#onb-err").hidden = true; name.removeAttribute("aria-invalid"); follow(); });
        name.addEventListener("focus", follow);
      }
      const range = body.querySelector("#onb-hours");
      if (range) {
        const sync = (v) => { draft.dailyHours = Number(v); range.value = v; body.querySelector("#onb-hours-out").textContent = v; body.querySelectorAll("[data-h]").forEach((c) => c.setAttribute("aria-pressed", String(Number(c.dataset.h) === Number(v)))); owl.say(v >= 6 ? "That’s ambitious! Remember to rest too." : v <= 1 ? "Small, steady steps work great." : "A solid, sustainable amount.", "info"); };
        range.oninput = () => sync(range.value);
        body.querySelectorAll("[data-h]").forEach((c) => (c.onclick = () => sync(c.dataset.h)));
      }
      body.querySelectorAll("[data-day]").forEach((c) => (c.onclick = () => {
        const d = Number(c.dataset.day);
        draft.studyDays = draft.studyDays.includes(d) ? draft.studyDays.filter((x) => x !== d) : [...draft.studyDays, d];
        c.setAttribute("aria-pressed", String(draft.studyDays.includes(d)));
        body.querySelector("#onb-err").hidden = true;
        daysSummary();
      }));
      daysSummary();
      body.querySelectorAll("[data-goal]").forEach((c) => (c.onclick = () => {
        const g = c.dataset.goal;
        draft.goals = draft.goals.includes(g) ? draft.goals.filter((x) => x !== g) : [...draft.goals, g];
        c.setAttribute("aria-pressed", String(draft.goals.includes(g)));
        if (draft.goals.includes(g)) owl.setState("wink", { revertAfter: 700 });
      }));
      const wk = body.querySelector("#onb-weekly");
      if (wk) wk.oninput = () => (draft.weeklyGoalHours = Math.min(80, Math.max(1, Number(wk.value) || 1)));
    }

    root.querySelector("#onb-form").onsubmit = (e) => {
      e.preventDefault();
      if (step === 0 && !draft.name.trim()) {
        body.querySelector("#onb-err").hidden = false;
        body.querySelector("#onb-name").setAttribute("aria-invalid", "true");
        body.querySelector("#onb-name").focus();
        owl.setState("error", { revertAfter: 1800 }); owl.say("I’d love to know your name!", "error");
        return;
      }
      if (step === 2 && !draft.studyDays.length) { body.querySelector("#onb-err").hidden = false; owl.setState("error", { revertAfter: 1800 }); return; }
      if (step === 2 && !s.profile.onboarded && draft.weeklyGoalHours === 10) draft.weeklyGoalHours = suggested();
      if (step < STEPS - 1) { step++; draw(); return; }
      const loadDemo = body.querySelector("#onb-demo")?.checked;
      store.completeOnboarding({ ...draft, studyDays: draft.studyDays.sort() });
      if (loadDemo && !store.state.assignments.length) store.loadDemoData();
      owl.setState("celebrate");
      next.disabled = true;
      setTimeout(() => navigate("#/app/dashboard"), 900);
    };
    back.onclick = () => { if (step > 0) { step--; draw(); } };
    root.querySelector("#onb-exit").onclick = () => { auth.logOut(); store.unload(); navigate("#/"); };
    draw();
    return () => owl.destroy();
  },
};
