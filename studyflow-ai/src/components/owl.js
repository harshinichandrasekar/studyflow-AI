/**
 * Owl mascot ("Hoot"). Reusable SVG + controller.
 * States (data-state on the <svg class="owl">):
 *   idle · watching · cover · peek · curious · wink · thinking · success · error
 *   celebrate · planning · empty · focus · rest
 */
let seq = 0;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const instances = new Set();

export function owlMarkup({ size = 140, bubble = true, className = "", label = "" } = {}) {
  const n = ++seq;
  const id = (s) => `${s}-${n}`;
  const wing = `
    <g class="wing-breathe"><g class="wing">
      <path d="M0 0 C-20 13 -21 56 3 77 C22 62 22 18 0 0 Z" fill="url(#${id("ow")})" />
      <path d="M-11 56 C-6 67 0 74 3 77 C8 72 13 66 16 58 Q3 64 -11 56 Z" fill="#FF2E8A" />
      <g fill="none" stroke="#DDE6DA" stroke-opacity=".35" stroke-width="1.8" stroke-linecap="round"><path d="M-7 30 Q1 38 10 32" /><path d="M-7 44 Q2 52 11 46" /></g>
    </g></g>`;
  const eye = (cx, side) => `
    <g class="eye eye-${side}">
      <g clip-path="url(#${id("oc" + side)})">
        <circle cx="${cx}" cy="118" r="27" fill="#FCFDFB" />
        <g class="look"><g class="iris">
          <circle cx="${cx}" cy="120" r="16" fill="url(#${id("oi")})" stroke="#FF2E8A" stroke-opacity=".55" stroke-width="1.4" />
          <circle class="pupil" cx="${cx}" cy="120" r="8" fill="#071512" />
          <circle cx="${cx - 6}" cy="114" r="4.6" fill="#fff" />
          <circle cx="${cx + 6}" cy="125" r="2" fill="#fff" opacity=".85" />
        </g></g>
        <g class="lid">
          <path d="M${cx - 32} 20 H${cx + 32} V91 Q${cx} 100 ${cx - 32} 91 Z" fill="#c6d3c2" />
          <path d="M${cx - 30} 91 Q${cx} 100 ${cx + 30} 91" fill="none" stroke="#12302A" stroke-width="2.4" stroke-linecap="round" />
        </g>
      </g>
      <circle cx="${cx}" cy="118" r="27" fill="none" stroke="#12302A" stroke-opacity=".12" stroke-width="2" />
      <path class="closed" d="M${cx - 14} 123 Q${cx} 133 ${cx + 14} 123" fill="none" stroke="#12302A" stroke-width="3" stroke-linecap="round" />
      <path class="happy" d="M${cx - 13} 124 Q${cx} 110 ${cx + 13} 124" fill="none" stroke="#12302A" stroke-width="3.2" stroke-linecap="round" />
    </g>`;
  const spark = (x, y, cls, big, color) => `<g transform="translate(${x} ${y})"><path class="spark ${cls}" d="${big ? "M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" : "M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z"}" fill="${color}" /></g>`;

  return `
  <div class="owl-wrap ${className}" style="--owl-size:${size}px">
    <svg class="owl" viewBox="0 0 240 250" data-state="idle" role="img" aria-label="${label || "Hoot, the StudyFlow AI owl"}" focusable="false">
      <defs>
        <radialGradient id="${id("oi")}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#3f8170" /><stop offset=".55" stop-color="#1c4a3f" /><stop offset="1" stop-color="#12302A" /></radialGradient>
        <linearGradient id="${id("ob")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b443a" /><stop offset="1" stop-color="#12302A" /></linearGradient>
        <linearGradient id="${id("ow")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a5d50" /><stop offset="1" stop-color="#1a4038" /></linearGradient>
        <clipPath id="${id("ocl")}"><circle cx="90" cy="118" r="27" /></clipPath>
        <clipPath id="${id("ocr")}"><circle cx="150" cy="118" r="27" /></clipPath>
      </defs>
      <ellipse class="shadow" cx="120" cy="246" rx="60" ry="4" fill="#12302A" opacity=".12" />
      <g class="bob">
        <path d="M48 106 Q34 72 42 44 Q68 58 94 74 Z" fill="#12302A" />
        <path d="M192 106 Q206 72 198 44 Q172 58 146 74 Z" fill="#12302A" />
        <ellipse cx="120" cy="152" rx="86" ry="86" fill="url(#${id("ob")})" />
        <ellipse cx="120" cy="204" rx="48" ry="30" fill="#DDE6DA" opacity=".12" />
        <g fill="none" stroke="#DDE6DA" stroke-width="2" stroke-linecap="round" opacity=".45">
          <path d="M101 190 q5 5 10 0" /><path d="M115 190 q5 5 10 0" /><path d="M129 190 q5 5 10 0" />
          <path d="M94 203 q5 5 10 0" /><path d="M108 203 q5 5 10 0" /><path d="M122 203 q5 5 10 0" /><path d="M136 203 q5 5 10 0" />
          <path d="M101 216 q5 5 10 0" /><path d="M115 216 q5 5 10 0" /><path d="M129 216 q5 5 10 0" />
        </g>
        <g fill="#FF2E8A">
          <ellipse cx="96" cy="238" rx="3.6" ry="5.5" /><ellipse cx="103" cy="240" rx="3.6" ry="5.5" /><ellipse cx="110" cy="238" rx="3.6" ry="5.5" />
          <ellipse cx="130" cy="238" rx="3.6" ry="5.5" /><ellipse cx="137" cy="240" rx="3.6" ry="5.5" /><ellipse cx="144" cy="238" rx="3.6" ry="5.5" />
        </g>
        <g class="face">
          <g fill="#DDE6DA"><circle cx="88" cy="116" r="40" /><circle cx="152" cy="116" r="40" /><ellipse cx="120" cy="140" rx="34" ry="24" /></g>
          <ellipse class="cheek" cx="66" cy="143" rx="9" ry="5.5" fill="#FF2E8A" />
          <ellipse class="cheek" cx="174" cy="143" rx="9" ry="5.5" fill="#FF2E8A" />
          ${eye(90, "l")}
          ${eye(150, "r")}
          <g class="glasses" fill="none" stroke="#FF2E8A" stroke-width="3.4">
            <circle cx="90" cy="118" r="30" /><circle cx="150" cy="118" r="30" /><path d="M118 112 Q120 106 122 112" stroke-linecap="round" />
          </g>
          <path class="brow brow-l" d="M78 85 Q90 80 102 85" fill="none" stroke="#12302A" stroke-width="3.6" stroke-linecap="round" />
          <path class="brow brow-r" d="M138 85 Q150 80 162 85" fill="none" stroke="#12302A" stroke-width="3.6" stroke-linecap="round" />
          <path d="M111 133 Q120 127 129 133 Q125 143 120 151 Q115 143 111 133 Z" fill="#FF2E8A" />
          <path d="M115 133.5 Q120 131 124 133.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round" />
          <path class="m m-smile" d="M112 156 Q120 162 128 156" fill="none" stroke="#12302A" stroke-width="2.6" stroke-linecap="round" />
          <g class="m m-big"><path d="M107 154 Q120 171 133 154 Q120 158.5 107 154 Z" fill="#12302A" /><ellipse cx="120" cy="162.5" rx="5" ry="2.4" fill="#FF2E8A" /></g>
          <ellipse class="m m-o" cx="120" cy="158.5" rx="3" ry="3.6" fill="#12302A" />
          <path class="m m-concern" d="M111 160 Q115.5 155.5 120 159 Q124.5 162.5 129 158" fill="none" stroke="#12302A" stroke-width="2.6" stroke-linecap="round" />
          <path class="m m-flat" d="M113 158 Q120 160 127 158" fill="none" stroke="#12302A" stroke-width="2.6" stroke-linecap="round" />
        </g>
        <g class="book">
          <path d="M86 186 L120 192 L154 186 L154 222 L120 228 L86 222 Z" fill="#FF2E8A" />
          <path d="M90 184 L120 189 L120 224 L90 219 Z" fill="#FCFDFB" />
          <path d="M150 184 L120 189 L120 224 L150 219 Z" fill="#eef2ec" />
          <g stroke="#12302A" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"><path d="M95 194 L115 197.5M95 201 L115 204.5M95 208 L110 210.6M125 197.5 L145 194M125 204.5 L145 201"/></g>
        </g>
        <g transform="translate(44 138)" class="wing-l-pos">${wing}</g>
        <g transform="matrix(-1 0 0 1 240 0)"><g transform="translate(44 138)" class="wing-r-pos">${wing}</g></g>
      </g>
      ${spark(26, 70, "s1", true, "#FF2E8A")}${spark(214, 62, "s2", true, "#FF2E8A")}${spark(14, 150, "s3", false, "#12302A")}${spark(226, 144, "s4", false, "#12302A")}
      ${spark(60, 26, "s5", false, "#FF2E8A")}${spark(184, 22, "s6", false, "#12302A")}
      <g class="dots" fill="#FF2E8A"><circle cx="186" cy="52" r="4" /><circle cx="200" cy="40" r="5" /><circle cx="216" cy="26" r="6" /></g>
    </svg>
    ${bubble ? `<div class="owl-bubble" aria-live="polite"></div>` : ""}
  </div>`;
}

