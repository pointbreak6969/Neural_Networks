// Part 3 videos. Maps, scores, the valley and the fading bars are real output of the site's engine
// (choices.json, made by export-choices.ts).
import fs from "node:fs";
import { C, txt, g, rect, circ, path, node, edge, curve } from "./kit.mjs";
import { net } from "./scenes-core.mjs";
const D = JSON.parse(fs.readFileSync(new URL("./choices.json", import.meta.url)));
const n1 = (v) => +(+v).toFixed(1), GREEN = "#245c3d", RED = "#4d2930";
const pct = (v) => Math.round(v * 100) + "%";

// ---------- shared drawing ----------
const at = (m, a, b) => [m.x + m.w / 2 + (a * m.w) / 2.4, m.y + m.w / 2 - (b * m.w) / 2.4];
const frame = (m) => rect(m.x, m.y, m.w, m.w, { r: 10, fill: "#1a1e27", stroke: C.line, sw: 3 });
const pts = (cls, m, key, r = 10) => D.points[key].map(([a, b, y, h]) => {
  const col = y ? C.sage : C.coral;
  return circ(...at(m, a, b), r, { cls, fill: h ? C.bg : col, stroke: h ? col : C.bg, sw: h ? r * 0.4 : 2 });
}).join("");
// what a trained network answers everywhere, with its border
const area = (id, m, key) => {
  const q = D.runs[key], rows = (s) => s.split(";").filter(Boolean).map((v) => v.split(",").map(Number));
  const h = (q.h * m.w) / 2.4 * 2 + 0.8;
  const fill = rows(q.fill).map(([a, b, c]) => { const [x, y] = at(m, Math.max(-1.2, a), Math.min(1.2, b)), [x2] = at(m, Math.min(1.2, c), 0); return `M${n1(x)} ${n1(y)}H${n1(x2)}v${n1(h)}H${n1(x)}z`; }).join("");
  const line = rows(q.line).map(([a, b, c, d]) => { const p = at(m, a, b), r = at(m, c, d); return `M${n1(p[0])} ${n1(p[1])}L${n1(r[0])} ${n1(r[1])}`; }).join("");
  return g(id, `<clipPath id="${id}-c"><rect x="${m.x + 1}" y="${m.y + 1}" width="${m.w - 2}" height="${m.w - 2}" rx="9"/></clipPath><g clip-path="url(#${id}-c)">` +
    rect(m.x, m.y, m.w, m.w, { fill: RED }) + `<path d="${fill}" fill="${GREEN}"/><path d="${line}" fill="none" stroke="${C.ink}" stroke-width="${n1(m.w / 110)}" stroke-linecap="round"/></g>`);
};
const axis = (m, a, b) => txt("", m.x + m.w / 2, m.y + m.w + 44, a + "  →", { size: 32, fill: C.dim }) +
  `<text x="${m.x - 24}" y="${m.y + m.w / 2}" transform="rotate(-90 ${m.x - 24} ${m.y + m.w / 2})" fill="${C.dim}" font-size="32" font-weight="500" text-anchor="middle">${b}  →</text>`;
const io = (id, x, y, a, b) => g(id + "-in", txt("", x, y, "In", { size: 44, a: "start", w: 700, fill: C.blue }) + txt("", x + 120, y, a, { size: 44, a: "start" })) +
  g(id + "-out", txt("", x, y + 80, "Out", { size: 44, a: "start", w: 700, fill: C.sage }) + txt("", x + 120, y + 80, b, { size: 44, a: "start" }));
// a paper table: columns of text, last one is the answer
const table = (id, x, y, ws, head, rows, rh = 96) => {
  const W = ws.reduce((a, b) => a + b, 0), cx = ws.map((_, i) => x + ws.slice(0, i).reduce((a, b) => a + b, 0) + 36);
  return g(id, rect(x + 8, y + 14, W, rh * (rows.length + 1), { r: 14, fill: "#0b0d11", op: 0.5 }) + rect(x, y, W, rh * (rows.length + 1), { r: 14, fill: C.paper }) +
    ws.map((w, i) => rect(x + ws.slice(0, i).reduce((a, b) => a + b, 0) + 4, y + 4, w - 8, rh * (rows.length + 1) - 8, { id: `${id}-hl${i}`, r: 10, fill: i === ws.length - 1 ? "#cfeeda" : "#cdebf3", op: 0 })).join("") +
    head.map((s, i) => txt("", cx[i], y + rh * 0.64, s, { size: 38, a: "start", w: 700, fill: "#56606f" })).join("") +
    rows.map((r, k) => g(`${id}-r${k}`, rect(x + 26, y + rh * (k + 1), W - 52, 3, { fill: "#c8ced7" }) + r.map((s, i) => txt("", cx[i], y + rh * (k + 1) + rh * 0.65, s, { size: 46, a: "start", w: 600, fill: i === r.length - 1 ? (/pass|appr/.test(s) ? "#24834a" : "#c23b47") : C.pencil })).join(""))).join(""));
};
const LOAN = [[82105, 5.9, "NYC", 1], [75026, 4, "LA", 0], [48743, 10.7, "Chicago", 1], [30869, 3, "Chicago", 0]].map(([a, b, c, y]) => [a.toLocaleString("en-US"), b + " years", c, y ? "approved" : "declined"]);
const loanTable = (y) => table("loan", 300, y, [320, 340, 320, 340], ["Income", "Credit history", "City", "Result"], LOAN, 120);
const swap = (c, a, b, t) => { if (a) c.hide(a, t - 0.28); c.to(b, t, { opacity: 1 }, 0.3); };
const off = (c, sel) => c.hide(sel, 0, 0.01);
const dotsIn = (c, cls, t = 0.1) => c.from("." + cls, t, { scale: 0.2, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1 }, 0.35, "back.out(1.4)", { stagger: 0.008 });
const layers = (id, xs, sizes, cy, gap, r) => {
  const P = sizes.map((n, l) => Array.from({ length: n }, (_, i) => [xs[l], cy + (i - (n - 1) / 2) * gap, r]));
  const col = (l) => (l === 0 ? C.blue : l === sizes.length - 1 ? C.sage : C.gold);
  let e = "";
  for (let l = 0; l < P.length - 1; l++) P[l].forEach((a) => P[l + 1].forEach((b) => { e += edge("", a, b, "#4a5263", 2.5).replace("<path", `<path class="${id}-e${l}"`); }));
  return { P, art: e + P.map((ns, l) => g(`${id}-l${l}`, ns.map((q) => circ(...q, { fill: C.panel, stroke: col(l), sw: r * 0.24 })).join(""))).join("") };
};
const ACT = { linear: (v) => v, sigmoid: (v) => 1 / (1 + Math.exp(-v)), tanh: Math.tanh, relu: (v) => Math.max(0, v), leaky: (v) => (v > 0 ? v : 0.05 * v), gelu: (v) => 0.5 * v * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (v + 0.044715 * v ** 3))) };

