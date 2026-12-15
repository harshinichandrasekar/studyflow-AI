import { icon } from "../components/icons.js";
import { owlMarkup, mountOwls } from "../components/owl.js";
import { toast, owlPop } from "../components/ui.js";
import { store } from "../core/store.js";
import { esc, plural, sum } from "../core/utils.js";
import { todayKey, formatDate } from "../core/dates.js";

export const FOCUS_MIN = 25;
export const BREAK_MIN = 5;
const dur = (mode) => (mode === "focus" ? FOCUS_MIN : BREAK_MIN) * 60 * 1000;

/** Timer state lives at module level so it keeps running while you visit other pages. */
const T = { mode: "focus", status: "idle", remaining: dur("focus"), endAt: 0, assignmentId: "", tick: null };
let view = null; // { root, owl }

function left() { return T.status === "running" ? Math.max(0, T.endAt - Date.now()) : T.remaining; }
const mmss = (ms) => { const t = Math.ceil(ms / 1000); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.5);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.55);
    });
  } catch {}
}

function startTicking() {
  clearInterval(T.tick);
  T.tick = setInterval(() => {
    if (T.status !== "running") return;
    if (left() <= 0) finish();
    paint();
  }, 250);
}

function finish() {
  clearInterval(T.tick);
  const was = T.mode;
  T.status = "idle";
  chime();
  document.title = "Focus Mode · StudyFlow AI";
  if (was === "focus") {
    const assignmentId = T.assignmentId || null;
    T.mode = "break"; T.remaining = dur("break");
    if (store.state) store.logFocusSession({ assignmentId, minutes: FOCUS_MIN }); // re-renders the page if open
    if (view?.root?.isConnected) { view.refresh(); view.owl.setState("celebrate", { revertAfter: 2600, base: "rest" }); }
    else owlPop("Focus session complete! Time for a short break.");
    toast({ title: "Focus session complete", text: "Logged to your progress. Enjoy a 5-minute break.", tone: "success", iconName: "timer" });
  } else {
    T.mode = "focus"; T.remaining = dur("focus");
    toast({ title: "Break’s over", text: "Ready for another focus session?", iconName: "coffee" });
    paint(true);
  }
}

function paint(full = false) {
  const ms = left();
  if (T.status === "running") document.title = `${mmss(ms)} · ${T.mode === "focus" ? "Focus" : "Break"} · StudyFlow AI`;
  if (!view?.root?.isConnected) return;
  const r = view.root;
  r.querySelector("#timer-text").textContent = mmss(ms);
  const p = 1 - ms / dur(T.mode);
  const c = r.querySelector("#timer-arc");
  c.style.strokeDashoffset = String(c.dataset.len * (1 - p));
  if (full) view.refresh();
}