const BLINK_STATES = new Set(["idle", "watching", "curious", "thinking", "error", "success", "peek", "planning", "empty", "celebrate"]);

export class Owl {
  constructor(wrap, { followPointer = true } = {}) {
    this.wrap = wrap;
    this.svg = wrap.querySelector("svg.owl");
    this.bubble = wrap.querySelector(".owl-bubble");
    this.followPointer = followPointer;
    this.state = "idle";
    this.base = "idle";
    this.timer = null;
    this.bubbleTimer = null;
    wrap.__owl = this;
    instances.add(this);
  }
  /** Set an expression. revertAfter (ms) returns to the base state. */
  setState(next, { revertAfter, say, tone, base } = {}) {
    if (base) this.base = base;
    clearTimeout(this.timer);
    this.state = next;
    this.svg.dataset.state = next;
    // restart animations on repeated celebrate
    if (next === "celebrate" || next === "success") { this.svg.classList.remove("replay"); void this.svg.getBoundingClientRect(); this.svg.classList.add("replay"); }
    if (["idle", "curious", "success", "wink", "celebrate", "empty"].includes(next)) this.look(0, 0);
    if (next === "thinking") this.look(0.55, -0.6);
    if (next === "error") this.look(-0.3, 0.55);
    if (next === "focus") this.look(0, 0.7);
    if (say !== undefined) this.say(say, tone || next);
    if (revertAfter) this.timer = setTimeout(() => { if (this.state === next) this.setState(this.base); }, revertAfter);
    return this;
  }
  say(text, tone = "info", ms = 0) {
    if (!this.bubble) return;
    clearTimeout(this.bubbleTimer);
    if (!text) { this.bubble.classList.remove("show"); return; }
    this.bubble.textContent = text;
    this.bubble.dataset.tone = tone;
    this.bubble.classList.add("show");
    if (ms) this.bubbleTimer = setTimeout(() => this.bubble.classList.remove("show"), ms);
  }
  look(x, y) {
    this.svg.style.setProperty("--lx", x.toFixed(3));
    this.svg.style.setProperty("--ly", y.toFixed(3));
  }
  lookAt(px, py, reach = 260) {
    const r = this.svg.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.47;
    const dx = px - cx, dy = py - cy;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / reach);
    this.look((dx / d) * k, (dy / d) * k);
  }
  blink() {
    this.svg.classList.remove("blink");
    void this.svg.getBoundingClientRect();
    this.svg.classList.add("blink");
    setTimeout(() => this.svg.classList.remove("blink"), 260);
  }
  destroy() { clearTimeout(this.timer); clearTimeout(this.bubbleTimer); instances.delete(this); }
}

