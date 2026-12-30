// Small drawing + timeline kit. Everything it returns is plain static SVG / GSAP text,
// so the built index.html stays readable and editable in the HyperFrames preview.
import fs from "node:fs";
import { VIDEOS, tokens } from "./lines.mjs";
export const DATA = JSON.parse(fs.readFileSync(new URL("./data.json", import.meta.url)));
export const C = { bg: "#15181f", panel: "#1f242e", line: "#3a4150", ink: "#f4f4f5", dim: "#99a1b0",
  blue: "#58c4dd", gold: "#f0c674", coral: "#ee7d86", sage: "#7fd19b", paper: "#eef1f4", pencil: "#2a2f3a" };
const n = (v) => +(+v).toFixed(2);

// ---------- drawing ----------
export const txt = (id, x, y, s, o = {}) =>
  `<text${id ? ` id="${id}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} x="${n(x)}" y="${n(y)}" fill="${o.fill ?? C.ink}" font-size="${o.size ?? 40}" font-weight="${o.w ?? 500}" text-anchor="${o.a ?? "middle"}">${s}</text>`;
export const g = (id, inner, extra = "") => `<g id="${id}" ${extra}>${inner}</g>`;
export const rect = (x, y, w, h, o = {}) =>
  `<rect${o.id ? ` id="${o.id}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${o.r ?? 0}" fill="${o.fill ?? "none"}" stroke="${o.stroke ?? "none"}" stroke-width="${o.sw ?? 0}"${o.op !== undefined ? ` opacity="${o.op}"` : ""}/>`;
export const circ = (x, y, r, o = {}) =>
  `<circle${o.id ? ` id="${o.id}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${o.fill ?? "none"}" stroke="${o.stroke ?? "none"}" stroke-width="${o.sw ?? 0}"${o.op !== undefined ? ` opacity="${o.op}"` : ""}/>`;
export const path = (id, d, col, sw = 6, o = {}) =>
  `<path${id ? ` id="${id}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="${o.cap ?? "round"}" stroke-linejoin="round"${o.draw === false ? "" : ` pathLength="1" stroke-dasharray="1"`}${o.op !== undefined ? ` opacity="${o.op}"` : ""}/>`;
export const node = (id, x, y, r, col, s = "", o = {}) =>
  g(id, circ(x, y, r, { id: id + "-c", fill: o.fill ?? C.panel, stroke: col, sw: 7 }) +
    txt(id + "-t", x, y + (o.size ?? r * 0.62) * 0.36, s, { size: o.size ?? r * 0.62, w: 600 }));
export const edge = (id, a, b, col, sw = 6) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  return path(id, `M${n(a[0] + ux * (a[2] + 6))} ${n(a[1] + uy * (a[2] + 6))} L${n(b[0] - ux * (b[2] + 6))} ${n(b[1] - uy * (b[2] + 6))}`, col, sw);
};
export const book = (x, y, s, col) =>
  `<path d="M${x} ${y + 0.18 * s} C${x - 0.15 * s} ${y} ${x - 0.4 * s} ${y} ${x - 0.5 * s} ${y + 0.08 * s} V${y + 0.78 * s} C${x - 0.4 * s} ${y + 0.7 * s} ${x - 0.15 * s} ${y + 0.7 * s} ${x} ${y + 0.88 * s} C${x + 0.15 * s} ${y + 0.7 * s} ${x + 0.4 * s} ${y + 0.7 * s} ${x + 0.5 * s} ${y + 0.78 * s} V${y + 0.08 * s} C${x + 0.4 * s} ${y} ${x + 0.15 * s} ${y} ${x} ${y + 0.18 * s} Z M${x} ${y + 0.18 * s} V${y + 0.88 * s}" fill="none" stroke="${col}" stroke-width="${s * 0.075}" stroke-linejoin="round"/>`;
