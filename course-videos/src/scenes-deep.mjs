import { C, DATA, txt, g, rect, circ, path, node, edge, curve } from "./kit.mjs";
const J = JSON.stringify;
// ring data on a square plot
const R = { x: 610, y: 260, w: 700, h: 700 };
const rp = (a, b) => [R.x + R.w / 2 + a * 300, R.y + R.h / 2 - b * 300];
const ring = () => rect(R.x, R.y, R.w, R.h, { r: 10, fill: "#1a1e27", stroke: C.line, sw: 3 }) +
  `<clipPath id="rc"><rect x="${R.x + 2}" y="${R.y + 2}" width="${R.w - 4}" height="${R.h - 4}" rx="9"/></clipPath>` + circ(...rp(0, 0), 172, { id: "wrapf", fill: "#245c3d", op: 0 }) +
  DATA.ring.map((q) => circ(...rp(q[0], q[1]), 10, { cls: "rd", fill: q[2] ? C.sage : C.coral, stroke: C.bg, sw: 2 })).join("") +
  g("lw", path("line", `M${R.x - 100} ${R.y + R.h / 2} H${R.x + R.w + 100}`, C.ink, 9, { draw: false }), `clip-path="url(#rc)"`) +
  path("wrap", `M${R.x + R.w / 2 - 172} ${R.y + R.h / 2} a172 172 0 1 1 344 0 a172 172 0 1 1 -344 0`, C.ink, 9);
const ctr = `${R.x + R.w / 2} ${R.y + R.h / 2}`;
const bell = (x, y, w, h) => curve(Array.from({ length: 41 }, (_, i) => { const u = -3 + i * 0.15; return [x + (u / 3) * w, y - h * Math.exp(-u * u / 2)]; }));

