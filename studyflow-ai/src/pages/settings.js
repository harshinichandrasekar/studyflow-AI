import { icon } from "../components/icons.js";
import { toast, confirmDialog } from "../components/ui.js";
import { esc, plural } from "../core/utils.js";
import { DAY_NAMES } from "../core/dates.js";
import { auth } from "../core/auth.js";
import { logout } from "../main.js";

const GOALS = ["Stay ahead of deadlines", "Improve my grades", "Study more consistently", "Reduce stress", "Balance study and work", "Prepare for exams"];

export default {
  title: "Settings",
  render(root, { store, navigate }) {
    const s = store.state;
    const p = s.prefs;
    const mode = store.user?.mode;
    root.innerHTML = `
      <div class="settings">
        <nav class="settings-nav card" aria-label="Settings sections">
          ${[["profile", "user", "Student profile"], ["study", "clock", "Study time"], ["prefs", "sparkle", "Study preferences"], ["notify", "bell", "Notifications"], ["data", "database", "Data management"]].map(([id, ic, l]) => `<a href="#set-${id}" data-jump="set-${id}">${icon(ic, 17)} ${l}</a>`).join("")}
        </nav>
        <div class="settings-body">
          <form class="card set-section" id="set-profile" novalidate>
            <h2>Student profile</h2><p class="muted">How StudyFlow greets you and what you’re working toward.</p>
            <div class="form-grid">
              <div class="field"><label for="st-name">Name</label><input id="st-name" class="input" name="name" value="${esc(s.profile.name)}" maxlength="50" required /><div class="error" hidden data-err="name">Please enter your name.</div></div>
              <div class="field"><label for="st-email">Account</label><input id="st-email" class="input" value="${esc(mode === "demo" ? "Demo mode (no account)" : store.user?.email || "")}" disabled /><span class="hint">${mode === "demo" ? "Demo data lives only in this browser." : mode === "google" ? "Signed in with Google." : "Local account. Password stored only as a salted hash."}</span></div>
              <fieldset class="field full"><legend class="label">Study goals</legend><div class="chip-group">${GOALS.map((g) => `<button type="button" class="chip" data-goal="${esc(g)}" aria-pressed="${s.profile.goals?.includes(g)}">${esc(g)}</button>`).join("")}</div></fieldset>
            </div>
            <div class="set-foot"><button class="btn btn-dark" type="submit">Save profile</button></div>
          </form>

          <form class="card set-section" id="set-study" novalidate>
            <h2>Study time</h2><p class="muted">The planner never schedules more than your daily limit unless a deadline leaves no other option.</p>
            <div class="field"><label for="st-hours">Daily study-hour limit: <strong id="st-hours-out">${p.dailyHours}h</strong></label><input id="st-hours" type="range" min="0.5" max="10" step="0.5" value="${p.dailyHours}" aria-describedby="st-hours-out" /></div>
            <fieldset class="field" style="margin-top:16px"><legend class="label">Preferred study days</legend><div class="chip-group" id="st-days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" class="chip" data-day="${d}" aria-pressed="${p.studyDays.includes(d)}">${DAY_NAMES[d].slice(0, 3)}</button>`).join("")}</div><div class="error" hidden id="st-days-err">Choose at least one study day.</div></fieldset>
            <div class="field" style="margin-top:16px"><label for="st-goal">Weekly study goal (hours)</label><input id="st-goal" class="input" type="number" min="1" max="80" step="0.5" value="${p.weeklyGoalHours}" style="max-width:160px" /></div>
            <div class="set-foot"><button class="btn btn-dark" type="submit">Save study time</button></div>
          </form>

          <form class="card set-section" id="set-prefs" novalidate>
            <h2>Study preferences</h2><p class="muted">Fine-tune how the AI Study Planner Prototype splits up work.</p>
            <div class="form-grid">
              <div class="field"><label for="st-max">Longest study session</label><select id="st-max" class="select">${[1, 1.5, 2, 2.5, 3].map((h) => `<option value="${h}" ${p.maxSessionHours == h ? "selected" : ""}>${h} hours</option>`).join("")}</select><span class="hint">Hard assignments use blocks of at most 1.5h.</span></div>
              <div class="field"><label for="st-buffer">Finish before the deadline</label><select id="st-buffer" class="select">${[[0, "On the due date"], [1, "1 day early"], [2, "2 days early"]].map(([v, l]) => `<option value="${v}" ${p.bufferDays == v ? "selected" : ""}>${l}</option>`).join("")}</select><span class="hint">A buffer leaves time for surprises.</span></div>
            </div>
            <div class="set-foot"><button class="btn btn-dark" type="submit">Save preferences</button></div>
          </form>

          <form class="card set-section" id="set-notify">
            <h2>Notifications</h2><p class="muted">In-app messages are always gentle. Browser notifications are optional.</p>
            ${[["achievements", "Achievement celebrations", "Show the owl celebration when you earn a badge."], ["workload", "Workload alerts", "Highlight overloaded days and overlapping deadlines."], ["deadlines", "Deadline reminders", "A reminder when something is due today or tomorrow."], ["browser", "Browser notifications", "One daily system notification for upcoming deadlines (needs permission)."]]
              .map(([k, t, d]) => `<label class="switch-row"><span><strong>${t}</strong><span class="muted">${d}</span></span><span class="switch"><input type="checkbox" data-notify="${k}" ${p.notify[k] ? "checked" : ""} /><span class="track"></span></span></label>`).join("")}
          </form>

          <section class="card set-section" id="set-data">
            <h2>Data management</h2><p class="muted">Everything is saved in this browser (localStorage). Nothing is uploaded.</p>
            <div class="data-actions">
              <div><strong>Load demo data</strong><p class="muted">Adds ${8} realistic sample assignments. Your existing data is kept.</p><button class="btn btn-secondary" type="button" id="d-load">${icon("database", 17)} Load Demo Data</button></div>
              <div><strong>Reset demo</strong><p class="muted">Replaces assignments with fresh sample data and clears your plan, focus history, streak and badges. Profile and preferences are kept.</p><button class="btn btn-danger" type="button" id="d-reset">${icon("reset", 17)} Reset Demo</button></div>
              <div><strong>Export</strong><p class="muted">Download a JSON backup of your data.</p><button class="btn btn-secondary" type="button" id="d-export">${icon("download", 17)} Export JSON</button></div>
              <div><strong>Clear all data</strong><p class="muted">Permanently deletes all assignments, plans, progress, badges and your profile on this device.</p><button class="btn btn-danger" type="button" id="d-clear">${icon("trash", 17)} Clear All Data</button></div>
            </div>
            <div class="set-foot split"><span class="muted small">${plural(s.assignments.length, "assignment")} · ${plural(s.focus.length, "focus session")} · ${plural(Object.keys(s.achievements).length, "badge")}</span><button class="btn btn-ghost" type="button" id="d-logout">${icon("logout", 17)} Log out</button></div>
          </section>
        </div>
      </div>`;

    const $ = (q) => root.querySelector(q);
    root.querySelectorAll("[data-jump]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); $(`#${a.dataset.jump}`).scrollIntoView({ behavior: "smooth", block: "start" }); }));
    root.querySelectorAll(".chip").forEach((c) => (c.onclick = () => c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"))));

    $("#set-profile").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#st-name").value.trim();
      $('[data-err="name"]').hidden = !!name;
      if (!name) { $("#st-name").setAttribute("aria-invalid", "true"); $("#st-name").focus(); return; }
      store.updateProfile({ name, goals: [...root.querySelectorAll("[data-goal][aria-pressed=true]")].map((b) => b.dataset.goal) });
      toast({ title: "Profile saved", tone: "success" });
    };
    $("#st-hours").oninput = (e) => ($("#st-hours-out").textContent = `${e.target.value}h`);
    $("#set-study").onsubmit = (e) => {
      e.preventDefault();
      const days = [...root.querySelectorAll("#st-days [aria-pressed=true]")].map((b) => Number(b.dataset.day));
      $("#st-days-err").hidden = days.length > 0;
      if (!days.length) return;
      const goal = Math.min(80, Math.max(1, Number($("#st-goal").value) || 10));
      store.updatePrefs({ dailyHours: Number($("#st-hours").value), studyDays: days, weeklyGoalHours: goal });
      toast({ title: "Study time saved", text: s.plan ? "Regenerate your plan to apply the new limits." : "", tone: "success", action: s.plan ? { label: "Open planner", onClick: () => navigate("#/app/planner") } : null });
    };
    $("#set-prefs").onsubmit = (e) => {
      e.preventDefault();
      store.updatePrefs({ maxSessionHours: Number($("#st-max").value), bufferDays: Number($("#st-buffer").value) });
      toast({ title: "Preferences saved", tone: "success" });
    };
    root.querySelectorAll("[data-notify]").forEach((cb) => (cb.onchange = async () => {
      const k = cb.dataset.notify;
      if (k === "browser" && cb.checked) {
        if (!("Notification" in window)) { cb.checked = false; return toast({ title: "Not supported", text: "This browser doesn’t support notifications.", tone: "warning" }); }
        const perm = await Notification.requestPermission();
        if (perm !== "granted") { cb.checked = false; return toast({ title: "Permission not granted", text: "Allow notifications for this site in your browser settings.", tone: "warning" }); }
      }
      store.updatePrefs({ notify: { [k]: cb.checked } });
      toast({ title: "Notification preference saved", tone: "success", timeout: 2000 });
    }));

    $("#d-load").onclick = () => {
      const n = store.loadDemoData();
      toast({ title: n ? "Demo data loaded" : "Demo data already loaded", text: n ? `${plural(n, "sample assignment")} added.` : "All sample assignments are already in your list.", tone: "success" });
    };
    $("#d-reset").onclick = async () => {
      if (await confirmDialog({ title: "Reset demo?", text: "This replaces your assignments with fresh sample data and clears your study plan, focus history, streak and badges. Your profile and preferences stay.", confirmLabel: "Reset demo", danger: true })) {
        store.resetDemo();
        toast({ title: "Demo reset", text: "Fresh sample assignments are ready.", tone: "success" });
      }
    };
    $("#d-export").onclick = () => {
      const blob = new Blob([store.exportData()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `studyflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $("#d-clear").onclick = async () => {
      if (await confirmDialog({ title: "Clear all data?", text: "This permanently deletes every assignment, plan, focus session, streak, badge and your profile on this device. It cannot be undone.", confirmLabel: "Delete everything", danger: true, requireText: "DELETE" })) {
        store.clearAllData();
        toast({ title: "All data cleared", text: "Let’s set things up again.", iconName: "trash" });
        navigate("#/onboarding");
      }
    };
    $("#d-logout").onclick = () => logout();
    void auth;
  },
};
