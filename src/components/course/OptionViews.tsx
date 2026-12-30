"use client";

import React, { useState } from "react";
import { activationDerivative, applyActivation } from "@/lib/nn/engine";
import type { ActivationType } from "@/lib/nn/types";
import type { Lab } from "@/lib/course/usePractice";
import { signed } from "./ui";

/** Shape of one activation, with its output and slope at a point you choose. */
export const CurveView: React.FC<{ type: ActivationType }> = ({ type }) => {
  const [z, setZ] = useState(-1);
  const w = 420;
  const h = 200;
  const X = (v: number) => ((v + 5) / 10) * w;
  const Y = (v: number) => 130 - v * 42;
  const pts = Array.from({ length: 101 }, (_, i) => -5 + i / 10)
    .map((v) => `${X(v).toFixed(1)},${Y(applyActivation(v, type)).toFixed(1)}`)
    .join(" ");
  const a = applyActivation(z, type);
  const slope = activationDerivative(z, type);
  const strength = Math.abs(slope) < 0.02 ? "none: nothing to learn from here" : Math.abs(slope) < 0.2 ? "weak" : "strong";
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-hidden rounded-xl bg-[#1a1e27]" role="img" aria-label="Shape of this activation">
        <path d={`M0 ${Y(0)} H${w} M${X(0)} 0 V${h}`} stroke="#4a5263" strokeWidth="1.5" />
        <path d={`M0 ${Y(1)} H${w} M0 ${Y(-1)} H${w}`} stroke="#3a4150" strokeWidth="1" strokeDasharray="4 5" />
        <text x="6" y={Y(1) - 5} fill="#a3abb9" fontSize="12">1</text>
        <text x="6" y={Y(-1) - 5} fill="#a3abb9" fontSize="12">−1</text>
        <polyline points={pts} fill="none" stroke="#f0c674" strokeWidth="4" strokeLinejoin="round" />
        <line x1={X(z - 1)} y1={Y(a - slope)} x2={X(z + 1)} y2={Y(a + slope)} stroke="#58c4dd" strokeWidth="3" />
        <circle cx={X(z)} cy={Y(a)} r="7" fill="#f4f4f5" />
      </svg>
      <label className="block text-[15px]">
        <span className="flex flex-wrap justify-between gap-x-4 tabular-nums">
          <span>In: <strong className="font-semibold">{signed(z, 1)}</strong></span>
          <span>Out: <strong className="font-semibold text-[#f0c674]">{signed(a)}</strong></span>
          <span>Slope: <strong className="font-semibold text-[#58c4dd]">{signed(slope)}</strong></span>
        </span>
        <input
          type="range"
          min={-5}
          max={5}
          step={0.1}
          value={z}
          onChange={(e) => setZ(Number(e.target.value))}
          aria-label="Number going into the activation"
          className="course-slider mt-2"
        />
      </label>
      <figcaption className="text-[15px] text-[#a3abb9]">Learning signal here: {strength}.</figcaption>
    </figure>
  );
};

/** Little diagram of the layers, and how many numbers they have to learn. */
export const LayersView: React.FC<{ lab: Lab }> = ({ lab }) => {
  const sizes = [lab.engine.inputSize, ...lab.engine.config.hiddenLayers, 1];
  const params = sizes.slice(1).reduce((s, n, i) => s + n * sizes[i] + n, 0);
  const w = 420;
  const h = 170;
  const at = (l: number, i: number): [number, number] => [
    30 + (l * (w - 60)) / Math.max(1, sizes.length - 1),
    h / 2 + (i - (sizes[l] - 1) / 2) * 19,
  ];
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Layers: ${sizes.join(", ")} neurons`}>
        {sizes.slice(1).flatMap((n, l) =>
          Array.from({ length: sizes[l] }, (_, i) =>
            Array.from({ length: n }, (_, j) => {
              const [a, b] = at(l, i);
              const [c, d] = at(l + 1, j);
              return <line key={`${l}-${i}-${j}`} x1={a} y1={b} x2={c} y2={d} stroke="#4a5263" strokeWidth="1" />;
            })
          )
        )}
        {sizes.flatMap((n, l) =>
          Array.from({ length: n }, (_, i) => {
            const [x, y] = at(l, i);
            const color = l === 0 ? "#58c4dd" : l === sizes.length - 1 ? "#7fd19b" : "#f0c674";
            return <circle key={`${l}-${i}`} cx={x} cy={y} r="7.5" fill="#1f242e" stroke={color} strokeWidth="3" />;
          })
        )}
      </svg>
      <figcaption className="text-[15px] text-[#c9ced8]">
        This network has <strong className="font-semibold text-[#f4f4f5]">{params}</strong> numbers to learn.
      </figcaption>
    </figure>
  );
};

/** The twelve weights between the inputs and the first hidden layer, before training. */
export const WeightsView: React.FC<{ weights: number[] }> = ({ weights }) => {
  const w = 420;
  const h = 150;
  const top = 7.5;
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-xl bg-[#1a1e27]" role="img" aria-label={`Starting weights: ${weights.map((v) => v.toFixed(2)).join(", ")}`}>
        {weights.map((v, i) => {
          const x = 22 + i * 32.5;
          const len = (Math.min(top, Math.abs(v)) / top) * 66;
          return (
            <rect key={i} x={x} y={v >= 0 ? h / 2 - len : h / 2} width="19" height={Math.max(2, len)} rx="3" fill={v >= 0 ? "#58c4dd" : "#ee7d86"} />
          );
        })}
        <path d={`M0 ${h / 2} H${w}`} stroke="#8a93a5" strokeWidth="1.5" />
      </svg>
      <figcaption className="text-[15px] text-[#a3abb9]">
        The first 12 weights before training. Blue is positive, red is negative.
      </figcaption>
    </figure>
  );
};

/** What the network is really given for a few applicants, after scaling and encoding. */
export const ReceivesView: React.FC<{ lab: Lab }> = ({ lab }) => {
  const { samples, featureNames } = lab.dataset;
  const last = samples.length - 1;
  const rows = [0, 1, 2, ...(samples[last].isOutlier ? [last] : [])];
  const show = (v: number) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : Number.isInteger(v) ? String(v) : signed(v));
  const names = featureNames.map((n) =>
    n.startsWith("Income") ? "Income" : n.startsWith("Credit") ? "Years" : n.startsWith("City") ? "City" : n === "CHI" ? "Chicago" : n
  );
  return (
    <figure>
      <figcaption className="mb-1 font-semibold">What the network receives</figcaption>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[15px] tabular-nums">
          <thead>
            <tr className="text-sm">
              <th className="py-1.5 pr-3 font-medium text-[#a3abb9]">Applicant</th>
              {names.map((n) => (
                <th key={n} className="px-1 py-1.5 text-right sm:px-2 font-medium text-[#58c4dd]">{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => {
              const s = samples[i];
              return (
                <tr key={i} className="border-t border-[#2a303c]">
                  <td className="whitespace-nowrap py-2 pr-3 text-[#c9ced8]">
                    ${Math.round(s.rawX1 / 1000)}k, {s.rawX2.toFixed(1)} y, {s.category}
                  </td>
                  {s.features.map((v, k) => (
                    <td key={k} className="px-1 py-2 text-right sm:px-2">{show(v)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
};