export const moon = (x, y, s, col) =>
  `<path d="M${x + 0.12 * s} ${y} A${0.45 * s} ${0.45 * s} 0 1 0 ${x + 0.45 * s} ${y + 0.6 * s} A${0.38 * s} ${0.38 * s} 0 0 1 ${x + 0.12 * s} ${y} Z" fill="${col}"/>`;
// Maya's record card: the one real example that travels through the course
export const sheet = (id, x, y, k, o = {}) =>
  g(id, rect(x + 8 * k, y + 14 * k, 560 * k, 680 * k, { r: 14 * k, fill: "#0b0d11", op: 0.55 }) +
    rect(x, y, 560 * k, 680 * k, { r: 14 * k, fill: C.paper }) +
    txt("", x + 48 * k, y + 104 * k, "Maya", { size: 76 * k, w: 700, fill: C.pencil, a: "start" }) +
    rect(x + 48 * k, y + 142 * k, 464 * k, 4 * k, { fill: "#b9c1cc" }) +
    g(id + "-study", book(x + 95 * k, y + 208 * k, 84 * k, "#1d7f98") +
      txt("", x + 170 * k, y + 262 * k, "Study", { size: 46 * k, fill: C.pencil, a: "start" }) +
      txt("", x + 512 * k, y + 264 * k, "6 h", { size: 60 * k, w: 700, fill: C.pencil, a: "end" })) +
    g(id + "-sleep", moon(x + 84 * k, y + 330 * k, 88 * k, "#6d55b5") +
      txt("", x + 170 * k, y + 392 * k, "Sleep", { size: 46 * k, fill: C.pencil, a: "start" }) +
      txt("", x + 512 * k, y + 394 * k, "7 h", { size: 60 * k, w: 700, fill: C.pencil, a: "end" })) +
    g(id + "-result", rect(x + 48 * k, y + 478 * k, 464 * k, 150 * k, { r: 12 * k, stroke: "#8892a0", sw: 4 * k, fill: "#fff" }) +
      txt(id + "-res", x + 280 * k, y + 580 * k, o.res ?? "?", { size: 84 * k, w: 700, fill: o.resFill ?? "#5b6472" })));

// Student map: study to the right, sleep upwards
export const MAP = { x0: -0.6, x1: 10.6, y0: 2.4, y1: 10.6 };
export const mapXY = (m, a, b) => [m.x + ((a - MAP.x0) / (MAP.x1 - MAP.x0)) * m.w, m.y + m.h - ((b - MAP.y0) / (MAP.y1 - MAP.y0)) * m.h];
export const mapFrame = (id, m, labels = true) =>
  g(id, rect(m.x, m.y, m.w, m.h, { r: 10, fill: "#1a1e27", stroke: C.line, sw: 3 }) +
    (labels ? txt("", m.x + m.w / 2, m.y + m.h + 46, "hours studied  →", { size: 32, fill: C.dim }) +
      `<text x="${m.x - 26}" y="${m.y + m.h / 2}" transform="rotate(-90 ${m.x - 26} ${m.y + m.h / 2})" fill="${C.dim}" font-size="32" font-weight="500" text-anchor="middle">hours slept  →</text>` : ""));
export const dots = (id, m, pts = DATA.exam, r = 9) => pts.map((q, i) => {
  const [x, y] = mapXY(m, q[0], q[1]);
  return circ(x, y, r, { cls: `${id}-d ${id}-${q[3] ? "v" : "tr"} ${id}-${q[2] ? "p" : "f"}${i ? "" : ` ${id}-maya`}`, fill: q[2] ? C.sage : C.coral, stroke: C.bg, sw: 2 });
}).join("");
export const passShape = (m) => {           // the true rule: enough study AND enough sleep
  const [a, b] = mapXY(m, 4, 5), r = m.x + m.w, t = m.y, k = 34;
  return { fill: `M${n(a)} ${n(t)} V${n(b - k)} Q${n(a)} ${n(b)} ${n(a + k)} ${n(b)} H${n(r)} V${n(t)} Z`, line: `M${n(a)} ${n(t)} V${n(b - k)} Q${n(a)} ${n(b)} ${n(a + k)} ${n(b)} H${n(r)}` };
};
export const curve = (pts) => "M" + pts.map((q) => `${n(q[0])} ${n(q[1])}`).join(" L");

