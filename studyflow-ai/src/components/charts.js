/** Lightweight SVG charts built from real app data. Single-series, brand colours, hover tooltips. */
import { esc } from "../core/utils.js";

/**
 * Vertical bar chart.
 * data: [{ label, value, sub?, highlight?, muted?, tip }], opts: { height, unit, refLine, refLabel, ariaLabel }
 */
export function barChart(data, { height = 180, width = 560, unit = "h", refLine = null, refLabel = "", ariaLabel = "Bar chart" } = {}) {
  const W = width, H = height, padL = 30, padR = 8, padT = 14, padB = 34;
  const max = Math.max(1, refLine || 0, ...data.map((d) => d.value));
  const nice = Math.ceil(max / (max > 6 ? 2 : 1)) * (max > 6 ? 2 : 1);
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const bw = Math.min(42, (innerW / data.length) * 0.56);
  const step = innerW / data.length;
  const y = (v) => padT + innerH - (v / nice) * innerH;
  const ticks = [0, nice / 2, nice];
  const bars = data.map((d, i) => {
    const x = padL + step * i + (step - bw) / 2;
    const h = Math.max(d.value > 0 ? 3 : 0, (d.value / nice) * innerH);
    const r = Math.min(4, h / 2);
    const top = padT + innerH - h;
    const fill = d.highlight ? "var(--pink)" : d.muted ? "var(--sage-300)" : "var(--forest)";
    const path = h > 0 ? `M${x} ${padT + innerH} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + bw - r} Q${x + bw} ${top} ${x + bw} ${top + r} V${padT + innerH} Z` : "";
    return `<g class="bar" data-tip="${esc(d.tip || `${d.label}: ${d.value}${unit}`)}">
      <rect x="${padL + step * i}" y="${padT}" width="${step}" height="${innerH + padB}" fill="transparent" />
      ${path ? `<path d="${path}" fill="${fill}" />` : `<rect x="${x}" y="${padT + innerH - 1.5}" width="${bw}" height="1.5" rx=".75" fill="var(--sage-300)" />`}
      <text x="${x + bw / 2}" y="${H - 14}" text-anchor="middle" class="ax ${d.highlight ? "ax-strong" : ""}">${esc(d.label)}</text>
      ${d.sub ? `<text x="${x + bw / 2}" y="${H - 1}" text-anchor="middle" class="ax ax-sub">${esc(d.sub)}</text>` : ""}
    </g>`;
  }).join("");
  const grid = ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" class="grid" /><text x="${padL - 8}" y="${y(t) + 4}" text-anchor="end" class="ax">${+t.toFixed(1)}</text>`).join("");
  const ref = refLine ? `<line x1="${padL}" x2="${W - padR}" y1="${y(refLine)}" y2="${y(refLine)}" class="ref" /><text x="${W - padR}" y="${y(refLine) - 6}" text-anchor="end" class="ax ref-label">${esc(refLabel)}</text>` : "";
  const table = `<table class="sr-only"><caption>${esc(ariaLabel)}</caption><tbody>${data.map((d) => `<tr><th scope="row">${esc(d.tip ? d.tip.split(":")[0] : d.label)}</th><td>${d.value}${unit}</td></tr>`).join("")}</tbody></table>`;
  return `<div class="chart" data-chart><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ariaLabel)}" preserveAspectRatio="xMidYMid meet">${grid}${ref}${bars}</svg>${table}</div>`;
}

export function ring(pct, { size = 112, stroke = 10, label = "", sub = "", color = "var(--pink)" } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct));
  return `<div class="ring" style="--size:${size}px" role="img" aria-label="${esc(label)} ${esc(sub)}">
    <svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sage-100)" stroke-width="${stroke}" />
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" style="transition: stroke-dashoffset .8s var(--ease-out)" /></svg>
    <div class="ring-label"><strong>${esc(label)}</strong><span>${esc(sub)}</span></div></div>`;
}

/** Wire hover/focus tooltips for every [data-tip] inside root. */
let tipEl;
export function bindTooltips(root) {
  if (!tipEl || !tipEl.isConnected) { tipEl = document.createElement("div"); tipEl.className = "tip"; document.body.appendChild(tipEl); }
  root.querySelectorAll("[data-chart] [data-tip]").forEach((g) => {
    g.addEventListener("pointerenter", () => { tipEl.textContent = g.dataset.tip; tipEl.classList.add("show"); g.classList.add("hover"); });
    g.addEventListener("pointermove", (e) => { tipEl.style.left = `${e.clientX}px`; tipEl.style.top = `${e.clientY}px`; });
    g.addEventListener("pointerleave", () => { tipEl.classList.remove("show"); g.classList.remove("hover"); });
  });
}
export function hideTip() { tipEl?.classList.remove("show"); }
