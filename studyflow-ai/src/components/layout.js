/** App shell: sidebar navigation, top bar, mobile drawer and the owl assistant card. */
import { icon } from "./icons.js";
import { owlMarkup, mountOwls } from "./owl.js";
import { store } from "../core/store.js";
import { esc } from "../core/utils.js";
import { formatLong, todayKey } from "../core/dates.js";
import { openAssignmentForm } from "./assignmentForm.js";
import { computeAlerts } from "../core/workload.js";
import { owlTip } from "../core/owlTips.js";

export const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "today", label: "Today", icon: "today" },
  { id: "assignments", label: "Assignments", icon: "book" },
  { id: "planner", label: "Study Plan", icon: "sparkle" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "focus", label: "Focus Mode", icon: "timer" },
  { id: "achievements", label: "Achievements", icon: "trophy" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export const logoMarkup = (dark = false) => `
  <span class="logo ${dark ? "logo-dark" : ""}"><span class="logo-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="10" fill="${dark ? "#DDE6DA" : "#12302A"}"/><circle cx="12" cy="14" r="4.6" fill="${dark ? "#12302A" : "#DDE6DA"}"/><circle cx="20" cy="14" r="4.6" fill="${dark ? "#12302A" : "#DDE6DA"}"/><circle cx="12.4" cy="14.4" r="1.9" fill="${dark ? "#DDE6DA" : "#12302A"}"/><circle cx="20.4" cy="14.4" r="1.9" fill="${dark ? "#DDE6DA" : "#12302A"}"/><path d="M14.4 19 L16 22.4 L17.6 19 Z" fill="#FF2E8A"/></svg></span><span class="logo-text">StudyFlow<span> AI</span></span></span>`;

let shellOwl = null;

export function renderShell(root, ctx) {
  root.innerHTML = `
  <a class="skip-link" href="#page">Skip to content</a>
  <div class="shell">
    <aside class="sidebar" id="sidebar" aria-label="Main navigation">
      <div class="sidebar-top">
        <a href="#/app/dashboard" class="sidebar-logo" aria-label="StudyFlow AI dashboard">${logoMarkup(true)}</a>
        <button class="btn btn-ghost btn-icon btn-sm sidebar-close" type="button" aria-label="Close menu" data-close-nav>${icon("x", 18)}</button>
      </div>
      <nav class="nav">
        ${NAV.map((n) => `<a class="nav-link" href="#/app/${n.id}" data-nav="${n.id}">${icon(n.icon, 19)}<span>${n.label}</span><b class="nav-count" data-count="${n.id}"></b></a>`).join("")}
      </nav>
      <div class="sidebar-owl">
        ${owlMarkup({ size: 64, bubble: false, label: "Hoot, your study assistant" })}
        <p id="owl-tip" aria-live="polite"></p>
      </div>
      <div class="sidebar-user">
        <span class="avatar" id="sb-avatar" aria-hidden="true"></span>
        <div class="who"><strong id="sb-name"></strong><span id="sb-mode"></span></div>
        <button class="btn btn-ghost btn-icon btn-sm" type="button" id="logout" aria-label="Log out" title="Log out">${icon("logout", 18)}</button>
      </div>
    </aside>
    <div class="scrim" data-close-nav></div>
    <div class="main">
      <header class="topbar">
        <button class="btn btn-ghost btn-icon menu-btn" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false" id="menu-btn">${icon("menu", 22)}</button>
        <div class="topbar-title"><span class="date">${esc(formatLong(todayKey()))}</span><h1 id="page-title"></h1></div>
        <div class="topbar-actions">
          <span class="badge badge-outline demo-badge" id="mode-badge" hidden title="Demo mode: no account, data stays in this browser">${icon("info", 14)} Demo mode</span>
          <button class="btn btn-primary" type="button" id="quick-add">${icon("plus", 18)}<span class="hide-sm">New assignment</span></button>
        </div>
      </header>
      <main id="page" class="page" tabindex="-1"></main>
    </div>
  </div>`;
  const sidebar = root.querySelector("#sidebar");
  const menuBtn = root.querySelector("#menu-btn");
  const setNav = (open) => { root.querySelector(".shell").classList.toggle("nav-open", open); menuBtn.setAttribute("aria-expanded", String(open)); if (open) sidebar.querySelector(".nav-link")?.focus(); };
  menuBtn.onclick = () => setNav(true);
  root.querySelectorAll("[data-close-nav]").forEach((b) => (b.onclick = () => setNav(false)));
  sidebar.querySelectorAll(".nav-link").forEach((a) => a.addEventListener("click", () => setNav(false)));
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.querySelector(".shell.nav-open")) { setNav(false); menuBtn.focus(); } });
  root.querySelector("#logout").onclick = () => ctx.onLogout();
  root.querySelector("#quick-add").onclick = () => openAssignmentForm();
  [shellOwl] = mountOwls(root.querySelector(".sidebar-owl"));
}

store.onEvent((evt) => {
  if (evt.type === "assignment-complete" && shellOwl?.wrap.isConnected) shellOwl.setState("celebrate", { revertAfter: 2600 });
});

export function updateShell(pageId) {
  const s = store.state;
  if (!s) return;
  const item = NAV.find((n) => n.id === pageId);
  const shellEl = document.querySelector(".shell.nav-open");
  if (shellEl && document.querySelector(".nav-link.active")?.dataset.nav !== pageId) { shellEl.classList.remove("nav-open"); document.getElementById("menu-btn")?.setAttribute("aria-expanded", "false"); }
  const title = document.getElementById("page-title");
  if (title) title.textContent = item ? (item.id === "planner" ? "AI Study Planner" : item.label) : "";
  document.querySelectorAll(".nav-link").forEach((a) => {
    const on = a.dataset.nav === pageId;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const open = s.assignments.filter((a) => !a.completed).length;
  const c = document.querySelector('[data-count="assignments"]');
  if (c) c.textContent = open ? open : "";
  const alerts = computeAlerts(s).filter((a) => a.level !== "info").length;
  const d = document.querySelector('[data-count="dashboard"]');
  if (d) { d.textContent = alerts ? alerts : ""; d.classList.toggle("pink", alerts > 0); d.title = alerts ? `${alerts} workload alerts` : ""; }
  const name = s.profile.name || "Student";
  const nm = document.getElementById("sb-name"); if (nm) nm.textContent = name;
  const av = document.getElementById("sb-avatar"); if (av) av.textContent = name.trim()[0]?.toUpperCase() || "S";
  const mode = store.user?.mode;
  const md = document.getElementById("sb-mode"); if (md) md.textContent = mode === "demo" ? "Demo mode" : mode === "google" ? "Google account" : "Local account";
  const mb = document.getElementById("mode-badge"); if (mb) mb.hidden = mode !== "demo";
  const tip = document.getElementById("owl-tip"); if (tip) tip.textContent = owlTip(s);
}
