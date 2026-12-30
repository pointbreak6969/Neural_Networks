import fs from "node:fs";
import { C, DATA, txt, g, rect, circ, path, node, edge, sheet, mapFrame, mapXY, dots, passShape, curve } from "./kit.mjs";

// Real weights of the practice network after some rounds (made with the site's own engine)
const WEIGHTS = JSON.parse(fs.readFileSync(new URL("./weights.json", import.meta.url)));
const wOf = (round, l, i, j) => WEIGHTS[round][l ? `b${i}` : `a${i}${j}`];
const wWidth = (w) => +(2.5 + Math.min(4, Math.abs(w)) * 3.2).toFixed(1);
const realNet = { col: (l, i, j) => (wOf(0, l, i, j) >= 0 ? C.blue : C.coral), sw: (l, i, j) => wWidth(wOf(0, l, i, j)) };
const setWeights = (c, id, round, t, d) => Object.entries(WEIGHTS[round]).forEach(([k, w]) =>
  c.to(`#${id}-${k}`, t, { stroke: w >= 0 ? C.blue : C.coral, attr: { "stroke-width": wWidth(w) } }, d));

// A 2-3-1 network: returns art + helpers
export function net(id, xs, inY, hidY, outY, r, o = {}) {
  const I = inY.map((y) => [xs[0], y, r]), H = hidY.map((y) => [xs[1], y, r]), O = [xs[2], outY, o.or ?? r * 1.15];
  // By default a line takes the colour of the circle it leaves: study blue, sleep red, hidden neurons gold
  const inCol = o.col ? [C.blue, C.blue] : [C.blue, C.coral];
  const col = o.col ?? ((l, i) => (l === 0 ? inCol[i] : C.gold));
  const e1 = [], e2 = [];
  I.forEach((a, i) => H.forEach((b, j) => e1.push(edge(`${id}-a${i}${j}`, a, b, col(0, i, j), o.sw?.(0, i, j) ?? 5))));
  H.forEach((a, i) => e2.push(edge(`${id}-b${i}`, a, O, col(1, i, 0), o.sw?.(1, i, 0) ?? 5)));
  const pulses = [...I.flatMap((_, i) => H.map((__, j) => `${id}-pa${i}${j}`)), ...H.map((_, i) => `${id}-pb${i}`)]
    .map((q) => circ(-50, -50, 13, { id: q, fill: C.gold, op: 0 })).join("");
  const art = g(`${id}-e1`, e1.join("")) + g(`${id}-e2`, e2.join("")) + pulses +
    I.map((q, i) => node(`${id}-i${i}`, ...q, inCol[i], o.inT?.[i] ?? "")).join("") +
    H.map((q, i) => node(`${id}-h${i}`, ...q, C.gold, o.hT?.[i] ?? "")).join("") +
    node(`${id}-o`, ...O, C.sage, o.oT ?? "", { size: O[2] * 0.56 });
  const forward = (c, t, d = 0.55) => {
    I.forEach((a, i) => H.forEach((b, j) => c.pulse(`#${id}-pa${i}${j}`, a, b, t, d)));
    H.forEach((a, i) => c.pulse(`#${id}-pb${i}`, a, O, t + d + 0.08, d));
    return t + 2 * d + 0.08;
  };
  const backward = (c, t, d = 0.55) => {
    const all = [...H.map((_, i) => `#${id}-pb${i}`), ...I.flatMap((_, i) => H.map((__, j) => `#${id}-pa${i}${j}`))];
    c.out.push(`tl.set(${JSON.stringify(all)}, {attr:{fill:"${C.coral}"}}, ${t - 0.02});`);
    H.forEach((a, i) => c.pulse(`#${id}-pb${i}`, O, a, t, d));
    I.forEach((a, i) => H.forEach((b, j) => c.pulse(`#${id}-pa${i}${j}`, b, a, t + d + 0.08, d)));
    c.out.push(`tl.set(${JSON.stringify(all)}, {attr:{fill:"${C.gold}"}}, ${t + 2 * d + 0.12});`);
    return t + 2 * d + 0.08;
  };
  return { art, I, H, O, forward, backward };
}
// guess vs truth bar
const bar = (id, x, y, w, h) => g(id, rect(x, y, w, h, { r: 14, fill: C.panel, stroke: C.line, sw: 4 }) +
  rect(x + 6, y + h - 6, w - 12, 1, { id: id + "-fill", r: 8, fill: C.gold }) +
  g(id + "-gap", rect(x + 6, y + 8, w - 12, 10, { id: id + "-gapr", r: 6, fill: C.coral, op: 0.55 }))) +
  g(id + "-truth", path("", `M${x - 26} ${y + 4} H${x + w + 26}`, C.sage, 10, { draw: false }) + txt("", x + w / 2, y - 24, "truth 100%", { size: 34, fill: C.sage, w: 600 })) +
  g(id + "-guess", txt(id + "-gt", x + w / 2, y + h + 54, "guess 22%", { size: 34, fill: C.gold, w: 600 }));