export const scenes = {
  "why-activation"(c) {
    const ax = 1010, ay = 860, U = 78;                // axes for the three curves
    const X = (v) => 1330 + v * U, Y = (v) => 690 - v * 300, f = (fn) => curve(Array.from({ length: 57 }, (_, i) => { const v = -5.6 + i * 0.2; return [X(v), Y(fn(v))]; }).filter((q) => q[1] > 330));
    const block = (i) => g(`bk${i}`, rect(250 + i * 490, 480, 440, 240, { r: 26, fill: C.panel, stroke: C.gold, sw: 7 }) + txt("", 470 + i * 490, 588, "multiply", { size: 50, w: 600 }) + txt("", 470 + i * 490, 662, "+ add", { size: 50, w: 600 }));
    const svg = g("plot", ring()) + g("blocks", [0, 1, 2].map(block).join("")) +
      g("curves", path("", `M${X(-5.8)} ${Y(0)} H${X(5.8)}`, C.line, 5, { draw: false }) + path("", `M${X(0)} ${Y(1.15)} V${Y(-1.15)}`, C.line, 5, { draw: false }) +
        [1, -1].map((v) => path("", `M${X(-5.8)} ${Y(v)} H${X(5.8)}`, C.line, 2, { draw: false }) + txt("", X(-5.8) - 22, Y(v) + 13, v < 0 ? "−1" : "1", { size: 36, fill: C.dim, a: "end" })).join("") + txt("", X(-5.8) - 22, Y(0) + 13, "0", { size: 36, fill: C.dim, a: "end" }) +
        path("c1", f((v) => 1 / (1 + Math.exp(-v))), C.gold, 11) + path("c2", f(Math.tanh), C.blue, 11) + path("c3", f((v) => Math.max(0, v) * 0.4), C.sage, 11)) +
      g("sw", rect(1420, 540, 240, 110, { r: 55, id: "swr", fill: "#245c3d", stroke: C.line, sw: 5 }) + circ(1605, 595, 42, { id: "swk", fill: C.ink }) + txt("swt", 1540, 715, "bend on", { size: 40, w: 600 }));
    c.hide("#blocks, #curves", 0, 0.01); c.hide("#sw", 0, 0.01); c.hide("#lw", 0, 0.01);
    c.from(".rd", 0.05, { scale: 0.2, opacity: 0.2, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1 }, 0.35, "back.out(1.4)", { stagger: 0.012 });
    c.draw("#wrap", 1.3, 0.8); c.to("#wrapf", 1.8, { opacity: 0.75 }, 0.4); c.sfx("pop", 1.4, 0.18);
    const t = c.w("a", "take"); c.hide("#wrap, #wrapf", t + 0.2); c.to("#lw", t + 0.4, { opacity: 1 }, 0.2); c.sfx("error", t + 0.4, 0.5);
    // the line can turn, it can never bend
    const b = c.w("b", "however"); [35, -25, 80, 20].forEach((r, i) => c.to("#line", b + i * 0.85, { rotation: r, svgOrigin: ctr }, 0.7, "power2.inOut")); c.sfx("whoosh-short", b + 0.4, 0.13);
    c.bump("#line", c.w("b", "straight"), 1.0); c.to("#line", c.w("b", "straight"), { stroke: C.gold }, 0.2);
    // three layers collapse into one
    c.hide("#plot", c.s("c") - 0.3); c.to("#blocks", c.s("c") - 0.1, { opacity: 1 }, 0.1); c.pop("#bk0", c.s("c") - 0.05); c.pop("#bk1", c.w("c", "then")); c.pop("#bk2", c.w("c", "again")); c.sfx("pop", c.s("c"), 0.2); c.sfx("pop", c.w("c", "then"), 0.18);
    const m = c.w("c", "still"); c.to("#bk0", m, { x: 490 }, 0.5, "power3.in"); c.to("#bk2", m, { x: -490 }, 0.5, "power3.in"); c.hide("#bk0, #bk2", m + 0.46, 0.05); c.bump("#bk1", m + 0.5, 1.1); c.sfx("whoosh-short", m + 0.45, 0.2);
    // the bend
    c.hide("#blocks", c.s("d") - 0.3); c.to("#plot", c.s("d") - 0.05, { opacity: 1 }, 0.3); c.to("#lw", c.w("d", "bend"), { opacity: 0 }, 0.25); c.draw("#wrap", c.w("d", "bend"), 1.2); c.to("#wrapf", c.w("d", "wrap"), { opacity: 0.75 }, 0.5); c.sfx("chime", c.w("d", "group"), 0.28);
    // three curves
    c.hide("#plot", c.s("e") - 0.3); c.to("#curves", c.s("e") - 0.1, { opacity: 1 }, 0.3);
    [["#c1", "sigmoid"], ["#c2", "Tan"], ["#c3", "Ray"]].forEach(([q, w], i) => { const u = c.w("e", w); if (i) c.to(["#c1", "#c2"][i - 1], u - 0.1, { opacity: 0.15 }, 0.25); c.draw(q, u, 0.9); c.sfx("whoosh-short", u + 0.4, 0.13); });
    // what you will do
    c.hide("#curves", c.s("f") - 0.3); c.to("#plot", c.s("f") - 0.05, { opacity: 1 }, 0.3); c.to("#sw", c.s("f"), { opacity: 1 }, 0.3);
    const o = c.w("f", "off"); c.to("#swk", o, { attr: { cx: 1475 } }, 0.2); c.to("#swr", o, { fill: "#5a2a30" }, 0.2); c.text("#swt", o, "bend off"); c.hide("#wrap, #wrapf", o + 0.1); c.to("#lw", o + 0.2, { opacity: 1 }, 0.2); c.sfx("click", o, 0.6);
    const n = c.w("f", "back"); c.to("#swk", n, { attr: { cx: 1605 } }, 0.2); c.to("#swr", n, { fill: "#245c3d" }, 0.2); c.text("#swt", n, "bend on"); c.to("#lw", n + 0.1, { opacity: 0 }, 0.2); c.to("#wrap", n + 0.15, { opacity: 1 }, 0.3); c.to("#wrapf", n + 0.2, { opacity: 0.75 }, 0.3); c.sfx("click", n, 0.6);
    return { svg };
  },

  "why-scaling"(c) {
    const inc = [-1.5, -1.1, -0.75, -0.5, -0.3, -0.1, 0.15, 0.4, 0.7, 1.0, 1.45], yrs = [-1.6, -1.2, -0.9, -0.55, -0.35, 0, 0.2, 0.45, 0.8, 1.1, 1.6];
    const X = (v) => 1060 + v * 330;
    const row = (id, y, vals, col, label) => g(id, path("", `M460 ${y} H1740`, C.line, 5, { draw: false }) + txt("", 420, y + 14, label, { size: 42, fill: col, a: "end", w: 600 }) + vals.map((v, i) => circ(X(v), y, 21, { cls: id + "-d", fill: i === 3 || i === 8 ? C.bg : col, stroke: col, sw: 5 })).join(""));
    const svg = g("bars", txt("", 200, 460, "Income", { size: 48, a: "start", fill: C.gold, w: 600 }) + rect(200, 490, 1500, 150, { id: "b1", r: 12, fill: C.gold }) + txt("b1t", 1660, 588, "60,000", { size: 78, w: 700, fill: C.bg, a: "end" }) +
        txt("", 200, 800, "Years", { size: 48, a: "start", fill: C.blue, w: 600 }) + rect(200, 830, 5, 150, { id: "b2", fill: C.blue }) + txt("b2t", 236, 930, "4", { size: 78, w: 700, a: "start", fill: C.blue })) +
      g("lines", row("ri", 480, inc, C.gold, "Income") + row("ry", 740, yrs, C.blue, "Years") + path("zero", `M1060 380 V850`, C.sage, 6) + txt("zt", 1060, 910, "0", { size: 54, fill: C.sage, w: 700 })) + g("twice", g("n1", rect(330, 420, 560, 330, { r: 24, fill: C.panel, stroke: C.coral, sw: 6 }) + txt("", 610, 560, "raw", { size: 78, w: 700, fill: C.coral }) + txt("", 610, 660, "60,000 and 4", { size: 48, fill: C.dim })) +
        g("n2", rect(1030, 420, 560, 330, { r: 24, fill: C.panel, stroke: C.sage, sw: 6 }) + txt("", 1310, 560, "scaled", { size: 78, w: 700, fill: C.sage }) + txt("", 1310, 660, "−0.4 and −0.8", { size: 48, fill: C.dim })));
    c.hide("#lines, #twice", 0, 0.01); 
    c.from("#b1", 0.1, { attr: { width: 40 } }, { attr: { width: 1500 } }, c.w("a", "sixty") + 0.5, "power2.inOut"); c.show("#b1t", c.w("a", "sixty")); c.sfx("whoosh", c.w("a", "sixty"), 0.2); c.show("#b2t", c.w("a", "four")); c.sfx("click-soft", c.w("a", "four"), 0.5);
    c.to("#b1", c.w("b", "shouts"), { scaleY: 1.18, transformOrigin: "0% 50%" }, 0.12, "power2.out", { yoyo: true, repeat: 5 }); c.to("#b2, #b2t", c.w("b", "drowned"), { opacity: 0.25 }, 0.5);
    // scale: centre, then spread
    const s = c.s("c"); c.hide("#bars", s - 0.25); c.to("#lines", s, { opacity: 1 }, 0.3); c.hide("#zero, #zt", 0, 0.01);
    const start = (sel, vals, k, off) => vals.forEach((v, i) => c.out.push(`tl.set(document.querySelectorAll("${sel}")[${i}], {x:${((v * k + off) - v * 330).toFixed(1)}}, 0);`));
    start(".ri-d", inc, 190, 380); start(".ry-d", yrs, 28, -540);
    const both = (t, k1, o1, k2, o2, d) => { inc.forEach((v, i) => c.out.push(`tl.to(document.querySelectorAll(".ri-d")[${i}], {x:${(v * k1 + o1 - v * 330).toFixed(1)}, duration:${d}, ease:"power3.inOut"}, ${t.toFixed(2)});`)); yrs.forEach((v, i) => c.out.push(`tl.to(document.querySelectorAll(".ry-d")[${i}], {x:${(v * k2 + o2 - v * 330).toFixed(1)}, duration:${d}, ease:"power3.inOut"}, ${t.toFixed(2)});`)); };
    c.to("#zero", c.w("c", "average") - 0.2, { opacity: 1 }, 0.3); c.to("#zt", c.w("c", "average") - 0.1, { opacity: 1 }, 0.3);
    both(c.w("c", "take"), 190, 0, 28, 0, 0.9); c.sfx("whoosh-short", c.w("c", "take") + 0.45, 0.18); both(c.w("c", "divide"), 330, 0, 330, 0, 0.9); c.sfx("whoosh-short", c.w("c", "divide") + 0.45, 0.18); c.bump("#zt", c.w("c", "zero")); c.sfx("chime", c.w("c", "size"), 0.28);
    // hidden rows stay hollow and out of the calculation
    [3, 8].forEach((i) => [".ri-d", ".ry-d"].forEach((q) => c.out.push(`tl.to(document.querySelectorAll("${q}")[${i}], {y:-74, duration:0.5, ease:"power3.out"}, ${c.w("d", "training").toFixed(2)});`))); c.sfx("pop", c.w("d", "training"), 0.2);
    c.hide("#lines", c.s("e") - 0.25); c.to("#twice", c.s("e") - 0.05, { opacity: 1 }, 0.1); c.pop("#n1", c.w("e", "once", 1)); c.pop("#n2", c.w("e", "once", 2)); c.sfx("pop", c.w("e", "once", 1), 0.2); c.sfx("pop", c.w("e", "once", 2), 0.2);
    return { svg };
  },

  "overfitting"(c) {
    const pg = (id, x, title, mark, col, q) => g(id, rect(x + 8, 378, 440, 560, { r: 14, fill: "#0b0d11", op: 0.5 }) + rect(x, 366, 440, 560, { r: 14, fill: C.paper }) + txt("", x + 40, 440, title, { size: 42, a: "start", w: 700, fill: C.pencil }) +
      [0, 1, 2, 3].map((i) => rect(x + 40, 492 + i * 84, q[i], 14, { r: 7, fill: "#a9b3c0" }) + (mark[i] ? path("", `M${x + 340} ${500 + i * 84} l18 20 l38 -44`, "#24834a", 11, { draw: false }) : path("", `M${x + 345} ${480 + i * 84} l40 40 M${x + 385} ${480 + i * 84} l-40 40`, "#c23b47", 11, { draw: false }))).join("") + txt("", x + 220, 892, mark.filter(Boolean).length + " / 4", { size: 60, w: 800, fill: col }));
    const P = { x: 300, y: 360, w: 1320, h: 560 }, hx = (i) => P.x + (i / 200) * P.w, hy = (v) => P.y + P.h - (v / 1.35) * P.h;
    const sm = (k) => DATA.overfit.map((q, i, a) => { const w = a.slice(Math.max(0, i - 6), i + 7); return [hx(i), hy(w.reduce((s, z) => s + z[k], 0) / w.length)]; }).filter((_, i) => i % 3 === 0);
    const L = [[420, [480, 800], 74, C.blue], [800, [330, 510, 690, 870], 70, C.gold], [1160, [330, 510, 690, 870], 70, C.gold], [1530, [600], 92, C.sage]];
    const pos = L.map(([x, ys, r]) => ys.map((y) => [x, y, r])); let es = "";
    for (let l = 0; l < 3; l++) pos[l].forEach((a, i) => pos[l + 1].forEach((b, j) => { es += edge("", a, b, C.blue, 4).replace("<path", `<path class="o${l}${i} i${l + 1}${j} ed"`); }));
    const svg = g("pages", pg("p1", 340, "Last year", [1, 1, 1, 1], "#24834a", [230, 190, 250, 210]) + pg("p2", 1140, "This year", [0, 1, 0, 0], "#c23b47", [210, 240, 180, 230])) +
      g("chart", path("", `M${P.x} ${P.y - 20} V${P.y + P.h} H${P.x + P.w}`, C.line, 5, { draw: false }) + txt("", P.x + P.w / 2, P.y + P.h + 54, "training rounds  →", { size: 34, fill: C.dim }) + txt("", P.x - 24, P.y + 10, "loss", { size: 38, fill: C.dim, a: "end", w: 600 }) + path("ct", curve(sm(0)), C.blue, 11) + path("cv", curve(sm(1)), C.coral, 11)) +
      g("net", es + pos.map((ns, l) => ns.map((q, i) => node(`d${l}${i}`, ...q, L[l][3], "")).join("")).join(""));
    c.hide("#chart, #net", 0, 0.01); c.hide("#p1, #p2", 0, 0.01);
    c.pop("#p1", 0.25); c.sfx("key-press", 0.4, 0.3); c.bump("#p1", c.w("a", "perfect"), 1.05); c.sfx("ping", c.w("a", "perfect"), 0.25); c.pop("#p2", c.w("a", "lost") - 0.15); c.sfx("error", c.w("a", "new"), 0.6);
    c.bump("#p2", c.w("b", "networks"), 1.04);
    c.hide("#pages", c.s("c") - 0.3); c.to("#chart", c.s("c") - 0.05, { opacity: 1 }, 0.3);
    c.draw("#ct", c.w("c", "loss", 1), 1.8); c.sfx("whoosh-short", c.w("c", "loss", 1) + 0.5, 0.14); c.draw("#cv", c.w("c", "but"), c.w("c", "up") - c.w("c", "but") + 0.4); c.sfx("error", c.w("c", "climbs") + 0.3, 0.5);
    c.hide("#chart", c.s("d") - 0.3); c.to("#net", c.s("d") - 0.05, { opacity: 1 }, 0.35);
    const sets = [["11", "20", "23"], ["10", "12", "22"], ["13", "21", "20"]], t0 = c.w("d", "some"), T = [t0, c.w("e", "lean"), c.w("e", "learn")];
    sets.forEach((k, i) => { const t = T[i]; if (i) sets[i - 1].forEach((q) => { c.to(`#d${q}`, t, { opacity: 1 }, 0.2); c.to(`.o${q}, .i${q}`, t, { opacity: 1 }, 0.2); }); k.forEach((q, z) => { c.to(`#d${q}`, t + 0.22 + z * 0.1, { opacity: 0.13 }, 0.2); c.to(`.o${q}, .i${q}`, t + 0.22 + z * 0.1, { opacity: 0.05 }, 0.2); }); c.sfx("click-soft", t + 0.25, 0.5); c.sfx("click-soft", t + 0.42, 0.4); });
    const b = c.w("f", "every"); c.to(".ed, " + sets[2].map((q) => `#d${q}`).join(", "), b, { opacity: 1 }, 0.4); c.bump("#d10, #d11, #d12, #d13, #d20, #d21, #d22, #d23", b + 0.2); c.sfx("chime", b + 0.3, 0.3);
    return { svg };
  },

  "batch-norm"(c) {
    const cols = [330, 750, 1170, 1590], y = 740, off = [0, 60, -95, 85], sc = [1, 1.25, 0.8, 1.5];
    const svg = cols.map((x, i) => g(`c${i}`, rect(x - 185, 330, 370, 560, { r: 24, fill: C.panel, stroke: C.line, sw: 5 }) + txt("", x, 402, `Layer ${i + 1}`, { size: 44, w: 600 }) + path("", `M${x - 160} ${y} H${x + 160}`, C.line, 5, { draw: false }) + path("", `M${x} 440 V${y + 20}`, C.sage, 5, { draw: false, op: 0.7 }) + txt("", x, y + 74, "0", { size: 44, fill: C.sage, w: 700 }) +
        path(`h${i}`, bell(x, y, 110, 230), C.gold, 10, { draw: false })) + (i < 3 ? path(`ar${i}`, `M${x + 192} 610 H${x + 226}`, C.blue, 9, { draw: false }) : "")).join("") + circ(-50, -50, 16, { id: "dot", fill: C.blue, op: 0 });
    const O = (i) => `${cols[i]} ${y}`;
    c.from("#c0, #c1, #c2, #c3", 0.05, { opacity: 0.25, y: 30 }, { opacity: 1, y: 0 }, 0.5, "power3.out", { stagger: 0.45 }); c.sfx("pop", 0.2, 0.18); c.sfx("pop", 1.1, 0.15);
    c.pulse("#dot", [330, 610], [1590, 610], c.w("a", "every"), 1.4); c.sfx("whoosh-short", c.w("a", "feeds"), 0.14);
    const d = c.w("b", "drift"); [1, 2, 3].forEach((i) => c.to(`#h${i}`, d - 0.2 + (i - 1) * 0.35, { x: off[i] * 0.8, scaleX: Math.min(sc[i], 0.95), scaleY: 1 / sc[i] , stroke: C.coral, svgOrigin: O(i) }, 0.7, "power2.inOut")); c.sfx("whoosh", d + 0.2, 0.18);
    const ch = c.w("b", "chase"); [1, 2, 3].forEach((i) => c.to(`#h${i}`, ch + i * 0.1, { x: -off[i] * 0.6 }, 0.6, "power2.inOut")); [1, 2, 3].forEach((i) => c.to(`#h${i}`, c.w("b", "slows") + i * 0.1, { x: off[i] * 0.9 }, 0.8, "power2.inOut")); c.sfx("error", c.w("b", "slows"), 0.5);
    const z = c.w("c", "centres"); [1, 2, 3].forEach((i) => c.to(`#h${i}`, z + (i - 1) * 0.15, { x: 0 }, 0.6, "power3.inOut")); c.sfx("whoosh-short", z + 0.35, 0.18);
    const q = c.w("c", "standard"); [1, 2, 3].forEach((i) => c.to(`#h${i}`, q + (i - 1) * 0.12, { scaleX: 1, scaleY: 1, stroke: C.gold, svgOrigin: O(i) }, 0.5, "power3.out")); c.sfx("pop", q + 0.2, 0.2); c.sfx("pop", q + 0.45, 0.15);
    c.to("#h2", c.w("d", "stretch"), { scaleX: 1.2, scaleY: 0.85, svgOrigin: O(2) }, 0.5); c.to("#h2", c.w("d", "shift"), { x: 26 }, 0.5); c.to("#c2 > rect", c.w("d", "gamma"), { stroke: C.gold }, 0.3); c.sfx("click-soft", c.w("d", "gamma"), 0.45); c.sfx("click-soft", c.w("d", "beta"), 0.45);
    c.to("#c2 > rect", c.s("e"), { stroke: C.line }, 0.3); c.to("#c0 > rect, #c1 > rect, #c2 > rect, #c3 > rect", c.w("e", "saved"), { stroke: C.sage }, 0.4); c.pulse("#dot", [330, 610], [1590, 610], c.w("e", "one"), 1.3); c.sfx("chime", c.w("e", "answer"), 0.28);
    [1, 2, 3].forEach((i) => c.to(`#h${i}`, c.w("f", "without"), { x: off[i] * 0.8, scaleY: 1 / sc[i], scaleX: Math.min(sc[i], 0.95), stroke: C.coral, svgOrigin: O(i) }, 0.5)); [1, 2, 3].forEach((i) => c.to(`#h${i}`, c.w("f", "then"), { x: 0, scaleX: 1, scaleY: 1, stroke: C.gold, svgOrigin: O(i) }, 0.5));
    return { svg };
  },
};