// ---------- timeline ----------
const PEAK = JSON.parse(fs.readFileSync(new URL("./sfx-peaks.json", import.meta.url)));
export function ctx(id) {
  const T = JSON.parse(fs.readFileSync(new URL(`../videos/${id}/timing.json`, import.meta.url)));
  const out = [], sounds = [];
  const cl = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const J = JSON.stringify;
  const push = (s) => out.push(s);
  const api = {
    T, out, sounds, end: T.duration,
    // start time of the k-th time a word is spoken in a line
    w(line, word, k = 1) {
      const m = T.lines[line].words.filter((q) => cl(q[0]) === cl(word))[k - 1];
      if (!m) throw new Error(`${id}/${line}: no word "${word}" #${k}`);
      return m[1];
    },
    s: (line) => T.lines[line].start, e: (line) => T.lines[line].end,
    from(sel, t, a, b, d = 0.4, ease = "power3.out", x = {}) { push(`tl.fromTo(${J(sel)}, ${J(a)}, ${J({ ...b, duration: d, ease, ...x })}, ${n(t)});`); },
    to(sel, t, b, d = 0.4, ease = "power2.inOut", x = {}) { push(`tl.to(${J(sel)}, ${J({ ...b, duration: d, ease, ...x })}, ${n(t)});`); },
    pop(sel, t, x = {}) { api.from(sel, t, { opacity: 0, scale: 0.55, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1 }, 0.42, "back.out(1.5)", x); },
    show(sel, t, d = 0.35, x = {}) { api.from(sel, t, { opacity: 0 }, { opacity: 1 }, d, "power2.out", x); },
    hide(sel, t, d = 0.25) { api.to(sel, t, { opacity: 0 }, d, "power2.in"); },
    draw(sel, t, d = 0.6, x = {}) { api.from(sel, t, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1 }, d, "power2.inOut", x); },
    bump(sel, t, k = 1.14) { push(`tl.to(${J(sel)}, {scale:${k}, transformOrigin:"50% 50%", duration:0.16, ease:"power2.out"}, ${n(t)}).to(${J(sel)}, {scale:1, duration:0.34, ease:"power3.out"}, ${n(t + 0.16)});`); },
    // a dot of data travelling along a straight edge
    pulse(sel, a, b, t, d = 0.6) {
      push(`tl.fromTo(${J(sel)}, {attr:{cx:${n(a[0])},cy:${n(a[1])}}}, {attr:{cx:${n(b[0])},cy:${n(b[1])}}, duration:${d}, ease:"power1.inOut", immediateRender:false}, ${n(t)});`);
      push(`tl.fromTo(${J(sel)}, {opacity:0}, {opacity:1, duration:0.08, immediateRender:false}, ${n(t)}).to(${J(sel)}, {opacity:0, duration:0.1}, ${n(t + d - 0.08)});`);
    },
    count(sel, t, a, b, d, dec = 0, suf = "") {
      push(`(() => { const o = { v: ${a} }, el = document.querySelector(${J(sel)}); tl.to(o, { v: ${b}, duration: ${d}, ease: "power1.inOut", onUpdate() { el.textContent = o.v.toFixed(${dec}) + ${J(suf)}; } }, ${n(t)}); })();`);
    },
    text(sel, t, s) { push(`tl.set(${J(sel)}, { textContent: ${J(s)} }, ${n(t)});`); },
    sfx(name, t, vol = 0.3) { sounds.push({ name, t: Math.max(0, +(t + 0.033 - PEAK[name].peak).toFixed(3)), d: PEAK[name].dur, vol }); },
  };
  return api;
}