const setBar = (c, id, y, h, v, t, d = 0.6) => {
  const hh = (h - 12) * v;
  c.to(`#${id}-fill`, t, { attr: { y: +(y + h - 6 - hh).toFixed(1), height: +hh.toFixed(1) } }, d);
  c.to(`#${id}-gapr`, t, { attr: { y: y + 8, height: +Math.max(1, h - 16 - hh).toFixed(1) } }, d);
};

export const scenes = {
  "what-is-ann"(c) {
    const N = net("n", [880, 1240, 1600], [470, 790], [390, 630, 870], 630, 78, { or: 98 });
    const tiles = [], tw = 128, th = 156;
    for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) {
      const x = 800 + q * 152, y = 296 + r * 176, ok = DATA.exam[(r * 6 + q) * 5 % 119 + 1][2];
      tiles.push(g(`t${r * 6 + q}`, rect(x, y, tw, th, { r: 8, fill: C.paper }) + rect(x + 16, y + 22, 70, 10, { r: 5, fill: "#9aa4b2" }) + rect(x + 16, y + 46, 96, 7, { r: 3, fill: "#c3cad4" }) + rect(x + 16, y + 64, 84, 7, { r: 3, fill: "#c3cad4" }) +
        txt("", x + tw / 2, y + 126, ok ? "PASS" : "FAIL", { size: 34, w: 800, fill: ok ? "#24834a" : "#c23b47" }), `class="tile"`));
    }
    const svg = g("tiles", tiles.join("")) + g("net", N.art) + sheet("sh", 250, 200, 1);
    // a: Maya's sheet
    c.pop("#sh-study", c.w("a", "six")); c.pop("#sh-sleep", c.w("a", "seven")); c.pop("#sh-result", c.w("a", "will"));
    c.sfx("pop", c.w("a", "six"), 0.22); c.sfx("pop", c.w("a", "seven"), 0.2); c.sfx("click-soft", c.w("a", "will"), 0.4);
    // b: hundreds of students
    const b = c.s("b");
    c.to("#sh", b - 0.25, { x: -90, y: 150, scale: 0.72, transformOrigin: "0% 0%" }, 0.7, "power3.inOut"); c.sfx("whoosh-short", b, 0.16);
    c.from(".tile", c.w("b", "because"), { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1 }, 0.4, "back.out(1.3)", { stagger: 0.07 });
    [0, 0.42, 0.84, 1.26].forEach((q, i) => c.sfx("key-press", c.w("b", "because") + q, 0.3 - i * 0.03));
    // c: the pile of examples becomes a network
    const m = c.w("c", "examples") + 0.35;
    for (let i = 0; i < 24; i++) { const x = 864 + (i % 6) * 152, y = 374 + Math.floor(i / 6) * 176, h = N.H[i % 3];
      c.to(`#t${i}`, m + (i % 6) * 0.05, { x: Math.round(h[0] - x), y: Math.round(h[1] - y), scale: 0.12, opacity: 0, transformOrigin: "50% 50%" }, 0.65, "power2.in"); }
    c.sfx("whoosh", m + 0.45, 0.24);
    c.pop("#n-h0, #n-h1, #n-h2", m + 0.62, { stagger: 0.08 }); c.pop("#n-i0, #n-i1", m + 0.95, { stagger: 0.08 }); c.pop("#n-o", m + 1.15);
    c.draw("#n-e1 path", m + 1.0, 0.5, { stagger: 0.03 }); c.draw("#n-e2 path", m + 1.15, 0.5, { stagger: 0.03 });
    c.sfx("pop", m + 0.7, 0.2);
    // d: in, mix, out
    c.bump("#n-i0, #n-i1", c.w("d", "numbers") + 0.2);
    c.text("#n-i0-t", c.w("d", "left"), "6"); c.text("#n-i1-t", c.w("d", "left"), "7"); c.sfx("click-soft", c.w("d", "left"), 0.4);
    N.I.forEach((a, i) => N.H.forEach((h, j) => c.pulse(`#n-pa${i}${j}`, a, h, c.w("d", "small"), 0.7)));
    c.bump("#n-h0, #n-h1, #n-h2", c.w("d", "neurons")); c.sfx("pop", c.w("d", "neurons"), 0.18);
    N.H.forEach((h, i) => c.pulse(`#n-pb${i}`, h, N.O, c.w("d", "one"), 0.7)); c.bump("#n-o", c.w("d", "one") + 0.68);
    // e: the answer
    c.count("#n-o-t", c.w("e", "ninety"), 0, 91, 0.5, 0, "%"); c.sfx("chime", c.w("e", "percent"), 0.32);
    c.to("#n-o-c", c.w("e", "ninety"), { fill: "#1f4a33" }, 0.4);
    c.text("#sh-res", c.w("e", "pass"), "PASS?"); c.out.push(`tl.set("#sh-res", {attr:{fill:"#24834a"}}, ${c.w("e", "pass")});`); c.bump("#sh-result", c.w("e", "pass"), 1.06);
    // f: rules struck out by learning; zoom into one neuron
    N.forward(c, c.w("f", "learned"), 0.6);
    const z = c.w("f", "next");
    c.hide("#sh", z - 0.15, 0.35); c.to("#net", z, { scale: 3.1, x: -280, y: 60, svgOrigin: "1240 630" }, Math.min(2, c.end - z - 0.35), "power2.inOut"); c.sfx("whoosh", z + 0.8, 0.2);
    return { svg };
  },

  "one-neuron"(c) {
    const cx = 1080, cy = 620, R = 300, A = [330, 440, 105], B = [330, 800, 105];
    const sx = (v) => cx + v * 34, sy = (v) => cy + 130 - v * 260;
    const sig = curve(Array.from({ length: 41 }, (_, i) => { const v = -6 + i * 0.3; return [sx(v), sy(1 / (1 + Math.exp(-v)))]; }));
    const wb = (id, x, y, s) => g(id, rect(x - 74, y - 42, 148, 84, { r: 20, fill: C.bg, stroke: C.blue, sw: 5 }) + txt(id + "-t", x, y + 17, s, { size: 48, w: 700, fill: C.blue }));
    const row = (id, y, l, r, col) => g(id, txt("", cx - 40, y, l, { size: 42, fill: C.dim, a: "end" }) + txt("", cx + 150, y, r, { size: 58, w: 700, fill: col, a: "end" }));
    const svg = path("ea", `M441 455 L${cx - R - 2} 555`, C.blue, 12) + path("eb", `M441 785 L${cx - R - 2} 685`, C.blue, 7) + path("eo", `M${cx + R + 8} ${cy} H1530`, C.sage, 9) +
      circ(-50, -50, 20, { id: "pa", fill: C.gold, op: 0 }) + circ(-50, -50, 20, { id: "pb", fill: C.gold, op: 0 }) + circ(-50, -50, 20, { id: "po", fill: C.gold, op: 0 }) +
      circ(cx, cy, R, { id: "body", fill: C.panel, stroke: C.gold, sw: 9 }) +
      node("ia", ...A, C.blue, "6", { size: 80 }) + node("ib", ...B, C.blue, "7", { size: 80 }) +
      txt("la", 330, 592, "hours studied", { size: 32, fill: C.dim }) + txt("lb", 330, 952, "hours slept", { size: 32, fill: C.dim }) +
      wb("wa", 625, 492, "0.6") + wb("wb", 625, 748, "0.3") +
      g("sum", row("r1", 490, "study", "3.6", C.ink) + row("r2", 572, "sleep", "2.1", C.ink) + row("r3", 654, "bias", "−4", C.coral) +
        path("rl", `M${cx - 150} 686 H${cx + 160}`, C.dim, 4) + g("r4", txt("", cx - 40, 768, "total", { size: 42, fill: C.dim, a: "end" }) + txt("", cx + 150, 770, "1.7", { size: 74, w: 700, fill: C.gold, a: "end" }))) +
      g("sq", path("", `M${sx(-6)} ${sy(0)} H${sx(6)}`, C.line, 4, { draw: false }) + path("", `M${sx(-6)} ${sy(1)} H${sx(6)}`, C.line, 4, { draw: false }) +
        txt("", sx(-6) - 20, sy(0) + 13, "0", { size: 36, fill: C.dim }) + txt("", sx(-6) - 20, sy(1) + 13, "1", { size: 36, fill: C.dim })) +
      path("sig", sig, C.gold, 9) + path("drop", `M${sx(1.7)} ${sy(0)} V${sy(0.845)}`, C.ink, 4) + txt("tz", sx(1.7), sy(0) + 50, "1.7", { size: 40, w: 600 }) + circ(sx(1.7), sy(0.845), 17, { id: "pt", fill: C.ink }) +
      node("out", 1640, cy, 108, C.sage, "0.85", { size: 62 });
    // a
    c.pop("#ia", c.w("a", "numbers") - 0.05); c.pop("#ib", c.w("a", "numbers") + 0.12); c.show("#la, #lb", c.w("a", "numbers") + 0.25);
    c.sfx("pop", c.w("a", "numbers"), 0.2);
    c.draw("#ea, #eb", c.w("a", "go"), 0.5); c.draw("#eo", c.w("a", "one", 2), 0.45); c.pop("#out", c.w("a", "comes")); c.text("#out-t", 0, "?"); c.sfx("pop", c.w("a", "comes"), 0.2);
    // b
    c.pop("#wa", c.w("b", "zero", 1)); c.pop("#wb", c.w("b", "zero", 2)); c.sfx("click-soft", c.w("b", "zero", 1), 0.5); c.sfx("click-soft", c.w("b", "zero", 2), 0.5);
    c.bump("#ea, #eb", c.w("b", "matters"), 1.0);
    // c
    const m1 = c.w("c", "six", 1), m2 = c.w("c", "seven", 1);
    c.pulse("#pa", [441, 455], [cx - R, 555], m1, 0.8); c.bump("#wa", m1 + 0.4); c.pop("#r1", c.w("c", "is", 1) + 0.1);
    c.pulse("#pb", [441, 785], [cx - R, 685], m2, 0.8); c.bump("#wb", m2 + 0.4); c.pop("#r2", c.w("c", "is", 2) + 0.1);
    c.sfx("whoosh-short", m1 + 0.5, 0.14); c.sfx("pop", c.w("c", "is", 1) + 0.15, 0.2); c.sfx("whoosh-short", m2 + 0.5, 0.12); c.sfx("pop", c.w("c", "is", 2) + 0.15, 0.18);
    // d
    c.pop("#r3", c.w("d", "bias", 1)); c.bump("#r3", c.w("d", "minus")); c.sfx("click-soft", c.w("d", "minus"), 0.5);
    c.draw("#rl", c.w("d", "total") - 0.2, 0.3); c.pop("#r4", c.w("d", "one", 2)); c.sfx("pop", c.w("d", "one", 2), 0.25);
    // e: the total slides under the curve
    const q = c.w("e", "it") - 0.1;
    c.hide("#sum", q, 0.3); c.show("#sq", q + 0.25); c.draw("#sig", q + 0.35, 1.3); c.sfx("whoosh-short", q + 0.6, 0.16);
    const t2 = c.w("e", "one", 2);
    c.pop("#tz", t2 - 0.1); c.draw("#drop", t2 + 0.3, 0.5); c.pop("#pt", c.w("e", "becomes") + 0.1); c.sfx("click-soft", c.w("e", "becomes") + 0.1, 0.5);
    c.pulse("#po", [cx + R, cy], [1532, cy], c.w("e", "point", 2), 0.6); c.text("#out-t", c.w("e", "point", 2) + 0.6, "0.85"); c.bump("#out", c.w("e", "point", 2) + 0.6);
    c.text("#out-t", c.w("e", "eighty"), "85%"); c.to("#out-c", c.w("e", "eighty"), { fill: "#1f4a33" }); c.sfx("chime", c.w("e", "eighty") + 0.2, 0.3);
    // f: turn the weights, the answer follows (0.6 -> 0.2: total -0.7 -> 33%)
    const f = c.w("f", "change");
    c.bump("#wa, #wb", c.w("f", "multiply")); c.bump("#body", c.w("f", "add"), 1.03); c.bump("#out", c.w("f", "squeeze"));
    c.count("#wa-t", f, 0.6, 0.2, 0.9, 1); c.to("#ea", f, { attr: { "stroke-width": 4 } }, 0.9);
    c.to("#pt", f, { attr: { cx: +sx(-0.7).toFixed(1), cy: +sy(0.332).toFixed(1) } }, 0.9); c.hide("#drop", f, 0.15); c.hide("#tz", f, 0.15);
    c.count("#out-t", f, 85, 33, 0.9, 0, "%"); c.to("#out-c", f + 0.5, { fill: "#5a2a30", stroke: C.coral }); c.sfx("whoosh-short", f + 0.4, 0.14);
    return { svg };
  },

  "the-network"(c) {
    const M = { x: 560, y: 270, w: 800, h: 680 }, P = passShape(M);
    const N = net("n", [420, 960, 1500], [510, 810], [400, 660, 920], 660, 92, { or: 122 });
    const [lx0, ly0] = mapXY(M, 1.2, 10.4), [lx1, ly1] = mapXY(M, 10, 2.9);
    const svg = g("map", mapFrame("mf", M) + dots("d", M) + path("line", `M${lx0} ${ly0} L${lx1} ${ly1}`, C.ink, 9) + path("corner", P.line, C.gold, 10)) + g("net", N.art);
    // a: one line is not enough
    c.from(".d-d", 0.05, { scale: 0.2, opacity: 0.25, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1 }, 0.35, "back.out(1.4)", { stagger: 0.008 });
    c.draw("#line", c.w("a", "one", 2), 0.7); c.sfx("whoosh-short", c.w("a", "one", 2) + 0.3, 0.16);
    c.to("#line", c.w("a", "but"), { opacity: 0.18 }, 0.3); c.draw("#corner", c.w("a", "corners") - 0.2, 0.9); c.sfx("pop", c.w("a", "corners"), 0.2);
    const h = c.w("a", "connect");
    c.to("#map", h, { opacity: 0, scale: 0.35, svgOrigin: "960 610" }, 0.55, "power2.in"); c.sfx("whoosh", h + 0.35, 0.2);
    c.pop("#n-h1", h + 0.4); c.pop("#n-h0, #n-h2", h + 0.6, { stagger: 0.1 }); c.pop("#n-o", h + 0.85); c.pop("#n-i0, #n-i1", h + 1.0, { stagger: 0.08 });
    const dim = (sel, t) => c.to(sel, t, { opacity: 0.16 }, 0.3), lit = (sel, t) => c.to(sel, t, { opacity: 1 }, 0.3);
    // b: input
    dim("#n-h0, #n-h1, #n-h2, #n-o", c.s("b") + 0.1);
    c.text("#n-i0-t", c.w("b", "six"), "6"); c.bump("#n-i0", c.w("b", "six")); c.text("#n-i1-t", c.w("b", "seven"), "7"); c.bump("#n-i1", c.w("b", "seven"));
    c.sfx("click-soft", c.w("b", "six"), 0.5); c.sfx("click-soft", c.w("b", "seven"), 0.45);
    // c: hidden
    lit("#n-h0, #n-h1, #n-h2", c.w("c", "hidden")); c.bump("#n-h0, #n-h1, #n-h2", c.w("c", "hidden") + 0.2);
    c.draw("#n-e1 path", c.w("c", "every", 1), 0.6, { stagger: 0.12 }); c.sfx("whoosh-short", c.w("c", "every", 1) + 0.3, 0.16);
    [0, 1, 2].forEach((j) => c.to(`#n-a0${j}, #n-a1${j}`, c.w("c", "each", 2) + j * 0.4, { attr: { "stroke-width": 11 } }, 0.18, "power2.out", { yoyo: true, repeat: 1 }));
    // d: three detectors
    N.I.forEach((a, i) => N.H.forEach((b, j) => c.pulse(`#n-pa${i}${j}`, a, b, c.s("d") + 0.1, 0.7)));
    [["one", "0.88", "#5b4a22"], ["another", "0.88", "#5b4a22"], ["another", "0.18", "#262a33"]].forEach(([w, s, f], j) => {
      const t = c.w("d", w, j === 0 ? 2 : j); c.text(`#n-h${j}-t`, t + 0.2, s); c.to(`#n-h${j}-c`, t + 0.1, { fill: f }); c.bump(`#n-h${j}`, t + 0.1); c.sfx("pop", t + 0.2, 0.2 - j * 0.03); });
    // e: output
    lit("#n-o", c.s("e")); c.draw("#n-e2 path", c.w("e", "feed"), 0.6, { stagger: 0.1 });
    N.H.forEach((a, i) => c.pulse(`#n-pb${i}`, a, N.O, c.w("e", "multiplies"), 0.9)); c.sfx("whoosh-short", c.w("e", "multiplies") + 0.5, 0.16);
    c.count("#n-o-t", c.w("e", "ninety"), 0, 91, 0.5, 0, "%"); c.to("#n-o-c", c.w("e", "ninety"), { fill: "#1f4a33" }); c.bump("#n-o", c.w("e", "percent")); c.sfx("chime", c.w("e", "percent"), 0.3);
    // f: the whole trip
    N.forward(c, c.w("f", "numbers"), 0.7); c.sfx("whoosh-short", c.w("f", "numbers") + 0.4, 0.14);
    N.forward(c, c.w("f", "forward"), 0.55); c.bump("#n-o", c.w("f", "forward") + 1.15);
    return { svg };
  },

  "how-it-learns"(c) {
    const by = 290, bh = 600;
    const N = net("n", [210, 610, 1010], [470, 790], [370, 630, 890], 630, 84, { or: 104, inT: ["6", "7"], oT: "?", ...realNet });
    const hill = (x) => 420 + 470 * (1 - Math.pow(Math.abs((x - 1330) / 1130), 1.7)) ;
    const H = curve(Array.from({ length: 61 }, (_, i) => { const x = 200 + i * 25.4; return [x, hill(x)]; }));
    const svg = g("net", N.art) + bar("b", 1650, by, 150, bh) +
      g("hill", path("hl", H, C.blue, 11) + txt("hl1", 250, 420 - 0 + 8, "", {}) + txt("hb", 1330, 978, "smallest loss", { size: 38, fill: C.sage, w: 600 }) + txt("ht", 420, 400, "big loss", { size: 38, fill: C.coral, w: 600 }) +
        circ(1330, hill(1330) - 5, 15, { fill: C.sage }) + circ(330, hill(330) - 44, 40, { id: "ball", fill: C.gold })) +
      g("rc", rect(790, 912, 440, 84, { r: 18, fill: C.panel, stroke: C.line, sw: 3 }) + txt("rt", 1010, 969, "round 1", { size: 44, w: 600, fill: C.gold }));
    // a
    c.draw("#n-e1 path, #n-e2 path", c.w("a", "weights") - 0.1, 0.5, { stagger: 0.07 }); c.sfx("key-press", c.w("a", "weights"), 0.35); c.sfx("key-press", c.w("a", "random", 1), 0.3);
    N.forward(c, c.w("a", "so"), 0.6); c.bump("#n-o", c.w("a", "so") + 1.25);
    // b
    c.show("#b", c.s("b"), 0.4); c.hide("#b-gap", 0, 0.01);
    c.count("#n-o-t", c.w("b", "twenty"), 0, 22, 0.5, 0, "%"); setBar(c, "b", by, bh, 0.22, c.w("b", "twenty")); c.show("#b-guess", c.w("b", "twenty")); c.sfx("pop", c.w("b", "twenty") + 0.3, 0.22);
    c.show("#b-truth", c.w("b", "right")); c.sfx("click-soft", c.w("b", "one"), 0.5);
    // c
    c.to("#b-gap", c.w("c", "gap", 1), { opacity: 1 }, 0.3); c.bump("#b-gap", c.w("c", "loss", 1), 1.05); c.sfx("error", c.w("c", "loss", 1), 0.5); c.bump("#b-gap", c.w("c", "big", 2), 1.05);
    // d
    N.backward(c, c.w("d", "go"), 0.75); c.sfx("whoosh", c.w("d", "go") + 0.5, 0.2);
    N.backward(c, c.w("d", "how"), 0.7);
    [0, 1, 2].forEach((i) => c.to(`#n-b${i}`, c.w("d", "ask") + i * 0.12, { attr: { "stroke-width": 15 } }, 0.2, "power2.out", { yoyo: true, repeat: 1 }));
    // e: the hill
    const e = c.s("e");
    c.hide("#net", e - 0.3, 0.3); ["#b", "#b-truth", "#b-guess"].forEach((q) => c.hide(q, e - 0.3, 0.3));
    c.draw("#hl", e - 0.05, 0.7); c.pop("#ball", e + 0.45); c.show("#hill > text, #hill > circle:not(#ball)", e + 0.5);
    const xs = [330, 480, 620, 750, 870, 980, 1080, 1170, 1240, 1290, 1320], t0 = c.w("e", "then") + 0.9, dt = (c.e("e") - t0 - 0.2) / 10;
    xs.slice(1).forEach((x, i) => { c.to("#ball", t0 + i * dt, { attr: { cx: x, cy: +(hill(x) - 44).toFixed(1) } }, Math.min(0.42, dt * 0.7), "power2.inOut"); if (i % 2 === 0) c.sfx("click-soft", t0 + i * dt + 0.35, 0.36 - i * 0.02); });
    // f: many rounds, real numbers from the lab
    const f = c.s("f") - 0.1;
    c.hide("#hill", f - 0.25, 0.25); c.to("#net", f, { opacity: 1 }, 0.3); c.to("#b, #b-truth, #b-guess", f, { opacity: 1 }, 0.3);
    c.show("#rc", f + 0.1);
    N.forward(c, c.w("f", "guess"), 0.35); N.backward(c, c.w("f", "trace"), 0.35);
    const r = c.w("f", "repeat"), end = c.w("f", "ones") + 0.2, steps = [2, 5, 10, 20, 40, 80, 120, 200], d = (end - r) / steps.length;
    steps.forEach((s, i) => { const v = DATA.examHistory[s][2], t = r + i * d; c.text("#rt", t, `round ${s}`); setWeights(c, "n", s, t, d * 0.8); setBar(c, "b", by, bh, v, t, d * 0.8);
      c.text("#n-o-t", t + d * 0.4, `${Math.round(v * 100)}%`); c.text("#b-gt", t + d * 0.4, `guess ${Math.round(v * 100)}%`); if (i % 2 === 0) c.sfx("key-press", t, 0.28); });
    c.to("#n-o-c", end - 0.4, { fill: "#1f4a33", stroke: C.sage }); c.bump("#n-o", end); c.sfx("chime", end, 0.34);
    return { svg };
  },

  "the-data"(c) {
    const M = { x: 1010, y: 230, w: 780, h: 700 }, P = passShape(M), X = [190, 470, 730, 900], ry = (i) => 420 + i * 68;
    const names = ["Maya", "Noah", "Aisha", "Leo", "Priya", "Tom", "Sofia", "Omar"];
    const rows = names.map((s, i) => { const q = DATA.exam[i]; return g(`r${i}`, rect(150, ry(i) - 44, 760, 60, { r: 10, fill: i % 2 ? "#1a1e27" : C.panel }) +
      txt("", X[0], ry(i), s, { size: 36, a: "start" }) + txt("", X[1] + 50, ry(i), q[0].toFixed(1), { size: 36, a: "end", cls: "in" }) + txt("", X[2] + 30, ry(i), q[1].toFixed(1), { size: 36, a: "end", cls: "in" }) +
      txt("", X[3] - 10, ry(i), q[2] ? "pass" : "fail", { size: 36, a: "end", w: 700, fill: q[2] ? C.sage : C.coral, cls: "ans" }), `class="row"`); }).join("");
    const [zx, zy] = mapXY(M, 9.2, 3.85);
    const svg = g("table", rect(400, 290, 372, 644, { id: "hin", r: 14, fill: "#17313a", stroke: C.blue, sw: 4 }) + rect(780, 290, 136, 644, { id: "hout", r: 14, fill: "#1b3326", stroke: C.sage, sw: 4 }) +
      txt("", X[0], 346, "Student", { size: 32, fill: C.dim, a: "start" }) + txt("", X[1] + 50, 346, "Study", { size: 32, fill: C.blue, a: "end" }) + txt("", X[2] + 30, 346, "Sleep", { size: 32, fill: C.blue, a: "end" }) + txt("", X[3] - 10, 346, "Result", { size: 32, fill: C.sage, a: "end" }) + rows) +
      `<clipPath id="mc"><rect x="${M.x + 2}" y="${M.y + 2}" width="${M.w - 4}" height="${M.h - 4}" rx="9"/></clipPath>` +
      g("map", mapFrame("mf", M) + g("paint", rect(M.x, M.y, M.w, M.h, { id: "pf", fill: "#5a2a30" }) + `<path id="pp" d="${P.fill}" fill="#245c3d"/>` + path("pl", P.line, C.ink, 6), `clip-path="url(#mc)"`) + dots("d", M, DATA.exam, 10)) +
      path("ring", `M${zx - 110} ${zy} a110 78 0 1 0 220 0 a110 78 0 1 0 -220 0`, C.gold, 7);
    // a, b
    c.hide("#hin, #hout", 0, 0.01);
    c.from(".row", 0.1, { opacity: 0, x: -40 }, { opacity: 1, x: 0 }, 0.4, "power3.out", { stagger: 0.16 }); [0, 2, 4, 6].forEach((i) => c.sfx("key-press", 0.2 + i * 0.16, 0.3));
    c.to("#r0 rect", c.w("b", "row"), { fill: "#4a4128" }, 0.25); c.to("#r0 rect", c.w("b", "two"), { fill: C.panel }, 0.25);
    c.to("#hin", c.w("b", "inputs"), { opacity: 1 }, 0.3); c.to(".row > rect", c.w("b", "inputs"), { opacity: 0.25 }, 0.3); c.sfx("click-soft", c.w("b", "inputs"), 0.5);
    c.to("#hout", c.w("b", "answer"), { opacity: 1 }, 0.3); c.sfx("click-soft", c.w("b", "answer"), 0.5);
    // c: rows become dots
    c.show("#mf", c.s("c") - 0.1, 0.4);
    c.from(".d-d", c.w("c", "every"), { opacity: 0, scale: 0.2, x: -260, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, x: 0 }, 0.55, "power3.out", { stagger: 0.009 }); c.sfx("whoosh", c.w("c", "every") + 0.3, 0.22); c.sfx("pop", c.w("c", "map"), 0.2);
    c.bump("#mf > text:nth-of-type(1)", c.w("c", "further")); c.bump(".d-p", c.w("c", "green"), 1.7); c.bump(".d-f", c.w("c", "red"), 1.7);
    // d
    c.hide("#table", c.s("d") - 0.2, 0.3);
    c.bump(".d-p", c.w("d", "both"), 1.7); c.draw("#ring", c.w("d", "lots"), 0.7); c.sfx("whoosh-short", c.w("d", "lots") + 0.3, 0.16);
    // e: held-out students become hollow rings
    c.hide("#ring", c.s("e"));
    [["p", C.sage], ["f", C.coral]].forEach(([k, col]) => c.to(`.d-v.d-${k}`, c.w("e", "hide"), { fill: C.bg, stroke: col, attr: { "stroke-width": 5, r: 11 } }, 0.5, "power2.out", { stagger: 0.02 }));
    c.to(".d-tr", c.w("e", "test"), { opacity: 0.22 }, 0.4); c.to(".d-tr", c.s("f"), { opacity: 1 }, 0.4); c.sfx("pop", c.w("e", "hide") + 0.2, 0.2);
    // f: the target picture
    c.show("#paint", c.w("f", "colour"), 0.4); c.show("#pp", c.w("f", "green"), 0.5); c.draw("#pl", c.w("f", "green") + 0.2, 0.9); c.from("#pf", c.w("f", "colour"), { opacity: 0 }, { opacity: 0.2 }, 0.3); c.to("#pf", c.w("f", "red"), { opacity: 1 }, 0.5);
    c.sfx("sparkle", c.w("f", "green"), 0.1); c.sfx("chime", c.w("f", "fail"), 0.3);
    return { svg };
  },

  "the-buttons"(c) {
    const bx = 130, bw = 550, bt = (i) => 215 + i * 150, by = 330, bh = 520;
    const N = net("n", [860, 1180, 1480], [440, 740], [340, 590, 840], 590, 72, { or: 90, inT: ["6", "7"], oT: "?", ...realNet });
    const L = ["Make a guess", "Measure the mistake", "Trace the blame", "Adjust the weights"];
    const btn = (id, y, s, k, col) => g(id, rect(bx, y, bw, 116, { r: 20, fill: C.panel, stroke: C.line, sw: 4, id: id + "-r" }) + circ(bx + 62, y + 58, 32, { fill: col }) + txt("", bx + 62, y + 72, k, { size: 38, w: 700, fill: C.bg }) + txt("", bx + 114, y + 72, s, { size: 38, w: 600, a: "start" }));
    const hx = DATA.examHistory.map((q, i) => [800 + i * 3.4, 900 - q[0] * 560]);
    const svg = L.map((s, i) => btn(`b${i}`, bt(i), s, i + 1, C.gold)).join("") + btn("b4", bt(4), "Train", "▶", C.sage) +
      g("net", N.art) + bar("g", 1660, by, 110, bh) +
      g("chart", path("", "M790 330 V910 H1500", C.line, 5, { draw: false }) + txt("", 1145, 962, "training rounds  →", { size: 34, fill: C.dim }) + txt("", 806, 318, "loss", { size: 38, fill: C.coral, a: "start", w: 600 }) + path("loss", curve(hx), C.coral, 10)) +
      `<path id="cur" d="M0 0 L0 46 L11 36 L19 54 L28 50 L20 33 L35 32 Z" fill="#fff" stroke="${C.bg}" stroke-width="3"/>`;
    const press = (i, t) => { c.to("#cur", t - 0.55, { x: bx + bw - 56, y: bt(i) + 78 }, 0.5, "power3.inOut"); c.to(`#b${i}-r`, t, { fill: "#4a4128", stroke: C.gold }, 0.12); c.bump(`#b${i}`, t, 0.965); c.sfx("click", t, 0.6); };
    const off = (i, t) => c.to(`#b${i}-r`, t, { fill: C.panel, stroke: C.line }, 0.3);
    c.from("#cur", 0.1, { x: 1000, y: 950 }, { x: 760, y: 700 }, 0.8, "power3.out");
    c.pop("#b0, #b1, #b2, #b3", c.w("a", "one") - 0.1, { stagger: 0.16 }); c.sfx("pop", c.w("a", "one"), 0.2); c.sfx("pop", c.w("a", "one") + 0.34, 0.15);
    c.hide("#b4", 0, 0.01); c.hide("#chart", 0, 0.01); c.hide("#g-gap", 0, 0.01);
    // 1 guess
    press(0, c.w("b", "make")); N.forward(c, c.w("b", "numbers"), 0.75); c.count("#n-o-t", c.w("b", "prediction"), 0, 22, 0.5, 0, "%"); c.bump("#n-o", c.w("b", "prediction")); c.sfx("pop", c.w("b", "prediction") + 0.2, 0.22);
    // 2 measure
    off(0, c.s("c")); press(1, c.w("c", "measure")); c.show("#g", c.w("c", "measure") + 0.2); c.show("#g-guess", c.w("c", "guess")); setBar(c, "g", by, bh, 0.22, c.w("c", "guess")); c.show("#g-truth", c.w("c", "real"));
    c.to("#g-gap", c.w("c", "gap"), { opacity: 1 }, 0.3); c.sfx("error", c.w("c", "gap"), 0.5);
    // 3 blame
    off(1, c.s("d")); press(2, c.w("d", "trace")); N.backward(c, c.w("d", "error"), 0.8); c.sfx("whoosh", c.w("d", "error") + 0.5, 0.18);
    N.backward(c, c.w("d", "every"), 0.7);
    // 4 adjust
    off(2, c.s("e")); press(3, c.w("e", "adjust"));
    const st = c.w("e", "step") - 0.3;
    c.to("#n-e1 path, #n-e2 path", st - 0.25, { opacity: 0.35 }, 0.2, "power2.out", { yoyo: true, repeat: 1, stagger: 0.03 }); setWeights(c, "n", 1, st, 0.6); c.sfx("click-soft", st + 0.2, 0.45);
    N.forward(c, c.w("e", "next"), 0.5); c.text("#n-o-t", c.w("e", "little"), "28%"); c.text("#g-gt", c.w("e", "little"), "guess 28%"); setBar(c, "g", by, bh, 0.28, c.w("e", "little")); c.bump("#n-o", c.w("e", "little"));
    // f: train
    off(3, c.s("f")); [0, 1, 2, 3].forEach((i) => c.to(`#b${i}-r`, c.w("f", "four") + i * 0.12, { stroke: C.gold }, 0.15));
    const tr = c.w("f", "train"); c.pop("#b4", tr - 0.6); press(4, tr + 0.05);
    ["#net", "#g", "#g-truth", "#g-guess"].forEach((q) => c.hide(q, tr + 0.15, 0.3)); c.to("#chart", tr + 0.4, { opacity: 1 }, 0.3);
    c.out.push(`tl.fromTo("#loss", {strokeDashoffset:1}, {strokeDashoffset:0, duration:${(c.e("f") - tr - 0.6).toFixed(2)}, ease:"none"}, ${(tr + 0.6).toFixed(2)});`);
    for (let i = 0; i < 6; i++) c.to(`#b${i % 4}-r`, tr + 0.6 + i * 0.4, { fill: "#4a4128" }, 0.14, "power2.out", { yoyo: true, repeat: 1 });
    c.sfx("chime", c.w("f", "down") + 0.1, 0.32);
    return { svg };
  },
};
