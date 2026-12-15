export const uid = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const round1 = (v) => Math.round(v * 10) / 10;
export const roundHalf = (v) => Math.round(v * 2) / 2;
export const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
export const plural = (n, word, many = word + "s") => `${n} ${n === 1 ? word : many}`;

/** Tagged template that joins arrays and drops false/null, for HTML building. */
export function html(strings, ...values) {
  let out = "";
  strings.forEach((s, i) => {
    out += s;
    if (i < values.length) {
      const v = values[i];
      if (Array.isArray(v)) out += v.join("");
      else if (v === false || v === null || v === undefined) out += "";
      else out += v;
    }
  });
  return out;
}

export const DIFFICULTY = {
  easy: { label: "Easy", weight: 1 },
  medium: { label: "Medium", weight: 2 },
  hard: { label: "Hard", weight: 3 },
};