export function mountOwls(root = document, opts) {
  return [...root.querySelectorAll(".owl-wrap")].map((w) => w.__owl || new Owl(w, opts));
}

// Shared blink loop and pointer tracking for every owl on the page.
(function scheduleBlink() {
  setTimeout(() => {
    for (const o of instances) {
      if (!o.wrap.isConnected) { o.destroy(); continue; }
      if (!reduceMotion.matches && !document.hidden && BLINK_STATES.has(o.state) && Math.random() < 0.75) {
        setTimeout(() => o.blink(), Math.random() * 600);
        if (Math.random() < 0.15) setTimeout(() => o.blink(), 900);
      }
    }
    scheduleBlink();
  }, 2600 + Math.random() * 3000);
})();

let raf = 0;
window.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    for (const o of instances) if (o.followPointer && (o.state === "idle" || o.state === "empty") && o.wrap.isConnected) o.lookAt(e.clientX, e.clientY, 360);
  });
}, { passive: true });

/** Measures where the text caret sits inside an input, so the owl can read along. */
const measureCtx = document.createElement("canvas").getContext("2d");
export function caretPoint(input) {
  const r = input.getBoundingClientRect();
  const cs = getComputedStyle(input);
  measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const text = input.type === "password" ? "•".repeat(input.value.length) : input.value;
  const padL = parseFloat(cs.paddingLeft);
  const inner = r.width - padL - parseFloat(cs.paddingRight);
  return { x: r.left + padL + Math.min(measureCtx.measureText(text).width, inner), y: r.top + r.height / 2 };
}