export default {
  title: "Focus Mode",
  render(root, { store, params }) {
    const s = store.state;
    const pre = params?.get("a");
    if (pre && T.status === "idle" && s.assignments.some((a) => a.id === pre)) T.assignmentId = pre;
    if (T.assignmentId && !s.assignments.some((a) => a.id === T.assignmentId)) T.assignmentId = "";
    const open = s.assignments.filter((a) => !a.completed || a.id === T.assignmentId);
    const today = todayKey();
    const todayFocus = s.focus.filter((f) => f.date === today);
    const totalMin = sum(s.focus, (f) => f.minutes);
    const recent = s.focus.slice(-5).reverse();
    const byId = Object.fromEntries(s.assignments.map((a) => [a.id, a]));
    const R = 130, LEN = 2 * Math.PI * R;

    root.innerHTML = `
      <div class="focus-layout">
        <section class="focus-stage card card-dark" data-mode="${T.mode}" data-status="${T.status}" id="focus-stage">
          <div class="fs-top">
            <div class="segmented dark" role="group" aria-label="Timer type">
              <button type="button" data-mode="focus" aria-pressed="${T.mode === "focus"}" ${T.status !== "idle" ? "disabled" : ""}>Focus · ${FOCUS_MIN} min</button>
              <button type="button" data-mode="break" aria-pressed="${T.mode === "break"}" ${T.status !== "idle" ? "disabled" : ""}>Break · ${BREAK_MIN} min</button>
            </div>
            <button class="btn btn-ghost on-dark btn-sm" type="button" id="fullscreen">${icon("eye", 16)} Distraction-free</button>
          </div>
          <div class="timer">
            <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="${R}" class="t-track" /><circle id="timer-arc" cx="150" cy="150" r="${R}" class="t-arc" data-len="${LEN}" stroke-dasharray="${LEN}" stroke-dashoffset="${LEN * (left() / dur(T.mode))}" /></svg>
            <div class="timer-center">
              <div class="t-owl">${owlMarkup({ size: 96, bubble: false, label: "Hoot keeping you company" })}</div>
              <div id="timer-text" class="t-time" role="timer" aria-live="off">${mmss(left())}</div>
              <div class="t-label">${T.mode === "focus" ? (T.status === "running" ? "Focusing" : T.status === "paused" ? "Paused" : "Ready to focus") : (T.status === "running" ? "On a break" : T.status === "paused" ? "Break paused" : "Break time")}</div>
            </div>
          </div>
          <div class="fs-assign">
            <label for="focus-assignment">Working on</label>
            <select id="focus-assignment" class="select" ${T.status === "running" ? "disabled" : ""}>
              <option value="">General study (no assignment)</option>
              ${open.map((a) => `<option value="${a.id}" ${a.id === T.assignmentId ? "selected" : ""}>${esc(a.title)} · ${esc(a.subject)}</option>`).join("")}
            </select>
          </div>
          <div class="fs-controls">
            ${T.status === "idle" ? `<button class="btn btn-primary btn-lg" type="button" data-act="start">${icon("play", 18)} Start</button>` : ""}
            ${T.status === "running" ? `<button class="btn btn-primary btn-lg" type="button" data-act="pause">${icon("pause", 18)} Pause</button>` : ""}
            ${T.status === "paused" ? `<button class="btn btn-primary btn-lg" type="button" data-act="resume">${icon("play", 18)} Resume</button>` : ""}
            <button class="btn btn-ghost on-dark btn-lg" type="button" data-act="reset" ${T.status === "idle" && T.remaining === dur(T.mode) ? "disabled" : ""}>${icon("reset", 18)} Reset</button>
          </div>
          <p class="fs-note">${T.mode === "focus" ? "One task, no tabs, phone face down. Hoot will let you know when it’s break time." : "Stand up, stretch, drink some water."}</p>
        </section>

        <aside class="focus-side">
          <section class="card">
            <div class="card-head"><div><h2>Focus sessions</h2><div class="sub">Completed ${FOCUS_MIN}-minute sessions</div></div></div>
            <div class="fstats">
              <div><strong>${todayFocus.length}</strong><span>today</span></div>
              <div><strong>${s.focus.length}</strong><span>all time</span></div>
              <div><strong>${(totalMin / 60).toFixed(totalMin % 60 ? 1 : 0)}h</strong><span>focused</span></div>
            </div>
            <div class="pomodots" aria-label="${plural(todayFocus.length, "session")} today">${Array.from({ length: Math.max(4, todayFocus.length) }, (_, i) => `<i class="${i < todayFocus.length ? "on" : ""}"></i>`).join("")}</div>
          </section>
          <section class="card">
            <div class="card-head"><div><h2>Recent</h2></div></div>
            ${recent.length ? `<ul class="done-list">${recent.map((f) => `<li>${icon("timer", 18)}<div><strong>${esc(byId[f.assignmentId]?.title || "General study")}</strong><span>${f.minutes} min · ${esc(formatDate(f.date))} ${esc(new Date(f.completedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))}</span></div></li>`).join("")}</ul>` : `<p class="muted">Your completed focus sessions will appear here and count toward your streak and weekly goal.</p>`}
          </section>
        </aside>
      </div>`;

    const [owl] = mountOwls(root.querySelector(".t-owl"), { followPointer: false });
    const owlFor = () => (T.status === "running" ? (T.mode === "focus" ? "focus" : "rest") : T.mode === "break" ? "rest" : "idle");
    owl.setState(owlFor(), { base: owlFor() });
    view = { root, owl, refresh: () => this.render(root, { store, params: null }) };

    root.querySelector("#focus-assignment").onchange = (e) => (T.assignmentId = e.target.value);
    root.querySelectorAll("[data-mode]").forEach((b) => { if (b.tagName === "BUTTON") b.onclick = () => { if (T.status !== "idle") return; T.mode = b.dataset.mode; T.remaining = dur(T.mode); view.refresh(); }; });
    root.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => {
      const act = b.dataset.act;
      if (act === "start" || act === "resume") { T.status = "running"; T.endAt = Date.now() + T.remaining; startTicking(); }
      if (act === "pause") { T.remaining = left(); T.status = "paused"; clearInterval(T.tick); document.title = "Paused · Focus Mode · StudyFlow AI"; }
      if (act === "reset") { clearInterval(T.tick); T.status = "idle"; T.remaining = dur(T.mode); document.title = "Focus Mode · StudyFlow AI"; }
      view.refresh();
      root.querySelector(`[data-act="${act === "start" || act === "resume" ? "pause" : act === "pause" ? "resume" : "start"}"]`)?.focus();
    }));
    root.querySelector("#fullscreen").onclick = () => {
      const el = root.querySelector("#focus-stage");
      if (document.fullscreenElement) document.exitFullscreen();
      else el.requestFullscreen?.().catch(() => toast({ title: "Full screen isn’t available here" }));
    };
    if (T.status === "running") startTicking();
    return () => { view = null; };
  },
};