// ---------- page ----------
export function page(id, scene) {
  const c = ctx(id), v = VIDEOS[id];
  const { svg, css = "" } = scene(c);
  const caps = [], ctl = [];
  let at = [960, 200, 1100, "c", "b"], k = 0;
  const all = [];
  for (const [key, phrases] of Object.entries(v.lines)) {
    let i = 0; const W = c.T.lines[key].words;
    for (const ph of phrases) {
      if (ph.at) at = ph.at;
      const tk = tokens(ph.t).map((q) => { const s = W[i][1]; i += q.say.length; return { ...q, s, e: W[i - 1][2] }; });
      all.push({ tk, at });
    }
  }
  all.forEach((ph, i) => {
    const s = Math.max(0.12, ph.tk[0].s - 0.1), last = ph.tk[ph.tk.length - 1].e;
    const next = all[i + 1] ? all[i + 1].tk[0].s - 0.1 : c.end - 0.15;
    const e = Math.min(next, last + 0.9), [x, y, w, a, edge] = ph.at, cid = `cap-${++k}`;
    const left = a === "l" ? x : a === "r" ? x - w : x - w / 2;
    const vert = edge === "b" ? `bottom:${1080 - y}px` : `top:${y}px`;
    caps.push(`<div id="${cid}" class="cap" style="left:${left}px;width:${w}px;${vert};text-align:${{ l: "left", r: "right", c: "center" }[a]}">${ph.tk.map((q, j) => `<span id="${cid}-${j}">${q.show}</span>`).join(" ")}</div>`);
    ctl.push(`tl.set("#${cid}", {opacity:1}, ${n(s)}).set("#${cid}", {opacity:0}, ${n(e)});`);
    ph.tk.forEach((q, j) => ctl.push(`tl.fromTo("#${cid}-${j}", {color:"${C.dim}"}, {color:"${q.hl ? C.gold : C.ink}", duration:0.1}, ${n(Math.max(s, q.s - 0.03))});`));
  });
  const audio = c.sounds.map((q, i) => `<audio id="sfx-${i + 1}-${q.name}" class="clip" src="assets/sfx/${q.name}.mp3" data-start="${q.t}" data-duration="${n(Math.min(q.d, c.end - q.t))}" data-volume="${q.vol}" data-track-index="${3 + (i % 3)}"></audio>`).join("\n      ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${v.title}</title>
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      @font-face { font-family: "Lexend"; src: url("assets/fonts/lexend.woff2") format("woff2"); font-weight: 300 800; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: ${C.bg}; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; font-family: "Lexend", sans-serif; color: ${C.ink}; }
      #board { position: absolute; inset: 0; background-color: ${C.bg}; background-image: radial-gradient(circle, rgba(255,255,255,0.075) 1.6px, transparent 1.8px); background-size: 48px 48px; }
      #art { position: absolute; inset: 0; width: 1920px; height: 1080px; }
      #art text { font-family: "Lexend", sans-serif; }
      .cap { position: absolute; z-index: 5; opacity: 0; font-size: 50px; line-height: 1.26; font-weight: 500; letter-spacing: -0.01em; text-wrap: balance; text-shadow: 0 0 14px ${C.bg}, 0 0 6px ${C.bg}, 0 0 3px ${C.bg}; }
      ${css}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="${id}" data-start="0" data-duration="${c.end}" data-width="1920" data-height="1080">
      <div id="board" data-layout-ignore></div>
      <svg id="art" viewBox="0 0 1920 1080" data-track-kind="graphics">
        ${svg}
      </svg>
      <div id="captions" data-track-kind="captions" data-layout-allow-overlap>
        ${caps.join("\n        ")}
      </div>
      <audio id="voice" class="clip" src="assets/voice/voice.wav" data-start="0" data-duration="${c.end}" data-volume="1" data-track-index="2"></audio>
      ${audio}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      ${c.out.join("\n      ")}
      // subtitles: each word lights up as it is spoken
      ${ctl.join("\n      ")}
      tl.set({}, {}, ${c.end});
      window.__timelines = window.__timelines || {};
      window.__timelines["${id}"] = tl;
    </script>
  </body>
</html>
`;
}
