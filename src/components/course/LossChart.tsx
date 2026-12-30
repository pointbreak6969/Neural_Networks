"use client";

import React from "react";
import type { LossPoint } from "@/lib/course/usePractice";

/** Mistakes over time: training data against hidden data. */
export const LossChart: React.FC<{ history: LossPoint[]; rounds: number; max?: number }> = ({
  history,
  rounds,
  max = 1,
}) => {
  const w = 420;
  const h = 150;
  const line = (key: "train" | "hidden") =>
    history
      .map((p) => `${((p.round / rounds) * w).toFixed(1)},${(h - (Math.min(p[key], max) / max) * h).toFixed(1)}`)
      .join(" ");
  const last = history[history.length - 1];
  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span className="font-semibold">Loss: how wrong the guesses are</span>
        <span className="flex gap-4 tabular-nums">
          <span className="text-[#58c4dd]">training {last.train.toFixed(2)}</span>
          <span className="text-[#f0c674]">hidden {last.hidden.toFixed(2)}</span>
        </span>
      </figcaption>
      <svg
        viewBox={`-2 -4 ${w + 4} ${h + 26}`}
        className="w-full"
        role="img"
        aria-label={`Loss after ${last.round} rounds: ${last.train.toFixed(2)} on training data, ${last.hidden.toFixed(2)} on hidden data`}
      >
        <path d={`M0 0 V${h} H${w}`} fill="none" stroke="#4a5263" strokeWidth="1.5" />
        <polyline points={line("train")} fill="none" stroke="#58c4dd" strokeWidth="3" strokeLinejoin="round" />
        <polyline points={line("hidden")} fill="none" stroke="#f0c674" strokeWidth="3" strokeLinejoin="round" strokeDasharray="7 5" />
        <text x="0" y={h + 18} fill="#a3abb9" fontSize="11">round 0</text>
        <text x={w} y={h + 18} fill="#a3abb9" fontSize="11" textAnchor="end">round {rounds}</text>
      </svg>
    </figure>
  );
};