export const scenes = {
  "six-datasets"(c) {
    const M = { x: 180, y: 270, w: 680 }, K = ["exam", "xor", "circle", "spiral", "loan", "clusters"], L = ["b", "c", "d", "e", "f", "g"];
    const AX = { exam: ["hours studied", "hours slept"], loan: ["income", "years of credit"] };
    const IO = { exam: ["study, sleep", "pass or fail"], loan: ["income, years, city", "approved or declined"] };
    const T = { x: [500, 960, 1420], y: [250, 645], w: 300 }, NM = ["Students", "XOR", "Ring", "Spiral", "Loans", "Noisy clusters"];
    const svg = table("tb", 480, 280, [300, 300, 360], ["Studied", "Slept", "Result"], [["6 h", "7 h", "passed"], ["8.5 h", "7.7 h", "passed"], ["2.7 h", "7.4 h", "failed"], ["9.3 h", "3.6 h", "failed"]], 126) +
      K.map((k) => g("m-" + k, frame(M) + axis(M, ...(AX[k] ?? ["further right", "higher up"])) + pts("d-" + k, M, k, 11) + io("io-" + k, 960, 700, ...(IO[k] ?? ["right, up", "green or red"])))).join("") +
      g("xl", path("xline", `M${M.x - 40} ${M.y + M.w / 2} H${M.x + M.w + 40}`, C.ink, 9, { draw: false })) +
      K.map((k, i) => { const m = { x: T.x[i % 3] - T.w / 2, y: T.y[i > 2 ? 1 : 0], w: T.w }; return g("t" + i, frame(m) + pts("", m, k, 5) + txt("", m.x + m.w / 2, m.y + m.w + 48, NM[i], { size: 38, w: 600 })); }).join("");
    off(c, K.map((k) => "#m-" + k).join(", ") + ", #xl"); off(c, "#t0, #t1, #t2, #t3, #t4, #t5");
    [0, 1, 2, 3].forEach((i) => { c.from("#tb-r" + i, 0.3 + i * 0.28, { opacity: 0, x: -40 }, { opacity: 1, x: 0 }, 0.4); c.sfx("click-soft", 0.35 + i * 0.28, 0.35); });
    c.to("#tb-hl0, #tb-hl1", c.w("a", "numbers"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("a", "numbers"), 0.2); c.to("#tb-hl2", c.w("a", "answer"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("a", "answer"), 0.2);
    K.forEach((k, i) => { const t = c.s(L[i]) - 0.05; swap(c, i ? "#m-" + K[i - 1] : "#tb", "#m-" + k, t); dotsIn(c, "d-" + k, t); c.sfx("whoosh-short", t + 0.2, 0.13);
      c.show(`#io-${k}-in`, i ? t + 0.6 : c.w("b", "Study")); c.show(`#io-${k}-out`, i ? t + 0.9 : c.w("b", "pass")); });
    const s = c.w("c", "one"); c.to("#xl", s, { opacity: 1 }, 0.15); [40, -35, 85, -45].forEach((r, i) => c.to("#xline", s + i * 0.5, { rotation: r, svgOrigin: `${M.x + M.w / 2} ${M.y + M.w / 2}` }, 0.45)); c.sfx("error", c.w("c", "never"), 0.5); c.hide("#xl", c.s("d") - 0.33);
    c.bump("#io-loan-in", c.w("f", "city"), 1.06);
    const h = c.s("h") - 0.05; c.hide("#m-clusters", h - 0.28); [0, 1, 2, 3, 4, 5].forEach((i) => { c.to("#t" + i, h + i * 0.09, { opacity: 1 }, 0.3); c.sfx("pop", h + i * 0.09, 0.12); });
    [0, 1, 2, 3, 4, 5].forEach((i) => c.bump("#t" + i, c.w("h", "meet") + i * 0.16, 1.08)); c.sfx("chime", c.w("h", "one", 2), 0.25);
    return { svg };
  },

  "scaling-methods"(c) {
    const inc = [...D.income].sort((a, b) => a - b).filter((_, i, a) => i % 3 === 0 || i === a.length - 1), all = D.income, RICH = 500000;
    const st = (v) => { const s = [...v].sort((a, b) => a - b), q = (p) => { const k = p * (s.length - 1), l = Math.floor(k); return s[l] + ((s[l + 1] ?? s[l]) - s[l]) * (k - l); }, m = v.reduce((a, b) => a + b) / v.length; return { m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length), lo: s[0], hi: s.at(-1), med: q(0.5), iqr: q(0.75) - q(0.25) }; };
    const A = st(all), B = st([...all, RICH]);
    const X01 = (v) => 480 + v * 1320, XZ = (v) => 480 + ((v + 2) / 11.5) * 1320;
    const f = [(v, s) => X01((v - s.lo) / (s.hi - s.lo)), (v, s) => XZ((v - s.m) / s.sd), (v, s) => XZ((v - s.med) / s.iqr)];
    const Y = [370, 610, 850], NAME = ["Min-max", "Z-score", "Robust"], raw = (v) => 300 + ((v - 20000) / 105000) * 1320;
    const tick = (x, y, s, col = C.dim) => path("", `M${x} ${y - 24} V${y + 24}`, col, 5, { draw: false }) + txt("", x, y + 62, s, { size: 36, fill: col, w: 600 });
    const svg = loanTable(290) + g("raw", path("", "M280 600 H1640", C.line, 5, { draw: false }) + tick(raw(28000), 600, "$28,000") + tick(raw(120000), 600, "$120,000") + txt("", 960, 480, "yearly income", { size: 44, fill: C.gold, w: 600 }) + inc.map((v) => circ(raw(v), 600, 15, { cls: "rw", fill: C.gold, stroke: C.bg, sw: 3 })).join("")) +
      Y.map((y, k) => g("tr" + k, txt("n" + k, 110, y + 17, NAME[k], { size: 50, w: 700, a: "start" }) + path("", `M460 ${y} H1820`, C.line, 5, { draw: false }) + tick(k ? XZ(0) : X01(0), y, "0", C.sage) + (k ? "" : tick(X01(1), y, "1", C.sage))) +
        g("ds" + k, inc.map((v, i) => circ(f[k](v, A), y, 14, { id: `p${k}-${i}`, fill: C.gold, stroke: C.bg, sw: 3 })).join("")) + circ(f[k](RICH, B), y, 21, { id: "o" + k, fill: C.coral, stroke: C.bg, sw: 3 })).join("");
    off(c, "#raw, #tr0, #tr1, #tr2, #ds0, #ds1, #ds2, #o0, #o1, #o2");
    [0, 1, 2, 3].forEach((i) => { c.from("#loan-r" + i, 0.3 + i * 0.28, { opacity: 0, x: -40 }, { opacity: 1, x: 0 }, 0.4); c.sfx("click-soft", 0.35 + i * 0.28, 0.35); });
    c.to("#loan-hl0, #loan-hl1, #loan-hl2", c.w("a", "income"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("a", "income"), 0.2); c.to("#loan-hl3", c.w("a", "approved"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("a", "approved"), 0.2);
    swap(c, "#loan", "#raw", c.s("b") - 0.05); dotsIn(c, "rw", c.w("b", "every")); c.sfx("whoosh-short", c.w("b", "every"), 0.15);
    const three = c.w("b", "three"); c.hide("#raw", three - 0.3); [0, 1, 2].forEach((k) => { c.to("#tr" + k, three + k * 0.22, { opacity: 1 }, 0.3); c.sfx("pop", three + k * 0.22, 0.18); });
    ["c", "d", "e"].forEach((l, k) => { const t = c.s(l) + 0.15; c.to("#ds" + k, t, { opacity: 1 }, 0.2); inc.forEach((v, i) => c.from(`#p${k}-${i}`, t, { attr: { cx: n1(raw(v)) } }, { attr: { cx: n1(f[k](v, A)) } }, 0.9, "power3.inOut")); c.sfx("whoosh-short", t + 0.4, 0.17); c.to("#n" + k, t, { fill: C.gold }, 0.2); c.to("#n" + k, c.e(l) + 0.2, { fill: C.ink }, 0.2); });
    c.bump("#p0-0", c.w("c", "lowest"), 1.8); c.bump(`#p0-${inc.length - 1}`, c.w("c", "highest"), 1.8);
    const r = c.w("f", "rich"); [0, 1, 2].forEach((k) => c.to("#o" + k, r + k * 0.1, { opacity: 1 }, 0.2)); c.sfx("pop", r, 0.3);
    [c.w("f", "min"), c.w("f", "Z"), c.w("f", "robust")].forEach((t, k) => { inc.forEach((v, i) => c.to(`#p${k}-${i}`, t, { attr: { cx: n1(f[k](v, B)) } }, 0.7, "power3.inOut")); c.to("#n" + k, t, { fill: [C.coral, C.gold, C.sage][k] }, 0.2); c.sfx(k === 2 ? "chime" : k ? "whoosh-short" : "error", t + 0.4, [0.5, 0.18, 0.25][k]); });
    c.bump("#n1", c.w("g", "Z"), 1.12); c.to("#n1", c.w("g", "Z"), { fill: C.sage }, 0.2); c.bump("#n2", c.w("g", "robust"), 1.12); [0, 1, 2].forEach((k) => c.bump("#n" + k, c.w("g", "train") + k * 0.15, 1.08));
    return { svg };
  },

  "encoding"(c) {
    const CITY = ["NYC", "LA", "Chicago"], Y = [440, 630, 820], col = [C.blue, C.gold, C.sage];
    const card = (i) => g("ct" + i, rect(260, Y[i] - 62, 360, 124, { r: 20, fill: C.panel, stroke: C.line, sw: 5 }) + txt("", 440, Y[i] + 20, CITY[i], { size: 58, w: 700 }) + path("", `M650 ${Y[i]} H760 M736 ${Y[i] - 22} L762 ${Y[i]} L736 ${Y[i] + 22}`, C.dim, 7, { draw: false }));
    const num = (id, x, y, s, k = {}) => g(id, rect(x - 78, y - 62, 156, 124, { r: 18, fill: k.fill ?? C.panel, stroke: k.stroke ?? C.line, sw: 5 }) + txt("", x, y + 22, s, { size: 62, w: 700, fill: k.ink ?? C.ink }));
    const rate = [0.67, 0.45, 0.58];
    const row = (id, y, name, s, cl) => g(id, rect(260, y - 78, 1400, 156, { r: 22, fill: C.panel, stroke: cl, sw: 5 }) + txt("", 320, y + 20, name, { size: 58, w: 700, a: "start", fill: cl }) + txt("", 1600, y + 18, s, { size: 48, a: "end" }));
    const svg = loanTable(290) + g("mul", rect(330, 480, 480, 190, { r: 26, fill: C.paper }) + txt("", 570, 602, "Chicago", { size: 84, w: 700, fill: C.pencil }) + txt("", 890, 604, "×", { size: 90, fill: C.dim }) + rect(970, 480, 250, 190, { r: 26, fill: C.panel, stroke: C.blue, sw: 6 }) + txt("", 1095, 604, "0.7", { size: 84, w: 700 }) + txt("", 1300, 604, "=", { size: 90, fill: C.dim }) + txt("q", 1450, 612, "?", { size: 130, w: 800, fill: C.coral })) +
      g("cities", [0, 1, 2].map(card).join("")) +
      g("ord", [0, 1, 2].map((i) => num("on" + i, 880, Y[i], i, { stroke: C.gold })).join("") + g("lie", [0, 1, 2].map((i) => rect(1040, Y[i] - 34, 10 + i * 290, 68, { id: "ob" + i, r: 10, fill: C.coral, op: 0.75 })).join(""))) +
      g("hot", CITY.map((s, j) => txt("", 900 + j * 250, 355, s + "?", { size: 40, w: 600, fill: C.blue })).join("") + [0, 1, 2].map((i) => [0, 1, 2].map((j) => num(`h${i}${j}`, 900 + j * 250, Y[i], i === j ? 1 : 0, i === j ? { fill: GREEN, stroke: C.sage } : { ink: C.dim })).join("")).join("")) +
      g("tar", [0, 1, 2].map((i) => g("tg" + i, txt("", 990, Y[i] + 22, pct(rate[i]), { size: 66, w: 700, a: "end" }) + rect(1040, Y[i] - 34, 560, 68, { r: 10, fill: C.panel, stroke: C.line, sw: 4 }) + rect(1040, Y[i] - 34, 560 * rate[i], 68, { id: "tb" + i, r: 10, fill: C.sage }))).join("") + txt("tr", 1320, 970, "from the training rows only", { size: 44, w: 600, fill: C.gold })) +
      row("s0", 400, "One-hot", "NYC, LA, Chicago", C.blue) + row("s1", 610, "Ordinal", "small, medium, large", C.gold) + row("s2", 820, "Target", "hundreds of towns", C.sage);
    off(c, "#mul, #cities, #ord, #hot, #tar, #s0, #s1, #s2, #lie, #tr");
    c.from("#loan", 0.1, { opacity: 0, y: 40 }, { opacity: 1, y: 0 }, 0.5); c.sfx("whoosh-short", 0.3, 0.15); c.to("#loan-hl2", c.w("a", "city"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("a", "city"), 0.25);
    swap(c, "#loan", "#mul", c.s("b") - 0.05); c.bump("#q", c.w("b", "Chicago"), 1.35); c.sfx("error", c.w("b", "Chicago"), 0.55);
    const o = c.s("c") - 0.05; swap(c, "#mul", "#cities", o); c.to("#ord", o, { opacity: 1 }, 0.1); [0, 1, 2].forEach((i) => { c.pop("#on" + i, c.w("c", "numbers") + i * 0.3); c.sfx("click-soft", c.w("c", "numbers") + i * 0.3, 0.5); });
    const lie = c.w("c", "order"); c.to("#lie", lie - 0.1, { opacity: 1 }, 0.1); [0, 1, 2].forEach((i) => c.from("#ob" + i, lie + i * 0.2, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1 }, 0.5)); c.sfx("error", c.w("c", "biggest"), 0.5);
    const h = c.s("d") - 0.05; swap(c, "#ord", "#hot", h); c.sfx("whoosh-short", h + 0.2, 0.15); [0, 1, 2].forEach((i) => { const t = c.w("d", "one", 2) + i * 0.35; c.bump(`#h${i}${i}`, t, 1.16); c.sfx("click", t, 0.35); });
    [0, 1, 2].forEach((j) => c.bump(`#h0${j}, #h1${j}, #h2${j}`, c.w("d", "costs") + j * 0.18, 1.06));
    const t = c.s("e") - 0.05; swap(c, "#hot", "#tar", t); [0, 1, 2].forEach((i) => { c.from("#tb" + i, c.w("e", "approval") + i * 0.2, { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1 }, 0.6); }); c.sfx("whoosh-short", c.w("e", "approval") + 0.3, 0.17);
    c.to("#tr", c.w("e", "training"), { opacity: 1 }, 0.3); c.bump("#tr", c.w("e", "training"), 1.1); c.sfx("pop", c.w("e", "training"), 0.25); c.sfx("error", c.w("e", "leak"), 0.4);
    c.hide("#cities, #tar", c.s("f") - 0.33); [["#s0", "few"], ["#s1", "real"], ["#s2", "hundreds"]].forEach(([q, w]) => { c.to(q, c.w("f", w) - 0.15, { opacity: 1 }, 0.3); c.sfx("pop", c.w("f", w) - 0.1, 0.2); });
    [0, 1, 2].forEach((i) => c.bump("#s" + i, c.w("g", "three") + i * 0.14, 1.03)); c.sfx("chime", c.w("g", "three"), 0.25);
    return { svg };
  },

  "gradients"(c) {
    const M = { x: 180, y: 270, w: 640 }, P = { x: 260, y: 330, w: 1400, h: 600 };
    const X = (w) => P.x + ((w + 4) / 12) * P.w, Y = (l) => P.y + P.h - 30 - (l / 2) * (P.h - 60);
    const V = D.valley.pts, loss = (w) => { const k = (w + 4) / 0.2, i = Math.max(0, Math.min(V.length - 2, Math.floor(k))); return V[i][1] + (V[i + 1][1] - V[i][1]) * (k - i); };
    const slope = (w) => (loss(w + 0.2) - loss(w - 0.2)) / 0.4;
    const N = net("n", [560, 960, 1360], [470, 790], [400, 630, 860], 630, 74);
    const S = [2, 4, 4, 4, 4, 1], xs = [250, 540, 830, 1120, 1410, 1690], F = layers("f", xs, S, 520, 96, 32), mx = Math.max(...D.fade);
    const svg = g("map", frame(M) + axis(M, "hours studied", "hours slept") + pts("md", M, "exam", 11) + io("io", 900, 700, "study, sleep", "pass or fail")) + g("net", N.art + txt("ls", 1640, 655, "loss 1.58", { size: 52, w: 700, fill: C.coral })) +
      g("val", path("", `M${P.x} ${P.y} V${P.y + P.h} H${P.x + P.w}`, C.line, 5, { draw: false }) + txt("", P.x - 24, P.y + 34, "loss", { size: 40, fill: C.dim, a: "end", w: 600 }) + txt("", P.x + P.w, P.y + P.h + 52, "value of this one weight  →", { size: 34, fill: C.dim, a: "end" }) + path("cv", curve(V.map(([w, l]) => [X(w), Y(l)])), C.blue, 11)) +
      g("tg", `<line id="tan" x1="0" y1="0" x2="0" y2="0" stroke="${C.coral}" stroke-width="9" stroke-linecap="round"/>`) + g("up", txt("", X(-3) + 80, Y(loss(-3)) - 62, "uphill", { size: 44, w: 700, fill: C.coral, a: "start" }) + path("", `M${X(-3) + 60} ${Y(loss(-3)) - 52} L${X(-3) - 40} ${Y(loss(-3)) - 126} M${X(-3) - 4} ${Y(loss(-3)) - 130} L${X(-3) - 42} ${Y(loss(-3)) - 128} L${X(-3) - 30} ${Y(loss(-3)) - 92}`, C.coral, 8, { draw: false })) +
      g("trail", D.walks.good.slice(0, 7).map((w, i) => circ(X(w), Y(loss(w)), 11, { id: "tr" + i, fill: C.gold, op: 0 })).join("")) + circ(X(-3), Y(loss(-3)), 24, { id: "ball", fill: C.gold, stroke: C.bg, sw: 4 }) +
      g("deep", F.art + F.P.slice(0, 5).map((ns, l) => circ(-50, -50, 16, { id: "bp" + l, fill: C.coral, op: 0 })).join("")) +
      g("bars", D.fade.map((v, i) => { const x = xs[i + 1], h = Math.max(3, (v / mx) * 190); return rect(x - 45, 985 - h, 90, h, { id: "br" + i, r: 5, fill: C.coral }) + txt("", x, 1030, v.toFixed(4), { size: 34, w: 600 }); }).join("") + txt("", 330, 930, "size of", { size: 34, fill: C.dim }) + txt("", 330, 972, "the slopes", { size: 34, fill: C.dim }));
    off(c, "#net, #val, #tg, #ball, #up, #deep, #bars"); dotsIn(c, "md"); c.sfx("whoosh-short", 0.3, 0.15);
    c.show("#io-in", c.w("a", "study")); c.show("#io-out", c.w("a", "pass")); c.sfx("click-soft", c.w("a", "study"), 0.4); c.sfx("click-soft", c.w("a", "pass"), 0.4);
    const b = c.s("b") - 0.05; swap(c, "#map", "#net", b); c.hide("#ls", 0, 0.01); const k = c.w("b", "single"); c.to("#n-e1 path, #n-b1, #n-b2", k, { opacity: 0.18 }, 0.3); c.to("#n-b0", k, { stroke: C.gold, attr: { "stroke-width": 14 } }, 0.3); c.sfx("pop", k, 0.22);
    const tu = c.w("b", "turn"); c.to("#ls", tu, { opacity: 1 }, 0.2); c.to("#n-b0", tu, { attr: { "stroke-width": 26 } }, 0.5); c.to("#n-b0", tu + 0.6, { attr: { "stroke-width": 6 } }, 0.6);
    c.out.push(`(() => { const o = { v: 1.58 }, el = document.querySelector("#ls"), u = () => { el.textContent = "loss " + o.v.toFixed(2); }; tl.to(o, { v: 0.54, duration: 0.7, ease: "power1.inOut", onUpdate: u }, ${tu.toFixed(2)}).to(o, { v: 1.2, duration: 0.8, ease: "power1.inOut", onUpdate: u }, ${(tu + 0.75).toFixed(2)}); })();`); c.sfx("click-soft", tu, 0.5); c.sfx("click-soft", tu + 0.7, 0.45);
    const d = c.w("b", "draw"); swap(c, "#net", "#val", d - 0.05); c.draw("#cv", d, 1.5); c.sfx("whoosh", d + 0.4, 0.16); c.to("#ball", c.w("b", "low"), { opacity: 1 }, 0.25); c.sfx("pop", c.w("b", "low"), 0.22);
    // the tangent, and a ball that walks
    const put = (w, t, dur, e = "power2.inOut") => { const x = X(w), y = Y(loss(w)), dx = P.w / 12, dy = -(slope(w) * (P.h - 60)) / 2, k = 190 / Math.hypot(dx, dy);
      c.to("#ball", t, { attr: { cx: n1(x), cy: n1(y) } }, dur, e); c.to("#tan", t, { attr: { x1: n1(x - dx * k), y1: n1(y - dy * k), x2: n1(x + dx * k), y2: n1(y + dy * k) } }, dur, e); };
    put(-3, 0.02, 0.01); c.to("#tg", c.w("c", "slope"), { opacity: 1 }, 0.3); c.sfx("pop", c.w("c", "slope"), 0.22); c.to("#up", c.w("c", "uphill") - 0.1, { opacity: 1 }, 0.3); c.to("#tan", c.w("c", "steep"), { attr: { "stroke-width": 16 } }, 0.2); c.to("#tan", c.w("c", "steep") + 0.4, { attr: { "stroke-width": 9 } }, 0.3); c.hide("#up", c.s("d") - 0.2);
    const G = D.walks.good, when = [c.w("d", "downhill"), c.w("d", "big"), c.w("d", "gentle"), c.w("d", "small"), c.w("d", "bottom") - 0.5, c.w("d", "bottom")]; when.forEach((t, i) => { c.to("#tr" + i, t, { opacity: 0.45 }, 0.1); put(G[i + 1], t, 0.5); c.sfx("click-soft", t + 0.4, 0.5); }); c.sfx("chime", c.w("d", "stop"), 0.28);
    const cr = c.w("e", "small") - 0.1; c.hide("#trail", c.s("e") - 0.2); put(-3, c.w("e", "sets"), 0.6); D.walks.small.slice(1, 6).forEach((w, i) => { put(w, cr + i * 0.27, 0.2); c.sfx("click-soft", cr + i * 0.27, 0.3); });
    const bg = c.w("e", "big"); put(-3, bg - 0.35, 0.3); D.walks.big.slice(1, 5).forEach((w, i) => { put(w, bg + 0.1 + i * 0.62, 0.45, "power1.inOut"); c.sfx("whoosh-short", bg + 0.3 + i * 0.62, 0.2); }); c.sfx("error", c.w("e", "valley"), 0.45);
    const f = c.s("f") - 0.05; swap(c, "#val, #tg, #ball", "#deep", f); const back = c.w("f", "back"), span = Math.max(1.6, c.e("f") - back); const mid = (l) => [xs[l], 520]; [4, 3, 2, 1, 0].forEach((l, i) => { c.pulse("#bp" + l, mid(l + 1), mid(l), back + (i * span) / 5, span / 5 + 0.05); c.to(".f-e" + l, back + (i * span) / 5, { stroke: C.coral }, 0.25); }); c.sfx("whoosh", back + 0.5, 0.15);
    const sh = c.w("g", "slopes"); c.to("#bars", sh, { opacity: 1 }, 0.1); [4, 3, 2, 1, 0].forEach((i, z) => { c.from("#br" + i, sh + z * 0.25, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1 }, 0.5); c.sfx("click-soft", sh + z * 0.25, 0.45 - z * 0.06); c.to(".f-e" + i, sh + z * 0.25, { opacity: [1, 0.75, 0.5, 0.3, 0.16][z] }, 0.4); });
    c.to("#f-l1, #f-l2", c.w("g", "hardly"), { opacity: 0.35 }, 0.4); c.sfx("error", c.w("g", "hardly"), 0.45);
    const z = c.s("h") - 0.05; swap(c, "#deep, #bars", "#val, #tg, #ball", z); put(-3, z - 0.3, 0.05); G.slice(1, 7).forEach((w, i) => { put(w, z + 0.5 + i * 0.32, 0.28); }); c.sfx("chime", z + 2.1, 0.22);
    return { svg };
  },

  "activations"(c) {
    const M = { x: 160, y: 270, w: 640 }, X = (v) => 1330 + v * 96, Y = (v) => 660 - v * 200;
    const line = (f) => curve(Array.from({ length: 101 }, (_, i) => -5 + i / 10).map((v) => [X(v), Y(f(v))]).filter((q) => q[1] >= 285 && q[1] <= 985));
    const K = ["sigmoid", "tanh", "relu", "leaky", "gelu", "linear"], NM = ["Sigmoid", "Tanh", "ReLU", "Leaky ReLU", "GELU", "Linear"], L = ["c", "d", "e", "f", "g", "h"], COL = [C.gold, C.blue, C.sage, C.sage, C.sage, C.coral];
    const flat = (id, a, b, y) => path(id, `M${X(a)} ${Y(y)} H${X(b)}`, C.coral, 32, { op: 0, draw: false });
    const mini = (k, i) => { const x = 300 + (i % 3) * 470, y = 270 + Math.floor(i / 3) * 370, cx = x + 190, cy = y + (k === "relu" || k === "leaky" || k === "gelu" || k === "sigmoid" ? 210 : 145), s = 34, u = 85; const p = Array.from({ length: 101 }, (_, z) => -5 + z / 10).map((v) => [cx + v * s, cy - ACT[k](v) * u]).filter((q) => q[1] > y + 18 && q[1] < y + 272); return g("mn" + i, rect(x, y, 380, 290, { id: "mr" + i, r: 20, fill: C.panel, stroke: C.line, sw: 5 }) + path("", `M${x + 16} ${cy} H${x + 364}`, C.line, 4, { draw: false }) + path("", curve(p), COL[i], 9, { draw: false }) + txt("", cx, y + 336, NM[i], { size: 42, w: 600 })); };
    const svg = g("map", frame(M) + axis(M, "how far right", "how far up") + area("ar", M, "ring-tanh") + pts("rd", M, "circle", 11) + io("io", 900, 700, "right, up", "green or red")) +
      g("plot", rect(X(-5) - 14, 275, 988, 720, { r: 16, fill: "#1a1e27", stroke: C.line, sw: 3 }) + path("", `M${X(-5)} ${Y(0)} H${X(5)} M${X(0)} 285 V985`, C.line, 5, { draw: false }) + [1, -1].map((v) => path("", `M${X(-5)} ${Y(v)} H${X(5)}`, C.line, 2, { draw: false }) + txt("", X(-5) - 34, Y(v) + 13, v < 0 ? "−1" : "1", { size: 36, fill: C.dim, a: "end" })).join("") + txt("", X(-5) - 34, Y(0) + 13, "0", { size: 36, fill: C.dim, a: "end" })) +
      flat("fl0", -5, -3.4, 0.01) + flat("fl1", 3.4, 5, 0.99) + flat("fl2", -5, -0.1, 0) + g("curves", K.map((k, i) => path("k" + i, line(ACT[k]), COL[i], 12)).join("")) + circ(X(-3), Y(0), 21, { id: "stk", fill: C.ink, stroke: C.bg, sw: 4, op: 0 }) + K.map(mini).join("");
    off(c, "#ar, #plot, #curves, " + K.map((_, i) => "#mn" + i).join(", ")); dotsIn(c, "rd"); c.sfx("whoosh-short", 0.3, 0.15);
    c.show("#io-in", c.w("a", "two")); c.show("#io-out", c.w("a", "green")); c.sfx("click-soft", c.w("a", "two"), 0.4); c.sfx("click-soft", c.w("a", "green"), 0.4);
    c.hide("#io-in, #io-out", c.s("b") - 0.25); c.to("#ar", c.w("b", "round"), { opacity: 1 }, 0.4); c.sfx("chime", c.w("b", "round"), 0.25);
    swap(c, "#map", "#plot", c.s("c") - 0.05); c.to("#curves", c.s("c") - 0.05, { opacity: 1 }, 0.1);
    K.forEach((_, i) => { const t = c.s(L[i]) + 0.1; c.draw("#k" + i, t, 0.9); c.sfx("whoosh-short", t + 0.35, 0.14); if (i < 5) c.to("#k" + i, c.s(L[i + 1]) - 0.15, { opacity: i === 2 || i === 3 ? 0.2 : 0 }, 0.25); }); c.to("#k2", c.s("g"), { opacity: 0.25 }, 0.2); c.to("#k3", c.s("g") - 0.1, { opacity: 0 }, 0.2); c.to("#k2", c.s("h") - 0.15, { opacity: 0 }, 0.2);
    c.to("#fl0, #fl1", c.w("c", "flat"), { opacity: 0.85 }, 0.25); c.sfx("pop", c.w("c", "flat"), 0.25); c.hide("#fl0, #fl1", c.s("d") - 0.25);
    c.to("#stk", c.w("e", "stuck") - 0.1, { opacity: 1 }, 0.2); c.to("#fl2", c.w("e", "stuck"), { opacity: 0.6 }, 0.25); c.to("#stk", c.w("e", "dead"), { fill: "#5b6472" }, 0.3); c.sfx("error", c.w("e", "dead"), 0.5); c.hide("#fl2", c.s("f") - 0.2);
    c.to("#stk", c.s("f") + 0.6, { attr: { cy: n1(Y(-0.15)) }, fill: C.ink }, 0.4); c.to("#stk", c.w("f", "recover"), { attr: { cx: n1(X(1)), cy: n1(Y(1)) } }, 0.7, "power2.inOut"); c.sfx("chime", c.w("f", "recover") + 0.4, 0.25); c.hide("#stk", c.s("g") - 0.25);
    c.sfx("error", c.w("h", "no"), 0.35);
    c.hide("#plot, #curves", c.s("i") - 0.33); K.forEach((_, i) => { c.to("#mn" + i, c.s("i") + i * 0.07, { opacity: 1 }, 0.25); c.sfx("pop", c.s("i") + i * 0.07, 0.1); }); c.to("#mr2", c.w("i", "ray"), { stroke: C.sage, attr: { "stroke-width": 10 } }, 0.3); c.bump("#mn2", c.w("i", "ray"), 1.06); K.forEach((_, i) => c.bump("#mn" + i, c.w("i", "race") + i * 0.12, 1.05));
    return { svg };
  },

  "hidden-layers"(c) {
    const M = { x: 150, y: 250, w: 680 }, R = [0, 1, 2, 3], NUM = [3, 33, 105, 177];
    const nets = R.map((k) => { const S = [2, ...Array(k).fill(8), 1], xs = S.map((_, i) => 980 + (i * 740) / (S.length - 1)); return g("nt" + k, layers("q" + k, xs, S, 600, 60, 21).art + txt("", 1350, 935, `${NUM[k]} numbers to learn`, { size: 42, w: 600, fill: C.dim })); }).join("");
    const svg = g("ax", frame(M)) + R.map((k) => area("a" + k, M, "spiral" + k)).join("") + pts("sp", M, "spiral", 11) + R.map((k) => txt("sc" + k, M.x + M.w / 2, M.y + M.w + 62, `hidden dots right: ${pct(D.runs["spiral" + k].hidden)}`, { size: 44, w: 700, fill: C.gold })).join("") + io("io", 960, 700, "right, up", "which arm") + nets;
    off(c, R.flatMap((k) => ["#a" + k, "#nt" + k, "#sc" + k]).join(", ")); dotsIn(c, "sp"); c.sfx("whoosh-short", 0.3, 0.15);
    c.show("#io-in", c.w("a", "how")); c.show("#io-out", c.w("a", "arm")); c.sfx("click-soft", c.w("a", "how"), 0.4); c.sfx("click-soft", c.w("a", "arm"), 0.4); c.hide("#io-in, #io-out", c.s("b") - 0.3);
    const show = [["b", c.w("b", "straight")], ["c", c.w("c", "curve") - 0.3], ["d", c.w("d", "bigger")], ["e", c.w("e", "shapes")]];
    R.forEach((k) => { const [l, t] = show[k]; swap(c, k ? "#nt" + (k - 1) : null, "#nt" + k, c.s(l) + 0.02); c.sfx("pop", c.s(l) + 0.1, 0.22); if (k) { c.hide("#sc" + (k - 1), c.s(l) - 0.1); c.bump("#q" + k + "-l" + k, c.s(l) + 0.4, 1.12); } c.to("#a" + k, t, { opacity: 1 }, 0.5); c.to("#sc" + k, t + 0.3, { opacity: 1 }, 0.3); c.sfx("whoosh-short", t + 0.1, 0.17); });
    c.sfx("chime", c.w("e", "again"), 0.28);
    [1, 2, 3].forEach((l, i) => c.bump(`#q3-l${l}`, c.w("f", "layer") + i * 0.2, 1.08)); c.to("#nt3 > text", c.w("f", "numbers"), { fill: C.coral }, 0.3); c.sfx("error", c.w("f", "memorise"), 0.45);
    const s = c.w("g", "small") - 0.1; c.to("#nt3 > text", s - 0.3, { fill: C.dim }, 0.2); swap(c, "#nt3, #a3, #sc3", "#nt1, #a1, #sc1", s); swap(c, "#nt1, #a1, #sc1", "#nt2, #a2, #sc2", c.w("g", "score")); c.sfx("pop", s, 0.2); c.sfx("pop", c.w("g", "score"), 0.2);
    c.bump("#sc2", c.w("g", "improves"), 1.08); swap(c, "#nt2, #a2, #sc2", "#nt3, #a3, #sc3", c.w("g", "train")); c.sfx("chime", c.w("g", "spiral"), 0.22);
    return { svg };
  },

  "starting-weights"(c) {
    const A = { x: 160, y: 270, w: 640 }, M = { x: 1190, y: 320, w: 560 }, K = ["zero", "large", "xavier", "he"], NM = ["All zeros", "Too large", "Xavier", "He"];
    const H = [410, 550, 690, 830], I = [[250, 500, 52], [250, 740, 52]], O = [900, 620, 58];
    const wts = { zero: Array(12).fill(0), large: [5, -4.2, 3.6, -5, -4.6, 5, -3.8, 4.4, 5, -4.4, -5, 4], xavier: [0.9, -0.5, 0.4, -0.8, -0.6, 0.7, 0.5, -0.3, 0.8, -0.6, 0.4, 0.6], he: [1.3, -0.7, 0.6, -1.1, -0.9, 1, 0.7, -0.4, 1.1, -0.9, 0.6, 0.9] };
    const E = [...I.flatMap((a) => H.map((y) => [a, [580, y, 46]])), ...H.map((y) => [[580, y, 46], O])], sty = (w) => ({ stroke: w === 0 ? "#6b7484" : w > 0 ? C.blue : C.coral, attr: { "stroke-width": w === 0 ? 3 : n1(3 + Math.abs(w) * 3.6) } });
    const said = { zero: ["0", "0", "0", "0"], large: ["1", "−1", "1", "−1"], xavier: ["0.4", "−0.3", "0.6", "−0.5"] };
    const bell = (s, col, id) => path(id, curve(Array.from({ length: 61 }, (_, i) => { const v = -3 + i * 0.1; return [1470 + v * 115, 800 - (250 / s) * Math.exp(-(v * v) / (2 * s * s))]; })), col, 10);
    const Q = (i) => ({ x: 130 + i * 430, y: 330, w: 380 });
    const svg = g("first", frame(A) + axis(A, "how far right", "how far up") + pts("xd", A, "xor", 11) + io("io", 900, 700, "right, up", "green or red")) +
      g("net", E.map(([a, b], i) => edge("w" + i, a, b, "#6b7484", 3)).join("") + I.map((q, i) => node("wi" + i, ...q, C.blue, "")).join("") + H.map((y, i) => node("wh" + i, 580, y, 46, C.gold, "?", { size: 34 })).join("") + node("wo", ...O, C.sage, "")) + txt("lab", 575, 960, "", { size: 48, w: 700, fill: C.gold }) +
      g("right", frame(M) + K.slice(0, 3).map((k) => area("r-" + k, M, "xor-" + k)).join("") + pts("", M, "xor", 9)) + K.slice(0, 3).map((k) => txt("s-" + k, M.x + M.w / 2, M.y + M.w + 66, `hidden dots right: ${pct(D.runs["xor-" + k].hidden)}`, { size: 42, w: 700, fill: C.gold })).join("") +
      g("bell", path("", "M1110 800 H1830", C.line, 5, { draw: false }) + txt("", 1470, 860, "0", { size: 40, fill: C.sage, w: 700 }) + txt("", 1470, 915, "size of the starting weights", { size: 34, fill: C.dim })) + g("b1", bell(1.15, C.blue, "bw") + txt("", 1640, 560, "few inputs", { size: 40, fill: C.blue, w: 600, a: "start" })) + g("b2", bell(0.62, C.gold, "bn") + txt("", 1545, 440, "many inputs", { size: 40, fill: C.gold, w: 600, a: "start" })) +
      g("b3", bell(0.7, C.gold, "bx") + txt("", 1560, 460, "Xavier", { size: 46, fill: C.gold, w: 700, a: "start" })) + g("b4", bell(0.99, C.sage, "bh") + txt("", 1640, 600, "He", { size: 46, fill: C.sage, w: 700, a: "start" })) +
      K.map((k, i) => { const m = Q(i); return g("z" + i, area("za" + i, m, "xor-" + k) + pts("", m, "xor", 6) + txt("", m.x + m.w / 2, m.y + m.w + 66, NM[i], { size: 46, w: 700 }) + txt("", m.x + m.w / 2, m.y + m.w + 128, pct(D.runs["xor-" + k].hidden), { size: 56, w: 700, fill: i < 1 ? C.coral : i < 2 ? C.gold : C.sage })); }).join("");
    off(c, "#net, #right, #lab, #r-zero, #r-large, #r-xavier, #s-zero, #s-large, #s-xavier, #bell, #b1, #b2, #b3, #b4, #z0, #z1, #z2, #z3"); dotsIn(c, "xd"); c.sfx("whoosh-short", 0.3, 0.15);
    c.show("#io-in", c.w("a", "network")); c.show("#io-out", c.w("a", "green")); c.sfx("click-soft", c.w("a", "network"), 0.4); c.sfx("click-soft", c.w("a", "green"), 0.4);
    const b = c.s("b") - 0.05; swap(c, "#first", "#net, #right", b); E.forEach((_, i) => c.draw("#w" + i, b + 0.15 + i * 0.05, 0.4)); c.sfx("whoosh-short", b + 0.4, 0.15); H.forEach((_, i) => c.bump("#wh" + i, c.w("b", "starting") + i * 0.1, 1.12));
    const set = (k, t, lab) => { wts[k].forEach((w, i) => c.to("#w" + i, t, sty(w), 0.5)); (said[k] ?? said.xavier).forEach((s, i) => c.text(`#wh${i}-t`, t + 0.2, s)); if (lab) { c.text("#lab", t, lab); c.to("#lab", t, { opacity: 1 }, 0.25); } c.sfx("click", t, 0.4); };
    set("zero", c.w("c", "zero"), "all zeros"); H.forEach((_, i) => c.bump("#wh" + i, c.w("c", "copy"), 1.15)); c.to("#r-zero, #s-zero", c.w("c", "never") - 0.1, { opacity: 1 }, 0.4); c.sfx("error", c.w("c", "never"), 0.55);
    c.hide("#r-zero, #s-zero", c.s("d") - 0.25); set("large", c.w("d", "large"), "too large"); H.forEach((_, i) => c.to(`#wh${i}-c`, c.w("d", "limit"), { fill: "#5a2a30" }, 0.3)); c.sfx("pop", c.w("d", "limit"), 0.25); c.to("#r-large, #s-large", c.w("d", "stuck") - 0.4, { opacity: 1 }, 0.4); c.sfx("error", c.w("d", "stuck"), 0.5);
    c.hide("#r-large, #s-large", c.s("e") - 0.25); H.forEach((_, i) => c.to(`#wh${i}-c`, c.s("e"), { fill: C.panel }, 0.3)); set("xavier", c.w("e", "small"), "small and random"); c.to("#r-xavier, #s-xavier", c.w("e", "random") + 0.4, { opacity: 1 }, 0.4); c.sfx("chime", c.w("e", "random") + 0.5, 0.28);
    const m = c.w("e", "more"); swap(c, "#right, #s-xavier", "#bell, #b1", m - 0.25); c.draw("#bw", m - 0.25, 0.6); c.to("#b2", c.w("e", "smaller") - 0.1, { opacity: 1 }, 0.1); c.draw("#bn", c.w("e", "smaller") - 0.1, 0.6); c.sfx("whoosh-short", c.w("e", "smaller") + 0.1, 0.17);
    const x = c.s("f"); swap(c, "#b1, #b2", "#b3", x); c.draw("#bx", x, 0.7); const he = c.w("f", "hay"); c.to("#b4", he, { opacity: 1 }, 0.1); c.draw("#bh", he, 0.7); wts.he.forEach((w, i) => c.to("#w" + i, he, sty(w), 0.5)); c.sfx("pop", x + 0.1, 0.2); c.sfx("pop", he, 0.2);
    const z = c.s("g") - 0.05; c.hide("#net, #lab, #bell, #b3, #b4", z - 0.28); [0, 1, 2, 3].forEach((i) => { c.to("#z" + i, z + i * 0.3, { opacity: 1 }, 0.3); c.sfx("pop", z + i * 0.3, 0.2); }); c.sfx("chime", c.w("g", "ways"), 0.22);
    return { svg };
  },

  "batch-or-layer"(c) {
    const A = { x: 160, y: 270, w: 640 }, T = [[2.1, 0.3, 5.2, 1.0, 3.4], [1.4, 0.9, 6.1, 0.2, 2.8], [2.6, 0.1, 4.4, 1.6, 3.9], [0.8, 1.2, 5.8, 0.7, 2.2], [1.9, 0.5, 6.6, 1.1, 3.1], [2.3, 0.7, 4.9, 0.4, 3.6]];
    const x0 = 560, y0 = 385, cw = 200, rh = 92, cx = (j) => x0 + j * cw + cw / 2, cy = (i) => y0 + i * rh + rh / 2, nrm = (v) => { const m = v.reduce((a, b) => a + b) / v.length, s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); return v.map((q) => ((q - m) / s).toFixed(1).replace("-0.0", "0.0").replace("-", "−") + "\u200b"); };
    const L4 = layers("h", [980, 1140, 1300, 1460, 1620, 1760], [2, 5, 5, 5, 5, 1], 740, 62, 21);
    const box = (id, x, w, s, col, y = 600) => g(id, rect(x, y - 80, w, 160, { r: 22, fill: C.panel, stroke: col, sw: 6 }) + txt("", x + w / 2, y + 17, s, { size: 46, w: 700, fill: col }));
    const arr = (x, y = 600) => path("", `M${x} ${y} H${x + 44} M${x + 26} ${y - 18} L${x + 46} ${y} L${x + 26} ${y + 18}`, C.dim, 7, { draw: false });
    const grp = (id, x, cnt, s) => g(id, rect(x, 330, 700, 500, { r: 26, fill: C.panel, stroke: C.line, sw: 5 }) + Array.from({ length: cnt }, (_, i) => (cnt > 2 ? circ(x + 105 + (i % 8) * 70, 430 + Math.floor(i / 8) * 72, 23, { fill: i % 2 ? C.sage : C.coral }) : circ(x + 290 + i * 120, 540, 23, { fill: i % 2 ? C.sage : C.coral }))).join("") + txt("", x + 350, 780, s, { size: 54, w: 700 }));
    const svg = g("first", frame(A) + axis(A, "how far right", "how far up") + pts("rd", A, "circle", 11) + L4.art) +
      g("tab", T[0].map((_, j) => txt("", cx(j), y0 - 26, `neuron ${j + 1}`, { size: 34, fill: C.gold, w: 600 })).join("") + T.map((r, i) => g("rw" + i, txt("", x0 - 40, cy(i) + 13, `dot ${i + 1}`, { size: 38, fill: C.blue, a: "end", w: 600 }) + r.map((v, j) => rect(cx(j) - cw / 2 + 5, cy(i) - rh / 2 + 5, cw - 10, rh - 10, { r: 12, fill: C.panel }) + txt(`v${i}${j}`, cx(j), cy(i) + 16, v.toFixed(1), { size: 44, w: 600 })).join(""))).join("")) +
      rect(cx(2) - cw / 2 - 2, y0 - 4, cw + 4, rh * 6 + 8, { id: "colh", r: 18, stroke: C.gold, sw: 9 }) + rect(x0 - 4, cy(1) - rh / 2 - 2, cw * 5 + 8, rh + 4, { id: "rowh", r: 18, stroke: C.sage, sw: 9 }) + rect(cx(2) - cw / 2 - 2, y0 - 4, cw + 4, rh * 2 + 8, { id: "two", r: 18, stroke: C.coral, sw: 9 }) +
      g("flow", box("fd", 130, 220, "data", C.ink) + arr(368) + box("fs", 432, 260, "scaling", C.blue) + arr(692) + [0, 1].map((k) => box("fl" + k, 774 + k * 528, 180, "layer", C.gold) + arr(972 + k * 528) + (k ? "" : box("fn" + k, 1036, 200, "norm", C.sage) + arr(1246))).join("") + box("fn1", 1564, 200, "norm", C.sage) + rect(744, 440, 1054, 320, { r: 30, stroke: C.line, sw: 5 }) + txt("", 1271, 820, "inside the network, every round", { size: 42, fill: C.dim }) + txt("", 562, 820, "once", { size: 42, fill: C.dim })) +
      grp("g32", 220, 32, "groups of 32") + grp("g2", 1000, 2, "groups of 2");
    off(c, "#tab, #colh, #rowh, #two, #flow, #g32, #g2"); dotsIn(c, "rd"); c.sfx("whoosh-short", 0.3, 0.15); [0, 1, 2, 3, 4, 5].forEach((l) => c.show("#h-l" + l, c.w("a", "network") + l * 0.12)); c.show(".h-e0, .h-e1, .h-e2, .h-e3, .h-e4", c.w("a", "network") + 0.3, 0.5); c.sfx("pop", c.w("a", "four"), 0.2);
    const b = c.s("b") - 0.05; swap(c, "#first", "#tab", b); c.sfx("whoosh-short", b + 0.2, 0.15); T.forEach((_, i) => c.bump("#rw" + i, c.w("b", "row") + i * 0.09, 1.02)); T[0].forEach((_, j) => c.bump(T.map((__, i) => `#v${i}${j}`).join(", "), c.w("b", "column") + j * 0.1, 1.2));
    c.to("#colh", c.w("c", "down") - 0.1, { opacity: 1 }, 0.25); c.sfx("pop", c.w("c", "down"), 0.25); const cn = nrm(T.map((r) => r[2])), nt = c.w("c", "compared"); T.forEach((_, i) => { c.text(`#v${i}2`, nt + i * 0.12, cn[i]); c.to(`#v${i}2`, nt + i * 0.12, { fill: C.gold }, 0.1); c.sfx("click-soft", nt + i * 0.12, 0.3); });
    const d = c.s("d"); c.hide("#colh", d - 0.1); T.forEach((r, i) => { c.text(`#v${i}2`, d, r[2].toFixed(1) + "\u200b"); c.to(`#v${i}2`, d, { fill: C.ink }, 0.1); }); c.to("#rowh", c.w("d", "along"), { opacity: 1 }, 0.25); c.sfx("pop", c.w("d", "along"), 0.25); const rn = nrm(T[1]), rt = c.w("d", "compared"); rn.forEach((s, j) => { c.text(`#v1${j}`, rt + j * 0.13, s); c.to(`#v1${j}`, rt + j * 0.13, { fill: C.sage }, 0.1); c.sfx("click-soft", rt + j * 0.13, 0.3); });
    const e = c.s("e"); c.hide("#rowh", e); T[1].forEach((v, j) => { c.text(`#v1${j}`, e, v.toFixed(1)); c.to(`#v1${j}`, e, { fill: C.ink }, 0.1); }); c.to("#colh", e + 0.2, { opacity: 1 }, 0.25);
    const tw = c.w("e", "two"); c.hide("#colh", tw - 0.1); c.to("#rw2, #rw3, #rw4, #rw5", tw, { opacity: 0.12 }, 0.35); c.to("#two", tw, { opacity: 1 }, 0.25); ["−1.0", "1.0\u200b"].forEach((s, i) => { c.text(`#v${i}2`, c.w("e", "average"), s); c.to(`#v${i}2`, c.w("e", "average"), { fill: C.coral }, 0.1); }); c.sfx("error", c.w("e", "wild"), 0.5);
    const lm = c.w("e", "mind"); c.hide("#two", lm - 0.4); [0, 1].forEach((i) => { c.text(`#v${i}2`, lm - 0.2, T[i][2].toFixed(1)); c.to(`#v${i}2`, lm - 0.2, { fill: C.ink }, 0.1); }); c.to("#rowh", lm - 0.1, { opacity: 1 }, 0.25); rn.forEach((s, j) => { c.text(`#v1${j}`, lm + 0.2 + j * 0.1, s); c.to(`#v1${j}`, lm + 0.2 + j * 0.1, { fill: C.sage }, 0.1); }); c.sfx("chime", lm + 0.5, 0.25);
    const f = c.s("f") - 0.05; swap(c, "#tab, #rowh", "#flow", f); c.sfx("whoosh-short", f + 0.2, 0.15); c.bump("#fs", c.w("f", "scaling", 2), 1.12); c.sfx("pop", c.w("f", "scaling", 2), 0.22); c.bump("#fn0", c.w("f", "normalisation"), 1.12); c.bump("#fn1", c.w("f", "normalisation") + 0.3, 1.12); c.sfx("pop", c.w("f", "normalisation"), 0.22);
    c.hide("#flow", c.s("g") - 0.3); c.to("#g32", c.w("g", "big") - 0.2, { opacity: 1 }, 0.3); c.to("#g2", c.w("g", "tiny") - 0.2, { opacity: 1 }, 0.3); c.sfx("pop", c.w("g", "big"), 0.22); c.sfx("pop", c.w("g", "tiny"), 0.22);
    return { svg };
  },
};
