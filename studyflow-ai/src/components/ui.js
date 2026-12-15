/** Shared UI primitives: toasts, modals, confirm dialogs, celebrations, empty states. */
import { icon } from "./icons.js";
import { owlMarkup, mountOwls } from "./owl.js";
import { esc } from "../core/utils.js";

/* ---------------- Toasts ---------------- */
let region;
export function toast({ title, text = "", tone = "info", iconName, timeout = 4500, action } = {}) {
  if (!region || !region.isConnected) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    document.body.appendChild(region);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.dataset.tone = tone;
  const ic = iconName || (tone === "success" ? "check" : tone === "achievement" ? "trophy" : tone === "warning" ? "alert" : "info");
  el.innerHTML = `
    <span class="t-icon">${icon(ic, 18)}</span>
    <div><div class="t-title">${esc(title)}</div>${text ? `<div class="t-text">${esc(text)}</div>` : ""}
    ${action ? `<button class="btn btn-sm btn-primary t-action" type="button">${esc(action.label)}</button>` : ""}</div>
    <button class="t-close" type="button" aria-label="Dismiss notification">${icon("x", 16)}</button>`;
  const close = () => { el.classList.add("leaving"); setTimeout(() => el.remove(), 250); };
  el.querySelector(".t-close").onclick = close;
  if (action) el.querySelector(".t-action").onclick = () => { action.onClick(); close(); };
  region.appendChild(el);
  if (timeout) setTimeout(close, timeout);
  return close;
}

/* ---------------- Modal ---------------- */
export function openModal({ title, subtitle = "", body = "", footer = "", size = "", onMount, labelledBy } = {}) {
  const prev = document.activeElement;
  const back = document.createElement("div");
  back.className = "modal-backdrop";
  const tid = `m-${Math.random().toString(36).slice(2, 8)}`;
  back.innerHTML = `
    <div class="modal ${size === "sm" ? "modal-sm" : ""}" role="dialog" aria-modal="true" aria-labelledby="${labelledBy || tid}">
      <div class="modal-head"><div><h2 id="${tid}">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
        <button class="btn btn-ghost btn-icon btn-sm" type="button" data-close aria-label="Close dialog">${icon("x", 18)}</button></div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ""}
    </div>`;
  document.body.appendChild(back);
  document.body.style.overflow = "hidden";
  const modal = back.querySelector(".modal");
  const close = () => {
    back.remove();
    document.removeEventListener("keydown", onKey, true);
    if (!document.querySelector(".modal-backdrop")) document.body.style.overflow = "";
    if (prev && prev.isConnected) prev.focus();
  };
  const focusables = () => [...modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((e) => !e.disabled && e.offsetParent !== null);
  function onKey(e) {
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    if (e.key === "Tab") {
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  document.addEventListener("keydown", onKey, true);
  back.addEventListener("mousedown", (e) => { if (e.target === back) close(); });
  back.querySelectorAll("[data-close]").forEach((b) => (b.onclick = close));
  onMount?.(modal, close);
  const auto = modal.querySelector("[autofocus]") || focusables().find((e) => !e.matches("[data-close]")) || focusables()[0];
  auto?.focus();
  return { el: modal, close };
}

/** Promise-based confirm dialog. `requireText` makes the user type a word first. */
export function confirmDialog({ title, text, confirmLabel = "Confirm", danger = false, requireText = "" }) {
  return new Promise((resolve) => {
    let done = false;
    const { el, close } = openModal({
      title, size: "sm",
      body: `<p class="muted" style="font-size:14.5px">${esc(text)}</p>
        ${requireText ? `<div class="field" style="margin-top:16px"><label for="confirm-text">Type <strong>${esc(requireText)}</strong> to confirm</label><input id="confirm-text" class="input" autocomplete="off" /></div>` : ""}`,
      footer: `<button class="btn btn-secondary" type="button" data-cancel>Cancel</button>
        <button class="btn ${danger ? "btn-danger-solid" : "btn-primary"}" type="button" data-ok ${requireText ? "disabled" : ""}>${esc(confirmLabel)}</button>`,
    });
    const ok = el.querySelector("[data-ok]");
    const finish = (v) => { if (done) return; done = true; close(); resolve(v); };
    el.querySelector("[data-cancel]").onclick = () => finish(false);
    ok.onclick = () => finish(true);
    const input = el.querySelector("#confirm-text");
    if (input) {
      input.focus();
      input.oninput = () => (ok.disabled = input.value.trim().toUpperCase() !== requireText.toUpperCase());
      input.onkeydown = (e) => { if (e.key === "Enter" && !ok.disabled) finish(true); };
    }
    // resolve(false) if closed by Esc / backdrop / X
    const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) { done = true; resolve(false); } } });
    obs.observe(document.body, { childList: true });
  });
}

