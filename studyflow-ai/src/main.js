/** StudyFlow AI entry point: hash router, auth guards, app shell, global events. */
import { auth } from "./core/auth.js";
import { store } from "./core/store.js";
import { storage } from "./core/storage.js";
import { renderShell, updateShell } from "./components/layout.js";
import { celebrate, toast, owlPop } from "./components/ui.js";
import { ACHIEVEMENTS } from "./core/achievements.js";
import { hideTip } from "./components/charts.js";
import { checkDeadlineNotifications } from "./core/notifications.js";

import landing from "./pages/landing.js";
import authPage from "./pages/auth.js";
import onboarding from "./pages/onboarding.js";
import dashboard from "./pages/dashboard.js";
import today from "./pages/today.js";
import assignments from "./pages/assignments.js";
import planner from "./pages/planner.js";
import calendar from "./pages/calendar.js";
import focus from "./pages/focus.js";
import achievements from "./pages/achievements.js";
import settings from "./pages/settings.js";

export const APP_PAGES = { dashboard, today, assignments, planner, calendar, focus, achievements, settings };

const app = document.getElementById("app");
let cleanup = null;
let current = { kind: null, page: null };

export function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function ensureUser() {
  const user = auth.session();
  if (!user) { if (store.userId) store.unload(); return null; }
  if (store.userId !== user.id) store.load(user);
  return user;
}

function parse() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, query = ""] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  return { parts, params: new URLSearchParams(query) };
}

function render() {
  const { parts, params } = parse();
  hideTip();
  if (typeof cleanup === "function") { try { cleanup(); } catch {} }
  cleanup = null;
  const user = ensureUser();
  const top = parts[0] || "";

  if (top === "" || top === "home") {
    current = { kind: "landing" };
    document.title = "StudyFlow AI · Plan Smarter. Study Better. Achieve More.";
    cleanup = landing.render(app, { user, navigate });
    return;
  }
  if (top === "login" || top === "signup") {
    if (user) return navigate(store.state.profile.onboarded ? "#/app/dashboard" : "#/onboarding");
    current = { kind: "auth" };
    cleanup = authPage.render(app, { mode: top, navigate });
    return;
  }
  if (!user) return navigate("#/login");
  if (top === "onboarding") {
    current = { kind: "onboarding" };
    document.title = "Welcome · StudyFlow AI";
    cleanup = onboarding.render(app, { user, navigate });
    return;
  }
  if (top === "app") {
    if (!store.state.profile.onboarded) return navigate("#/onboarding");
    const name = APP_PAGES[parts[1]] ? parts[1] : "dashboard";
    if (current.kind !== "app" || !app.querySelector("#page")) renderShell(app, { navigate, onLogout: logout });
    current = { kind: "app", page: name, params };
    updateShell(name);
    renderPage();
    return;
  }
  navigate("#/");
}

function renderPage() {
  const page = APP_PAGES[current.page];
  const el = app.querySelector("#page");
  if (!el) return;
  if (typeof cleanup === "function") { try { cleanup(); } catch {} }
  document.title = `${page.title} · StudyFlow AI`;
  cleanup = page.render(el, { navigate, params: current.params, store });
}

export function logout() {
  auth.logOut();
  store.unload();
  toast({ title: "Logged out", text: "See you at your next study session.", iconName: "logout" });
  navigate("#/");
}

// Re-render the visible app page whenever data changes.
store.subscribe((state, changed) => {
  if (current.kind !== "app") return;
  const el = app.querySelector("#page");
  const y = window.scrollY;
  const active = document.activeElement?.id;
  updateShell(current.page);
  const page = APP_PAGES[current.page];
  if (page.update) page.update(el, { navigate, params: current.params, store, changed });
  else renderPage();
  window.scrollTo(0, y);
  if (active) document.getElementById(active)?.focus({ preventScroll: true });
});

store.onEvent((evt) => {
  if (evt.type === "achievement") {
    const a = ACHIEVEMENTS.find((x) => x.id === evt.id);
    if (!a) return;
    if (store.state?.prefs.notify.achievements !== false) celebrate({ title: a.title, text: a.desc.replace(/\.$/, "") + " ✓", iconName: a.icon });
    else toast({ title: `Badge earned: ${a.title}`, text: a.desc, tone: "achievement" });
  }
  if (evt.type === "assignment-complete") {
    const a = store.state?.assignments.find((x) => x.id === evt.id);
    owlPop(a ? `Hoo-ray! “${a.title}” is done!` : "Great job!", "celebrate", 3400);
  }
  if (evt.type === "error") toast({ title: "Something went wrong", text: evt.message, tone: "warning" });
});

window.addEventListener("hashchange", render);
window.addEventListener("storage", (e) => {
  // Keep tabs in sync: reload data if another tab changed this user's collections.
  if (store.userId && e.key && e.key.startsWith(`sf:v1:${store.userId}:`)) { store.load(store.user); render(); }
});

if (!storage.available()) {
  app.innerHTML = `<div style="padding:40px;max-width:560px;margin:auto"><h1>Storage is blocked</h1><p>StudyFlow AI saves your data in this browser. Please allow site storage (or leave private browsing) and reload.</p></div>`;
} else {
  render();
  if (auth.session()) setTimeout(() => store.state && checkDeadlineNotifications(store.state), 1200);
}
