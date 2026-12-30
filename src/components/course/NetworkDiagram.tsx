"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type { NetworkSnapshot } from "@/lib/nn/types";
import { percent, signed } from "./ui";

export type Stage = "idle" | "guess" | "measure" | "blame" | "adjust";

/** The 2-3-1 student network, drawn exactly as in the videos but with live numbers. */
export const NetworkDiagram: React.FC<{
  snapshot: NetworkSnapshot;
  stage: Stage;
  /** Changes each time a button is pressed, so the animation replays */
  playId: number;
  guess: number | null;
  loss: number | null;
}> = ({ snapshot, stage, playId, guess, loss }) => {
  const root = useRef<SVGSVGElement | null>(null);
  const inputs: [number, number][] = [[130, 170], [130, 370]];
  const hidden: [number, number][] = [[410, 100], [410, 270], [410, 440]];
  const out: [number, number] = [690, 270];
  const shown = stage !== "idle";
  const blame = stage === "blame";
  const raw = [snapshot.sampleRawX1, snapshot.sampleRawX2];

  const lines = snapshot.edges.map((e) => {
    const a = e.layerIdx === 0 ? inputs[e.fromIdx] : hidden[e.fromIdx];
    const b = e.layerIdx === 0 ? hidden[e.toIdx] : out;
    return { ...e, a, b };
  });

  useEffect(() => {
    if (!root.current || stage === "idle" || stage === "measure") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const back = stage === "blame";
    const dots = gsap.utils.toArray<SVGCircleElement>("[data-pulse]", root.current);
    const tl = gsap.timeline();
    if (stage === "adjust") {
      tl.fromTo(
        root.current.querySelectorAll("[data-edge]"),
        { strokeOpacity: 1, stroke: "#f0c674" },
        { strokeOpacity: 0.85, stroke: (_: number, el: Element) => el.getAttribute("data-color") ?? "", duration: 0.9, stagger: 0.04 }
      );
      return () => void tl.progress(1).kill();
    }
    dots.forEach((dot) => {
      const d = dot.dataset;
      const from = (back ? [d.bx, d.by] : [d.ax, d.ay]).map(Number);
      const to = (back ? [d.ax, d.ay] : [d.bx, d.by]).map(Number);
      const first = back ? d.layer === "1" : d.layer === "0";
      const t = first ? 0 : 0.75;
      tl.set(dot, { attr: { cx: from[0], cy: from[1] }, opacity: 1 }, t)
        .to(dot, { attr: { cx: to[0], cy: to[1] }, duration: 0.7, ease: "power1.inOut" }, t)
        .set(dot, { opacity: 0 }, t + 0.7);
    });
    return () => void tl.progress(1).kill();
  }, [playId, stage]);

  const edgeColor = (e: (typeof lines)[number]) =>
    blame ? "#ee7d86" : e.weight >= 0 ? "#58c4dd" : "#ee7d86";
  const maxGrad = Math.max(...lines.map((e) => Math.abs(e.gradWeight)), 1e-6);

  return (
    <svg
      ref={root}
      viewBox="66 20 708 540"
      className="w-full"
      role="img"
      aria-label={
        guess === null
          ? "The network before its first guess"
          : `The network guesses ${percent(guess)} for Maya`
      }
    >
      {lines.map((e) => {
        const width = blame
          ? 1.5 + (Math.abs(e.gradWeight) / maxGrad) * 9
          : 1.5 + Math.min(2.6, Math.abs(e.weight)) * 3.4;
        return (
          <line
            key={e.id}
            data-edge
            data-color={edgeColor(e)}
            x1={e.a[0]}
            y1={e.a[1]}
            x2={e.b[0]}
            y2={e.b[1]}
            stroke={edgeColor(e)}
            strokeWidth={width}
            strokeOpacity={0.85}
            style={{ transition: "stroke-width .6s" }}
          />
        );
      })}
      {lines.map((e) => {
        // spread the labels along the lines so none of them cover each other
        const far = Math.abs(e.a[1] - e.b[1]) > 200;
        const t = e.layerIdx === 1 ? 0.42 : far ? 0.72 : e.toIdx === 1 ? 0.33 : 0.45;
        const x = e.a[0] + (e.b[0] - e.a[0]) * t;
        const y = e.a[1] + (e.b[1] - e.a[1]) * t;
        return (
          <g key={`w-${e.id}`}>
            <rect x={x - 35} y={y - 16} width="70" height="32" rx="8" fill="#15181f" />
            <text x={x} y={y + 7} textAnchor="middle" fontSize="20" fontWeight="600" fill={edgeColor(e)}>
              {signed(e.weight)}
            </text>
          </g>
        );
      })}
      {lines.map((e) => (
        <circle
          key={`p-${e.id}`}
          data-pulse
          data-layer={e.layerIdx}
          data-ax={e.a[0]}
          data-ay={e.a[1]}
          data-bx={e.b[0]}
          data-by={e.b[1]}
          r="9"
          opacity="0"
          fill={blame ? "#ee7d86" : "#f0c674"}
        />
      ))}

      {inputs.map(([x, y], i) => (
        <g key={i} textAnchor="middle">
          <circle cx={x} cy={y} r="50" fill="#1f242e" stroke="#58c4dd" strokeWidth="5" />
          <text x={x} y={y + 9} fontSize="27" fontWeight="600" fill="#f4f4f5">{raw[i]} h</text>
          <text x={x} y={y + 78} fontSize="18" fill="#a3abb9">{i ? "slept" : "studied"}</text>
        </g>
      ))}
      {hidden.map(([x, y], i) => {
        const a = snapshot.layers[1][i].activation;
        return (
          <g key={i} textAnchor="middle">
            <circle cx={x} cy={y} r="50" fill="#1f242e" />
            <circle
              cx={x}
              cy={y}
              r="50"
              fill={shown ? `rgba(240,198,116,${(0.08 + a * 0.42).toFixed(2)})` : "#1f242e"}
              stroke="#f0c674"
              strokeWidth="5"
            />
            <text x={x} y={y + 9} fontSize="27" fontWeight="600" fill="#f4f4f5">
              {shown ? a.toFixed(2) : "?"}
            </text>
          </g>
        );
      })}
      <g textAnchor="middle">
        <circle
          cx={out[0]}
          cy={out[1]}
          r="64"
          fill={guess === null ? "#1f242e" : guess >= 0.5 ? "#245c3d" : "#5a2a30"}
          stroke={guess === null || guess >= 0.5 ? "#7fd19b" : "#ee7d86"}
          strokeWidth="5"
        />
        <text x={out[0]} y={out[1] + 12} fontSize="36" fontWeight="700" fill="#f4f4f5">
          {guess === null ? "?" : percent(guess)}
        </text>
        <text x={out[0]} y={out[1] + 98} fontSize="18" fill="#a3abb9">chance of passing</text>
        {loss !== null && (
          <>
            <text x={out[0]} y={out[1] - 112} fontSize="18" fill="#7fd19b">really passed: 100%</text>
            <text x={out[0]} y={out[1] - 84} fontSize="20" fontWeight="600" fill="#ee7d86">loss {loss.toFixed(2)}</text>
          </>
        )}
      </g>
      <g textAnchor="middle" fontSize="18" fill="#a3abb9">
        <text x="130" y="545">input layer</text>
        <text x="410" y="545">hidden layer</text>
        <text x="690" y="545">output layer</text>
      </g>
    </svg>
  );
};