/* ---------------- Celebration (achievement) ---------------- */
export function confetti(n = 70) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  const colors = ["#FF2E8A", "#12302A", "#DDE6DA", "#FF2E8A"];
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = colors[i % colors.length];
    c.style.setProperty("--dx", `${(Math.random() - 0.5) * 200}px`);
    c.style.setProperty("--rot", `${Math.random() * 720}deg`);
    c.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    layer.appendChild(c);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 4000);
}

const queue = [];
let showing = false;
export function celebrate({ kicker = "Achievement unlocked", title, text, iconName = "trophy" }) {
  queue.push({ kicker, title, text, iconName });
  if (!showing) next();
}
function next() {
  const item = queue.shift();
  if (!item) { showing = false; return; }
  showing = true;
  const layer = document.createElement("div");
  layer.className = "celebrate-layer";
  layer.innerHTML = `
    <div class="celebrate-card" role="alertdialog" aria-labelledby="cel-title" aria-describedby="cel-text">
      ${owlMarkup({ size: 150, bubble: false })}
      <div class="kicker">${esc(item.kicker)}</div>
      <h2 id="cel-title">${esc(item.title)}</h2>
      <div class="medal">${icon(item.iconName, 30)}</div>
      <p id="cel-text">${esc(item.text)}</p>
      <button class="btn btn-primary" type="button" style="margin-top:18px">Keep going</button>
    </div>`;
  document.body.appendChild(layer);
  const [owl] = mountOwls(layer, { followPointer: false });
  requestAnimationFrame(() => owl.setState("celebrate"));
  confetti();
  const btn = layer.querySelector("button");
  btn.focus();
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    layer.classList.add("leaving");
    setTimeout(() => { layer.remove(); next(); }, 280);
  };
  btn.onclick = close;
  layer.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  setTimeout(close, 6000);
}

/* ---------------- Empty state ---------------- */
export function emptyState({ title, text, actions = "", owlState = "empty", size = 130 }) {
  return `<div class="empty" data-owl-state="${owlState}">${owlMarkup({ size, bubble: false })}<h3>${esc(title)}</h3><p>${esc(text)}</p>${actions ? `<div class="actions">${actions}</div>` : ""}</div>`;
}

/** Wake up owls inside empty states with their intended expression. */
export function activateEmptyOwls(root) {
  root.querySelectorAll(".empty[data-owl-state]").forEach((e) => {
    const w = e.querySelector(".owl-wrap");
    const [o] = mountOwls(e);
    if (o && o.state === "idle") requestAnimationFrame(() => o.setState(e.dataset.owlState, { base: "idle", revertAfter: 5200 }));
    void w;
  });
}

/* ---------------- Owl pop: a small celebrating owl in the corner ---------------- */
let popEl = null, popTimer = null;
export function owlPop(message, state = "celebrate", ms = 3200) {
  if (!popEl || !popEl.isConnected) {
    popEl = document.createElement("div");
    popEl.className = "owl-pop";
    popEl.innerHTML = owlMarkup({ size: 96, bubble: true });
    document.body.appendChild(popEl);
  }
  const [o] = mountOwls(popEl, { followPointer: false });
  clearTimeout(popTimer);
  popEl.classList.add("show");
  requestAnimationFrame(() => { o.setState(state); o.say(message, state); });
  popTimer = setTimeout(() => { popEl.classList.remove("show"); o.say(""); }, ms);
}
